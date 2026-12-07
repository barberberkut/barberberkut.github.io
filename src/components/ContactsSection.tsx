import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { BARBERSHOP_INFO } from '../data/barbershop';
import { CornerGlow } from './ui/CornerGlow';

export function ContactsSection() {
  const { isDark } = useTheme();
  const [copied, setCopied] = useState(false);

  const mapWidgetSrc = `https://yandex.ru/map-widget/v1/?ll=37.741853%2C55.652437&z=16&oid=22175258080&ol=biz${
    isDark ? '&theme=dark' : ''
  }`;

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(BARBERSHOP_INFO.addressFull);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      id="contacts"
      className="scroll-mt-16 px-4 py-5 sm:px-6 sm:py-9"
    >
      <div className="mx-auto max-w-4xl">
        <div>
          <div className="mb-1 font-mono text-[10px] uppercase tracking-[0.2em] opacity-40">
            04 / ЛОКАЦИЯ
          </div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-[#18181B] dark:text-[#F4F4F5] sm:text-xl">
            Контакты
          </h2>
        </div>

        <div className="mt-3.5 grid gap-2.5 sm:gap-3 md:grid-cols-2">
          <div className="card-solid card-alive relative flex min-w-0 flex-col justify-between gap-4 overflow-hidden rounded-2xl p-4 text-sm sm:p-5">
            <CornerGlow delaySec={-1.1} />
            <div className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-[#78716C] dark:text-[#76767F]">
                    Адрес
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-40">
                    01 / ТОЧКА
                  </span>
                </div>
                <div className="mt-1 font-medium text-[#18181B] dark:text-[#F4F4F5]">
                  {BARBERSHOP_INFO.addressFull}
                </div>
                <div className="mt-0.5 text-xs text-[#57534E] dark:text-[#A1A1AA]">
                  {BARBERSHOP_INFO.buildingNote}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-[#78716C] dark:text-[#76767F]">
                  Метро
                </div>
                <div className="mt-1 text-[13px] text-[#18181B] dark:text-[#F4F4F5]">
                  {BARBERSHOP_INFO.metro
                    .map((m) => `${m.name} (${m.walk})`)
                    .join(' · ')}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-[#E4E0D8] pt-3.5 dark:border-[#222226]">
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[#78716C] dark:text-[#76767F]">
                    Режим работы
                  </div>
                  <div className="mt-1 text-[13px] font-medium text-[#18181B] dark:text-[#F4F4F5]">
                    10:00–22:00
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[#78716C] dark:text-[#76767F]">
                    Оплата
                  </div>
                  <div className="mt-1 text-[13px] text-[#57534E] dark:text-[#A1A1AA]">
                    {BARBERSHOP_INFO.paymentMethods.join(', ')}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <a
                href={BARBERSHOP_INFO.links.yandexRoute}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary inline-flex h-10 flex-1 items-center justify-center rounded-xl px-4 text-xs touch-manipulation"
              >
                Маршрут
              </a>
              <button
                type="button"
                onClick={handleCopyAddress}
                className="btn-secondary inline-flex h-10 items-center justify-center rounded-xl px-4 text-xs touch-manipulation"
              >
                {copied ? 'Скопировано' : 'Копировать'}
              </button>
            </div>
          </div>

          <div className="card-solid card-alive relative flex min-w-0 flex-col justify-between gap-4 overflow-hidden rounded-2xl p-4 sm:p-5">
            <CornerGlow origin="tr" delaySec={-5.4} />
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#78716C] dark:text-[#76767F]">
                  Телефон
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-40">
                  02 / СВЯЗЬ
                </span>
              </div>
              <a
                href={BARBERSHOP_INFO.phoneHref}
                className="mt-1 inline-block font-mono text-lg font-semibold tracking-tight tabular-nums text-[#18181B] transition-colors hover:text-[#B5792E] dark:text-[#F4F4F5] dark:hover:text-[#C88A3B] sm:text-xl"
              >
                {BARBERSHOP_INFO.phoneDisplay}
              </a>

              <div className="mt-3 flex gap-2">
                <a
                  href={BARBERSHOP_INFO.links.telegram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-xl px-3 text-xs touch-manipulation"
                >
                  <span>Telegram</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#78716C] dark:text-[#8A8A94]" />
                </a>
                <a
                  href={BARBERSHOP_INFO.links.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-xl px-3 text-xs touch-manipulation"
                >
                  <span>WhatsApp</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#78716C] dark:text-[#8A8A94]" />
                </a>
              </div>
            </div>

            <div className="border-t border-[#E4E0D8] pt-3.5 dark:border-[#222226]">
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#78716C] dark:text-[#76767F]">
                Отзывы на картах
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <a
                  href={BARBERSHOP_INFO.links.yandexReviews}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary flex h-10 items-center justify-between rounded-xl px-3 text-xs touch-manipulation"
                >
                  <span>Яндекс.Карты</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#78716C] dark:text-[#8A8A94]" />
                </a>
                <a
                  href={BARBERSHOP_INFO.links.twoGisReviews}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary flex h-10 items-center justify-between rounded-xl px-3 text-xs touch-manipulation"
                >
                  <span>2ГИС</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#78716C] dark:text-[#8A8A94]" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Интерактивная Яндекс.Карта в матовой рамке */}
        <div className="card-solid card-alive relative mt-2.5 overflow-hidden rounded-2xl sm:mt-3">
          <CornerGlow variant="rim" delaySec={-3.6} />
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E0D8] px-4 py-2.5 dark:border-[#222226] sm:px-5">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-40">
                03 / КАРТА
              </span>
              <span className="font-medium text-[#18181B] dark:text-[#F4F4F5]">
                {BARBERSHOP_INFO.addressShort}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <a
                href={BARBERSHOP_INFO.links.yandexOrg}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#57534E] transition-colors hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
              >
                <span>Яндекс.Карты</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <a
                href={BARBERSHOP_INFO.links.twoGis}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#57534E] transition-colors hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
              >
                <span>2ГИС</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
          <div className="relative h-[260px] w-full bg-[#EFECE5] dark:bg-[#101012] sm:h-[320px]">
            <iframe
              key={isDark ? 'ymap-dark' : 'ymap-light'}
              title="Барбершоп БЕРКУТ на Яндекс.Картах — Москва, Люблинская ул., 102А"
              src={mapWidgetSrc}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
              className="block h-full w-full border-0"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
