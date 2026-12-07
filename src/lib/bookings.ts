import type { RealtimeChannel } from '@supabase/supabase-js';
import { ALL_BARBER_CHOICES } from '../data/barbershop';
import type {
  BookedSlot,
  BookingRecord,
  BookingStatus,
  CreateBookingInput,
} from '../types';
import { isSlotBooked, isSlotPastOrAfterClose } from './date';
export {
  type SavedBookingPass,
  clearLastBookingPass,
  readLastBookingPass,
  saveLastBookingPass,
} from './lastPass';
import {
  checkBookingRateLimit,
  isAllowedBarberId,
  isAllowedTimeSlot,
  isValidIsoDate,
  parseSafeLocalBookings,
  recordBookingAttemptTimestamp,
  resolveCanonicalServices,
} from './security';
import { isSupabaseConfigured, supabase } from './supabase';
import {
  generateBookingCode,
  generateLocalUuid,
  normalizePhoneForDb,
  sanitizeClientName,
  sanitizeComment,
} from './validation';

const LOCAL_STORAGE_KEY = 'berkut_local_bookings_v1';
export const SLOT_BLOCK_SERVICE_ID = 'slot-block';

export function isSlotBlockRecord(record: Pick<BookingRecord, 'services'>): boolean {
  return (
    record.services.length === 1 &&
    record.services[0]?.id === SLOT_BLOCK_SERVICE_ID
  );
}
const ALLOWED_PREFERENCES = new Set([
  'Кофе',
  'Без разговоров',
  'Консультация по форме',
]);

function readLocalBookings(): BookingRecord[] {
  try {
    return parseSafeLocalBookings(window.localStorage.getItem(LOCAL_STORAGE_KEY));
  } catch {
    return [];
  }
}

