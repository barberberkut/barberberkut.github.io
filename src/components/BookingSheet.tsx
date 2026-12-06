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
import { CornerTicks } from './ui/CornerTicks';

type SheetStep = 'barber' | 'datetime' | 'details' | 'pass';

const MIN_DETAILS_FILL_MS = 1_800;

const STEP_SLIDE_VARIANTS = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 20 }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: dir * -16 }),
};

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
          {/* Плотная непрозрачная подложка без стекла и размытия */}
          <motion.div
            key="booking-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => {
              if (!submitting) onClose();
            }}
            className="absolute inset-0 bg-[#E6E1D7] dark:bg-[#0A0A0B]"
          />

          <motion.div
            key="booking-panel"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex max-h-[93dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border-t border-x border-[#E4E0D8] bg-[#FFFFFF] text-[#18181B] shadow-[0_-12px_40px_rgba(24,24,27,0.12)] dark:border-[#222226] dark:bg-[#141416] dark:text-[#F4F4F5] dark:shadow-[0_-16px_48px_rgba(0,0,0,0.8)] sm:max-h-[88dvh] sm:rounded-2xl sm:border sm:shadow-[0_24px_60px_rgba(24,24,27,0.16)]"
          >
            <CornerTicks />

            {/* Хэндл шторки на мобильном */}
            <div className="flex justify-center pt-2 sm:hidden" aria-hidden="true">
              <span className="h-1 w-9 rounded-full bg-[#D8D3C8] dark:bg-[#323238]" />
            </div>

            {/* Шапка */}
            <div className="flex items-center justify-between gap-3 border-b border-[#E4E0D8] px-4 pt-3 pb-3 dark:border-[#222226] sm:px-5 sm:pt-4">
              <div className="flex items-center gap-2.5">
                {step !== 'barber' && step !== 'pass' && (
                  <button
                    type="button"
                    onClick={() =>
                      setStep(step === 'details' ? 'datetime' : 'barber')
                    }
                    aria-label="Назад"
                    className="btn-secondary flex h-9 w-9 items-center justify-center rounded-xl touch-manipulation"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                )}
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-40">
                    {step === 'barber' && '01 / 03 · ВЫБОР'}
                    {step === 'datetime' && '02 / 03 · РАСПИСАНИЕ'}
                    {step === 'details' && '03 / 03 · ДАННЫЕ'}
                    {step === 'pass' && '04 / ТАЛОН'}
                  </p>
                  <h2 className="mt-0.5 text-base font-semibold leading-tight tracking-tight">
                    {step === 'barber' && 'Услуги и мастер'}
                    {step === 'datetime' && 'Дата и время'}
                    {step === 'details' && 'Контакты'}
                    {step === 'pass' && 'Запись'}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!submitting) onClose();
                }}
                aria-label="Закрыть"
                className="btn-secondary flex h-9 w-9 items-center justify-center rounded-xl touch-manipulation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Плотный прогресс по шагам */}
            {step !== 'pass' && (
              <div className="grid grid-cols-3 gap-1.5 bg-[#FAF8F4] px-4 py-2 border-b border-[#E4E0D8] dark:bg-[#101012] dark:border-[#222226] sm:px-5">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-1 overflow-hidden rounded-full bg-[#E4E0D8] dark:bg-[#222226]"
                  >
                    <motion.div
                      initial={false}
                      animate={{ scaleX: idx <= stepIndex ? 1 : 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full w-full origin-left bg-[#B5792E] dark:bg-[#C88A3B]"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Содержимое с направленным слайдом шагов */}
            <div
              ref={scrollBodyRef}
              className="subtle-scroll flex-1 overflow-x-hidden overflow-y-auto px-4 py-4 sm:px-5"
            >
              <AnimatePresence mode="wait" initial={false} custom={stepDirection}>
                <motion.div
                  key={step}
                  custom={stepDirection}
                  variants={STEP_SLIDE_VARIANTS}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                >
                  {/* ШАГ 1 */}
                  {step === 'barber' && (
                    <div className="space-y-5">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="flex items-center gap-2 font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                            <span className="font-mono text-[10px] font-normal uppercase tracking-[0.2em] opacity-40">
                              01.1
                            </span>
                            <span>
                              {selectedServices.length > 0
                                ? `Услуги (${selectedServices.length})`
                                : 'Выберите услуги'}
                            </span>
                          </span>
                          {selectedServices.length > 0 && (
                            <span className="font-mono font-semibold tabular-nums text-[#966120] dark:text-[#C88A3B]">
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
                                className="surface-selected inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium active:scale-[0.98] touch-manipulation"
                              >
                                <span>{s.name}</span>
                                <X className="h-3 w-3 text-[#78716C] dark:text-[#C88A3B]" />
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => setShowAllQuickServices((v) => !v)}
                              className="btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs touch-manipulation"
                            >
                              <Plus className="h-3 w-3" />
                              <span>{showAllQuickServices ? 'Скрыть' : 'Добавить'}</span>
                            </button>
                          </div>
                        )}

                        {(selectedServices.length === 0 || showAllQuickServices) && (
                          <div className="mt-2.5 overflow-hidden rounded-xl border border-[#E4E0D8] divide-y divide-[#E4E0D8] dark:border-[#222226] dark:divide-[#222226]">
                            {quickServices.map((service) => {
                              const active = selectedServiceIds.includes(service.id);
                              return (
                                <button
                                  key={service.id}
                                  type="button"
                                  onClick={() => onToggleService(service.id)}
                                  className={[
                                    'flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs transition-colors active:scale-[0.99] touch-manipulation',
                                    active
                                      ? 'bg-[#F8F2E7] shadow-[inset_3px_0_0_#B5792E] dark:bg-[#1E1A14] dark:shadow-[inset_3px_0_0_#C88A3B]'
                                      : 'bg-[#FAF8F4] hover:bg-[#F4F1EA] dark:bg-[#0E0E10] dark:hover:bg-[#18181C]',
                                  ].join(' ')}
                                >
                                  <div className="flex min-w-0 items-center gap-2.5">
                                    <span
                                      className={[
                                        'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                                        active
                                          ? 'border-[#B5792E] bg-[#B5792E] text-[#FFFFFF] dark:border-[#C88A3B] dark:bg-[#C88A3B] dark:text-[#0A0A0B]'
                                          : 'border-[#CFC9BC] bg-[#FFFFFF] text-transparent dark:border-[#323238] dark:bg-[#141416]',
                                      ].join(' ')}
                                    >
                                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                                    </span>
                                    <span className="truncate font-medium text-[#18181B] dark:text-[#F4F4F5]">
                                      {service.name}
                                    </span>
                                  </div>
                                  <span className="shrink-0 font-mono font-semibold tabular-nums text-[#57534E] dark:text-[#A1A1AA]">
                                    {formatPrice(service.price)}
                                  </span>
                                </button>
                              );
                            })}
                            <button
                              type="button"
                              onClick={() => setShowAllQuickServices((v) => !v)}
                              className="w-full bg-[#F4F1EA] py-2 text-center text-[11px] font-medium text-[#57534E] hover:text-[#18181B] dark:bg-[#1B1B1F] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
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
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                          <span className="font-mono text-[10px] font-normal uppercase tracking-[0.2em] opacity-40">
                            01.2
                          </span>
                          <span>Мастер</span>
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
                                  'flex items-center gap-2.5 rounded-xl p-2.5 text-left transition-colors active:scale-[0.98] touch-manipulation',
                                  isSelected ? 'surface-selected' : 'surface-inset hover:border-[#C8C1B4] dark:hover:border-[#3A3A42]',
                                ].join(' ')}
                              >
                                {barber.photoUrl ? (
                                  <img
                                    src={barber.photoUrl}
                                    alt={barber.name}
                                    className="h-9 w-9 shrink-0 rounded-lg object-cover grayscale"
                                  />
                                ) : (
                                  <span
                                    className={[
                                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-semibold',
                                      isSelected
                                        ? 'bg-[#B5792E] text-[#FFFFFF] dark:bg-[#C88A3B] dark:text-[#0A0A0B]'
                                        : 'border border-[#DCD7CC] bg-[#FFFFFF] text-[#18181B] dark:border-[#2C2C32] dark:bg-[#141416] dark:text-[#F4F4F5]',
                                    ].join(' ')}
                                  >
                                    {barber.initials}
                                  </span>
                                )}
                                <div className="min-w-0">
                                  <div className="truncate text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                                    {barber.name}
                                  </div>
                                  <div className="truncate text-[11px] text-[#78716C] dark:text-[#8A8A94]">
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
                      <div className="surface-inset flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs text-[#57534E] dark:text-[#A1A1AA]">
                        <span>
                          Мастер:{' '}
                          <strong className="font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                            {selectedBarber.name}
                          </strong>
                        </span>
                        <span className="font-mono tabular-nums text-[#18181B] dark:text-[#F4F4F5]">
                          {formatDurationRu(totalDuration || 30)}
                        </span>
                      </div>

                      {/* Дата */}
                      <div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                          <span className="font-mono text-[10px] font-normal uppercase tracking-[0.2em] opacity-40">
                            02.1
                          </span>
                          <span>Дата</span>
                        </div>
                        <div className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-7 sm:overflow-visible sm:px-0">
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
                                  'flex h-16 min-w-[60px] shrink-0 flex-col items-center justify-center rounded-xl px-1.5 transition-colors active:scale-[0.98] touch-manipulation sm:min-w-0',
                                  active
                                    ? 'btn-primary'
                                    : 'surface-inset hover:border-[#C8C1B4] dark:hover:border-[#3A3A42]',
                                ].join(' ')}
                              >
                                <span
                                  className={[
                                    'text-[10px] uppercase',
                                    active
                                      ? 'text-[#D4D4D8] dark:text-[#2A2013]'
                                      : 'text-[#78716C] dark:text-[#8A8A94]',
                                  ].join(' ')}
                                >
                                  {day.relativeLabel ?? day.weekdayShort}
                                </span>
                                <span className="font-mono text-base font-semibold leading-tight tabular-nums">
                                  {day.dayNum}
                                </span>
                                <span
                                  className={[
                                    'text-[10px]',
                                    active
                                      ? 'text-[#D4D4D8] dark:text-[#2A2013]'
                                      : 'text-[#78716C] dark:text-[#8A8A94]',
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
                          <span className="flex items-center gap-2 font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                            <span className="font-mono text-[10px] font-normal uppercase tracking-[0.2em] opacity-40">
                              02.2
                            </span>
                            <span>Время (МСК)</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => void loadSlots()}
                            disabled={loadingSlots}
                            className="text-[11px] font-medium text-[#57534E] underline underline-offset-2 hover:text-[#18181B] disabled:text-[#A8A29E] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] dark:disabled:text-[#52525B]"
                          >
                            Обновить
                          </button>
                        </div>

                        {slotsError && (
                          <div className="surface-selected mt-2 rounded-xl px-3.5 py-2.5 text-xs">
                            {slotsError}
                          </div>
                        )}

                        {loadingSlots ? (
                          <div className="mt-3 flex h-28 items-center justify-center gap-2 text-xs text-[#78716C] dark:text-[#8A8A94]">
                            <Loader2 className="h-4 w-4 animate-spin text-[#B5792E] dark:text-[#C88A3B]" />
                            <span>Загрузка…</span>
                          </div>
                        ) : (
                          <div className="mt-2.5 space-y-3">
                            {(['morning', 'day', 'evening'] as const).map((period) => (
                              <div key={period}>
                                <div className="mb-1.5 text-[11px] font-medium text-[#78716C] dark:text-[#76767F]">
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
                                          'flex h-10 flex-col items-center justify-center rounded-xl font-mono text-xs font-medium tabular-nums transition-colors touch-manipulation',
                                          isActive
                                            ? 'btn-primary font-semibold'
                                            : slot.booked
                                              ? 'cursor-not-allowed border border-[#EAE5DB] bg-[#F4F1EA] text-[#A8A29E] dark:border-[#1E1E22] dark:bg-[#0E0E10] dark:text-[#4B4B53]'
                                              : slot.pastOrClose
                                                ? 'cursor-not-allowed border border-[#F0ECE3] bg-[#FAF8F4] text-[#C4BEB3] dark:border-[#19191D] dark:bg-[#0E0E10] dark:text-[#3A3A42]'
                                                : 'surface-inset hover:border-[#B5792E] active:scale-[0.98] dark:hover:border-[#C88A3B]',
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
                                          <span className="mt-0.5 font-sans text-[8px] uppercase tracking-wider">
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
                              <div className="surface-inset rounded-xl p-3 text-center text-xs text-[#57534E] dark:text-[#A1A1AA]">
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
                      {/* Honeypot-ловушка для ботов */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden"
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

                      <div className="surface-selected rounded-xl p-3 text-xs">
                        <div className="flex items-center justify-between gap-2 font-semibold">
                          <span>
                            {formatIsoDateRu(selectedDate)},{' '}
                            <span className="font-mono">{selectedTime}</span>
                          </span>
                          <span className="font-mono tabular-nums text-[#966120] dark:text-[#C88A3B]">
                            {formatPrice(totalPrice)} · {totalDuration} мин
                          </span>
                        </div>
                        <div className="mt-1 text-[#57534E] dark:text-[#A1A1AA]">
                          {selectedBarber.name} —{' '}
                          {selectedServices.map((s) => s.name).join(', ')}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="client-name"
                          className="mb-1.5 block text-xs font-medium text-[#18181B] dark:text-[#E4E4E7]"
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
                            'input-solid h-11 w-full rounded-xl px-3.5 text-sm outline-none transition-colors',
                            formErrors.name
                              ? 'border-[#B5792E] ring-1 ring-[#B5792E] dark:border-[#C88A3B] dark:ring-[#C88A3B]'
                              : '',
                          ].join(' ')}
                        />
                        {formErrors.name && (
                          <p className="mt-1 text-xs font-medium text-[#966120] dark:text-[#C88A3B]">
                            {formErrors.name}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="client-phone"
                          className="mb-1.5 block text-xs font-medium text-[#18181B] dark:text-[#E4E4E7]"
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
                            'input-solid h-11 w-full rounded-xl px-3.5 font-mono text-sm outline-none transition-colors',
                            formErrors.phone
                              ? 'border-[#B5792E] ring-1 ring-[#B5792E] dark:border-[#C88A3B] dark:ring-[#C88A3B]'
                              : '',
                          ].join(' ')}
                        />
                        {formErrors.phone && (
                          <p className="mt-1 text-xs font-medium text-[#966120] dark:text-[#C88A3B]">
                            {formErrors.phone}
                          </p>
                        )}
                      </div>

                      <div>
                        <div className="mb-1.5 text-xs font-medium text-[#18181B] dark:text-[#E4E4E7]">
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
                                  'h-9 rounded-xl px-3 text-xs font-medium transition-colors active:scale-[0.98] touch-manipulation',
                                  active ? 'btn-primary' : 'surface-inset hover:border-[#C8C1B4] dark:hover:border-[#3A3A42]',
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
                            className="font-medium text-[#18181B] dark:text-[#E4E4E7]"
                          >
                            Комментарий
                          </label>
                          <span className="font-mono text-[11px] tabular-nums text-[#78716C] dark:text-[#76767F]">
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
                          className="input-solid w-full resize-none rounded-xl px-3.5 py-2.5 text-sm outline-none transition-colors"
                        />
                      </div>

                      {formErrors.submit && (
                        <div
                          role="alert"
                          className="surface-selected rounded-xl p-3 text-xs font-medium"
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

            {/* Нижняя плотная кнопка */}
            {step !== 'pass' && (
              <div className="border-t border-[#E4E0D8] bg-[#FAF8F4] px-4 pt-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] dark:border-[#222226] dark:bg-[#101012] sm:px-5">
                {step === 'barber' && (
                  <button
                    type="button"
                    disabled={selectedServices.length === 0}
                    onClick={() => setStep('datetime')}
                    className={[
                      'inline-flex h-11 w-full items-center justify-center rounded-xl px-4 text-xs font-semibold touch-manipulation',
                      selectedServices.length > 0
                        ? 'btn-primary'
                        : 'cursor-not-allowed border border-[#DDD8CE] bg-[#EAE5DB] text-[#8C857B] dark:border-[#24242A] dark:bg-[#1A1A1E] dark:text-[#5C5C66]',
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
                      'inline-flex h-11 w-full items-center justify-center rounded-xl px-4 text-xs font-semibold touch-manipulation',
                      selectedTime
                        ? 'btn-primary'
                        : 'cursor-not-allowed border border-[#DDD8CE] bg-[#EAE5DB] text-[#8C857B] dark:border-[#24242A] dark:bg-[#1A1A1E] dark:text-[#5C5C66]',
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
                    className="btn-primary inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs touch-manipulation disabled:cursor-not-allowed"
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
