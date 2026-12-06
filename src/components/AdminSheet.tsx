import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Session } from '@supabase/supabase-js';
import {
  AlertCircle,
  ArrowDownUp,
  Check,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  Phone,
  Radio,
  RefreshCw,
  Scissors,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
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
    `Здравствуйте, ${booking.client_name}! Барбершоп «БЕРКУТ» (Люблинская ул., 102А). Подтверждаем вашу запись на ${formatIsoDateRu(
      booking.booking_date
    )} в ${booking.booking_time} к мастеру ${booking.barber_name}. Код пропуска: ${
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

  // Поля формы входа (только через Supabase Auth — без хардкод-паролей!)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Защита от перебора (brute-force cooldown)
  const [lockout, setLockout] = useState<LockoutState>(() => readLockoutState());
  const [cooldownLeft, setCooldownLeft] = useState(0);

  // Данные админ-панели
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

  // Синхронизация сессии Supabase Auth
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

  // Таймер обратного отсчёта блокировки после неудачных попыток входа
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

  // Блокировка скролла body + Escape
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

  // Загрузка записей + подписка на Realtime при открытой авторизованной панели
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
    // После 2+ неудачных попыток включаем нарастающую паузу 5 -> 10 -> 20 -> 30 сек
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
      setLoginError('Введите корректный адрес электронной почты.');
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
          setLoginError('Слишком много попыток входа. Подождите немного и повторите.');
        } else if (error.message.toLowerCase().includes('email not confirmed')) {
          setLoginError('Email администратора не подтверждён в Supabase Auth.');
        } else {
          setLoginError('Неверный email или пароль.');
        }
        return;
      }

      resetLockout();
      setPassword('');
    } catch {
      registerFailedAttempt();
      setLoginError('Ошибка сети при обращении к Supabase Auth.');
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
          aria-label="Вход для персонала и панель управления записями БЕРКУТ"
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
        >
          <motion.div
            key="admin-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            key="admin-panel"
            initial={{ y: '100%', opacity: 0.92 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.9 }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
            className={[
              'relative z-10 flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-[28px] border sm:rounded-[28px]',
              isAuthorized ? 'max-w-3xl' : 'max-w-md',
              'backdrop-blur-xl transition-colors duration-500',
              'bg-[#F7F5EF]/95 border-stone-300/90 text-[#18181B] shadow-2xl',
              'dark:bg-[#0D0D11]/95 dark:border-white/15 dark:text-[#FAFAFA] dark:shadow-black/85',
            ].join(' ')}
          >
            {/* Ручка свайпа */}
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
              <div className="h-1.5 w-11 rounded-full bg-stone-400/50 dark:bg-white/20" />
            </div>

            {/* Шапка */}
            <div className="flex items-center justify-between gap-3 border-b border-stone-200/90 px-4 py-3.5 sm:px-6 dark:border-white/10">
              <div className="min-w-0">
                <div className="flex items-start gap-2">
                  <Lock className="mt-1 h-4 w-4 shrink-0 text-[#A66E28] dark:text-[#C88A3B]" />
                  <h2 className="font-display text-base font-bold uppercase leading-tight tracking-[0.04em] sm:text-xl">
                    {isAuthorized
                      ? 'Панель управления записями БЕРКУТ'
                      : 'Вход для персонала'}
                  </h2>
                </div>
                {isAuthorized && (
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                    {isSupabaseConfigured ? (
                      <>
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                          <Radio className="h-3 w-3 animate-pulse" />
                          Realtime live
                        </span>
                        <span>· {session?.user.email}</span>
                      </>
                    ) : (
                      <span className="font-semibold text-[#A66E28] dark:text-[#C88A3B]">
                        Локальный предпросмотр (localStorage) · подключите .env для Supabase Auth
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                {isAuthorized && (
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    title="Выйти из панели"
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-stone-300/80 bg-white/80 px-3 text-xs font-semibold text-zinc-700 hover:border-rose-500/60 hover:text-rose-600 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-200 dark:hover:text-rose-400"
                  >
                    <LogOut className="h-4 w-4" />
                    <span className="hidden sm:inline">Выйти</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Закрыть панель"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-300/80 bg-white/80 text-zinc-600 hover:text-black dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-300 dark:hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Контент */}
            <div className="subtle-scroll flex-1 overflow-y-auto px-4 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
              {authChecking ? (
                <div className="flex min-h-[180px] items-center justify-center gap-2 text-sm text-zinc-500">
                  <Loader2 className="h-5 w-5 animate-spin text-[#A66E28] dark:text-[#C88A3B]" />
                  <span>Проверка сессии…</span>
                </div>
              ) : !isAuthorized ? (
                /* ФОРМА АВТОРИЗАЦИИ (только Supabase Auth) */
                <div className="space-y-4">
                  {!isSupabaseConfigured ? (
                    <div className="space-y-4">
                      <div className="rounded-2xl border border-[#A66E28]/40 bg-[#A66E28]/10 p-4 text-xs leading-relaxed text-[#6E4514] dark:border-[#C88A3B]/40 dark:bg-[#C88A3B]/10 dark:text-[#E8BA7A]">
                        <div className="flex items-center gap-2 font-bold text-sm">
                          <ShieldAlert className="h-4 w-4 shrink-0" />
                          <span>Supabase ещё не подключён</span>
                        </div>
                        <p className="mt-2">
                          Для реального входа по Email и паролю создайте файл{' '}
                          <code className="rounded bg-black/10 px-1 py-0.5 font-mono dark:bg-white/10">
                            .env
                          </code>{' '}
                          на основе{' '}
                          <code className="rounded bg-black/10 px-1 py-0.5 font-mono dark:bg-white/10">
                            .env.example
                          </code>
                          , примените{' '}
                          <code className="rounded bg-black/10 px-1 py-0.5 font-mono dark:bg-white/10">
                            supabase/schema.sql
                          </code>{' '}
                          и заведите администратора в{' '}
                          <strong>Supabase Authentication → Users</strong>.
                        </p>
                        <p className="mt-2 opacity-90">
                          Зашитых паролей в коде нет — когда ключи Supabase заданы,
                          доступ открывается строго через{' '}
                          <code className="font-mono">signInWithPassword</code>.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setLocalPreviewUnlocked(true)}
                        className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#A66E28] px-4 text-sm font-bold text-white shadow-bronze-light hover:bg-[#8E5D20] dark:bg-[#C88A3B] dark:text-zinc-950 dark:shadow-bronze dark:hover:bg-[#D89D4E]"
                      >
                        <span>Открыть локальный предпросмотр записей</span>
                      </button>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => void handleSignIn(e)}
                      noValidate
                      className="space-y-4"
                    >
                      <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                        Авторизация выполняется через защищённый аккаунт Supabase Auth.
                      </p>

                      <div>
                        <label
                          htmlFor="admin-email"
                          className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300"
                        >
                          Email администратора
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
                          className="h-[52px] w-full rounded-xl border border-stone-300 bg-white px-4 text-base text-[#18181B] outline-none focus:border-[#A66E28] dark:border-white/15 dark:bg-zinc-950 dark:text-[#FAFAFA] dark:focus:border-[#C88A3B]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="admin-password"
                          className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300"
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
                            className="h-[52px] w-full rounded-xl border border-stone-300 bg-white pl-4 pr-12 text-base text-[#18181B] outline-none focus:border-[#A66E28] dark:border-white/15 dark:bg-zinc-950 dark:text-[#FAFAFA] dark:focus:border-[#C88A3B]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={
                              showPassword ? 'Скрыть пароль' : 'Показать пароль'
                            }
                            className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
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
                        <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs font-medium text-rose-700 dark:text-rose-300">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{loginError}</span>
                        </div>
                      )}

                      {cooldownLeft > 0 && (
                        <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs font-medium text-amber-800 dark:text-amber-300">
                          <Clock className="h-4 w-4 shrink-0" />
                          <span>
                            Защита от перебора: повторная попытка через{' '}
                            <strong className="font-mono">{cooldownLeft} сек</strong>
                          </span>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={loginLoading || cooldownLeft > 0}
                        className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#A66E28] px-5 text-sm font-bold text-white shadow-bronze-light hover:bg-[#8E5D20] disabled:cursor-not-allowed disabled:opacity-55 dark:bg-[#C88A3B] dark:text-zinc-950 dark:shadow-bronze dark:hover:bg-[#D89D4E]"
                      >
                        {loginLoading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Входим…</span>
                          </>
                        ) : cooldownLeft > 0 ? (
                          <span>Подождите {cooldownLeft} сек</span>
                        ) : (
                          <>
                            <Lock className="h-4 w-4" />
                            <span>Войти в панель</span>
                          </>
                        )}
                      </button>
                    </form>
                  )}
                </div>
              ) : (
                /* АВТОРИЗОВАННАЯ ПАНЕЛЬ УПРАВЛЕНИЯ ЗАПИСЯМИ */
                <div className="space-y-4">
                  {/* Быстрые показатели */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-2xl border border-stone-200/90 bg-white/80 p-3 dark:border-white/10 dark:bg-white/[0.04]">
                      <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                        Сегодня
                      </div>
                      <div className="mt-1 font-mono text-xl font-extrabold">
                        {stats.todayCount}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-stone-200/90 bg-white/80 p-3 dark:border-white/10 dark:bg-white/[0.04]">
                      <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                        Новых
                      </div>
                      <div className="mt-1 font-mono text-xl font-extrabold text-[#A66E28] dark:text-[#C88A3B]">
                        {stats.newCount}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-stone-200/90 bg-white/80 p-3 dark:border-white/10 dark:bg-white/[0.04]">
                      <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                        План дня
                      </div>
                      <div className="mt-1 truncate font-mono text-lg font-extrabold sm:text-xl">
                        {formatPrice(stats.todayRevenue)}
                      </div>
                    </div>
                  </div>

                  {/* Фильтры, сортировка, обновление */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-1.5 rounded-xl border border-stone-200/90 bg-white/75 p-1 dark:border-white/10 dark:bg-white/[0.04]">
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
                            'min-h-[38px] rounded-lg px-3 text-xs font-semibold transition-colors',
                            filter === tab.id
                              ? 'bg-[#A66E28] text-white dark:bg-[#C88A3B] dark:text-zinc-950'
                              : 'text-zinc-600 hover:text-black dark:text-zinc-300 dark:hover:text-white',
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
                        title="Изменить порядок сортировки по времени"
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-stone-200/90 bg-white/80 px-3 text-xs font-semibold text-zinc-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200"
                      >
                        <ArrowDownUp className="h-3.5 w-3.5 text-[#A66E28] dark:text-[#C88A3B]" />
                        <span>{sortAsc ? 'Сначала ранние' : 'Сначала поздние'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void loadBookings()}
                        disabled={loadingList}
                        aria-label="Обновить записи"
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200/90 bg-white/80 text-zinc-700 disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200"
                      >
                        <RefreshCw
                          className={`h-4 w-4 ${loadingList ? 'animate-spin' : ''}`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Поиск */}
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Поиск по имени, телефону, мастеру или коду BRK…"
                      className="h-11 w-full rounded-xl border border-stone-200/90 bg-white/90 pl-10 pr-4 text-sm text-[#18181B] placeholder:text-zinc-400 outline-none focus:border-[#A66E28] dark:border-white/10 dark:bg-zinc-950/80 dark:text-[#FAFAFA] dark:placeholder:text-zinc-500 dark:focus:border-[#C88A3B]"
                    />
                  </div>

                  {listError && (
                    <div className="flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{listError}</span>
                    </div>
                  )}

                  {/* Список карточек записей */}
                  {loadingList && bookings.length === 0 ? (
                    <div className="flex min-h-[160px] flex-col items-center justify-center gap-2 text-xs text-zinc-500">
                      <Loader2 className="h-5 w-5 animate-spin text-[#A66E28] dark:text-[#C88A3B]" />
                      <span>Загружаем записи…</span>
                    </div>
                  ) : filteredBookings.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-stone-300 bg-white/50 p-8 text-center text-sm text-zinc-500 dark:border-white/15 dark:bg-white/[0.02] dark:text-zinc-400">
                      {bookings.length === 0
                        ? 'Записей пока нет. Как только клиент оформит бронь на сайте, она сразу появится здесь.'
                        : 'По выбранному фильтру записей нет.'}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredBookings.map((row) => {
                        const statusMeta = BOOKING_STATUS_META[row.status];
                        const phoneDigits = row.client_phone.replace(/\D/g, '');
                        const encodedMsg = buildClientMessage(row);
                        const isBusy = busyId === row.id;
                        const isConfirmingDelete = confirmDeleteId === row.id;

                        return (
                          <article
                            key={row.id}
                            className="rounded-2xl border border-stone-200/90 bg-white/85 p-4 transition-colors dark:border-white/10 dark:bg-zinc-950/75"
                          >
                            {/* Верхняя строка: дата/время + статус */}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#A66E28]/15 px-2.5 py-1 font-mono text-xs font-extrabold text-[#A66E28] dark:bg-[#C88A3B]/20 dark:text-[#E6B26D]">
                                  <Clock className="h-3.5 w-3.5" />
                                  {formatIsoDateRu(row.booking_date)} · {row.booking_time}
                                </span>
                                <span className="font-mono text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                                  {row.booking_code}
                                </span>
                              </div>

                              <span
                                className={[
                                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
                                  statusMeta.badgeClass,
                                ].join(' ')}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`}
                                />
                                {statusMeta.label}
                              </span>
                            </div>

                            {/* Клиент + сумма */}
                            <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <h3 className="text-base font-bold text-[#18181B] dark:text-[#FAFAFA]">
                                  {row.client_name}
                                </h3>
                                <div className="mt-1 flex flex-wrap items-center gap-2">
                                  <a
                                    href={`tel:${row.client_phone}`}
                                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-stone-200/90 bg-stone-100/80 px-2.5 font-mono text-xs font-semibold text-[#18181B] hover:border-[#A66E28] dark:border-white/10 dark:bg-white/[0.06] dark:text-[#FAFAFA] dark:hover:border-[#C88A3B]"
                                  >
                                    <Phone className="h-3.5 w-3.5 text-[#A66E28] dark:text-[#C88A3B]" />
                                    {displayPhone(row.client_phone)}
                                  </a>

                                  <a
                                    href={`https://wa.me/${phoneDigits}?text=${encodedMsg}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                                  >
                                    <MessageCircle className="h-3.5 w-3.5" />
                                    WhatsApp
                                  </a>

                                  <a
                                    href={`https://t.me/+${phoneDigits}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 text-xs font-semibold text-sky-700 hover:bg-sky-500/20 dark:text-sky-300"
                                  >
                                    <Send className="h-3.5 w-3.5" />
                                    Telegram
                                  </a>
                                </div>
                              </div>

                              <div className="flex w-full items-baseline justify-between border-t border-stone-200/70 pt-2 sm:block sm:w-auto sm:border-0 sm:pt-0 sm:text-right dark:border-white/10">
                                <div className="font-mono text-lg font-extrabold text-[#A66E28] dark:text-[#C88A3B]">
                                  {formatPrice(row.total_price)}
                                </div>
                                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                  {formatDurationRu(row.duration_minutes)}
                                </div>
                              </div>
                            </div>

                            {/* Мастер и услуги */}
                            <div className="mt-3 rounded-xl border border-stone-200/70 bg-stone-100/50 p-3 text-xs dark:border-white/10 dark:bg-white/[0.03]">
                              <div className="flex items-center gap-1.5 font-semibold text-zinc-800 dark:text-zinc-100">
                                <Scissors className="h-3.5 w-3.5 text-[#A66E28] dark:text-[#C88A3B]" />
                                <span>Мастер: {row.barber_name}</span>
                              </div>
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                {row.services.map((s) => (
                                  <span
                                    key={s.id}
                                    className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-700 ring-1 ring-stone-200 dark:bg-white/[0.06] dark:text-zinc-200 dark:ring-white/10"
                                  >
                                    {s.name} · {formatPrice(s.price)}
                                  </span>
                                ))}
                              </div>

                              {row.preferences.length > 0 && (
                                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-300">
                                  <Sparkles className="h-3 w-3 text-[#A66E28] dark:text-[#C88A3B]" />
                                  {row.preferences.map((p) => (
                                    <span key={p} className="font-medium">
                                      • {p}
                                    </span>
                                  ))}
                                </div>
                              )}

                              {row.comment && (
                                <div className="mt-1.5 text-[11px] italic text-zinc-600 dark:text-zinc-400">
                                  «{row.comment}»
                                </div>
                              )}
                            </div>

                            {/* Управление статусами + удаление с подтверждением */}
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1">
                              <div className="flex flex-wrap gap-1.5">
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
                                        'inline-flex min-h-[38px] items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors disabled:cursor-default',
                                        active
                                          ? 'border-[#A66E28] bg-[#A66E28] text-white dark:border-[#C88A3B] dark:bg-[#C88A3B] dark:text-zinc-950'
                                          : 'border-stone-300/80 bg-white text-zinc-700 hover:border-[#A66E28] dark:border-white/15 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:border-[#C88A3B]',
                                      ].join(' ')}
                                    >
                                      {active && <Check className="h-3 w-3" />}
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
                                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-rose-600 px-3 text-[11px] font-bold text-white hover:bg-rose-700"
                                  >
                                    {isBusy ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      'Удалить точно'
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="inline-flex min-h-[38px] items-center rounded-lg border border-stone-300 px-2.5 text-[11px] font-semibold text-zinc-600 dark:border-white/15 dark:text-zinc-300"
                                  >
                                    Отмена
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteId(row.id)}
                                  aria-label="Удалить запись"
                                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-rose-500/25 px-2.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Удалить</span>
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
