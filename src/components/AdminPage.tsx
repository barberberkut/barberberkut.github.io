import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, Moon, RefreshCw, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import {
  ALL_BARBER_CHOICES,
  BARBERSHOP_INFO,
  BOOKING_STATUS_META,
  formatPrice,
} from '../data/barbershop';
import {
  deleteBookingAdmin,
  fetchAllBookingsAdmin,
  subscribeBookingsRealtime,
  updateBookingStatusAdmin,
} from '../lib/bookings';
import {
  formatDurationRu,
  formatIsoDateRu,
  getMoscowNow,
  getNextSevenDays,
} from '../lib/date';
import {
  type LockoutState,
  readAdminLockout,
  registerAdminFailedAttempt,
  resetAdminLockout,
  safePhoneDigits,
  safeTelHref,
} from '../lib/security';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { displayPhone } from '../lib/validation';
import type { BookingRecord, BookingStatus } from '../types';

type AdminDateFilter = 'today' | 'tomorrow' | 'upcoming' | 'all';
type AdminStatusFilter = 'all' | BookingStatus;

interface AdminPageProps {
  onNavigateHome: () => void;
}

const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 мин без активности -> автовыход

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

async function checkServerAdminRole(): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { data, error } = await supabase.rpc('is_berkut_admin');
    if (error) return false;
    return data === true;
  } catch {
    return false;
  }
}

