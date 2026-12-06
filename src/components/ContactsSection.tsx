import { useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Send,
  TrainFront,
} from 'lucide-react';
import { BARBERSHOP_INFO } from '../data/barbershop';

export function ContactsSection() {
  const [copied, setCopied] = useState(false);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(BARBERSHOP_INFO.addressFull);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback без clipboard API
      setCopied(false);
    }
  };

  return (
    <section
      id="contacts"
      className="scroll-mt-24 px-4 py-10 sm:px-6 sm:py-16"
    >
      <div className="mx-auto w-full max-w-5xl">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A66E28] dark:text-[#C88A3B] transition-colors duration-500">
          Как нас найти
        </p>
        <h2 className="mt-1.5 font-display text-3xl font-bold uppercase tracking-[0.03em] text-[#18181B] dark:text-[#FAFAFA] sm:text-4xl transition-colors duration-500">
          Адрес и контакты
        </h2>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {/* Карточка адреса */}
          <div
            className={[
              'flex flex-col justify-between rounded-2xl border p-5 sm:p-6',
              'backdrop-blur-md transition-colors duration-500',
              'bg-white/80 border-stone-200/80',
              'dark:bg-zinc-950/75 dark:border-white/10',
            ].join(' ')}
          >
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#A66E28]/10 text-[#A66E28] dark:bg-[#C88A3B]/15 dark:text-[#C88A3B]">
                  <MapPin className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Адрес
                  </div>
                  <p className="mt-0.5 text-base font-bold leading-snug text-[#18181B] dark:text-[#FAFAFA]">
                    {BARBERSHOP_INFO.addressFull}
                  </p>
                  <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                    {BARBERSHOP_INFO.buildingNote}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#A66E28]/10 text-[#A66E28] dark:bg-[#C88A3B]/15 dark:text-[#C88A3B]">
                  <TrainFront className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Ближайшее метро
                  </div>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {BARBERSHOP_INFO.metro.map((m) => (
                      <span
                        key={m.name}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200/90 bg-stone-100/70 px-2.5 py-1 text-xs font-semibold text-zinc-800 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200"
                      >
                        <span className="h-2 w-2 rounded-full bg-lime-500" />
                        <span>м. {m.name}</span>
                        <span className="text-zinc-500 dark:text-zinc-400 font-normal">
                          · {m.walk}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#A66E28]/10 text-[#A66E28] dark:bg-[#C88A3B]/15 dark:text-[#C88A3B]">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Режим работы
                  </div>
                  <p className="mt-0.5 text-sm font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                    {BARBERSHOP_INFO.hoursLabel}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#A66E28]/10 text-[#A66E28] dark:bg-[#C88A3B]/15 dark:text-[#C88A3B]">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Оплата
                  </div>
                  <p className="mt-0.5 text-sm text-zinc-700 dark:text-zinc-300">
                    {BARBERSHOP_INFO.paymentMethods.join(' · ')}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <a
                href={BARBERSHOP_INFO.links.yandexRoute}
                target="_blank"
                rel="noopener noreferrer"
                className={[
                  'inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold',
                  'touch-manipulation active:scale-[0.98] transition-colors',
                  'bg-[#A66E28] text-white hover:bg-[#8E5D20]',
                  'dark:bg-[#C88A3B] dark:text-zinc-950 dark:hover:bg-[#D89D4E]',
                ].join(' ')}
              >
                <Navigation className="h-4 w-4" />
                <span>Построить маршрут</span>
              </a>

              <button
                type="button"
                onClick={handleCopyAddress}
                aria-label="Скопировать адрес"
                className={[
                  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold',
                  'touch-manipulation active:scale-[0.98] transition-colors',
                  'border-stone-300/80 bg-stone-100/80 text-zinc-800 hover:border-[#A66E28]',
                  'dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-100 dark:hover:border-[#C88A3B]',
                ].join(' ')}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-500" />
                    <span>Скопировано</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span className="hidden sm:inline">Копировать</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Карточка связи и честных ссылок на карты */}
          <div className="flex flex-col gap-4">
            <div
              className={[
                'rounded-2xl border p-5 sm:p-6 backdrop-blur-md transition-colors duration-500',
                'bg-white/80 border-stone-200/80',
                'dark:bg-zinc-950/75 dark:border-white/10',
              ].join(' ')}
            >
              <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Прямая связь
              </div>
              <a
                href={BARBERSHOP_INFO.phoneHref}
                className="mt-2 inline-flex min-h-[44px] items-center gap-2.5 font-mono text-xl font-bold tracking-tight text-[#18181B] hover:text-[#A66E28] dark:text-[#FAFAFA] dark:hover:text-[#C88A3B] sm:text-2xl transition-colors"
              >
                <Phone className="h-5 w-5 text-[#A66E28] dark:text-[#C88A3B]" />
                <span>{BARBERSHOP_INFO.phoneDisplay}</span>
              </a>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Позвоните или напишите, если хотите уточнить детали визита или перенести запись.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <a
                  href={BARBERSHOP_INFO.links.telegram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-stone-300/80 bg-stone-100/80 px-3 text-sm font-semibold text-[#18181B] hover:border-sky-500/60 dark:border-white/10 dark:bg-white/[0.05] dark:text-[#FAFAFA] transition-colors"
                >
                  <Send className="h-4 w-4 text-sky-500" />
                  <span>Telegram</span>
                </a>
                <a
                  href={BARBERSHOP_INFO.links.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-stone-300/80 bg-stone-100/80 px-3 text-sm font-semibold text-[#18181B] hover:border-emerald-500/60 dark:border-white/10 dark:bg-white/[0.05] dark:text-[#FAFAFA] transition-colors"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-500" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>

            {/* Честные внешние ссылки на независимые площадки (без блока отзывов и без накрученных цифр) */}
            <div
              className={[
                'flex-1 rounded-2xl border p-5 sm:p-6 backdrop-blur-md transition-colors duration-500',
                'bg-white/80 border-stone-200/80',
                'dark:bg-zinc-950/75 dark:border-white/10',
              ].join(' ')}
            >
              <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Мы на картах
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                Мы не публикуем на сайте скопированные отзывы — актуальные мнения гостей и карточку организации можно открыть напрямую на картах:
              </p>

              <div className="mt-4 flex flex-col gap-2.5">
                <a
                  href={BARBERSHOP_INFO.links.yandexReviews}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center justify-between gap-2 rounded-xl border border-stone-300/80 bg-stone-100/75 px-4 text-sm font-semibold text-[#18181B] hover:border-[#A66E28] dark:border-white/10 dark:bg-white/[0.04] dark:text-[#FAFAFA] dark:hover:border-[#C88A3B] transition-colors"
                >
                  <span>Почитать отзывы о нас на Яндекс.Картах</span>
                  <ExternalLink className="h-4 w-4 shrink-0 text-[#A66E28] dark:text-[#C88A3B]" />
                </a>
                <a
                  href={BARBERSHOP_INFO.links.twoGisReviews}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center justify-between gap-2 rounded-xl border border-stone-300/80 bg-stone-100/75 px-4 text-sm font-semibold text-[#18181B] hover:border-[#A66E28] dark:border-white/10 dark:bg-white/[0.04] dark:text-[#FAFAFA] dark:hover:border-[#C88A3B] transition-colors"
                >
                  <span>Открыть карточку и отзывы в 2ГИС</span>
                  <ExternalLink className="h-4 w-4 shrink-0 text-[#A66E28] dark:text-[#C88A3B]" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