function writeLocalBookings(records: BookingRecord[]): void {
  try {
    window.localStorage.setItem(
      LOCAL_STORAGE_KEY,
      JSON.stringify(records.slice(0, 200))
    );
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Возвращает занятые временные слоты на дату через безопасную RPC-функцию `get_booked_slots`
 * (без раскрытия имён и телефонов клиентов для `anon`).
 */
export async function fetchBookedSlots(
  bookingDate: string,
  barberId: string
): Promise<BookedSlot[]> {
  if (!isValidIsoDate(bookingDate) || !isAllowedBarberId(barberId)) {
    return [];
  }

  if (!isSupabaseConfigured || !supabase) {
    const local = readLocalBookings();
    return local
      .filter(
        (b) =>
          b.booking_date === bookingDate &&
          (b.status === 'new' || b.status === 'confirmed') &&
          (barberId === 'any' || b.barber_id === barberId)
      )
      .map((b) => ({
        barber_id: b.barber_id,
        booking_time: b.booking_time,
        duration_minutes: b.duration_minutes,
      }));
  }

  const { data, error } = await supabase.rpc('get_booked_slots', {
    p_booking_date: bookingDate,
    p_barber_id: barberId === 'any' ? null : barberId,
  });

  if (error) {
    throw new Error('Не удалось проверить свободное время. Попробуйте обновить.');
  }

  return ((data ?? []) as BookedSlot[]).map((row) => ({
    barber_id: String(row.barber_id),
    booking_time: String(row.booking_time).slice(0, 5),
    duration_minutes: Math.max(15, Math.min(300, Number(row.duration_minutes) || 30)),
  }));
}

/**
 * Создаёт новую запись.
 * - Проверяет клиентский rate-limit (анти-спам).
 * - Пересчитывает услуги, сумму и длительность строго из канонического прайс-листа.
 * - Выполняет `.insert()` БЕЗ `.select()` (совместимо со строгим RLS: запрет SELECT для `anon`).
 */
export async function createBooking(
  input: CreateBookingInput
): Promise<{ booking: BookingRecord; storageMode: 'supabase' | 'local' }> {
  const rateErr = checkBookingRateLimit();
  if (rateErr) {
    throw new Error(rateErr);
  }

  const cleanName = sanitizeClientName(input.client_name);
  const cleanPhone = normalizePhoneForDb(input.client_phone);
  const cleanComment = sanitizeComment(input.comment);

  if (cleanName.length < 2 || !/^\+7\d{10}$/.test(cleanPhone)) {
    throw new Error('Проверьте имя и номер телефона.');
  }

  if (!isValidIsoDate(input.booking_date) || !isAllowedTimeSlot(input.booking_time)) {
    throw new Error('Выбрана некорректная дата или время.');
  }

  if (!isAllowedBarberId(input.barber_id)) {
    throw new Error('Выбран некорректный мастер.');
  }

  const barber =
    ALL_BARBER_CHOICES.find((b) => b.id === input.barber_id) ?? ALL_BARBER_CHOICES[0];

  const canonical = resolveCanonicalServices(input.services.map((s) => s.id));
  if (canonical.services.length === 0 || canonical.totalPrice <= 0) {
    throw new Error('Выберите хотя бы одну услугу из прайс-листа.');
  }

  if (isSlotPastOrAfterClose(input.booking_date, input.booking_time, canonical.totalDuration)) {
    throw new Error('Это время уже недоступно. Выберите другой слот.');
  }

  const cleanPreferences = Array.from(new Set(input.preferences))
    .filter((p) => ALLOWED_PREFERENCES.has(p))
    .slice(0, 6);

  const bookingCode = generateBookingCode();
  const createdAt = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    const existing = readLocalBookings();
    const activeOnDate: BookedSlot[] = existing
      .filter(
        (b) =>
          b.booking_date === input.booking_date &&
          (b.status === 'new' || b.status === 'confirmed')
      )
      .map((b) => ({
        barber_id: b.barber_id,
        booking_time: b.booking_time,
        duration_minutes: b.duration_minutes,
      }));

    if (
      isSlotBooked(
        input.booking_time,
        barber.id,
        canonical.totalDuration,
        activeOnDate
      )
    ) {
      throw new Error('Это время уже занято. Выберите другой слот.');
    }

    const record: BookingRecord = {
      id: generateLocalUuid(),
      booking_code: bookingCode,
      client_name: cleanName,
      client_phone: cleanPhone,
      barber_id: barber.id,
      barber_name: barber.name,
      booking_date: input.booking_date,
      booking_time: input.booking_time,
      services: canonical.services,
      total_price: canonical.totalPrice,
      duration_minutes: canonical.totalDuration,
      preferences: cleanPreferences,
      comment: cleanComment,
      status: 'new',
      created_at: createdAt,
      updated_at: createdAt,
    };

    writeLocalBookings([record, ...existing]);
    recordBookingAttemptTimestamp();
    return { booking: record, storageMode: 'local' };
  }

  const id = generateLocalUuid();
  const payload = {
    id,
    booking_code: bookingCode,
    client_name: cleanName,
    client_phone: cleanPhone,
    barber_id: barber.id,
    barber_name: barber.name,
    booking_date: input.booking_date,
    booking_time: input.booking_time,
    services: canonical.services,
    total_price: canonical.totalPrice,
    duration_minutes: canonical.totalDuration,
    preferences: cleanPreferences,
    comment: cleanComment,
    status: 'new' as BookingStatus,
  };

  const { error } = await supabase.from('bookings').insert(payload);

  if (error) {
    if (error.code === '23505') {
      throw new Error('Этот слот только что заняли. Выберите другое время.');
    }
    if (error.code === 'P0001' && error.message) {
      throw new Error(error.message);
    }
    if (error.code === '23514' || error.code === '42501') {
      throw new Error('Проверьте корректность имени, телефона и выбранного времени.');
    }
    throw new Error('Не удалось отправить запись. Попробуйте снова или позвоните нам.');
  }

  recordBookingAttemptTimestamp();
  return {
    booking: {
      ...payload,
      created_at: createdAt,
      updated_at: createdAt,
    },
    storageMode: 'supabase',
  };
}

export interface AdminCreateBookingInput {
  mode: 'client' | 'block';
  client_name: string;
  client_phone: string;
  barber_id: string;
  booking_date: string;
  booking_time: string;
  service_ids: string[];
  block_duration?: number;
  comment: string;
}

/**
 * Создание ручной записи клиента или закрытие слота администратором (без клиентского rate-limit).
 * Сразу вставляет запись в статусе `confirmed`.
 */
export async function adminCreateBooking(
  input: AdminCreateBookingInput
): Promise<BookingRecord> {
  if (!isValidIsoDate(input.booking_date)) {
    throw new Error('Некорректная дата.');
  }
  if (!isAllowedTimeSlot(input.booking_time)) {
    throw new Error('Выберите время с 10:00 до 21:00.');
  }
  if (!isAllowedBarberId(input.barber_id)) {
    throw new Error('Некорректный мастер.');
  }

  const barber = ALL_BARBER_CHOICES.find((b) => b.id === input.barber_id);
  if (!barber) {
    throw new Error('Мастер не найден.');
  }

  const isBlock = input.mode === 'block';
  const cleanComment = sanitizeComment(input.comment);

  let cleanName = 'Бронь — зал';
  let cleanPhone = '+79966786682';
  let services: BookingRecord['services'];
  let totalPrice: number;
  let durationMinutes: number;

  if (isBlock) {
    const rawDur = Math.round(input.block_duration ?? 60);
    durationMinutes = Math.min(240, Math.max(30, rawDur));
    services = [
      {
        id: SLOT_BLOCK_SERVICE_ID,
        name: 'Слот закрыт',
        price: 0,
        duration: durationMinutes,
      },
    ];
    // Соответствует check-ограничению total_price between 100 and 100000 в БД;
    // в статистике выручки «План дня» записи с id === 'slot-block' не учитываются.
    totalPrice = 100;
    cleanName = input.client_name.trim()
      ? sanitizeClientName(input.client_name) || 'Бронь — зал'
      : 'Бронь — зал';
  } else {
    cleanName = sanitizeClientName(input.client_name);
    if (cleanName.length < 2) {
      throw new Error('Укажите имя клиента (минимум 2 символа).');
    }
    cleanPhone = normalizePhoneForDb(input.client_phone);
    if (!/^\+7[3489]\d{9}$/.test(cleanPhone)) {
      throw new Error('Введите корректный российский номер (+7...).');
    }
    const canonical = resolveCanonicalServices(input.service_ids);
    if (!canonical) {
      throw new Error('Выберите хотя бы одну услугу.');
    }
    services = canonical.services;
    totalPrice = canonical.totalPrice;
    durationMinutes = canonical.totalDuration;
  }

  const id = generateLocalUuid();
  const bookingCode = generateBookingCode();
  const createdAt = new Date().toISOString();

  const record: BookingRecord = {
    id,
    booking_code: bookingCode,
    client_name: cleanName,
    client_phone: cleanPhone,
    barber_id: barber.id,
    barber_name: barber.name,
    booking_date: input.booking_date,
    booking_time: input.booking_time,
    services,
    total_price: totalPrice,
    duration_minutes: durationMinutes,
    preferences: [],
    comment: cleanComment,
    status: 'confirmed',
    created_at: createdAt,
    updated_at: createdAt,
  };

  if (!isSupabaseConfigured || !supabase) {
    const existing = readLocalBookings();
    const activeOnDate: BookedSlot[] = existing
      .filter(
        (b) =>
          b.booking_date === input.booking_date &&
          (b.status === 'new' || b.status === 'confirmed')
      )
      .map((b) => ({
        barber_id: b.barber_id,
        booking_time: b.booking_time,
        duration_minutes: b.duration_minutes,
      }));

    if (isSlotBooked(input.booking_time, barber.id, durationMinutes, activeOnDate)) {
      throw new Error('Это время уже занято. Выберите другой слот или мастера.');
    }

    writeLocalBookings([record, ...existing]);
    return record;
  }

  const { error } = await supabase.from('bookings').insert({
    id: record.id,
    booking_code: record.booking_code,
    client_name: record.client_name,
    client_phone: record.client_phone,
    barber_id: record.barber_id,
    barber_name: record.barber_name,
    booking_date: record.booking_date,
    booking_time: record.booking_time,
    services: record.services,
    total_price: record.total_price,
    duration_minutes: record.duration_minutes,
    preferences: record.preferences,
    comment: record.comment,
    status: record.status,
  });

  if (error) {
    if (error.code === '23505') {
      throw new Error('Это время уже занято. Выберите другой слот или мастера.');
    }
    if (error.code === 'P0001' && error.message) {
      throw new Error(error.message);
    }
    throw new Error('Не удалось сохранить запись. Проверьте поля и права администратора.');
  }

  return record;
}

export async function fetchAllBookingsAdmin(): Promise<BookingRecord[]> {
  if (!isSupabaseConfigured || !supabase) {
    return readLocalBookings();
  }

  const { data, error } = await supabase
    .from('bookings')
    .select(
      'id, booking_code, client_name, client_phone, barber_id, barber_name, booking_date, booking_time, services, total_price, duration_minutes, preferences, comment, status, created_at, updated_at'
    )
    .order('booking_date', { ascending: true })
    .order('booking_time', { ascending: true })
    .limit(500);

  if (error) {
    throw new Error('Нет доступа к записям. Проверьте права администратора в Supabase.');
  }

  return (data ?? []) as BookingRecord[];
}

export async function updateBookingStatusAdmin(
  bookingId: string,
  status: BookingStatus
): Promise<void> {
  if (!['new', 'confirmed', 'completed', 'cancelled'].includes(status)) {
    throw new Error('Некорректный статус.');
  }

  if (!isSupabaseConfigured || !supabase) {
    const records = readLocalBookings().map((r) =>
      r.id === bookingId
        ? { ...r, status, updated_at: new Date().toISOString() }
        : r
    );
    writeLocalBookings(records);
    return;
  }

  const { error } = await supabase
    .from('bookings')
    .update({ status })
    .eq('id', bookingId);

  if (error) {
    throw new Error('Не удалось обновить статус записи.');
  }
}

export async function deleteBookingAdmin(bookingId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const records = readLocalBookings().filter((r) => r.id !== bookingId);
    writeLocalBookings(records);
    return;
  }

  const { error } = await supabase.from('bookings').delete().eq('id', bookingId);

  if (error) {
    throw new Error('Не удалось удалить запись.');
  }
}

export function subscribeBookingsRealtime(onChange: () => void): () => void {
  if (!isSupabaseConfigured || !supabase) {
    const handler = (e: StorageEvent) => {
      if (e.key === LOCAL_STORAGE_KEY) onChange();
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }

  const channel: RealtimeChannel = supabase
    .channel('berkut-bookings-admin-live')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'bookings' },
      () => {
        onChange();
      }
    )
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}
