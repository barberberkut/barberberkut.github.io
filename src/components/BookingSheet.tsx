import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  Check,
  Clock,
  Coffee,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Scissors,
  Sparkles,
  User,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ALL_BARBER_CHOICES,
  PREFERENCE_OPTIONS,
  SERVICES,
  TIME_PERIOD_LABELS,
  TIME_SLOTS,
  formatPrice,
} from '../data/barbershop';
import { createBooking, fetchBookedSlots } from '../lib/bookings';
import {
  formatDurationRu,
  formatIsoDateRu,
  getNextSevenDays,
  isSlotBooked,
  isSlotPastOrAfterClose,
} from '../lib/date';
import {
  filterNameInput,
  formatRuPhoneMask,
  normalizePhoneForDb,
  sanitizeClientName,
  sanitizeComment,
  validateClientName,
  validateRuPhone,
} from '../lib/validation';
import type { BookedSlot, BookingRecord, ServiceItem } from '../types';
import { BookingPass } from './BookingPass';

type SheetStep = 'barber' | 'datetime' | 'details' | 'pass';

interface BookingSheetProps {
  isOpen: boolean;
  onClose: () => void;
  selectedServiceIds: string[];
  onToggleService: (serviceId: string) => void;
  initialBarberId: string;
  onBookingCompleted: (booking: BookingRecord) => void;
}

const PREF_ICONS: Record<string, typeof Coffee> = {
  coffee: Coffee,
  silence: VolumeX,
  consultation: MessageSquare,
};

