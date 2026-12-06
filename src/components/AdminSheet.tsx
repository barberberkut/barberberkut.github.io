import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Session } from '@supabase/supabase-js';
import { Eye, EyeOff, Loader2, X } from 'lucide-react';
import { BOOKING_STATUS_META, formatPrice } from '../data/barbershop';
import {
  deleteBookingAdmin,
  fetchAllBookingsAdmin,
  subscribeBookingsRealtime,
  updateBookingStatusAdmin,
} from '../lib/bookings';
import { formatDurationRu, formatIsoDateRu, getMoscowNow } from '../lib/date';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { displayPhone } from '../lib/validation';
import type { BookingRecord, BookingStatus } from '../types';

type AdminFilter = 'today' | 'upcoming' | 'all';

interface AdminSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

const LOCKOUT_STORAGE_KEY = 'berkut_admin_lockout_v1';
const LOCKOUT_STEPS_SECONDS = [5, 10, 20, 30];

interface LockoutState {
  attempts: number;
  lockedUntil: number;
}

function readLockoutState(): LockoutState {
  try {
    const raw = sessionStorage.getItem(LOCKOUT_STORAGE_KEY);
    if (!raw) return { attempts: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<LockoutState>;
    return {
      attempts: Number(parsed.attempts) || 0,
      lockedUntil: Number(parsed.lockedUntil) || 0,
    };
  } catch {
    return { attempts: 0, lockedUntil: 0 };
  }
}

function saveLockoutState(state: LockoutState): void {
  try {
    sessionStorage.setItem(LOCKOUT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

function buildClientMessage(booking: BookingRecord): string {
  return encodeURIComponent(
    `Здравствуйте, ${booking.client_name}! Барбершоп «БЕРКУТ» (Люблинская ул., 102А). Подтверждаем запись на ${formatIsoDateRu(
      booking.booking_date
    )} в ${booking.booking_time}, мастер ${booking.barber_name}. Код: ${
      booking.booking_code
    }.`
  );
}

const ALL_STATUSES: BookingStatus[] = [
  'new',
  'confirmed',
  'completed',
  'cancelled',
];

export function AdminSheet({ isOpen, onClose }: AdminSheetProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [authChecking, setAuthChecking] = useState(isSupabaseConfigured);
  const [localPreviewUnlocked, setLocalPreviewUnlocked] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [lockout, setLockout] = useState<LockoutState>(() => readLockoutState());
  const [cooldownLeft, setCooldownLeft] = useState(0);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [filter, setFilter] = useState<AdminFilter>('today');
  const [sortAsc, setSortAsc] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const isAuthorized = isSupabaseConfigured
    ? Boolean(session)
    : localPreviewUnlocked;

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthChecking(false);
      return;
    }

    let mounted = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setAuthChecking(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next ?? null);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const updateRemaining = () => {
      const diff = Math.ceil((lockout.lockedUntil - Date.now()) / 1000);
      setCooldownLeft(diff > 0 ? diff : 0);
    };
    updateRemaining();
    if (lockout.lockedUntil <= Date.now()) return;
    const interval = window.setInterval(updateRemaining, 250);
    return () => window.clearInterval(interval);
  }, [lockout]);

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const loadBookings = useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    try {
      const rows = await fetchAllBookingsAdmin();
      setBookings(rows);
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : 'Ошибка загрузки списка записей.'
      );
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !isAuthorized) return;
    void loadBookings();
    const unsubscribe = subscribeBookingsRealtime(() => {
      void loadBookings();
    });
    return unsubscribe;
  }, [isOpen, isAuthorized, loadBookings]);

  const registerFailedAttempt = () => {
    const nextAttempts = lockout.attempts + 1;
    let lockedUntil = 0;
    if (nextAttempts >= 2) {
      const stepIdx = Math.min(
        nextAttempts - 2,
        LOCKOUT_STEPS_SECONDS.length - 1
      );
      lockedUntil = Date.now() + LOCKOUT_STEPS_SECONDS[stepIdx] * 1000;
    }
    const nextState: LockoutState = { attempts: nextAttempts, lockedUntil };
    setLockout(nextState);
    saveLockoutState(nextState);
  };

  const resetLockout = () => {
    const clean: LockoutState = { attempts: 0, lockedUntil: 0 };
    setLockout(clean);
    saveLockoutState(clean);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured || !supabase) return;
    if (cooldownLeft > 0 || loginLoading) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setLoginError('Введите корректный email.');
      return;
    }
    if (password.length < 6) {
      setLoginError('Введите пароль (минимум 6 символов).');
      return;
    }

    setLoginLoading(true);
    setLoginError(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        registerFailedAttempt();
        if (error.message.toLowerCase().includes('rate limit')) {
          setLoginError('Слишком много попыток. Подождите немного.');
        } else if (error.message.toLowerCase().includes('email not confirmed')) {
          setLoginError('Email не подтверждён в Supabase Auth.');
        } else {
          setLoginError('Неверный email или пароль.');
        }
        return;
      }

      resetLockout();
      setPassword('');
    } catch {
      registerFailedAttempt();
      setLoginError('Ошибка сети.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    } else {
      setLocalPreviewUnlocked(false);
    }
    setBookings([]);
    setConfirmDeleteId(null);
  };

  const handleStatusChange = async (id: string, nextStatus: BookingStatus) => {
    setBusyId(id);
    setListError(null);
    try {
      await updateBookingStatusAdmin(id, nextStatus);
      setBookings((prev) =>
        prev.map((row) => (row.id === id ? { ...row, status: nextStatus } : row))
      );
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : 'Не удалось изменить статус.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setListError(null);
    try {
      await deleteBookingAdmin(id);
      setBookings((prev) => prev.filter((row) => row.id !== id));
      setConfirmDeleteId(null);
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : 'Не удалось удалить запись.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const todayIso = getMoscowNow().isoDate;

  const stats = useMemo(() => {
    const todayRows = bookings.filter(
      (b) => b.booking_date === todayIso && b.status !== 'cancelled'
    );
    const newCount = bookings.filter((b) => b.status === 'new').length;
    const todayRevenue = todayRows.reduce((acc, b) => acc + b.total_price, 0);
    return {
      todayCount: todayRows.length,
      newCount,
      todayRevenue,
    };
  }, [bookings, todayIso]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = bookings.filter((row) => {
      if (filter === 'today' && row.booking_date !== todayIso) return false;
      if (filter === 'upcoming' && row.booking_date < todayIso) return false;
      if (!q) return true;
      return (
        row.client_name.toLowerCase().includes(q) ||
        row.client_phone.includes(q.replace(/\D/g, '') || q) ||
        row.booking_code.toLowerCase().includes(q) ||
        row.barber_name.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const keyA = `${a.booking_date} ${a.booking_time}`;
      const keyB = `${b.booking_date} ${b.booking_time}`;
      return sortAsc ? keyA.localeCompare(keyB) : keyB.localeCompare(keyA);
    });
  }, [bookings, filter, todayIso, searchQuery, sortAsc]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Вход для персонала"
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
        >
          <motion.div
            key="admin-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.div
            key="admin-panel"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={[
              'relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-xl border border-black/15 bg-white text-zinc-950 shadow-2xl dark:border-white/15 dark:bg-[#09090B] dark:text-white sm:rounded-xl',
              isAuthorized ? 'max-w-3xl' : 'max-w-sm',
            ].join(' ')}
          >
            {/* Шапка */}
            <div className="flex items-center justify-between gap-3 border-b border-black/10 px-4 py-3 dark:border-white/10 sm:px-5">
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold uppercase leading-tight tracking-[0.06em]">
                  {isAuthorized ? 'Записи БЕРКУТ' : 'Вход для персонала'}
                </h2>
                {isAuthorized && (
                  <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    {isSupabaseConfigured
                      ? `Realtime / ${session?.user.email ?? ''}`
                      : 'Демо-режим (localStorage)'}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                {isAuthorized && (
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="inline-flex h-8 items-center rounded-md border border-black/15 px-2.5 text-xs font-medium text-zinc-700 hover:bg-black/5 dark:border-white/15 dark:text-zinc-200 dark:hover:bg-white/10"
                  >
                    Выйти
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Закрыть"
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-black/15 text-zinc-600 hover:text-zinc-950 dark:border-white/15 dark:text-zinc-300 dark:hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Тело */}
            <div className="subtle-scroll flex-1 overflow-y-auto px-4 py-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-5">
              {authChecking ? (
                <div className="flex h-36 items-center justify-center gap-2 text-xs text-zinc-500">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Проверка сессии…</span>
                </div>
              ) : !isAuthorized ? (
                <div className="space-y-4">
                  {!isSupabaseConfigured ? (
                    <div className="space-y-3">
                      <div className="rounded-md border border-black/15 bg-zinc-50 p-3.5 text-xs leading-relaxed text-zinc-700 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-300">
                        <div className="font-semibold text-zinc-950 dark:text-white">
                          Supabase не подключён
                        </div>
                        <p className="mt-1.5">
                          Добавьте <code className="font-mono">VITE_SUPABASE_URL</code> и{' '}
                          <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>, примените{' '}
                          <code className="font-mono">supabase/schema.sql</code> и создайте
                          аккаунт администратора в Supabase Auth.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setLocalPreviewUnlocked(true)}
                        className="inline-flex h-11 w-full items-center justify-center rounded-md bg-zinc-950 px-4 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors"
                      >
                        Открыть локальные записи
                      </button>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => void handleSignIn(e)}
                      noValidate
                      className="space-y-3.5"
                    >
                      <div>
                        <label
                          htmlFor="admin-email"
                          className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                        >
                          Email
                        </label>
                        <input
                          id="admin-email"
                          type="email"
                          autoComplete="username"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            setLoginError(null);
                          }}
                          placeholder="admin@berkut.ru"
                          className="h-11 w-full rounded-md border border-black/20 bg-transparent px-3 text-sm outline-none focus:border-zinc-950 dark:border-white/20 dark:focus:border-white"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="admin-password"
                          className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                        >
                          Пароль
                        </label>
                        <div className="relative">
                          <input
                            id="admin-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              setLoginError(null);
                            }}
                            placeholder="••••••••"
                            className="h-11 w-full rounded-md border border-black/20 bg-transparent pl-3 pr-10 text-sm outline-none focus:border-zinc-950 dark:border-white/20 dark:focus:border-white"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? 'Скрыть' : 'Показать'}
                            className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-zinc-500 hover:text-zinc-950 dark:hover:text-white"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {loginError && (
                        <div className="rounded-md border border-zinc-950 bg-zinc-100 px-3 py-2 text-xs font-medium dark:border-white dark:bg-zinc-900">
                          {loginError}
                        </div>
                      )}

                      {cooldownLeft > 0 && (
                        <div className="text-xs text-zinc-500 dark:text-zinc-400">
                          Повторная попытка через{' '}
                          <span className="font-mono font-semibold">{cooldownLeft} сек</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={loginLoading || cooldownLeft > 0}
                        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-zinc-950 px-4 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors"
                      >
                        {loginLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : cooldownLeft > 0 ? (
                          `Подождите ${cooldownLeft} сек`
                        ) : (
                          'Войти'
                        )}
                      </button>
                    </form>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Показатели */}
                  <div className="grid grid-cols-3 divide-x divide-black/10 rounded-md border border-black/10 dark:divide-white/10 dark:border-white/10">
                    <div className="p-3">
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Сегодня
                      </div>
                      <div className="mt-0.5 font-mono text-lg font-bold">
                        {stats.todayCount}
                      </div>
                    </div>
                    <div className="p-3">
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Новых
                      </div>
                      <div className="mt-0.5 font-mono text-lg font-bold">
                        {stats.newCount}
                      </div>
                    </div>
                    <div className="p-3">
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        План дня
                      </div>
                      <div className="mt-0.5 truncate font-mono text-base font-bold sm:text-lg">
                        {formatPrice(stats.todayRevenue)}
                      </div>
                    </div>
                  </div>

                  {/* Фильтры */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-1 rounded-md border border-black/15 p-0.5 dark:border-white/15">
                      {(
                        [
                          { id: 'today', label: 'Сегодня' },
                          { id: 'upcoming', label: 'Предстоящие' },
                          { id: 'all', label: 'Все' },
                        ] as { id: AdminFilter; label: string }[]
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setFilter(tab.id)}
                          className={[
                            'h-8 rounded px-2.5 text-xs font-medium transition-colors',
                            filter === tab.id
                              ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950'
                              : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white',
                          ].join(' ')}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSortAsc((v) => !v)}
                        className="h-9 rounded-md border border-black/15 px-2.5 text-xs font-medium text-zinc-700 hover:bg-black/5 dark:border-white/15 dark:text-zinc-300 dark:hover:bg-white/10"
                      >
                        {sortAsc ? 'Сначала ранние' : 'Сначала поздние'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void loadBookings()}
                        disabled={loadingList}
                        className="h-9 rounded-md border border-black/15 px-2.5 text-xs font-medium text-zinc-700 hover:bg-black/5 disabled:opacity-40 dark:border-white/15 dark:text-zinc-300 dark:hover:bg-white/10"
                      >
                        Обновить
                      </button>
                    </div>
                  </div>

                  {/* Поиск */}
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Поиск по имени, телефону, мастеру или коду"
                    className="h-10 w-full rounded-md border border-black/15 bg-transparent px-3 text-sm outline-none placeholder:text-zinc-400 focus:border-zinc-950 dark:border-white/15 dark:placeholder:text-zinc-600 dark:focus:border-white"
                  />

                  {listError && (
                    <div className="rounded-md border border-zinc-950 bg-zinc-100 p-2.5 text-xs dark:border-white dark:bg-zinc-900">
                      {listError}
                    </div>
                  )}

                  {/* Список */}
                  {loadingList && bookings.length === 0 ? (
                    <div className="flex h-28 items-center justify-center gap-2 text-xs text-zinc-500">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Загрузка…</span>
                    </div>
                  ) : filteredBookings.length === 0 ? (
                    <div className="rounded-md border border-dashed border-black/15 p-6 text-center text-xs text-zinc-500 dark:border-white/15 dark:text-zinc-400">
                      {bookings.length === 0
                        ? 'Записей пока нет.'
                        : 'По выбранному фильтру записей нет.'}
                    </div>
                  ) : (
                    <div className="divide-y divide-black/10 rounded-md border border-black/15 dark:divide-white/10 dark:border-white/15">
                      {filteredBookings.map((row) => {
                        const statusMeta = BOOKING_STATUS_META[row.status];
                        const phoneDigits = row.client_phone.replace(/\D/g, '');
                        const encodedMsg = buildClientMessage(row);
                        const isBusy = busyId === row.id;
                        const isConfirmingDelete = confirmDeleteId === row.id;

                        return (
                          <article key={row.id} className="space-y-2.5 p-3.5 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 font-mono">
                                <span className="font-semibold text-zinc-950 dark:text-white">
                                  {formatIsoDateRu(row.booking_date)}, {row.booking_time}
                                </span>
                                <span className="text-[11px] text-zinc-400">
                                  {row.booking_code}
                                </span>
                              </div>
                              <span
                                className={[
                                  'rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                                  statusMeta.badgeClass,
                                ].join(' ')}
                              >
                                {statusMeta.label}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <div>
                                <div className="text-sm font-semibold text-zinc-950 dark:text-white">
                                  {row.client_name}
                                </div>
                                <div className="mt-1 flex flex-wrap gap-2 text-[11px]">
                                  <a
                                    href={`tel:${row.client_phone}`}
                                    className="font-mono font-medium underline underline-offset-2"
                                  >
                                    {displayPhone(row.client_phone)}
                                  </a>
                                  <a
                                    href={`https://wa.me/${phoneDigits}?text=${encodedMsg}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-zinc-600 hover:underline dark:text-zinc-400"
                                  >
                                    WhatsApp
                                  </a>
                                  <a
                                    href={`https://t.me/+${phoneDigits}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-zinc-600 hover:underline dark:text-zinc-400"
                                  >
                                    Telegram
                                  </a>
                                </div>
                              </div>

                              <div className="text-right font-mono">
                                <div className="text-sm font-bold">
                                  {formatPrice(row.total_price)}
                                </div>
                                <div className="font-sans text-[11px] text-zinc-500 dark:text-zinc-400">
                                  {formatDurationRu(row.duration_minutes)}
                                </div>
                              </div>
                            </div>

                            <div className="text-zinc-600 dark:text-zinc-400">
                              <span className="font-medium text-zinc-900 dark:text-zinc-200">
                                {row.barber_name}:
                              </span>{' '}
                              {row.services.map((s) => s.name).join(', ')}
                              {row.preferences.length > 0 && (
                                <span> ({row.preferences.join(', ')})</span>
                              )}
                              {row.comment && <span> — «{row.comment}»</span>}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <div className="flex flex-wrap gap-1">
                                {ALL_STATUSES.map((st) => {
                                  const active = row.status === st;
                                  return (
                                    <button
                                      key={st}
                                      type="button"
                                      disabled={isBusy || active}
                                      onClick={() =>
                                        void handleStatusChange(row.id, st)
                                      }
                                      className={[
                                        'h-7 rounded border px-2 text-[11px] font-medium transition-colors',
                                        active
                                          ? 'border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                                          : 'border-black/15 text-zinc-600 hover:border-zinc-950 hover:text-zinc-950 dark:border-white/15 dark:text-zinc-400 dark:hover:border-white dark:hover:text-white',
                                      ].join(' ')}
                                    >
                                      {BOOKING_STATUS_META[st].label}
                                    </button>
                                  );
                                })}
                              </div>

                              {isConfirmingDelete ? (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleDelete(row.id)}
                                    className="h-7 rounded bg-zinc-950 px-2.5 text-[11px] font-semibold text-white dark:bg-white dark:text-zinc-950"
                                  >
                                    {isBusy ? '…' : 'Подтвердить'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="h-7 rounded border border-black/15 px-2 text-[11px] text-zinc-600 dark:border-white/15 dark:text-zinc-400"
                                  >
                                    Отмена
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteId(row.id)}
                                  className="text-[11px] text-zinc-400 hover:text-zinc-950 hover:underline dark:hover:text-white"
                                >
                                  Удалить
                                </button>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
