import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Moon,
  Plus,
  RefreshCw,
  Sun,
  X,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import {
  ALL_BARBER_CHOICES,
  BARBERSHOP_INFO,
  BOOKING_STATUS_META,
  SERVICES,
  TIME_SLOTS,
  formatPrice,
} from '../data/barbershop';
import {
  adminCreateBooking,
  deleteBookingAdmin,
  fetchAllBookingsAdmin,
  isSlotBlockRecord,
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
import {
  displayPhone,
  filterNameInput,
  formatRuPhoneMask,
} from '../lib/validation';
import type { BookingRecord, BookingStatus } from '../types';
import { CornerGlow } from './ui/CornerGlow';

type AdminDateFilter = 'today' | 'tomorrow' | 'upcoming' | 'all';
type AdminStatusFilter = 'all' | BookingStatus;

interface AdminPageProps {
  onNavigateHome: () => void;
}

const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 мин без активности -> автовыход

function buildClientMessage(booking: BookingRecord): string {
  const barberPart =
    booking.barber_id !== 'any' ? `, мастер ${booking.barber_name}` : '';
  return encodeURIComponent(
    `Здравствуйте, ${booking.client_name}! Барбершоп «БЕРКУТ» (Люблинская ул., 102А). Подтверждаем запись на ${formatIsoDateRu(
      booking.booking_date
    )} в ${booking.booking_time}${barberPart}. Код: ${booking.booking_code}.`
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

  // Модалка ручной записи клиента / закрытия слота
  const [createOpen, setCreateOpen] = useState(false);
  const [createMode, setCreateMode] = useState<'client' | 'block'>('client');
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualBarberId, setManualBarberId] = useState<string>('any');
  const [manualDate, setManualDate] = useState<string>(() => getMoscowNow().isoDate);
  const [manualTime, setManualTime] = useState<string>('12:00');
  const [manualServiceIds, setManualServiceIds] = useState<string[]>(['mens-haircut']);
  const [manualBlockDuration, setManualBlockDuration] = useState<number>(60);
  const [manualComment, setManualComment] = useState('');
  const [manualSubmitting, setManualSubmitting] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);

  const adminDays = useMemo(() => getNextSevenDays(30), [createOpen]);

  const manualTotals = useMemo(() => {
    const idSet = new Set(manualServiceIds);
    let price = 0;
    let duration = 0;
    for (const s of SERVICES) {
      if (idSet.has(s.id)) {
        price += s.price;
        duration += s.duration;
      }
    }
    return { price, duration };
  }, [manualServiceIds]);

  const openCreateModal = (mode: 'client' | 'block') => {
    setCreateMode(mode);
    setManualName('');
    setManualPhone('');
    setManualBarberId('any');
    setManualDate(getMoscowNow().isoDate);
    setManualTime('12:00');
    setManualServiceIds(['mens-haircut']);
    setManualBlockDuration(60);
    setManualComment('');
    setManualError(null);
    setCreateOpen(true);
  };

  useEffect(() => {
    if (!createOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !manualSubmitting) {
        setCreateOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createOpen, manualSubmitting]);

  const handleToggleManualService = (serviceId: string) => {
    setManualServiceIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualError(null);
    setManualSubmitting(true);
    try {
      const created = await adminCreateBooking({
        mode: createMode,
        client_name: manualName,
        client_phone: manualPhone,
        barber_id: manualBarberId,
        booking_date: manualDate,
        booking_time: manualTime,
        service_ids: manualServiceIds,
        block_duration: manualBlockDuration,
        comment: manualComment,
      });
      setBookings((prev) => [created, ...prev]);
      setCreateOpen(false);
    } catch (err) {
      setManualError(
        err instanceof Error ? err.message : 'Не удалось создать запись.'
      );
    } finally {
      setManualSubmitting(false);
    }
  };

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
    const todayRevenue = todayRows.reduce(
      (acc, b) => acc + (isSlotBlockRecord(b) ? 0 : b.total_price),
      0
    );
    return {
      todayCount: todayRows.length,
      newCount,
      activeCount,
      todayRevenue,
    };
  }, [bookings, todayIso]);

  const hasSpecificBarbers = useMemo(
    () => bookings.some((b) => b.barber_id !== 'any'),
    [bookings]
  );

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    const list = bookings.filter((row) => {
      if (dateFilter === 'today' && row.booking_date !== todayIso) return false;
      if (dateFilter === 'tomorrow' && row.booking_date !== tomorrowIso) return false;
      if (dateFilter === 'upcoming' && row.booking_date < todayIso) return false;
      if (hasSpecificBarbers && barberFilter !== 'all' && row.barber_id !== barberFilter) return false;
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
    hasSpecificBarbers,
    barberFilter,
    statusFilter,
    todayIso,
    tomorrowIso,
    searchQuery,
    sortAsc,
  ]);

  return (
    <div className="flex min-h-[100dvh] flex-col">
      {/* Плотная верхняя панель /admin */}
      <header className="bar-solid sticky top-0 z-20 w-full border-b">
        <div
          className={[
            'mx-auto flex h-[52px] items-center justify-between gap-3 px-4 sm:px-6',
            isAuthorized ? 'max-w-5xl' : 'max-w-4xl',
          ].join(' ')}
        >
          <div className="flex min-w-0 items-center gap-3">
            <a
              href="/"
              onClick={handleBackClick}
              className="btn-secondary inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs touch-manipulation"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>На сайт</span>
            </a>
            <div className="min-w-0 truncate text-sm font-semibold uppercase tracking-[0.18em] text-[#18181B] dark:text-[#F4F4F5]">
              {BARBERSHOP_INFO.brandName}{' '}
              <span className="font-mono text-xs font-normal normal-case tracking-normal text-[#78716C] dark:text-[#76767F]">
                · /admin
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {isAuthorized && (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="btn-secondary inline-flex h-9 items-center rounded-xl px-3.5 text-xs touch-manipulation"
              >
                Выйти
              </button>
            )}
            <button
              type="button"
              onClick={(e) => toggleTheme(e)}
              aria-label={isDark ? 'Светлая тема' : 'Тёмная тема'}
              title={isDark ? 'Светлая тема' : 'Тёмная тема'}
              className="btn-secondary flex h-9 w-9 items-center justify-center rounded-xl touch-manipulation"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-[#C88A3B]" strokeWidth={1.8} />
              ) : (
                <Moon className="h-4 w-4 text-[#18181B]" strokeWidth={1.8} />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Основное содержимое */}
      {authChecking ? (
        <main className="flex flex-1 items-center justify-center px-4 py-16">
          <div className="card-solid flex items-center gap-2.5 rounded-2xl px-6 py-4 text-xs text-[#57534E] dark:text-[#A1A1AA]">
            <Loader2 className="h-4 w-4 animate-spin text-[#B5792E] dark:text-[#C88A3B]" />
            <span>Проверка доступа…</span>
          </div>
        </main>
      ) : !isAuthorized ? (
        /* Экран входа для любого неавторизованного посетителя /admin */
        <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
          <div className="card-solid card-alive relative w-full max-w-sm overflow-hidden rounded-2xl p-6">
            <CornerGlow />
            <div className="flex items-center gap-3">
              <div className="surface-inset flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                <Lock className="h-4 w-4 text-[#18181B] dark:text-[#C88A3B]" strokeWidth={1.8} />
              </div>
              <div>
                <h1 className="text-base font-semibold leading-tight tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
                  Вход для персонала
                </h1>
                <p className="mt-0.5 text-xs text-[#78716C] dark:text-[#8A8A94]">
                  Введите email и пароль администратора
                </p>
              </div>
            </div>

            {!isSupabaseConfigured ? (
              <div className="mt-5 space-y-3">
                <div className="surface-inset rounded-xl p-4 text-xs leading-relaxed text-[#57534E] dark:text-[#A1A1AA]">
                  <div className="font-semibold text-[#18181B] dark:text-[#F4F4F5]">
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
                    className="btn-primary inline-flex h-11 w-full items-center justify-center rounded-xl px-4 text-xs touch-manipulation"
                  >
                    Открыть локальные записи (dev)
                  </button>
                )}
              </div>
            ) : (
              <form
                onSubmit={(e) => void handleSignIn(e)}
                noValidate
                className="mt-5 space-y-4"
              >
                <div>
                  <label
                    htmlFor="admin-email"
                    className="mb-1.5 block text-xs font-medium text-[#18181B] dark:text-[#E4E4E7]"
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
                    className="input-solid h-11 w-full rounded-xl px-3.5 text-sm outline-none transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="mb-1.5 block text-xs font-medium text-[#18181B] dark:text-[#E4E4E7]"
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
                      className="input-solid h-11 w-full rounded-xl pl-3.5 pr-10 text-sm outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                      className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-[#78716C] hover:text-[#18181B] dark:text-[#8A8A94] dark:hover:text-[#F4F4F5]"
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
                    className="surface-selected rounded-xl px-3.5 py-2.5 text-xs font-medium"
                  >
                    {loginError}
                  </div>
                )}

                {cooldownLeft > 0 && (
                  <div className="text-xs text-[#57534E] dark:text-[#A1A1AA]">
                    Повторная попытка через{' '}
                    <span className="font-mono font-semibold">{cooldownLeft} сек</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loginLoading || cooldownLeft > 0}
                  className="btn-primary inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs disabled:cursor-not-allowed touch-manipulation"
                >
                  {loginLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : cooldownLeft > 0 ? (
                    `Подождите ${cooldownLeft} сек`
                  ) : (
                    'Войти'
                  )}
                </button>

                <p className="text-[11px] leading-relaxed text-[#78716C] dark:text-[#76767F]">
                  Раздел только для администраторов барбершопа. Сессия действует в текущей вкладке и автоматически завершается через 30 минут бездействия.
                </p>
              </form>
            )}
          </div>
        </main>
      ) : (
        /* Полноценная страница управления записями (только после проверки Supabase Auth + admin_users) */
        <main className="flex-1 px-4 py-6 pb-14 sm:px-6 sm:py-8">
          <div className="mx-auto max-w-5xl space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="font-display text-xl font-semibold tracking-tight text-[#18181B] dark:text-[#F4F4F5] sm:text-2xl">
                  Записи клиентов
                </h1>
                <p className="mt-0.5 text-xs text-[#78716C] dark:text-[#8A8A94]">
                  {isSupabaseConfigured
                    ? `Realtime · ${session?.user.email ?? ''}`
                    : 'Локальный режим разработки (localStorage)'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openCreateModal('client')}
                  className="btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs touch-manipulation"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                  <span>Новая запись</span>
                </button>
                <button
                  type="button"
                  onClick={() => openCreateModal('block')}
                  className="btn-secondary inline-flex h-9 items-center rounded-xl px-3 text-xs touch-manipulation"
                >
                  Закрыть слот
                </button>
                <button
                  type="button"
                  onClick={() => setSortAsc((v) => !v)}
                  className="btn-secondary inline-flex h-9 items-center rounded-xl px-3 text-xs touch-manipulation"
                >
                  {sortAsc ? 'Сначала ранние' : 'Сначала поздние'}
                </button>
                <button
                  type="button"
                  onClick={() => void loadBookings()}
                  disabled={loadingList}
                  className="btn-secondary inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs disabled:cursor-not-allowed touch-manipulation"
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
              <div className="card-solid rounded-xl p-4">
                <div className="text-[11px] uppercase tracking-wider text-[#78716C] dark:text-[#76767F]">
                  Сегодня
                </div>
                <div className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                  {stats.todayCount}
                </div>
              </div>
              <div className="card-solid rounded-xl p-4">
                <div className="text-[11px] uppercase tracking-wider text-[#78716C] dark:text-[#76767F]">
                  Новых
                </div>
                <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#966120] dark:text-[#C88A3B]">
                  {stats.newCount}
                </div>
              </div>
              <div className="card-solid rounded-xl p-4">
                <div className="text-[11px] uppercase tracking-wider text-[#78716C] dark:text-[#76767F]">
                  Активных
                </div>
                <div className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                  {stats.activeCount}
                </div>
              </div>
              <div className="card-solid rounded-xl p-4">
                <div className="text-[11px] uppercase tracking-wider text-[#78716C] dark:text-[#76767F]">
                  План дня
                </div>
                <div className="mt-1 truncate font-mono text-xl font-semibold tabular-nums sm:text-2xl">
                  {formatPrice(stats.todayRevenue)}
                </div>
              </div>
            </div>

            {/* Панель фильтров и поиска */}
            <div className="card-solid space-y-3 rounded-2xl p-4">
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
                        'h-9 rounded-xl px-3 text-xs font-medium active:scale-[0.98] touch-manipulation',
                        dateFilter === tab.id ? 'btn-primary' : 'surface-inset',
                      ].join(' ')}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {hasSpecificBarbers && (
                    <select
                      aria-label="Фильтр по мастеру"
                      value={barberFilter}
                      onChange={(e) => setBarberFilter(e.target.value)}
                      className="input-solid h-9 rounded-xl px-3 text-xs font-medium outline-none"
                    >
                      <option value="all">Все мастера</option>
                      {ALL_BARBER_CHOICES.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  )}

                  <select
                    aria-label="Фильтр по статусу"
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(e.target.value as AdminStatusFilter)
                    }
                    className="input-solid h-9 rounded-xl px-3 text-xs font-medium outline-none"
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
                placeholder="Поиск по имени, телефону или коду BRK-..."
                className="input-solid h-10 w-full rounded-xl px-3.5 text-sm outline-none transition-colors"
              />
            </div>

            {listError && (
              <div
                role="alert"
                className="surface-selected rounded-xl p-3.5 text-xs font-medium"
              >
                {listError}
              </div>
            )}

            {/* Список записей */}
            {loadingList && bookings.length === 0 ? (
              <div className="card-solid flex h-36 items-center justify-center gap-2 rounded-2xl text-xs text-[#57534E] dark:text-[#A1A1AA]">
                <Loader2 className="h-4 w-4 animate-spin text-[#B5792E] dark:text-[#C88A3B]" />
                <span>Загрузка записей…</span>
              </div>
            ) : filteredBookings.length === 0 ? (
              <div className="card-solid rounded-2xl p-8 text-center text-xs text-[#78716C] dark:text-[#8A8A94]">
                {bookings.length === 0
                  ? 'Записей пока нет.'
                  : 'По выбранным фильтрам записей нет.'}
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="text-[11px] text-[#78716C] dark:text-[#76767F]">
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
                      className="card-solid space-y-3 rounded-2xl p-4 text-xs sm:p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2.5 font-mono">
                          <span className="text-sm font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                            {formatIsoDateRu(row.booking_date)}, {row.booking_time}
                          </span>
                          <span className="text-[11px] text-[#78716C] dark:text-[#76767F]">
                            {row.booking_code}
                          </span>
                        </div>
                        <span
                          className={[
                            'rounded-lg px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                            statusMeta.badgeClass,
                          ].join(' ')}
                        >
                          {statusMeta.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-baseline justify-between gap-3">
                        <div>
                          <div className="text-base font-semibold text-[#18181B] dark:text-[#F4F4F5]">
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
                                  className="text-[#57534E] hover:text-[#18181B] hover:underline dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
                                >
                                  WhatsApp
                                </a>
                                <a
                                  href={`https://t.me/+${phoneDigits}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#57534E] hover:text-[#18181B] hover:underline dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
                                >
                                  Telegram
                                </a>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="text-right font-mono">
                          <div className="text-base font-semibold tabular-nums text-[#966120] dark:text-[#C88A3B]">
                            {isSlotBlockRecord(row) ? 'Закрыт' : formatPrice(row.total_price)}
                          </div>
                          <div className="font-sans text-[11px] text-[#78716C] dark:text-[#8A8A94]">
                            {formatDurationRu(row.duration_minutes)}
                          </div>
                        </div>
                      </div>

                      <div className="text-xs leading-relaxed text-[#57534E] dark:text-[#A1A1AA]">
                        {row.barber_id !== 'any' && (
                          <span className="font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                            {row.barber_name}:{' '}
                          </span>
                        )}
                        {row.services.map((s) => s.name).join(', ')}
                        {row.preferences.length > 0 && (
                          <span> ({row.preferences.join(', ')})</span>
                        )}
                        {row.comment && <span> — «{row.comment}»</span>}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E0D8] pt-3 dark:border-[#222226]">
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
                                  'h-8 rounded-lg px-2.5 text-[11px] font-medium active:scale-[0.98] touch-manipulation',
                                  active ? 'btn-primary' : 'surface-inset',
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
                              className="btn-primary h-8 rounded-lg px-3 text-[11px]"
                            >
                              {isBusy ? '…' : 'Подтвердить'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="btn-secondary h-8 rounded-lg px-2.5 text-[11px]"
                            >
                              Отмена
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(row.id)}
                            className="text-[11px] text-[#78716C] hover:text-[#18181B] hover:underline dark:text-[#8A8A94] dark:hover:text-[#F4F4F5]"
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

      {/* Плотная непрозрачная модалка ручной записи / закрытия слота */}
      {isAuthorized && createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={createMode === 'client' ? 'Новая запись клиента' : 'Закрыть слот'}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0A0A0B]/75 p-0 sm:items-center sm:p-4"
        >
          <div
            className="absolute inset-0"
            onClick={() => {
              if (!manualSubmitting) setCreateOpen(false);
            }}
          />
          <div className="card-solid card-alive relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl sm:max-w-lg sm:rounded-2xl">
            <CornerGlow variant="wide" />

            <div className="flex items-center justify-between gap-3 border-b border-[#E4E0D8] px-4 py-3 dark:border-[#222226] sm:px-5">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-40">
                  ADMIN / {createMode === 'client' ? 'ЗАПИСЬ' : 'БЛОКИРОВКА'}
                </p>
                <h2 className="font-display mt-0.5 text-base font-semibold tracking-tight">
                  {createMode === 'client' ? 'Новая запись клиента' : 'Закрыть слот'}
                </h2>
              </div>
              <button
                type="button"
                disabled={manualSubmitting}
                onClick={() => setCreateOpen(false)}
                aria-label="Закрыть окно"
                className="btn-secondary flex h-9 w-9 items-center justify-center rounded-xl touch-manipulation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="border-b border-[#E4E0D8] bg-[#FAF8F4] px-4 py-2.5 dark:border-[#222226] dark:bg-[#101012] sm:px-5">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setCreateMode('client');
                    setManualError(null);
                  }}
                  className={[
                    'h-9 rounded-xl text-xs font-medium transition-colors touch-manipulation',
                    createMode === 'client' ? 'btn-primary' : 'surface-inset',
                  ].join(' ')}
                >
                  Запись клиента
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCreateMode('block');
                    setManualError(null);
                  }}
                  className={[
                    'h-9 rounded-xl text-xs font-medium transition-colors touch-manipulation',
                    createMode === 'block' ? 'btn-primary' : 'surface-inset',
                  ].join(' ')}
                >
                  Закрыть слот
                </button>
              </div>
            </div>

            <form
              id="berkut-admin-create-form"
              onSubmit={(e) => void handleManualSubmit(e)}
              className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-4 py-4 text-xs sm:px-5"
            >
              {createMode === 'client' ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block space-y-1">
                    <span className="font-medium text-[#57534E] dark:text-[#A1A1AA]">
                      Имя клиента
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      value={manualName}
                      onChange={(e) => setManualName(filterNameInput(e.target.value))}
                      placeholder="Например, Алексей"
                      className="input-solid h-10 w-full rounded-xl px-3 text-sm"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-medium text-[#57534E] dark:text-[#A1A1AA]">
                      Телефон
                    </span>
                    <input
                      type="tel"
                      required
                      value={manualPhone}
                      onChange={(e) => setManualPhone(formatRuPhoneMask(e.target.value))}
                      placeholder="+7 (999) 123-45-67"
                      className="input-solid h-10 w-full rounded-xl px-3 font-mono text-sm"
                    />
                  </label>
                </div>
              ) : (
                <label className="block space-y-1">
                  <span className="font-medium text-[#57534E] dark:text-[#A1A1AA]">
                    Подпись блокировки (необязательно)
                  </span>
                  <input
                    type="text"
                    maxLength={60}
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder="Бронь — зал / Обед / Перерыв"
                    className="input-solid h-10 w-full rounded-xl px-3 text-sm"
                  />
                </label>
              )}

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block space-y-1">
                  <span className="font-medium text-[#57534E] dark:text-[#A1A1AA]">
                    Дата
                  </span>
                  <select
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    className="input-solid h-10 w-full rounded-xl px-2.5 text-xs"
                  >
                    {adminDays.map((d) => (
                      <option key={d.iso} value={d.iso}>
                        {d.relativeLabel ? `${d.relativeLabel} · ` : ''}
                        {d.dayNum} {d.monthShort} ({d.weekdayShort})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-[#57534E] dark:text-[#A1A1AA]">
                    Время (МСК)
                  </span>
                  <select
                    value={manualTime}
                    onChange={(e) => setManualTime(e.target.value)}
                    className="input-solid h-10 w-full rounded-xl px-2.5 font-mono text-xs"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot.label} value={slot.label}>
                        {slot.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-[#57534E] dark:text-[#A1A1AA]">
                    Мастер / кресло
                  </span>
                  <select
                    value={manualBarberId}
                    onChange={(e) => setManualBarberId(e.target.value)}
                    className="input-solid h-10 w-full rounded-xl px-2.5 text-xs"
                  >
                    {ALL_BARBER_CHOICES.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {createMode === 'client' ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#57534E] dark:text-[#A1A1AA]">
                      Услуги ({manualServiceIds.length})
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#966120] dark:text-[#C88A3B]">
                      {formatPrice(manualTotals.price)} · {formatDurationRu(manualTotals.duration)}
                    </span>
                  </div>
                  <div className="max-h-48 divide-y divide-[#E4E0D8] overflow-y-auto rounded-xl border border-[#E4E0D8] dark:divide-[#222226] dark:border-[#222226]">
                    {SERVICES.map((svc) => {
                      const active = manualServiceIds.includes(svc.id);
                      return (
                        <button
                          key={svc.id}
                          type="button"
                          onClick={() => handleToggleManualService(svc.id)}
                          className={[
                            'flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors',
                            active
                              ? 'bg-[#F8F2E7] dark:bg-[#1E1A14]'
                              : 'bg-[#FFFFFF] hover:bg-[#FAF8F4] dark:bg-[#141416] dark:hover:bg-[#19191D]',
                          ].join(' ')}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              className={[
                                'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                                active
                                  ? 'border-[#B5792E] bg-[#B5792E] text-white dark:border-[#C88A3B] dark:bg-[#C88A3B] dark:text-[#0A0A0B]'
                                  : 'border-[#CFC9BC] text-transparent dark:border-[#323238]',
                              ].join(' ')}
                            >
                              <Check className="h-2.5 w-2.5" strokeWidth={3} />
                            </span>
                            <span className="truncate font-medium text-[#18181B] dark:text-[#F4F4F5]">
                              {svc.name}
                            </span>
                          </span>
                          <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#57534E] dark:text-[#A1A1AA]">
                            {formatPrice(svc.price)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <span className="font-medium text-[#57534E] dark:text-[#A1A1AA]">
                    Длительность блокировки
                  </span>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[30, 60, 90, 120, 180].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setManualBlockDuration(mins)}
                        className={[
                          'h-9 rounded-lg font-mono text-[11px] font-medium touch-manipulation',
                          manualBlockDuration === mins ? 'btn-primary' : 'surface-inset',
                        ].join(' ')}
                      >
                        {mins < 60 ? `${mins}м` : `${mins / 60}ч`}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#78716C] dark:text-[#76767F]">
                    Закрытый слот блокирует 1 кресло в онлайн-записи и не учитывается в «Плане дня».
                  </p>
                </div>
              )}

              <label className="block space-y-1">
                <span className="font-medium text-[#57534E] dark:text-[#A1A1AA]">
                  {createMode === 'client' ? 'Комментарий' : 'Причина (необязательно)'}
                </span>
                <input
                  type="text"
                  maxLength={200}
                  value={manualComment}
                  onChange={(e) => setManualComment(e.target.value)}
                  placeholder={
                    createMode === 'client'
                      ? 'Запись по телефону / с улицы'
                      : 'Например: обед, выходной мастера'
                  }
                  className="input-solid h-10 w-full rounded-xl px-3 text-sm"
                />
              </label>

              {manualError && (
                <div
                  role="alert"
                  className="surface-selected rounded-xl p-3 text-xs font-medium"
                >
                  {manualError}
                </div>
              )}
            </form>

            <div className="border-t border-[#E4E0D8] bg-[#FAF8F4] px-4 pt-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] dark:border-[#222226] dark:bg-[#101012] sm:px-5">
              <button
                type="submit"
                form="berkut-admin-create-form"
                disabled={
                  manualSubmitting ||
                  (createMode === 'client' && manualServiceIds.length === 0)
                }
                className="btn-primary inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs touch-manipulation disabled:cursor-not-allowed disabled:opacity-60"
              >
                {manualSubmitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Сохранение…</span>
                  </>
                ) : createMode === 'client' ? (
                  <span>Сохранить запись — {formatPrice(manualTotals.price)}</span>
                ) : (
                  <span>Закрыть слот ({formatDurationRu(manualBlockDuration)})</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminPage;