export function BookingSheet({
  isOpen,
  onClose,
  selectedServiceIds,
  onToggleService,
  initialBarberId,
  onBookingCompleted,
}: BookingSheetProps) {
  const days = useMemo(() => getNextSevenDays(), [isOpen]);

  const [step, setStep] = useState<SheetStep>('barber');
  const [barberId, setBarberId] = useState<string>(initialBarberId || 'any');
  const [selectedDate, setSelectedDate] = useState<string>(() => days[0]?.iso ?? '');
  const [selectedTime, setSelectedTime] = useState<string>('');

  const [bookedSlots, setBookedSlots] = useState<BookedSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);

  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [selectedPrefs, setSelectedPrefs] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [formErrors, setFormErrors] = useState<{
    name?: string;
    phone?: string;
    submit?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);

  const [showAllQuickServices, setShowAllQuickServices] = useState(false);
  const [completedBooking, setCompletedBooking] = useState<BookingRecord | null>(null);
  const [storageMode, setStorageMode] = useState<'supabase' | 'local'>('supabase');

  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  const selectedServices: ServiceItem[] = useMemo(() => {
    const idSet = new Set(selectedServiceIds);
    return SERVICES.filter((s) => idSet.has(s.id));
  }, [selectedServiceIds]);

  const totalPrice = useMemo(
    () => selectedServices.reduce((acc, s) => acc + s.price, 0),
    [selectedServices]
  );

  const totalDuration = useMemo(
    () => selectedServices.reduce((acc, s) => acc + s.duration, 0),
    [selectedServices]
  );

  const selectedBarber = useMemo(
    () => ALL_BARBER_CHOICES.find((b) => b.id === barberId) ?? ALL_BARBER_CHOICES[0],
    [barberId]
  );

  // Сброс/инициализация при открытии шторки
  useEffect(() => {
    if (!isOpen) return;
    setBarberId(initialBarberId || 'any');
    setStep('barber');
    setSelectedDate((prev) =>
      days.some((d) => d.iso === prev) ? prev : days[0]?.iso ?? ''
    );
    setSelectedTime('');
    setFormErrors({});
    setCompletedBooking(null);
    setShowAllQuickServices(false);
  }, [isOpen, initialBarberId, days]);

  // Блокируем скролл фона и слушаем Escape
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, submitting]);

  // Прокрутка тела шторки вверх при смене шага
  useEffect(() => {
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  // Загрузка занятых слотов при переходе на шаг даты/времени или смене мастера/даты
  const loadSlots = useCallback(async () => {
    if (!selectedDate) return;
    setLoadingSlots(true);
    setSlotsError(null);
    try {
      const data = await fetchBookedSlots(selectedDate, barberId);
      setBookedSlots(data);
    } catch (err) {
      setSlotsError(
        err instanceof Error
          ? err.message
          : 'Не удалось загрузить свободные слоты.'
      );
      setBookedSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, [selectedDate, barberId]);

  useEffect(() => {
    if (isOpen && step === 'datetime') {
      void loadSlots();
    }
  }, [isOpen, step, loadSlots]);

  // Если ранее выбранное время оказалось занято/недоступно — сбрасываем его
  useEffect(() => {
    if (!selectedTime) return;
    const dur = totalDuration || 30;
    const unavailableReason = isSlotPastOrAfterClose(selectedDate, selectedTime, dur);
    const booked = isSlotBooked(selectedTime, barberId, dur, bookedSlots);
    if (unavailableReason || booked) {
      setSelectedTime('');
    }
  }, [bookedSlots, selectedDate, selectedTime, barberId, totalDuration]);

  const groupedSlots = useMemo(() => {
    const dur = totalDuration || 30;
    const groups: Record<
      'morning' | 'day' | 'evening',
      {
        label: string;
        booked: boolean;
        pastOrClose: 'past' | 'after_close' | null;
      }[]
    > = {
      morning: [],
      day: [],
      evening: [],
    };

    for (const slot of TIME_SLOTS) {
      const pastOrClose = isSlotPastOrAfterClose(selectedDate, slot.label, dur);
      const booked = isSlotBooked(slot.label, barberId, dur, bookedSlots);
      groups[slot.period].push({
        label: slot.label,
        booked,
        pastOrClose,
      });
    }
    return groups;
  }, [selectedDate, barberId, totalDuration, bookedSlots]);

  const freeSlotsCount = useMemo(() => {
    return (['morning', 'day', 'evening'] as const).reduce(
      (sum, period) =>
        sum +
        groupedSlots[period].filter((s) => !s.booked && !s.pastOrClose).length,
      0
    );
  }, [groupedSlots]);

  const togglePreference = (label: string) => {
    setSelectedPrefs((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const handlePhoneChange = (value: string) => {
    // Даём полностью очистить поле backspace'ом
    const digits = value.replace(/\D/g, '');
    if (digits.length === 0 || (value === '+' && digits.length === 0)) {
      setClientPhone('');
    } else if (digits === '7' && clientPhone.length > value.length) {
      setClientPhone('');
    } else {
      setClientPhone(formatRuPhoneMask(value));
    }
    if (formErrors.phone) {
      setFormErrors((prev) => ({ ...prev, phone: undefined }));
    }
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const nameErr = validateClientName(clientName);
    const phoneErr = validateRuPhone(clientPhone);

    if (nameErr || phoneErr) {
      setFormErrors({
        name: nameErr ?? undefined,
        phone: phoneErr ?? undefined,
      });
      return;
    }

    if (selectedServices.length === 0 || !selectedDate || !selectedTime) {
      setFormErrors({ submit: 'Выберите услуги, дату и время визита.' });
      return;
    }

    setSubmitting(true);
    setFormErrors({});

    try {
      const cleanName = sanitizeClientName(clientName);
      const cleanPhone = normalizePhoneForDb(clientPhone);
      const cleanComment = sanitizeComment(comment);

      const { booking, storageMode: mode } = await createBooking({
        client_name: cleanName,
        client_phone: cleanPhone,
        barber_id: selectedBarber.id,
        barber_name: selectedBarber.name,
        booking_date: selectedDate,
        booking_time: selectedTime,
        services: selectedServices.map((s) => ({
          id: s.id,
          name: s.name,
          price: s.price,
          duration: s.duration,
        })),
        total_price: totalPrice,
        duration_minutes: totalDuration,
        preferences: selectedPrefs,
        comment: cleanComment,
      });

      setCompletedBooking(booking);
      setStorageMode(mode);
      setStep('pass');
      onBookingCompleted(booking);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Не удалось сохранить запись. Попробуйте снова.';
      setFormErrors({ submit: message });
      // Если слот успели занять — обновим доступность
      if (message.toLowerCase().includes('занят')) {
        void loadSlots();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const stepIndex =
    step === 'barber' ? 1 : step === 'datetime' ? 2 : step === 'details' ? 3 : 4;

  const quickServices = showAllQuickServices ? SERVICES : SERVICES.slice(0, 6);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Онлайн-запись в барбершоп БЕРКУТ"
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
        >
          {/* Затемнённый фон */}
          <motion.div
            key="booking-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            onClick={() => {
              if (!submitting) onClose();
            }}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
          />

          {/* Bottom Sheet / Modal */}
          <motion.div
            key="booking-panel"
            initial={{ y: '100%', opacity: 0.92 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.9 }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
            className={[
              'relative z-10 flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] border sm:rounded-[28px]',
              'backdrop-blur-xl transition-colors duration-500',
              'bg-[#F7F5EF]/95 border-stone-300/90 text-[#18181B] shadow-2xl',
              'dark:bg-[#0E0E12]/95 dark:border-white/15 dark:text-[#FAFAFA] dark:shadow-black/80',
            ].join(' ')}
          >
            {/* Ручка свайпа для мобильного вида */}
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
              <div className="h-1.5 w-11 rounded-full bg-stone-400/50 dark:bg-white/20" />
            </div>

            {/* Шапка шторки */}
            <div className="flex items-center justify-between gap-3 border-b border-stone-200/90 px-4 py-3 sm:px-6 sm:py-4 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                {step !== 'barber' && step !== 'pass' && (
                  <button
                    type="button"
                    onClick={() =>
                      setStep(step === 'details' ? 'datetime' : 'barber')
                    }
                    aria-label="Назад"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-300/80 bg-white/80 text-zinc-700 hover:text-black dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-200"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                )}
                <div>
                  <h2 className="font-display text-xl font-bold uppercase tracking-[0.06em]">
                    {step === 'barber' && 'Выбор мастера'}
                    {step === 'datetime' && 'Дата и время'}
                    {step === 'details' && 'Ваши контакты'}
                    {step === 'pass' && 'Ваш пропуск'}
                  </h2>
                  {step !== 'pass' && (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Шаг {stepIndex} из 3 · БЕРКУТ, Люблинская 102А
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!submitting) onClose();
                }}
                aria-label="Закрыть окно записи"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-300/80 bg-white/80 text-zinc-600 hover:text-zinc-950 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-300 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Прогресс-бар (3 шага) */}
            {step !== 'pass' && (
              <div className="grid grid-cols-3 gap-1.5 px-4 pt-3 sm:px-6">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={[
                      'h-1.5 rounded-full transition-colors duration-300',
                      idx <= stepIndex
                        ? 'bg-[#A66E28] dark:bg-[#C88A3B]'
                        : 'bg-stone-300/70 dark:bg-white/10',
                    ].join(' ')}
                  />
                ))}
              </div>
            )}

            {/* Прокручиваемое содержимое */}
            <div
              ref={scrollBodyRef}
              className="subtle-scroll flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5"
            >
              {/* ШАГ 1: МАСТЕР (+ быстрый выбор услуг, если ничего не отмечено) */}
              {step === 'barber' && (
                <div className="space-y-6">
                  {/* Выбранные услуги / быстрый выбор */}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        {selectedServices.length > 0
                          ? `Выбранные услуги (${selectedServices.length})`
                          : 'Выберите минимум одну услугу'}
                      </span>
                      {selectedServices.length > 0 && (
                        <span className="font-mono text-xs font-bold text-[#A66E28] dark:text-[#C88A3B]">
                          {formatPrice(totalPrice)} · {totalDuration} мин
                        </span>
                      )}
                    </div>

                    {selectedServices.length > 0 ? (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {selectedServices.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => onToggleService(s.id)}
                            title="Убрать услугу"
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#A66E28]/45 bg-[#A66E28]/10 px-3 py-1.5 text-xs font-semibold text-[#7D511B] dark:border-[#C88A3B]/45 dark:bg-[#C88A3B]/15 dark:text-[#E8B876]"
                          >
                            <span>{s.name}</span>
                            <span className="font-mono opacity-80">
                              {formatPrice(s.price)}
                            </span>
                            <X className="h-3.5 w-3.5 opacity-70" />
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setShowAllQuickServices((v) => !v)}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-dashed border-stone-400/70 px-3 py-1.5 text-xs font-semibold text-zinc-600 hover:border-[#A66E28] hover:text-[#A66E28] dark:border-white/20 dark:text-zinc-300 dark:hover:border-[#C88A3B] dark:hover:text-[#C88A3B]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{showAllQuickServices ? 'Скрыть' : 'Добавить'}</span>
                        </button>
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                        Отметьте нужную услугу прямо здесь, чтобы перейти к выбору времени:
                      </p>
                    )}

                    {(selectedServices.length === 0 || showAllQuickServices) && (
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {quickServices.map((service) => {
                          const active = selectedServiceIds.includes(service.id);
                          return (
                            <button
                              key={service.id}
                              type="button"
                              onClick={() => onToggleService(service.id)}
                              className={[
                                'flex min-h-[54px] items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition-colors touch-manipulation',
                                active
                                  ? 'border-[#A66E28] bg-[#A66E28]/15 dark:border-[#C88A3B] dark:bg-[#C88A3B]/15'
                                  : 'border-stone-200/90 bg-white/80 hover:border-[#A66E28]/50 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-[#C88A3B]/50',
                              ].join(' ')}
                            >
                              <div className="min-w-0">
                                <div className="truncate font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                                  {service.name}
                                </div>
                                <div className="mt-0.5 font-mono text-[11px] text-[#A66E28] dark:text-[#C88A3B]">
                                  {formatPrice(service.price)} · {service.duration} мин
                                </div>
                              </div>
                              <span
                                className={[
                                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
                                  active
                                    ? 'bg-[#A66E28] text-white dark:bg-[#C88A3B] dark:text-zinc-950'
                                    : 'bg-stone-200/70 text-zinc-600 dark:bg-white/10 dark:text-zinc-300',
                                ].join(' ')}
                              >
                                {active ? (
                                  <Check className="h-4 w-4" />
                                ) : (
                                  <Plus className="h-4 w-4" />
                                )}
                              </span>
                            </button>
                          );
                        })}
                        {selectedServices.length === 0 && (
                          <button
                            type="button"
                            onClick={() => setShowAllQuickServices((v) => !v)}
                            className="sm:col-span-2 min-h-[40px] rounded-xl border border-dashed border-stone-300 text-xs font-semibold text-zinc-600 hover:text-[#A66E28] dark:border-white/15 dark:text-zinc-400 dark:hover:text-[#C88A3B]"
                          >
                            {showAllQuickServices
                              ? 'Свернуть список услуг'
                              : `Показать все услуги (${SERVICES.length})`}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Горизонтальный свайп карточек барберов */}
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      Кто вас пострижёт?
                    </div>

                    <div className="no-scrollbar -mx-4 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
                      {ALL_BARBER_CHOICES.map((barber) => {
                        const isSelected = barberId === barber.id;
                        return (
                          <button
                            key={barber.id}
                            type="button"
                            onClick={() => setBarberId(barber.id)}
                            className={[
                              'snap-start relative flex w-[156px] shrink-0 flex-col items-center rounded-2xl border p-3.5 text-center transition-all touch-manipulation active:scale-[0.98]',
                              isSelected
                                ? 'border-[#A66E28] bg-[#A66E28]/[0.12] ring-1 ring-[#A66E28]/40 dark:border-[#C88A3B] dark:bg-[#C88A3B]/[0.15] dark:ring-[#C88A3B]/40'
                                : 'border-stone-200/90 bg-white/80 hover:border-[#A66E28]/50 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-[#C88A3B]/45',
                            ].join(' ')}
                          >
                            {isSelected && (
                              <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#A66E28] text-white dark:bg-[#C88A3B] dark:text-zinc-950">
                                <Check className="h-3 w-3" strokeWidth={3} />
                              </span>
                            )}

                            {/* Монограмма / плейсхолдер «Фото мастера» */}
                            {barber.photoUrl ? (
                              <img
                                src={barber.photoUrl}
                                alt={barber.name}
                                className="h-16 w-16 rounded-2xl object-cover ring-1 ring-white/15"
                              />
                            ) : (
                              <div
                                className={[
                                  'flex h-16 w-16 items-center justify-center rounded-2xl border font-display text-xl font-bold tracking-wider',
                                  barber.isAny
                                    ? 'border-[#A66E28]/40 bg-[#A66E28]/15 text-[#A66E28] dark:border-[#C88A3B]/45 dark:bg-[#C88A3B]/20 dark:text-[#C88A3B]'
                                    : 'border-dashed border-stone-300 bg-stone-100 text-[#A66E28] dark:border-white/20 dark:bg-white/[0.05] dark:text-[#C88A3B]',
                                ].join(' ')}
                              >
                                {barber.isAny ? (
                                  <Scissors className="h-6 w-6" />
                                ) : (
                                  barber.initials
                                )}
                              </div>
                            )}

                            {!barber.isAny && !barber.photoUrl && (
                              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-stone-200/80 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-zinc-600 dark:bg-white/10 dark:text-zinc-400">
                                <Camera className="h-2.5 w-2.5" />
                                Фото мастера
                              </span>
                            )}

                            {barber.isAny && (
                              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#A66E28]/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#A66E28] dark:bg-[#C88A3B]/20 dark:text-[#E4B068]">
                                Быстрее
                              </span>
                            )}

                            <div className="mt-2 text-sm font-bold text-[#18181B] dark:text-[#FAFAFA]">
                              {barber.name}
                            </div>
                            <div className="mt-0.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                              {barber.role}
                            </div>
                            <div className="mt-1 line-clamp-2 text-[10px] leading-tight text-zinc-500 dark:text-zinc-400">
                              {barber.focus}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ШАГ 2: ДАТА (7 ДНЕЙ) И ВРЕМЯ */}
              {step === 'datetime' && (
                <div className="space-y-5">
                  {/* Краткая сводка мастера и длительности */}
                  <div className="flex items-center justify-between gap-2 rounded-2xl border border-stone-200/90 bg-white/75 px-3.5 py-2.5 text-xs dark:border-white/10 dark:bg-white/[0.04]">
                    <div className="flex items-center gap-2 font-semibold">
                      <Scissors className="h-4 w-4 text-[#A66E28] dark:text-[#C88A3B]" />
                      <span>Мастер: {selectedBarber.name}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-zinc-600 dark:text-zinc-300">
                      <Clock className="h-3.5 w-3.5 text-[#A66E28] dark:text-[#C88A3B]" />
                      <span>{formatDurationRu(totalDuration || 30)}</span>
                    </div>
                  </div>

                  {/* Ближайшие 7 дней */}
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>Дата (ближайшие 7 дней)</span>
                    </div>

                    <div className="no-scrollbar -mx-4 mt-2.5 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
                      {days.map((day) => {
                        const active = selectedDate === day.iso;
                        return (
                          <button
                            key={day.iso}
                            type="button"
                            onClick={() => {
                              setSelectedDate(day.iso);
                              setSelectedTime('');
                            }}
                            className={[
                              'snap-start flex min-h-[76px] min-w-[74px] shrink-0 flex-col items-center justify-center rounded-2xl border px-2.5 py-2 transition-all touch-manipulation active:scale-95',
                              active
                                ? 'border-[#A66E28] bg-[#A66E28] text-white shadow-bronze-light dark:border-[#C88A3B] dark:bg-[#C88A3B] dark:text-zinc-950 dark:shadow-bronze'
                                : 'border-stone-200/90 bg-white/80 text-[#18181B] hover:border-[#A66E28]/50 dark:border-white/10 dark:bg-white/[0.04] dark:text-[#FAFAFA] dark:hover:border-[#C88A3B]/45',
                            ].join(' ')}
                          >
                            <span
                              className={[
                                'text-[10px] font-semibold uppercase tracking-wide',
                                active
                                  ? 'text-white/90 dark:text-zinc-950/80'
                                  : 'text-zinc-500 dark:text-zinc-400',
                              ].join(' ')}
                            >
                              {day.relativeLabel ?? day.weekdayShort}
                            </span>
                            <span className="mt-0.5 font-mono text-xl font-extrabold leading-none">
                              {day.dayNum}
                            </span>
                            <span
                              className={[
                                'mt-1 text-[10px] font-medium',
                                active
                                  ? 'text-white/90 dark:text-zinc-950/80'
                                  : 'text-zinc-500 dark:text-zinc-400',
                              ].join(' ')}
                            >
                              {day.monthShort}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Слоты времени */}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        Свободное время (МСК)
                      </span>
                      <button
                        type="button"
                        onClick={() => void loadSlots()}
                        disabled={loadingSlots}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#A66E28] hover:bg-[#A66E28]/10 disabled:opacity-50 dark:text-[#C88A3B] dark:hover:bg-[#C88A3B]/10"
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${loadingSlots ? 'animate-spin' : ''}`}
                        />
                        <span>Обновить</span>
                      </button>
                    </div>

                    {slotsError && (
                      <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{slotsError}</span>
                      </div>
                    )}

                    {loadingSlots ? (
                      <div className="mt-4 flex min-h-[140px] flex-col items-center justify-center gap-2 rounded-2xl border border-stone-200/80 bg-white/60 text-xs text-zinc-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-zinc-400">
                        <Loader2 className="h-5 w-5 animate-spin text-[#A66E28] dark:text-[#C88A3B]" />
                        <span>Проверяем свободные окна…</span>
                      </div>
                    ) : (
                      <div className="mt-3 space-y-4">
                        {(['morning', 'day', 'evening'] as const).map((period) => {
                          const slots = groupedSlots[period];
                          return (
                            <div key={period}>
                              <div className="mb-2 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                                {TIME_PERIOD_LABELS[period]}
                              </div>
                              <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                                {slots.map((slot) => {
                                  const isDisabled =
                                    slot.booked || slot.pastOrClose !== null;
                                  const isActive = selectedTime === slot.label;

                                  return (
                                    <button
                                      key={slot.label}
                                      type="button"
                                      disabled={isDisabled}
                                      onClick={() => setSelectedTime(slot.label)}
                                      className={[
                                        'flex min-h-[48px] flex-col items-center justify-center rounded-xl border px-1 py-1.5 font-mono text-sm font-bold transition-all touch-manipulation',
                                        isActive
                                          ? 'border-[#A66E28] bg-[#A66E28] text-white shadow-bronze-light dark:border-[#C88A3B] dark:bg-[#C88A3B] dark:text-zinc-950 dark:shadow-bronze'
                                          : slot.booked
                                            ? 'cursor-not-allowed border-rose-500/25 bg-rose-500/[0.06] text-zinc-400 dark:border-rose-400/20 dark:bg-rose-500/[0.08] dark:text-zinc-500'
                                            : slot.pastOrClose
                                              ? 'cursor-not-allowed border-stone-200/60 bg-stone-200/40 text-zinc-400 opacity-55 dark:border-white/5 dark:bg-white/[0.02] dark:text-zinc-600'
                                              : 'border-stone-200/90 bg-white/85 text-[#18181B] hover:border-[#A66E28] active:scale-95 dark:border-white/10 dark:bg-white/[0.05] dark:text-[#FAFAFA] dark:hover:border-[#C88A3B]',
                                      ].join(' ')}
                                    >
                                      <span
                                        className={[
                                          'leading-none',
                                          slot.booked ? 'line-through' : '',
                                        ].join(' ')}
                                      >
                                        {slot.label}
                                      </span>
                                      {slot.booked && (
                                        <span className="mt-1 font-sans text-[9px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                                          Занято
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}

                        {freeSlotsCount === 0 && (
                          <div className="rounded-xl border border-stone-300/80 bg-white/70 p-3.5 text-center text-xs text-zinc-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300">
                            На выбранную дату свободных окон не осталось. Попробуйте выбрать завтрашний день или другого мастера.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ШАГ 3: КОНТАКТЫ И ПОЖЕЛАНИЯ */}
              {step === 'details' && (
                <form
                  id="berkut-booking-form"
                  onSubmit={(e) => void handleSubmitBooking(e)}
                  noValidate
                  className="space-y-4"
                >
                  {/* Карточка-резюме */}
                  <div className="rounded-2xl border border-[#A66E28]/35 bg-[#A66E28]/[0.07] p-3.5 text-xs dark:border-[#C88A3B]/35 dark:bg-[#C88A3B]/[0.09]">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                      <span>
                        {formatIsoDateRu(selectedDate)} в{' '}
                        <span className="font-mono text-[#A66E28] dark:text-[#C88A3B]">
                          {selectedTime}
                        </span>
                      </span>
                      <span className="font-mono font-bold text-[#A66E28] dark:text-[#C88A3B]">
                        {formatPrice(totalPrice)} · {totalDuration} мин
                      </span>
                    </div>
                    <div className="mt-1 text-zinc-600 dark:text-zinc-300">
                      Мастер: <strong className="font-semibold">{selectedBarber.name}</strong> ·{' '}
                      {selectedServices.map((s) => s.name).join(', ')}
                    </div>
                  </div>

                  {/* Имя */}
                  <div>
                    <label
                      htmlFor="client-name"
                      className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300"
                    >
                      <User className="h-3.5 w-3.5 text-[#A66E28] dark:text-[#C88A3B]" />
                      <span>Ваше имя *</span>
                    </label>
                    <input
                      id="client-name"
                      type="text"
                      autoComplete="given-name"
                      maxLength={60}
                      placeholder="Например, Александр"
                      value={clientName}
                      onChange={(e) => {
                        setClientName(filterNameInput(e.target.value));
                        if (formErrors.name) {
                          setFormErrors((prev) => ({ ...prev, name: undefined }));
                        }
                      }}
                      className={[
                        'h-[52px] w-full rounded-xl border px-4 text-base outline-none transition-colors',
                        'bg-white text-[#18181B] placeholder:text-zinc-400',
                        'dark:bg-zinc-950/90 dark:text-[#FAFAFA] dark:placeholder:text-zinc-500',
                        formErrors.name
                          ? 'border-rose-500 focus:border-rose-500'
                          : 'border-stone-300 focus:border-[#A66E28] dark:border-white/15 dark:focus:border-[#C88A3B]',
                      ].join(' ')}
                    />
                    {formErrors.name && (
                      <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                        {formErrors.name}
                      </p>
                    )}
                  </div>

                  {/* Телефон с маской +7 */}
                  <div>
                    <label
                      htmlFor="client-phone"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300"
                    >
                      Телефон *
                    </label>
                    <input
                      id="client-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="+7 (999) 123-45-67"
                      value={clientPhone}
                      onFocus={() => {
                        if (!clientPhone) setClientPhone('+7 ');
                      }}
                      onBlur={() => {
                        if (clientPhone.trim() === '+7') setClientPhone('');
                      }}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      className={[
                        'h-[52px] w-full rounded-xl border px-4 font-mono text-base outline-none transition-colors',
                        'bg-white text-[#18181B] placeholder:text-zinc-400',
                        'dark:bg-zinc-950/90 dark:text-[#FAFAFA] dark:placeholder:text-zinc-500',
                        formErrors.phone
                          ? 'border-rose-500 focus:border-rose-500'
                          : 'border-stone-300 focus:border-[#A66E28] dark:border-white/15 dark:focus:border-[#C88A3B]',
                      ].join(' ')}
                    />
                    {formErrors.phone ? (
                      <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                        {formErrors.phone}
                      </p>
                    ) : (
                      <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                        Только для связи по вашей записи. Без спама и рассылок.
                      </p>
                    )}
                  </div>

                  {/* Теги пожеланий */}
                  <div>
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                      <Sparkles className="h-3.5 w-3.5 text-[#A66E28] dark:text-[#C88A3B]" />
                      <span>Пожелания к визиту</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {PREFERENCE_OPTIONS.map((pref) => {
                        const active = selectedPrefs.includes(pref.label);
                        const Icon = PREF_ICONS[pref.id] ?? Sparkles;
                        return (
                          <button
                            key={pref.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => togglePreference(pref.label)}
                            className={[
                              'inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all touch-manipulation active:scale-95',
                              active
                                ? 'border-[#A66E28] bg-[#A66E28] text-white dark:border-[#C88A3B] dark:bg-[#C88A3B] dark:text-zinc-950'
                                : 'border-stone-300/90 bg-white/80 text-zinc-700 hover:border-[#A66E28]/60 dark:border-white/15 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:border-[#C88A3B]/60',
                            ].join(' ')}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            <span>{pref.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Необязательный комментарий */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <label
                        htmlFor="client-comment"
                        className="font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300"
                      >
                        Комментарий (необязательно)
                      </label>
                      <span className="font-mono text-[11px] text-zinc-400">
                        {comment.length}/200
                      </span>
                    </div>
                    <textarea
                      id="client-comment"
                      rows={2}
                      maxLength={200}
                      placeholder="Например: фейд пониже, оставить длину сверху"
                      value={comment}
                      onChange={(e) => setComment(e.target.value.slice(0, 200))}
                      className="w-full resize-none rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-[#18181B] placeholder:text-zinc-400 outline-none focus:border-[#A66E28] dark:border-white/15 dark:bg-zinc-950/90 dark:text-[#FAFAFA] dark:placeholder:text-zinc-500 dark:focus:border-[#C88A3B]"
                    />
                  </div>

                  {formErrors.submit && (
                    <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs font-medium text-rose-700 dark:text-rose-300">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{formErrors.submit}</span>
                    </div>
                  )}
                </form>
              )}

              {/* ШАГ 4: ЦИФРОВОЙ ПРОПУСК */}
              {step === 'pass' && completedBooking && (
                <BookingPass
                  booking={completedBooking}
                  storageMode={storageMode}
                  onClose={onClose}
                />
              )}
            </div>

            {/* Нижняя закреплённая кнопка продолжения (для шагов 1–3) */}
            {step !== 'pass' && (
              <div className="border-t border-stone-200/90 bg-[#F7F5EF]/95 px-4 py-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-4 dark:border-white/10 dark:bg-[#0E0E12]/95">
                {step === 'barber' && (
                  <button
                    type="button"
                    disabled={selectedServices.length === 0}
                    onClick={() => setStep('datetime')}
                    className={[
                      'inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold transition-all touch-manipulation active:scale-[0.98]',
                      selectedServices.length > 0
                        ? 'bg-[#A66E28] text-white hover:bg-[#8E5D20] shadow-bronze-light dark:bg-[#C88A3B] dark:text-zinc-950 dark:hover:bg-[#D89D4E] dark:shadow-bronze'
                        : 'cursor-not-allowed bg-stone-300 text-zinc-500 dark:bg-white/10 dark:text-zinc-500',
                    ].join(' ')}
                  >
                    <span>
                      {selectedServices.length > 0
                        ? `Выбрать дату и время · ${formatPrice(totalPrice)}`
                        : 'Выберите услугу для продолжения'}
                    </span>
                    {selectedServices.length > 0 && (
                      <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                    )}
                  </button>
                )}

                {step === 'datetime' && (
                  <button
                    type="button"
                    disabled={!selectedTime}
                    onClick={() => setStep('details')}
                    className={[
                      'inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold transition-all touch-manipulation active:scale-[0.98]',
                      selectedTime
                        ? 'bg-[#A66E28] text-white hover:bg-[#8E5D20] shadow-bronze-light dark:bg-[#C88A3B] dark:text-zinc-950 dark:hover:bg-[#D89D4E] dark:shadow-bronze'
                        : 'cursor-not-allowed bg-stone-300 text-zinc-500 dark:bg-white/10 dark:text-zinc-500',
                    ].join(' ')}
                  >
                    <span>
                      {selectedTime
                        ? `Далее · ${formatIsoDateRu(selectedDate)}, ${selectedTime}`
                        : 'Выберите свободное время'}
                    </span>
                    {selectedTime && (
                      <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                    )}
                  </button>
                )}

                {step === 'details' && (
                  <button
                    type="submit"
                    form="berkut-booking-form"
                    disabled={submitting}
                    className={[
                      'inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold transition-all touch-manipulation active:scale-[0.98]',
                      'bg-[#A66E28] text-white hover:bg-[#8E5D20] shadow-bronze-light disabled:opacity-65',
                      'dark:bg-[#C88A3B] dark:text-zinc-950 dark:hover:bg-[#D89D4E] dark:shadow-bronze',
                    ].join(' ')}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Оформляем запись…</span>
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4" strokeWidth={2.8} />
                        <span>Подтвердить запись · {formatPrice(totalPrice)}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
