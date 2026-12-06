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

const MIN_DETAILS_FILL_MS = 1_800;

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
  // Скрытое honeypot-поле от автоматических спам-ботов
  const [websiteTrap, setWebsiteTrap] = useState('');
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
  const detailsEnteredAtRef = useRef<number>(0);
  const prevStepIndexRef = useRef<number>(1);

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
    setWebsiteTrap('');
    setFormErrors({});
    setCompletedBooking(null);
    setShowAllQuickServices(false);
    detailsEnteredAtRef.current = 0;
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
    if (step === 'details') {
      detailsEnteredAtRef.current = Date.now();
    }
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

    // Анти-бот проверка 1: скрытое поле-ловушка (honeypot)
    if (websiteTrap.trim().length > 0) {
      setFormErrors({
        submit: 'Не удалось подтвердить отправку. Обновите страницу и попробуйте снова.',
      });
      return;
    }

    // Анти-бот проверка 2: защита от мгновенной автоматической отправки (< 1.8 с)
    if (
      detailsEnteredAtRef.current > 0 &&
      Date.now() - detailsEnteredAtRef.current < MIN_DETAILS_FILL_MS
    ) {
      setFormErrors({
        submit: 'Проверьте имя и номер телефона, затем нажмите «Подтвердить запись» ещё раз.',
      });
      return;
    }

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

  const stepDirection = stepIndex >= prevStepIndexRef.current ? 1 : -1;

  useEffect(() => {
    prevStepIndexRef.current = stepIndex;
  }, [stepIndex]);

  const stepSlideVariants = {
    enter: (dir: number) => ({ opacity: 0, x: dir * 22 }),
    center: { opacity: 1, x: 0 },
    exit: (dir: number) => ({ opacity: 0, x: dir * -18 }),
  };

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
            className="absolute inset-0 bg-black/75"
          />

          <motion.div
            key="booking-panel"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border-t border-r border-black/15 bg-gradient-to-bl from-white via-zinc-50 to-zinc-100 text-[#0A0A0A] dark:border-white/15 dark:from-[#161616] dark:via-[#0D0D0D] dark:to-[#060606] dark:text-white sm:rounded-3xl"
          >
            {/* Шапка */}
            <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
              <div className="flex items-center gap-2.5">
                {step !== 'barber' && step !== 'pass' && (
                  <button
                    type="button"
                    onClick={() =>
                      setStep(step === 'details' ? 'datetime' : 'barber')
                    }
                    aria-label="Назад"
                    className="btn-ghost-fade flex h-9 w-9 items-center justify-center rounded-2xl"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                )}
                <div>
                  <h2 className="text-base font-semibold tracking-tight leading-tight">
                    {step === 'barber' && 'Услуги и мастер'}
                    {step === 'datetime' && 'Дата и время'}
                    {step === 'details' && 'Контакты'}
                    {step === 'pass' && 'Запись'}
                  </h2>
                  {step !== 'pass' && (
                    <p className="text-[11px] text-black/55 dark:text-white/55">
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
                className="btn-ghost-fade flex h-9 w-9 items-center justify-center rounded-2xl"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Тонкий прогресс */}
            {step !== 'pass' && (
              <div className="grid grid-cols-3 gap-1.5 px-5 pb-2">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/10"
                  >
                    <motion.div
                      initial={false}
                      animate={{ scaleX: idx <= stepIndex ? 1 : 0 }}
                      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full w-full origin-left bg-gradient-to-l from-black to-black/35 dark:from-white dark:to-white/35"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Содержимое с направленным слайдом шагов */}
            <div
              ref={scrollBodyRef}
              className="subtle-scroll flex-1 overflow-x-hidden overflow-y-auto px-5 py-3"
            >
              <AnimatePresence mode="wait" initial={false} custom={stepDirection}>
                <motion.div
                  key={step}
                  custom={stepDirection}
                  variants={stepSlideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
              {/* ШАГ 1 */}
              {step === 'barber' && (
                <div className="space-y-5">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#0A0A0A] dark:text-white">
                        {selectedServices.length > 0
                          ? `Услуги (${selectedServices.length})`
                          : 'Выберите услуги'}
                      </span>
                      {selectedServices.length > 0 && (
                        <span className="font-mono font-semibold text-[#0A0A0A] dark:text-white">
                          {formatPrice(totalPrice)} · {totalDuration} мин
                        </span>
                      )}
                    </div>

                    {selectedServices.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {selectedServices.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => onToggleService(s.id)}
                            className="btn-primary-fade inline-flex items-center gap-1.5 rounded-2xl px-3 py-1.5 text-xs font-medium"
                          >
                            <span>{s.name}</span>
                            <X className="h-3 w-3 opacity-80" />
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setShowAllQuickServices((v) => !v)}
                          className="btn-ghost-fade inline-flex items-center gap-1 rounded-2xl px-3 py-1.5 text-xs"
                        >
                          <Plus className="h-3 w-3" />
                          <span>{showAllQuickServices ? 'Скрыть' : 'Добавить'}</span>
                        </button>
                      </div>
                    )}

                    {(selectedServices.length === 0 || showAllQuickServices) && (
                      <div className="mt-2.5 space-y-1.5">
                        {quickServices.map((service) => {
                          const active = selectedServiceIds.includes(service.id);
                          return (
                            <button
                              key={service.id}
                              type="button"
                              onClick={() => onToggleService(service.id)}
                              className={[
                                'flex w-full items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left text-xs transition-all touch-manipulation',
                                active ? 'surface-fade-selected' : 'surface-fade-soft',
                              ].join(' ')}
                            >
                              <span className="truncate font-medium">
                                {service.name}
                              </span>
                              <div className="flex shrink-0 items-center gap-2.5">
                                <span className="font-mono text-black/75 dark:text-white/75">
                                  {formatPrice(service.price)}
                                </span>
                                <span
                                  className={[
                                    'flex h-6 w-6 items-center justify-center rounded-xl',
                                    active
                                      ? 'btn-primary-fade'
                                      : 'surface-fade-soft text-black/50 dark:text-white/50',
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
                          className="w-full py-2 text-center text-[11px] font-medium text-black/55 hover:text-black dark:text-white/55 dark:hover:text-white"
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
                    <div className="text-xs font-medium text-[#0A0A0A] dark:text-white">
                      Мастер
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      {ALL_BARBER_CHOICES.map((barber) => {
                        const isSelected = barberId === barber.id;
                        return (
                          <button
                            key={barber.id}
                            type="button"
                            onClick={() => setBarberId(barber.id)}
                            className={[
                              'flex items-center gap-2.5 rounded-2xl p-3 text-left transition-all touch-manipulation',
                              isSelected ? 'surface-fade-selected' : 'surface-fade-soft',
                            ].join(' ')}
                          >
                            {barber.photoUrl ? (
                              <img
                                src={barber.photoUrl}
                                alt={barber.name}
                                className="h-9 w-9 shrink-0 rounded-xl object-cover grayscale"
                              />
                            ) : (
                              <span
                                className={[
                                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-semibold',
                                  isSelected
                                    ? 'bg-gradient-to-bl from-black via-black/80 to-black/50 text-white dark:from-white dark:via-white/80 dark:to-white/50 dark:text-[#060606]'
                                    : 'bg-gradient-to-bl from-black/[0.08] to-transparent border-t border-r border-black/15 text-black dark:from-white/[0.12] dark:border-white/15 dark:text-white',
                                ].join(' ')}
                              >
                                {barber.initials}
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold">
                                {barber.name}
                              </div>
                              <div className="truncate text-[11px] text-black/55 dark:text-white/55">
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
                  <div className="surface-fade-soft flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs text-black/70 dark:text-white/70">
                    <span>
                      Мастер:{' '}
                      <strong className="font-semibold text-[#0A0A0A] dark:text-white">
                        {selectedBarber.name}
                      </strong>
                    </span>
                    <span className="font-mono">
                      {formatDurationRu(totalDuration || 30)}
                    </span>
                  </div>

                  {/* Дата */}
                  <div>
                    <div className="text-xs font-medium text-[#0A0A0A] dark:text-white">
                      Дата
                    </div>
                    <div className="no-scrollbar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0">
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
                              'flex h-16 min-w-[66px] shrink-0 flex-col items-center justify-center rounded-2xl px-2 transition-all touch-manipulation',
                              active ? 'btn-primary-fade' : 'surface-fade-soft',
                            ].join(' ')}
                          >
                            <span className="text-[10px] uppercase opacity-75">
                              {day.relativeLabel ?? day.weekdayShort}
                            </span>
                            <span className="font-mono text-base font-semibold leading-tight">
                              {day.dayNum}
                            </span>
                            <span className="text-[10px] opacity-75">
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
                      <span className="font-medium text-[#0A0A0A] dark:text-white">
                        Время (МСК)
                      </span>
                      <button
                        type="button"
                        onClick={() => void loadSlots()}
                        disabled={loadingSlots}
                        className="text-[11px] text-black/65 underline underline-offset-2 hover:text-black disabled:opacity-40 dark:text-white/65 dark:hover:text-white"
                      >
                        Обновить
                      </button>
                    </div>

                    {slotsError && (
                      <div className="surface-fade-selected mt-2 rounded-2xl px-3.5 py-2.5 text-xs">
                        {slotsError}
                      </div>
                    )}

                    {loadingSlots ? (
                      <div className="mt-3 flex h-28 items-center justify-center gap-2 text-xs text-black/55 dark:text-white/55">
                        <Loader2 className="h-4 w-4 animate-spin text-black dark:text-white" />
                        <span>Загрузка…</span>
                      </div>
                    ) : (
                      <div className="mt-2.5 space-y-3">
                        {(['morning', 'day', 'evening'] as const).map((period) => (
                          <div key={period}>
                            <div className="mb-1.5 text-[11px] text-black/50 dark:text-white/50">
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
                                      'flex h-11 flex-col items-center justify-center rounded-2xl font-mono text-xs font-medium transition-all touch-manipulation',
                                      isActive
                                        ? 'btn-primary-fade font-semibold'
                                        : slot.booked
                                          ? 'cursor-not-allowed bg-black/[0.04] text-black/30 dark:bg-white/[0.04] dark:text-white/30'
                                          : slot.pastOrClose
                                            ? 'cursor-not-allowed text-black/25 dark:text-white/20'
                                            : 'surface-fade-soft hover:from-black/15 dark:hover:from-white/15',
                                    ].join(' ')}
                                  >
                                    <span
                                      className={
                                        slot.booked
                                          ? 'line-through leading-none'
                                          : 'leading-none'
                                      }
                                    >
                                      {slot.label}
                                    </span>
                                    {slot.booked && (
                                      <span className="mt-0.5 font-sans text-[8px] uppercase tracking-wider opacity-70">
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
                          <div className="surface-fade-soft rounded-2xl p-3 text-center text-xs text-black/60 dark:text-white/60">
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
                  {/* Honeypot-ловушка для ботов (невидима для пользователей и скринридеров) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
                  >
                    <label htmlFor="booking-website">Website</label>
                    <input
                      id="booking-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={websiteTrap}
                      onChange={(e) => setWebsiteTrap(e.target.value)}
                    />
                  </div>

                  <div className="surface-fade-selected rounded-2xl p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2 font-semibold">
                      <span>
                        {formatIsoDateRu(selectedDate)},{' '}
                        <span className="font-mono">{selectedTime}</span>
                      </span>
                      <span className="font-mono text-[#0A0A0A] dark:text-white">
                        {formatPrice(totalPrice)} · {totalDuration} мин
                      </span>
                    </div>
                    <div className="mt-1 text-black/65 dark:text-white/65">
                      {selectedBarber.name} —{' '}
                      {selectedServices.map((s) => s.name).join(', ')}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="client-name"
                      className="mb-1.5 block text-xs font-medium text-black/75 dark:text-white/75"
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
                        'surface-fade h-11 w-full rounded-2xl px-4 text-sm outline-none transition-colors placeholder:text-black/35 dark:placeholder:text-white/35',
                        formErrors.name
                          ? 'border-black ring-1 ring-black/60 dark:border-white dark:ring-white/60'
                          : 'focus:border-black/50 dark:focus:border-white/50',
                      ].join(' ')}
                    />
                    {formErrors.name && (
                      <p className="mt-1 text-xs font-medium text-black dark:text-white">
                        {formErrors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="client-phone"
                      className="mb-1.5 block text-xs font-medium text-black/75 dark:text-white/75"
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
                        'surface-fade h-11 w-full rounded-2xl px-4 font-mono text-sm outline-none transition-colors placeholder:text-black/35 dark:placeholder:text-white/35',
                        formErrors.phone
                          ? 'border-black ring-1 ring-black/60 dark:border-white dark:ring-white/60'
                          : 'focus:border-black/50 dark:focus:border-white/50',
                      ].join(' ')}
                    />
                    {formErrors.phone && (
                      <p className="mt-1 text-xs font-medium text-black dark:text-white">
                        {formErrors.phone}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="mb-1.5 text-xs font-medium text-black/75 dark:text-white/75">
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
                              'h-9 rounded-2xl px-3.5 text-xs font-medium transition-all touch-manipulation',
                              active ? 'btn-primary-fade' : 'surface-fade-soft',
                            ].join(' ')}
                          >
                            {pref.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <label
                        htmlFor="client-comment"
                        className="font-medium text-black/75 dark:text-white/75"
                      >
                        Комментарий
                      </label>
                      <span className="font-mono text-[11px] text-black/40 dark:text-white/40">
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
                      className="surface-fade w-full resize-none rounded-2xl px-4 py-2.5 text-sm outline-none placeholder:text-black/35 focus:border-black/50 dark:placeholder:text-white/35 dark:focus:border-white/50"
                    />
                  </div>

                  {formErrors.submit && (
                    <div
                      role="alert"
                      className="surface-fade-selected rounded-2xl p-3 text-xs font-medium"
                    >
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
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Нижняя кнопка */}
            {step !== 'pass' && (
              <div className="px-5 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
                {step === 'barber' && (
                  <button
                    type="button"
                    disabled={selectedServices.length === 0}
                    onClick={() => setStep('datetime')}
                    className={[
                      'inline-flex h-12 w-full items-center justify-center rounded-2xl px-4 text-xs font-semibold transition-all touch-manipulation',
                      selectedServices.length > 0
                        ? 'btn-primary-fade'
                        : 'surface-fade-soft cursor-not-allowed opacity-45',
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
                      'inline-flex h-12 w-full items-center justify-center rounded-2xl px-4 text-xs font-semibold transition-all touch-manipulation',
                      selectedTime
                        ? 'btn-primary-fade'
                        : 'surface-fade-soft cursor-not-allowed opacity-45',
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
                    className="btn-primary-fade inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl px-4 text-xs font-semibold disabled:opacity-60 touch-manipulation"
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
