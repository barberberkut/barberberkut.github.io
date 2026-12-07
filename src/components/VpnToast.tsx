import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { ShieldAlert, X } from 'lucide-react';
import { CornerGlow } from './ui/CornerGlow';

const DISMISS_KEY = 'berkut-vpn-toast-dismissed';
const AUTO_HIDE_MS = 8500;
const REQUEST_TIMEOUT_MS = 2200;
const COUNTRY_CODE_RE = /^[A-Z]{2}$/;
const BOT_UA_RE =
  /bot|crawl|spider|slurp|yandex|google|bing|duckduck|telegram|whatsapp|vkshare|facebookexternalhit/i;

const GEO_ENDPOINTS = [
  'https://api.country.is/',
  'https://get.geojs.io/v1/ip/country.json',
] as const;

interface VpnToastProps {
  /** Скрывать уведомление, пока открыта шторка записи */
  suppressed?: boolean;
}

function wasDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

function markDismissed(): void {
  try {
    window.sessionStorage.setItem(DISMISS_KEY, '1');
  } catch {
    // ignore private-mode storage limits
  }
}

async function fetchCountryCode(
  url: string,
  outerSignal: AbortSignal
): Promise<string | null> {
  const controller = new AbortController();
  const onOuterAbort = () => controller.abort();
  outerSignal.addEventListener('abort', onOuterAbort, { once: true });
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    if (!data || typeof data !== 'object' || !('country' in data)) return null;
    const raw = (data as { country?: unknown }).country;
    if (typeof raw !== 'string') return null;
    const code = raw.trim().toUpperCase();
    return COUNTRY_CODE_RE.test(code) ? code : null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
    outerSignal.removeEventListener('abort', onOuterAbort);
  }
}

async function detectCountry(signal: AbortSignal): Promise<string | null> {
  for (const endpoint of GEO_ENDPOINTS) {
    if (signal.aborted) return null;
    const code = await fetchCountryCode(endpoint, signal);
    if (code) return code;
  }
  return null;
}

/**
 * Компактное верхнее уведомление «Лучше без VPN».
 * Запускает проверку в фоне после первого кадра — не блокирует сайт
 * и не добавляет задержки клиентам из РФ.
 */
export function VpnToast({ suppressed = false }: VpnToastProps) {
  const [country, setCountry] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(AUTO_HIDE_MS);
  const startedAtRef = useRef<number>(0);

  const dismiss = useCallback(() => {
    setVisible(false);
    markDismissed();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (wasDismissed()) return;
    if (BOT_UA_RE.test(window.navigator.userAgent)) return;

    const controller = new AbortController();
    let idleId: number | null = null;
    let fallbackTimer: number | null = null;

    const runCheck = () => {
      void detectCountry(controller.signal).then((code) => {
        if (controller.signal.aborted) return;
        if (code && code !== 'RU') {
          setCountry(code);
          remainingRef.current = AUTO_HIDE_MS;
          setVisible(true);
        }
      });
    };

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof w.requestIdleCallback === 'function') {
      idleId = w.requestIdleCallback(runCheck, { timeout: 1400 });
    } else {
      fallbackTimer = window.setTimeout(runCheck, 600);
    }

    return () => {
      controller.abort();
      if (idleId !== null && typeof w.cancelIdleCallback === 'function') {
        w.cancelIdleCallback(idleId);
      }
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
      }
    };
  }, []);

  // Автоскрытие с паузой при наведении курсора или открытой шторке записи
  useEffect(() => {
    if (!visible || paused || suppressed) return;
    startedAtRef.current = Date.now();
    const timer = window.setTimeout(() => {
      setVisible(false);
      markDismissed();
    }, Math.max(400, remainingRef.current));

    return () => {
      window.clearTimeout(timer);
      const elapsed = Date.now() - startedAtRef.current;
      remainingRef.current = Math.max(0, remainingRef.current - elapsed);
    };
  }, [visible, paused, suppressed]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y < -22 || info.velocity.y < -160) {
      dismiss();
    }
  };

  const shouldShow = visible && !suppressed;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+62px)] z-40 flex justify-center px-3 sm:top-[calc(env(safe-area-inset-top)+66px)]"
      aria-live="polite"
    >
      <AnimatePresence>
        {shouldShow && (
          <motion.div
            key="vpn-toast"
            role="status"
            initial={{ opacity: 0, y: -22, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -18, scale: 0.97 }}
            transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
            drag="y"
            dragConstraints={{ top: -80, bottom: 0 }}
            dragElastic={{ top: 0.32, bottom: 0.06 }}
            dragSnapToOrigin
            onDragEnd={handleDragEnd}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="bar-solid card-alive pointer-events-auto relative flex w-full max-w-[366px] touch-pan-x items-center gap-3 overflow-hidden rounded-2xl border border-[#DDD8CE] py-2.5 pl-3.5 pr-2.5 shadow-[0_12px_32px_rgba(24,24,27,0.14)] dark:border-[#28282E] dark:shadow-[0_16px_42px_rgba(0,0,0,0.78)] sm:max-w-[356px]"
          >
            <CornerGlow variant="rim" />

            <div className="surface-inset relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#B5792E] dark:text-[#C88A3B]">
              <ShieldAlert className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
            </div>

            <div className="relative z-10 min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-[13px] font-semibold leading-tight tracking-[-0.01em] text-[#18181B] dark:text-[#F4F4F5]">
                  Лучше без VPN
                </span>
                {country && (
                  <span className="shrink-0 rounded border border-[#E4E0D8] px-1 py-px font-mono text-[9px] leading-none tracking-[0.14em] text-[#78716C] uppercase dark:border-[#2A2A30] dark:text-[#8E8E97]">
                    {country}
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-[11px] leading-tight text-[#57534E] dark:text-[#A1A1AA]">
                Так сайт и запись работают стабильнее
              </p>
            </div>

            <button
              type="button"
              onClick={dismiss}
              aria-label="Скрыть уведомление"
              className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#78716C] transition-colors hover:bg-[#F4F1EA] hover:text-[#18181B] active:scale-[0.95] dark:text-[#8E8E97] dark:hover:bg-[#222226] dark:hover:text-[#F4F4F5]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2} />
            </button>

            {/* Тонкий индикатор автоскрытия вдоль нижней кромки */}
            <span
              aria-hidden="true"
              style={{
                animationDuration: `${AUTO_HIDE_MS}ms`,
                animationPlayState: paused || suppressed ? 'paused' : 'running',
              }}
              className="vpn-toast-bar pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-[#B5792E]/70 dark:bg-[#C88A3B]/75"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
