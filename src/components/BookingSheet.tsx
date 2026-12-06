import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Check, Loader2, Plus, X } from 'lucide-react';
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

  useEffect(() => {
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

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
          <motion.div
            key="booking-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => {
              if (!submitting) onClose();
            }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          <motion.div
            key="booking-panel"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-xl border border-black/15 bg-white text-zinc-950 shadow-2xl dark:border-white/15 dark:bg-[#09090B] dark:text-white sm:rounded-xl"
          >
            {/* Шапка */}
            <div className="flex items-center justify-between gap-3 border-b border-black/10 px-4 py-3 dark:border-white/10 sm:px-5">
              <div className="flex items-center gap-2">
                {step !== 'barber' && step !== 'pass' && (
                  <button
                    type="button"
                    onClick={() =>
                      setStep(step === 'details' ? 'datetime' : 'barber')
                    }
                    aria-label="Назад"
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-black/15 text-zinc-700 hover:bg-black/5 dark:border-white/15 dark:text-zinc-200 dark:hover:bg-white/10"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                )}
                <div>
                  <h2 className="font-display text-lg font-bold uppercase tracking-[0.06em] leading-none">
                    {step === 'barber' && 'Услуги и мастер'}
                    {step === 'datetime' && 'Дата и время'}
                    {step === 'details' && 'Контакты'}
                    {step === 'pass' && 'Запись'}
                  </h2>
                  {step !== 'pass' && (
                    <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                      Шаг {stepIndex} из 3
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!submitting) onClose();
                }}
                aria-label="Закрыть"
                className="flex h-8 w-8 items-center justify-center rounded-md border border-black/15 text-zinc-600 hover:text-zinc-950 dark:border-white/15 dark:text-zinc-300 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Тонкий прогресс */}
            {step !== 'pass' && (
              <div className="grid grid-cols-3 bg-black/5 dark:bg-white/10">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={[
                      'h-0.5 transition-colors',
                      idx <= stepIndex
                        ? 'bg-zinc-950 dark:bg-white'
                        : 'bg-transparent',
                    ].join(' ')}
                  />
                ))}
              </div>
            )}

            {/* Содержимое */}
            <div
              ref={scrollBodyRef}
              className="subtle-scroll flex-1 overflow-y-auto px-4 py-4 sm:px-5"
            >
              {/* ШАГ 1 */}
              {step === 'barber' && (
                <div className="space-y-5">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-zinc-950 dark:text-white">
                        {selectedServices.length > 0
                          ? `Услуги (${selectedServices.length})`
                          : 'Выберите услуги'}
                      </span>
                      {selectedServices.length > 0 && (
                        <span className="font-mono text-zinc-600 dark:text-zinc-300">
                          {formatPrice(totalPrice)} / {totalDuration} мин
                        </span>
                      )}
                    </div>

                    {selectedServices.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {selectedServices.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => onToggleService(s.id)}
                            className="inline-flex items-center gap-1.5 rounded border border-zinc-950 bg-zinc-950 px-2.5 py-1 text-xs font-medium text-white dark:border-white dark:bg-white dark:text-zinc-950"
                          >
                            <span>{s.name}</span>
                            <X className="h-3 w-3 opacity-75" />
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setShowAllQuickServices((v) => !v)}
                          className="inline-flex items-center gap-1 rounded border border-dashed border-black/25 px-2.5 py-1 text-xs text-zinc-600 hover:text-zinc-950 dark:border-white/25 dark:text-zinc-300 dark:hover:text-white"
                        >
                          <Plus className="h-3 w-3" />
                          <span>{showAllQuickServices ? 'Скрыть' : 'Добавить'}</span>
                        </button>
                      </div>
                    )}

                    {(selectedServices.length === 0 || showAllQuickServices) && (
                      <div className="mt-2 divide-y divide-black/10 rounded-md border border-black/10 dark:divide-white/10 dark:border-white/10">
                        {quickServices.map((service) => {
                          const active = selectedServiceIds.includes(service.id);
                          return (
                            <button
                              key={service.id}
                              type="button"
                              onClick={() => onToggleService(service.id)}
                              className={[
                                'flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs transition-colors touch-manipulation',
                                active
                                  ? 'bg-zinc-950/5 dark:bg-white/10'
                                  : 'hover:bg-black/5 dark:hover:bg-white/5',
                              ].join(' ')}
                            >
                              <span className="truncate font-medium">
                                {service.name}
                              </span>
                              <div className="flex shrink-0 items-center gap-2.5">
                                <span className="font-mono text-zinc-600 dark:text-zinc-300">
                                  {formatPrice(service.price)}
                                </span>
                                <span
                                  className={[
                                    'flex h-5 w-5 items-center justify-center rounded border',
                                    active
                                      ? 'border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                                      : 'border-black/20 text-zinc-400 dark:border-white/20',
                                  ].join(' ')}
                                >
                                  {active ? (
                                    <Check className="h-3 w-3" strokeWidth={2.5} />
                                  ) : (
                                    <Plus className="h-3 w-3" />
                                  )}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => setShowAllQuickServices((v) => !v)}
                          className="w-full py-2 text-center text-[11px] font-medium text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                        >
                          {showAllQuickServices
                            ? 'Свернуть'
                            : `Показать все (${SERVICES.length})`}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Выбор мастера */}
                  <div>
                    <div className="text-xs font-semibold text-zinc-950 dark:text-white">
                      Мастер
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {ALL_BARBER_CHOICES.map((barber) => {
                        const isSelected = barberId === barber.id;
                        return (
                          <button
                            key={barber.id}
                            type="button"
                            onClick={() => setBarberId(barber.id)}
                            className={[
                              'flex items-center gap-2.5 rounded-md border p-2.5 text-left transition-colors touch-manipulation',
                              isSelected
                                ? 'border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                                : 'border-black/15 hover:border-black/40 dark:border-white/15 dark:hover:border-white/40',
                            ].join(' ')}
                          >
                            {barber.photoUrl ? (
                              <img
                                src={barber.photoUrl}
                                alt={barber.name}
                                className="h-9 w-9 shrink-0 rounded object-cover grayscale"
                              />
                            ) : (
                              <span
                                className={[
                                  'flex h-9 w-9 shrink-0 items-center justify-center rounded border font-display text-xs font-bold',
                                  isSelected
                                    ? 'border-white/30 bg-white/10 dark:border-black/20 dark:bg-black/10'
                                    : 'border-black/10 bg-zinc-100 text-zinc-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-200',
                                ].join(' ')}
                              >
                                {barber.initials}
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold">
                                {barber.name}
                              </div>
                              <div
                                className={[
                                  'truncate text-[11px]',
                                  isSelected
                                    ? 'text-white/75 dark:text-zinc-950/70'
                                    : 'text-zinc-500 dark:text-zinc-400',
                                ].join(' ')}
                              >
                                {barber.role}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ШАГ 2 */}
              {step === 'datetime' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-black/10 pb-2.5 text-xs text-zinc-600 dark:border-white/10 dark:text-zinc-400">
                    <span>
                      Мастер:{' '}
                      <strong className="font-semibold text-zinc-950 dark:text-white">
                        {selectedBarber.name}
                      </strong>
                    </span>
                    <span className="font-mono">
                      {formatDurationRu(totalDuration || 30)}
                    </span>
                  </div>

                  {/* Дата */}
                  <div>
                    <div className="text-xs font-semibold text-zinc-950 dark:text-white">
                      Дата
                    </div>
                    <div className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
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
                              'flex h-16 min-w-[64px] shrink-0 flex-col items-center justify-center rounded-md border px-2 transition-colors touch-manipulation',
                              active
                                ? 'border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                                : 'border-black/15 hover:border-black/40 dark:border-white/15 dark:hover:border-white/40',
                            ].join(' ')}
                          >
                            <span
                              className={[
                                'text-[10px] uppercase',
                                active
                                  ? 'opacity-80'
                                  : 'text-zinc-500 dark:text-zinc-400',
                              ].join(' ')}
                            >
                              {day.relativeLabel ?? day.weekdayShort}
                            </span>
                            <span className="font-mono text-base font-bold leading-tight">
                              {day.dayNum}
                            </span>
                            <span
                              className={[
                                'text-[10px]',
                                active
                                  ? 'opacity-80'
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

                  {/* Время */}
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-zinc-950 dark:text-white">
                        Время (МСК)
                      </span>
                      <button
                        type="button"
                        onClick={() => void loadSlots()}
                        disabled={loadingSlots}
                        className="text-[11px] text-zinc-500 underline underline-offset-2 hover:text-zinc-950 disabled:opacity-40 dark:text-zinc-400 dark:hover:text-white"
                      >
                        Обновить
                      </button>
                    </div>

                    {slotsError && (
                      <div className="mt-2 rounded-md border border-black/30 bg-zinc-100 px-3 py-2 text-xs text-zinc-900 dark:border-white/30 dark:bg-zinc-900 dark:text-zinc-100">
                        {slotsError}
                      </div>
                    )}

                    {loadingSlots ? (
                      <div className="mt-3 flex h-28 items-center justify-center gap-2 text-xs text-zinc-500">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Загрузка…</span>
                      </div>
                    ) : (
                      <div className="mt-2.5 space-y-3">
                        {(['morning', 'day', 'evening'] as const).map((period) => (
                          <div key={period}>
                            <div className="mb-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                              {TIME_PERIOD_LABELS[period]}
                            </div>
                            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5">
                              {groupedSlots[period].map((slot) => {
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
                                      'flex h-11 flex-col items-center justify-center rounded-md border font-mono text-xs font-semibold transition-colors touch-manipulation',
                                      isActive
                                        ? 'border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                                        : slot.booked
                                          ? 'cursor-not-allowed border-black/10 bg-zinc-100 text-zinc-400 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-600'
                                          : slot.pastOrClose
                                            ? 'cursor-not-allowed border-black/5 text-zinc-300 dark:border-white/5 dark:text-zinc-700'
                                            : 'border-black/15 text-zinc-900 hover:border-zinc-950 dark:border-white/15 dark:text-zinc-100 dark:hover:border-white',
                                    ].join(' ')}
                                  >
                                    <span
                                      className={
                                        slot.booked ? 'line-through leading-none' : 'leading-none'
                                      }
                                    >
                                      {slot.label}
                                    </span>
                                    {slot.booked && (
                                      <span className="mt-0.5 font-sans text-[8px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                                        Занято
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}

                        {freeSlotsCount === 0 && (
                          <div className="rounded-md border border-black/10 p-3 text-center text-xs text-zinc-500 dark:border-white/10 dark:text-zinc-400">
                            На эту дату нет свободного времени. Выберите другой день или мастера.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ШАГ 3 */}
              {step === 'details' && (
                <form
                  id="berkut-booking-form"
                  onSubmit={(e) => void handleSubmitBooking(e)}
                  noValidate
                  className="space-y-4"
                >
                  <div className="rounded-md border border-black/15 bg-zinc-50 p-3 text-xs dark:border-white/15 dark:bg-zinc-900/80">
                    <div className="flex items-center justify-between gap-2 font-semibold">
                      <span>
                        {formatIsoDateRu(selectedDate)},{' '}
                        <span className="font-mono">{selectedTime}</span>
                      </span>
                      <span className="font-mono">
                        {formatPrice(totalPrice)} / {totalDuration} мин
                      </span>
                    </div>
                    <div className="mt-1 text-zinc-600 dark:text-zinc-400">
                      {selectedBarber.name} —{' '}
                      {selectedServices.map((s) => s.name).join(', ')}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="client-name"
                      className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      Имя *
                    </label>
                    <input
                      id="client-name"
                      type="text"
                      autoComplete="given-name"
                      maxLength={60}
                      placeholder="Александр"
                      value={clientName}
                      onChange={(e) => {
                        setClientName(filterNameInput(e.target.value));
                        if (formErrors.name) {
                          setFormErrors((prev) => ({ ...prev, name: undefined }));
                        }
                      }}
                      className={[
                        'h-11 w-full rounded-md border bg-transparent px-3 text-sm outline-none transition-colors placeholder:text-zinc-400 dark:placeholder:text-zinc-600',
                        formErrors.name
                          ? 'border-zinc-950 ring-1 ring-zinc-950 dark:border-white dark:ring-white'
                          : 'border-black/20 focus:border-zinc-950 dark:border-white/20 dark:focus:border-white',
                      ].join(' ')}
                    />
                    {formErrors.name && (
                      <p className="mt-1 text-xs font-medium text-zinc-950 underline underline-offset-2 dark:text-white">
                        {formErrors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="client-phone"
                      className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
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
                        'h-11 w-full rounded-md border bg-transparent px-3 font-mono text-sm outline-none transition-colors placeholder:text-zinc-400 dark:placeholder:text-zinc-600',
                        formErrors.phone
                          ? 'border-zinc-950 ring-1 ring-zinc-950 dark:border-white dark:ring-white'
                          : 'border-black/20 focus:border-zinc-950 dark:border-white/20 dark:focus:border-white',
                      ].join(' ')}
                    />
                    {formErrors.phone && (
                      <p className="mt-1 text-xs font-medium text-zinc-950 underline underline-offset-2 dark:text-white">
                        {formErrors.phone}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="mb-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Пожелания
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PREFERENCE_OPTIONS.map((pref) => {
                        const active = selectedPrefs.includes(pref.label);
                        return (
                          <button
                            key={pref.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => togglePreference(pref.label)}
                            className={[
                              'h-9 rounded-md border px-3 text-xs font-medium transition-colors touch-manipulation',
                              active
                                ? 'border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                                : 'border-black/15 text-zinc-700 hover:border-black/40 dark:border-white/15 dark:text-zinc-300 dark:hover:border-white/40',
                            ].join(' ')}
                          >
                            {pref.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <label
                        htmlFor="client-comment"
                        className="font-medium text-zinc-700 dark:text-zinc-300"
                      >
                        Комментарий
                      </label>
                      <span className="font-mono text-[11px] text-zinc-400">
                        {comment.length}/200
                      </span>
                    </div>
                    <textarea
                      id="client-comment"
                      rows={2}
                      maxLength={200}
                      placeholder="Необязательно"
                      value={comment}
                      onChange={(e) => setComment(e.target.value.slice(0, 200))}
                      className="w-full resize-none rounded-md border border-black/20 bg-transparent px-3 py-2 text-sm outline-none placeholder:text-zinc-400 focus:border-zinc-950 dark:border-white/20 dark:placeholder:text-zinc-600 dark:focus:border-white"
                    />
                  </div>

                  {formErrors.submit && (
                    <div className="rounded-md border border-zinc-950 bg-zinc-100 p-2.5 text-xs font-medium text-zinc-950 dark:border-white dark:bg-zinc-900 dark:text-white">
                      {formErrors.submit}
                    </div>
                  )}
                </form>
              )}

              {/* ШАГ 4 */}
              {step === 'pass' && completedBooking && (
                <BookingPass
                  booking={completedBooking}
                  storageMode={storageMode}
                  onClose={onClose}
                />
              )}
            </div>

            {/* Нижняя кнопка */}
            {step !== 'pass' && (
              <div className="border-t border-black/10 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-white/10 sm:px-5">
                {step === 'barber' && (
                  <button
                    type="button"
                    disabled={selectedServices.length === 0}
                    onClick={() => setStep('datetime')}
                    className={[
                      'inline-flex h-11 w-full items-center justify-center rounded-md px-4 text-xs font-semibold transition-colors touch-manipulation',
                      selectedServices.length > 0
                        ? 'bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200'
                        : 'cursor-not-allowed bg-zinc-200 text-zinc-400 dark:bg-zinc-900 dark:text-zinc-600',
                    ].join(' ')}
                  >
                    {selectedServices.length > 0
                      ? `Выбрать время — ${formatPrice(totalPrice)}`
                      : 'Выберите хотя бы одну услугу'}
                  </button>
                )}

                {step === 'datetime' && (
                  <button
                    type="button"
                    disabled={!selectedTime}
                    onClick={() => setStep('details')}
                    className={[
                      'inline-flex h-11 w-full items-center justify-center rounded-md px-4 text-xs font-semibold transition-colors touch-manipulation',
                      selectedTime
                        ? 'bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200'
                        : 'cursor-not-allowed bg-zinc-200 text-zinc-400 dark:bg-zinc-900 dark:text-zinc-600',
                    ].join(' ')}
                  >
                    {selectedTime
                      ? `Далее — ${formatIsoDateRu(selectedDate)}, ${selectedTime}`
                      : 'Выберите время'}
                  </button>
                )}

                {step === 'details' && (
                  <button
                    type="submit"
                    form="berkut-booking-form"
                    disabled={submitting}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-zinc-950 px-4 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors touch-manipulation"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Сохранение…</span>
                      </>
                    ) : (
                      <span>Подтвердить запись — {formatPrice(totalPrice)}</span>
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