export function AdminPage({ onNavigateHome }: AdminPageProps) {
  const { isDark, toggleTheme } = useTheme();

  const [session, setSession] = useState<Session | null>(null);
  const [adminVerified, setAdminVerified] = useState(false);
  const [authChecking, setAuthChecking] = useState(isSupabaseConfigured);
  const [localPreviewUnlocked, setLocalPreviewUnlocked] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [lockout, setLockout] = useState<LockoutState>(() => readAdminLockout());
  const [cooldownLeft, setCooldownLeft] = useState(0);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState<AdminDateFilter>('today');
  const [barberFilter, setBarberFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<AdminStatusFilter>('all');
  const [sortAsc, setSortAsc] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // В production локальный обход без Supabase отключён полностью
  const allowDevLocalMode = !isSupabaseConfigured && import.meta.env.DEV;
  const isAuthorized = isSupabaseConfigured
    ? Boolean(session) && adminVerified
    : allowDevLocalMode && localPreviewUnlocked;

  // Запрещаем индексацию /admin и обновляем заголовок вкладки
  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'БЕРКУТ — Вход для персонала';

    let robotsMeta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    let created = false;
    const prevContent = robotsMeta?.content ?? '';
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.name = 'robots';
      document.head.appendChild(robotsMeta);
      created = true;
    }
    robotsMeta.content = 'noindex, nofollow, noarchive';

    return () => {
      document.title = prevTitle;
      if (created) {
        robotsMeta?.remove();
      } else if (robotsMeta) {
        robotsMeta.content = prevContent;
      }
    };
  }, []);

  useEffect(() => {
    document.title = isAuthorized
      ? 'БЕРКУТ — Панель записей'
      : 'БЕРКУТ — Вход для персонала';
  }, [isAuthorized]);

  // Проверяем существующую сессию в sessionStorage + белый список public.admin_users
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthChecking(false);
      return;
    }

    let mounted = true;

    const verifySession = async (next: Session | null) => {
      if (!next) {
        if (!mounted) return;
        setSession(null);
        setAdminVerified(false);
        setAuthChecking(false);
        return;
      }

      const ok = await checkServerAdminRole();
      if (!mounted) return;
      if (!ok) {
        try {
          await supabase?.auth.signOut();
        } catch {
          // ignore
        }
        if (!mounted) return;
        setSession(null);
        setAdminVerified(false);
        setLoginError('Недостаточно прав для входа в панель персонала.');
      } else {
        setSession(next);
        setAdminVerified(true);
      }
      setAuthChecking(false);
    };

    void supabase.auth.getSession().then(({ data }) => {
      void verifySession(data.session ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === 'SIGNED_OUT') {
        if (!mounted) return;
        setSession(null);
        setAdminVerified(false);
        setBookings([]);
        return;
      }
      if (event === 'TOKEN_REFRESHED' && next) {
        if (!mounted) return;
        setSession(next);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Таймер brute-force блокировки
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

  const handleSignOut = useCallback(async (reason?: string) => {
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // ignore network error on sign out
      }
    } else {
      setLocalPreviewUnlocked(false);
    }
    setSession(null);
    setAdminVerified(false);
    setBookings([]);
    setConfirmDeleteId(null);
    setPassword('');
    if (reason) {
      setLoginError(reason);
    }
  }, []);

  // Автовыход после 30 минут бездействия
  useEffect(() => {
    if (!isAuthorized) return;

    let timerId = window.setTimeout(() => {
      void handleSignOut('Сессия завершена после 30 минут бездействия. Войдите снова.');
    }, INACTIVITY_TIMEOUT_MS);

    const resetTimer = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        void handleSignOut('Сессия завершена после 30 минут бездействия. Войдите снова.');
      }, INACTIVITY_TIMEOUT_MS);
    };

    const events: (keyof WindowEventMap)[] = [
      'pointerdown',
      'keydown',
      'touchstart',
      'scroll',
    ];
    for (const ev of events) {
      window.addEventListener(ev, resetTimer, { passive: true });
    }
    return () => {
      window.clearTimeout(timerId);
      for (const ev of events) {
        window.removeEventListener(ev, resetTimer);
      }
    };
  }, [isAuthorized, handleSignOut]);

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
    if (!isAuthorized) return;
    void loadBookings();
    const unsubscribe = subscribeBookingsRealtime(() => {
      void loadBookings();
    });
    return unsubscribe;
  }, [isAuthorized, loadBookings]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured || !supabase) return;

    const latestLockout = readAdminLockout();
    if (latestLockout.lockedUntil > Date.now()) {
      setLockout(latestLockout);
      return;
    }
    if (cooldownLeft > 0 || loginLoading) return;

    const trimmedEmail = email.trim().toLowerCase();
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
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error || !data.session) {
        const nextLock = registerAdminFailedAttempt(latestLockout);
        setLockout(nextLock);
        if (error?.message.toLowerCase().includes('rate limit')) {
          setLoginError('Слишком много попыток. Подождите немного.');
        } else {
          setLoginError('Неверный email или пароль.');
        }
        return;
      }

      const ok = await checkServerAdminRole();
      if (!ok) {
        await supabase.auth.signOut();
        const nextLock = registerAdminFailedAttempt(latestLockout);
        setLockout(nextLock);
        setSession(null);
        setAdminVerified(false);
        setLoginError('Недостаточно прав для входа в панель персонала.');
        return;
      }

      setLockout(resetAdminLockout());
      setSession(data.session);
      setAdminVerified(true);
      setPassword('');
    } catch {
      const nextLock = registerAdminFailedAttempt(latestLockout);
      setLockout(nextLock);
      setLoginError('Ошибка сети. Попробуйте позже.');
    } finally {
      setLoginLoading(false);
    }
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

  const handleBackClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigateHome();
  };

  const todayIso = getMoscowNow().isoDate;
  const tomorrowIso = useMemo(() => getNextSevenDays()[1]?.iso ?? '', []);

  const stats = useMemo(() => {
    const todayRows = bookings.filter(
      (b) => b.booking_date === todayIso && b.status !== 'cancelled'
    );
    const newCount = bookings.filter((b) => b.status === 'new').length;
    const activeCount = bookings.filter(
      (b) =>
        b.booking_date >= todayIso &&
        (b.status === 'new' || b.status === 'confirmed')
    ).length;
    const todayRevenue = todayRows.reduce((acc, b) => acc + b.total_price, 0);
    return {
      todayCount: todayRows.length,
      newCount,
      activeCount,
      todayRevenue,
    };
  }, [bookings, todayIso]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    const list = bookings.filter((row) => {
      if (dateFilter === 'today' && row.booking_date !== todayIso) return false;
      if (dateFilter === 'tomorrow' && row.booking_date !== tomorrowIso) return false;
      if (dateFilter === 'upcoming' && row.booking_date < todayIso) return false;
      if (barberFilter !== 'all' && row.barber_id !== barberFilter) return false;
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (!q) return true;
      return (
        row.client_name.toLowerCase().includes(q) ||
        row.client_phone.includes(qDigits || q) ||
        row.booking_code.toLowerCase().includes(q) ||
        row.barber_name.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const keyA = `${a.booking_date} ${a.booking_time}`;
      const keyB = `${b.booking_date} ${b.booking_time}`;
      return sortAsc ? keyA.localeCompare(keyB) : keyB.localeCompare(keyA);
    });
  }, [
    bookings,
    dateFilter,
    barberFilter,
    statusFilter,
    todayIso,
    tomorrowIso,
    searchQuery,
    sortAsc,
  ]);

  return (
    <div className="flex min-h-[100dvh] flex-col">
      {/* Верхняя панель /admin */}
      <header className="relative z-20 w-full px-4 pt-3 sm:px-6 sm:pt-4">
        <div
          className={[
            'surface-fade mx-auto flex min-h-[54px] items-center justify-between gap-3 rounded-2xl px-4 sm:px-5',
            isAuthorized ? 'max-w-5xl' : 'max-w-4xl',
          ].join(' ')}
        >
          <div className="flex min-w-0 items-center gap-3">
            <a
              href="/"
              onClick={handleBackClick}
              className="btn-ghost-fade inline-flex h-9 shrink-0 items-center gap-1.5 rounded-2xl px-3 text-xs font-medium"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>На сайт</span>
            </a>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold uppercase tracking-[0.18em] text-[#0A0A0A] dark:text-white">
                {BARBERSHOP_INFO.brandName}{' '}
                <span className="font-normal normal-case tracking-normal text-black/60 dark:text-white/60">
                  · /admin
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {isAuthorized && (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="btn-ghost-fade inline-flex h-9 items-center rounded-2xl px-3.5 text-xs font-medium touch-manipulation"
              >
                Выйти
              </button>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Светлая тема' : 'Тёмная тема'}
              title={isDark ? 'Светлая тема' : 'Тёмная тема'}
              className="btn-ghost-fade flex h-9 w-9 items-center justify-center rounded-2xl touch-manipulation"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-white" strokeWidth={1.75} />
              ) : (
                <Moon className="h-4 w-4 text-black" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Основное содержимое */}
      {authChecking ? (
        <main className="flex flex-1 items-center justify-center px-4 py-16">
          <div className="surface-fade flex items-center gap-2.5 rounded-3xl px-6 py-4 text-xs text-black/70 dark:text-white/70">
            <Loader2 className="h-4 w-4 animate-spin text-black dark:text-white" />
            <span>Проверка доступа…</span>
          </div>
        </main>
      ) : !isAuthorized ? (
        /* Экран входа для любого неавторизованного посетителя /admin */
        <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
          <div className="surface-fade w-full max-w-sm rounded-3xl p-6 sm:p-7">
            <div className="flex items-center gap-3">
              <div className="surface-fade-soft flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl">
                <Lock className="h-4 w-4 text-[#0A0A0A] dark:text-white" strokeWidth={1.75} />
              </div>
              <div>
                <h1 className="text-lg font-semibold tracking-tight leading-tight text-[#0A0A0A] dark:text-white">
                  Вход для персонала
                </h1>
                <p className="mt-0.5 text-xs text-black/60 dark:text-white/60">
                  Введите email и пароль администратора
                </p>
              </div>
            </div>

            {!isSupabaseConfigured ? (
              <div className="mt-6 space-y-3">
                <div className="surface-fade-soft rounded-2xl p-4 text-xs leading-relaxed text-black/75 dark:text-white/75">
                  <div className="font-semibold text-[#0A0A0A] dark:text-white">
                    Доступ закрыт
                  </div>
                  <p className="mt-1.5">
                    {allowDevLocalMode
                      ? 'Локальный режим разработки: переменные Supabase не заданы.'
                      : 'Сервис авторизации временно недоступен. Обратитесь к владельцу сайта.'}
                  </p>
                </div>

                {allowDevLocalMode && (
                  <button
                    type="button"
                    onClick={() => setLocalPreviewUnlocked(true)}
                    className="btn-primary-fade inline-flex h-12 w-full items-center justify-center rounded-2xl px-4 text-xs font-semibold"
                  >
                    Открыть локальные записи (dev)
                  </button>
                )}
              </div>
            ) : (
              <form
                onSubmit={(e) => void handleSignIn(e)}
                noValidate
                className="mt-6 space-y-4"
              >
                <div>
                  <label
                    htmlFor="admin-email"
                    className="mb-1.5 block text-xs font-medium text-black/75 dark:text-white/75"
                  >
                    Email
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="username"
                    autoFocus
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setLoginError(null);
                    }}
                    placeholder="admin@example.com"
                    className="surface-fade h-11 w-full rounded-2xl px-4 text-sm outline-none placeholder:text-black/35 focus:border-black/60 dark:placeholder:text-white/35 dark:focus:border-white/60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="mb-1.5 block text-xs font-medium text-black/75 dark:text-white/75"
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
                      className="surface-fade h-11 w-full rounded-2xl pl-4 pr-10 text-sm outline-none placeholder:text-black/35 focus:border-black/60 dark:placeholder:text-white/35 dark:focus:border-white/60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                      className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-black/55 hover:text-black dark:text-white/55 dark:hover:text-white"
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
                  <div
                    role="alert"
                    className="surface-fade-selected rounded-2xl px-3.5 py-2.5 text-xs font-medium"
                  >
                    {loginError}
                  </div>
                )}

                {cooldownLeft > 0 && (
                  <div className="text-xs text-black/65 dark:text-white/65">
                    Повторная попытка через{' '}
                    <span className="font-mono font-semibold">{cooldownLeft} сек</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loginLoading || cooldownLeft > 0}
                  className="btn-primary-fade inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl px-4 text-xs font-semibold disabled:opacity-50 touch-manipulation"
                >
                  {loginLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : cooldownLeft > 0 ? (
                    `Подождите ${cooldownLeft} сек`
                  ) : (
                    'Войти'
                  )}
                </button>

                <p className="text-[11px] leading-relaxed text-black/55 dark:text-white/55">
                  Раздел только для администраторов барбершопа. Сессия действует в текущей вкладке и автоматически завершается через 30 минут бездействия.
                </p>
              </form>
            )}
          </div>
        </main>
      ) : (
        /* Полноценная страница управления записями (только после проверки Supabase Auth + admin_users) */
        <main className="flex-1 px-4 py-6 pb-14 sm:px-6 sm:py-8">
          <div className="mx-auto max-w-5xl space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-[#0A0A0A] dark:text-white">
                  Записи клиентов
                </h1>
                <p className="mt-1 text-xs text-black/60 dark:text-white/60">
                  {isSupabaseConfigured
                    ? `Realtime · ${session?.user.email ?? ''}`
                    : 'Локальный режим разработки (localStorage)'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSortAsc((v) => !v)}
                  className="btn-ghost-fade inline-flex h-9 items-center rounded-2xl px-3 text-xs font-medium"
                >
                  {sortAsc ? 'Сначала ранние' : 'Сначала поздние'}
                </button>
                <button
                  type="button"
                  onClick={() => void loadBookings()}
                  disabled={loadingList}
                  className="btn-ghost-fade inline-flex h-9 items-center gap-1.5 rounded-2xl px-3 text-xs font-medium disabled:opacity-40"
                >
                  <RefreshCw
                    className={['h-3.5 w-3.5', loadingList ? 'animate-spin' : ''].join(' ')}
                  />
                  <span>Обновить</span>
                </button>
              </div>
            </div>

            {/* Сводка */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
              <div className="surface-fade rounded-2xl p-4">
                <div className="text-[11px] uppercase tracking-wider text-black/55 dark:text-white/55">
                  Сегодня
                </div>
                <div className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                  {stats.todayCount}
                </div>
              </div>
              <div className="surface-fade rounded-2xl p-4">
                <div className="text-[11px] uppercase tracking-wider text-black/55 dark:text-white/55">
                  Новых
                </div>
                <div className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                  {stats.newCount}
                </div>
              </div>
              <div className="surface-fade rounded-2xl p-4">
                <div className="text-[11px] uppercase tracking-wider text-black/55 dark:text-white/55">
                  Активных
                </div>
                <div className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                  {stats.activeCount}
                </div>
              </div>
              <div className="surface-fade rounded-2xl p-4">
                <div className="text-[11px] uppercase tracking-wider text-black/55 dark:text-white/55">
                  План дня
                </div>
                <div className="mt-1 truncate font-mono text-xl font-semibold tabular-nums sm:text-2xl">
                  {formatPrice(stats.todayRevenue)}
                </div>
              </div>
            </div>

            {/* Панель фильтров и поиска */}
            <div className="surface-fade space-y-3 rounded-3xl p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'today', label: 'Сегодня' },
                      { id: 'tomorrow', label: 'Завтра' },
                      { id: 'upcoming', label: 'Предстоящие' },
                      { id: 'all', label: 'Все' },
                    ] as { id: AdminDateFilter; label: string }[]
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDateFilter(tab.id)}
                      className={[
                        'h-9 rounded-2xl px-3 text-xs font-medium transition-all touch-manipulation',
                        dateFilter === tab.id
                          ? 'btn-primary-fade font-semibold'
                          : 'surface-fade-soft text-black/80 dark:text-white/80',
                      ].join(' ')}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <select
                    aria-label="Фильтр по мастеру"
                    value={barberFilter}
                    onChange={(e) => setBarberFilter(e.target.value)}
                    className="surface-fade h-9 rounded-2xl px-3 text-xs font-medium outline-none bg-white text-[#0A0A0A] dark:bg-[#111111] dark:text-white"
                  >
                    <option value="all">Все мастера</option>
                    {ALL_BARBER_CHOICES.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Фильтр по статусу"
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(e.target.value as AdminStatusFilter)
                    }
                    className="surface-fade h-9 rounded-2xl px-3 text-xs font-medium outline-none bg-white text-[#0A0A0A] dark:bg-[#111111] dark:text-white"
                  >
                    <option value="all">Все статусы</option>
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {BOOKING_STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <input
                type="search"
                maxLength={80}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск по имени, телефону, мастеру или коду BRK-..."
                className="surface-fade h-10 w-full rounded-2xl px-4 text-sm outline-none placeholder:text-black/40 focus:border-black/60 dark:placeholder:text-white/40 dark:focus:border-white/60"
              />
            </div>

            {listError && (
              <div
                role="alert"
                className="surface-fade-selected rounded-2xl p-3.5 text-xs font-medium"
              >
                {listError}
              </div>
            )}

            {/* Список записей */}
            {loadingList && bookings.length === 0 ? (
              <div className="surface-fade-soft flex h-36 items-center justify-center gap-2 rounded-3xl text-xs text-black/65 dark:text-white/65">
                <Loader2 className="h-4 w-4 animate-spin text-black dark:text-white" />
                <span>Загрузка записей…</span>
              </div>
            ) : filteredBookings.length === 0 ? (
              <div className="surface-fade-soft rounded-3xl p-8 text-center text-xs text-black/60 dark:text-white/60">
                {bookings.length === 0
                  ? 'Записей пока нет.'
                  : 'По выбранным фильтрам записей нет.'}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="text-[11px] text-black/55 dark:text-white/55">
                  Показано: {filteredBookings.length} из {bookings.length}
                </div>

                {filteredBookings.map((row) => {
                  const statusMeta = BOOKING_STATUS_META[row.status];
                  const telHref = safeTelHref(row.client_phone);
                  const phoneDigits = safePhoneDigits(row.client_phone);
                  const encodedMsg = buildClientMessage(row);
                  const isBusy = busyId === row.id;
                  const isConfirmingDelete = confirmDeleteId === row.id;

                  return (
                    <article
                      key={row.id}
                      className="surface-fade space-y-3 rounded-3xl p-4 text-xs sm:p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2.5 font-mono">
                          <span className="text-sm font-semibold text-[#0A0A0A] dark:text-white">
                            {formatIsoDateRu(row.booking_date)}, {row.booking_time}
                          </span>
                          <span className="text-[11px] text-black/55 dark:text-white/55">
                            {row.booking_code}
                          </span>
                        </div>
                        <span
                          className={[
                            'rounded-xl px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                            statusMeta.badgeClass,
                          ].join(' ')}
                        >
                          {statusMeta.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-baseline justify-between gap-3">
                        <div>
                          <div className="text-base font-semibold text-[#0A0A0A] dark:text-white">
                            {row.client_name}
                          </div>
                          <div className="mt-1 flex flex-wrap gap-3 text-xs">
                            {telHref !== '#' ? (
                              <a
                                href={telHref}
                                className="font-mono font-medium underline underline-offset-2"
                              >
                                {displayPhone(row.client_phone)}
                              </a>
                            ) : (
                              <span className="font-mono font-medium">
                                {displayPhone(row.client_phone)}
                              </span>
                            )}
                            {phoneDigits && (
                              <>
                                <a
                                  href={`https://wa.me/${phoneDigits}?text=${encodedMsg}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-black/70 hover:text-black hover:underline dark:text-white/70 dark:hover:text-white"
                                >
                                  WhatsApp
                                </a>
                                <a
                                  href={`https://t.me/+${phoneDigits}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-black/70 hover:text-black hover:underline dark:text-white/70 dark:hover:text-white"
                                >
                                  Telegram
                                </a>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="text-right font-mono">
                          <div className="text-base font-semibold tabular-nums">
                            {formatPrice(row.total_price)}
                          </div>
                          <div className="font-sans text-[11px] text-black/60 dark:text-white/60">
                            {formatDurationRu(row.duration_minutes)}
                          </div>
                        </div>
                      </div>

                      <div className="text-xs leading-relaxed text-black/75 dark:text-white/75">
                        <span className="font-semibold text-[#0A0A0A] dark:text-white">
                          {row.barber_name}:
                        </span>{' '}
                        {row.services.map((s) => s.name).join(', ')}
                        {row.preferences.length > 0 && (
                          <span> ({row.preferences.join(', ')})</span>
                        )}
                        {row.comment && <span> — «{row.comment}»</span>}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/10 pt-3 dark:border-white/10">
                        <div className="flex flex-wrap gap-1.5">
                          {ALL_STATUSES.map((st) => {
                            const active = row.status === st;
                            return (
                              <button
                                key={st}
                                type="button"
                                disabled={isBusy || active}
                                onClick={() => void handleStatusChange(row.id, st)}
                                className={[
                                  'h-8 rounded-xl px-2.5 text-[11px] font-medium transition-all touch-manipulation',
                                  active
                                    ? 'btn-primary-fade font-semibold'
                                    : 'surface-fade-soft text-black/80 dark:text-white/80',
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
                              className="btn-primary-fade h-8 rounded-xl px-3 text-[11px] font-semibold"
                            >
                              {isBusy ? '…' : 'Подтвердить'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="btn-ghost-fade h-8 rounded-xl px-2.5 text-[11px]"
                            >
                              Отмена
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(row.id)}
                            className="text-[11px] text-black/55 hover:text-black hover:underline dark:text-white/55 dark:hover:text-white"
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
        </main>
      )}
    </div>
  );
}

export default AdminPage;
