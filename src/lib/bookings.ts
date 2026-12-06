import type { RealtimeChannel } from '@supabase/supabase-js';
import type {
  BookedSlot,
  BookingRecord,
  BookingStatus,
  CreateBookingInput,
} from '../types';
import { isSlotBooked } from './date';
import { isSupabaseConfigured, supabase } from './supabase';
import { generateBookingCode, generateLocalUuid } from './validation';

const LOCAL_STORAGE_KEY = 'berkut_local_bookings_v1';

function readLocalBookings(): BookingRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BookingRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalBookings(records: BookingRecord[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(records));
  } catch (err) {
    console.warn('[БЕРКУТ] Не удалось сохранить запись в localStorage:', err);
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
    console.error('[БЕРКУТ] Ошибка загрузки занятых слотов:', error.message);
    throw new Error('Не удалось проверить свободное время. Попробуйте обновить.');
  }

  return ((data ?? []) as BookedSlot[]).map((row) => ({
    barber_id: String(row.barber_id),
    booking_time: String(row.booking_time).slice(0, 5),
    duration_minutes: Number(row.duration_minutes) || 30,
  }));
}

/**
 * Создаёт новую запись в таблице `bookings`.
 * ВАЖНО: `.insert()` выполняется БЕЗ `.select()`, чтобы строгая политика RLS
 * (запрет SELECT для `anon`) гарантированно не блокировала создание записи.
 */
export async function createBooking(
  input: CreateBookingInput
): Promise<{ booking: BookingRecord; storageMode: 'supabase' | 'local' }> {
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
        input.barber_id,
        input.duration_minutes,
        activeOnDate
      )
    ) {
      throw new Error('Это время уже занято. Выберите другой слот.');
    }

    const record: BookingRecord = {
      id: generateLocalUuid(),
      booking_code: bookingCode,
      ...input,
      status: 'new',
      created_at: createdAt,
      updated_at: createdAt,
    };

    writeLocalBookings([record, ...existing]);
    return { booking: record, storageMode: 'local' };
  }

  const id = generateLocalUuid();
  const payload = {
    id,
    booking_code: bookingCode,
    client_name: input.client_name,
    client_phone: input.client_phone,
    barber_id: input.barber_id,
    barber_name: input.barber_name,
    booking_date: input.booking_date,
    booking_time: input.booking_time,
    services: input.services,
    total_price: input.total_price,
    duration_minutes: input.duration_minutes,
    preferences: input.preferences,
    comment: input.comment,
    status: 'new' as BookingStatus,
  };

  const { error } = await supabase.from('bookings').insert(payload);

  if (error) {
    if (error.code === '23505') {
      throw new Error('Этот слот только что заняли. Выберите другое время.');
    }
    if (error.code === '23514') {
      throw new Error('Проверьте корректность имени, телефона и выбранного времени.');
    }
    console.error('[БЕРКУТ] Ошибка сохранения записи:', error);
    throw new Error('Не удалось отправить запись. Попробуйте снова или позвоните нам.');
  }

  return {
    booking: {
      ...payload,
      created_at: createdAt,
      updated_at: createdAt,
    },
    storageMode: 'supabase',
  };
}

/**
 * Загружает все записи (ТОЛЬКО для авторизованного администратора через RLS `authenticated`,
 * либо из localStorage в локальном preview-режиме при отсутствии `.env`).
 */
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
    .order('booking_time', { ascending: true });

  if (error) {
    console.error('[БЕРКУТ] Ошибка загрузки списка записей:', error);
    throw new Error('Не удалось загрузить записи. Проверьте авторизацию и RLS.');
  }

  return (data ?? []) as BookingRecord[];
}

export async function updateBookingStatusAdmin(
  bookingId: string,
  status: BookingStatus
): Promise<void> {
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
    console.error('[БЕРКУТ] Ошибка смены статуса:', error);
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
    console.error('[БЕРКУТ] Ошибка удаления записи:', error);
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
