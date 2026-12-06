import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { BARBERSHOP_INFO } from '../data/barbershop';

export function ContactsSection() {
  const [copied, setCopied] = useState(false);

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
      className="scroll-mt-16 px-4 py-6 sm:px-6 sm:py-10"
    >
      <div className="mx-auto max-w-4xl">
        <div className="rounded-lg border border-black/10 bg-white/85 backdrop-blur-md transition-colors duration-300 dark:border-white/10 dark:bg-[#09090B]/85">
          <div className="border-b border-black/10 px-4 py-4 dark:border-white/10 sm:px-6 sm:py-5">
            <h2 className="font-display text-2xl font-bold uppercase tracking-[0.04em] text-zinc-950 dark:text-white sm:text-3xl">
              Контакты
            </h2>
          </div>

          <div className="grid divide-y divide-black/10 dark:divide-white/10 md:grid-cols-2 md:divide-x md:divide-y-0">
            {/* Адрес и режим */}
            <div className="space-y-4 p-4 text-sm sm:p-6">
              <div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">Адрес</div>
                <div className="mt-0.5 font-medium text-zinc-950 dark:text-white">
                  {BARBERSHOP_INFO.addressFull}
                </div>
                <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {BARBERSHOP_INFO.buildingNote}
                </div>
              </div>

              <div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">Метро</div>
                <div className="mt-0.5 text-zinc-900 dark:text-zinc-200">
                  {BARBERSHOP_INFO.metro
                    .map((m) => `${m.name} (${m.walk})`)
                    .join(', ')}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">
                    Режим работы
                  </div>
                  <div className="mt-0.5 font-medium text-zinc-950 dark:text-white">
                    10:00–22:00
                  </div>
                </div>
                <div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">
                    Оплата
                  </div>
                  <div className="mt-0.5 text-zinc-900 dark:text-zinc-200">
                    {BARBERSHOP_INFO.paymentMethods.join(', ')}
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <a
                  href={BARBERSHOP_INFO.links.yandexRoute}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-md bg-zinc-950 px-4 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors"
                >
                  Маршрут
                </a>
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="inline-flex h-10 items-center justify-center rounded-md border border-black/15 px-4 text-xs font-medium text-zinc-900 hover:bg-black/5 dark:border-white/15 dark:text-zinc-100 dark:hover:bg-white/10 transition-colors"
                >
                  {copied ? 'Скопировано' : 'Копировать адрес'}
                </button>
              </div>
            </div>

            {/* Связь и карты */}
            <div className="flex flex-col justify-between gap-5 p-4 sm:p-6">
              <div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Телефон
                </div>
                <a
                  href={BARBERSHOP_INFO.phoneHref}
                  className="mt-1 inline-block font-mono text-xl font-semibold tracking-tight text-zinc-950 hover:underline dark:text-white"
                >
                  {BARBERSHOP_INFO.phoneDisplay}
                </a>

                <div className="mt-3 flex gap-2">
                  <a
                    href={BARBERSHOP_INFO.links.telegram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-md border border-black/15 px-3 text-xs font-medium text-zinc-950 hover:bg-black/5 dark:border-white/15 dark:text-white dark:hover:bg-white/10 transition-colors"
                  >
                    <span>Telegram</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                  </a>
                  <a
                    href={BARBERSHOP_INFO.links.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-md border border-black/15 px-3 text-xs font-medium text-zinc-950 hover:bg-black/5 dark:border-white/15 dark:text-white dark:hover:bg-white/10 transition-colors"
                  >
                    <span>WhatsApp</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                  </a>
                </div>
              </div>

              <div className="border-t border-black/10 pt-4 dark:border-white/10">
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Отзывы на картах
                </div>
                <div className="mt-2 divide-y divide-black/10 border-y border-black/10 dark:divide-white/10 dark:border-white/10">
                  <a
                    href={BARBERSHOP_INFO.links.yandexReviews}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-10 items-center justify-between text-xs font-medium text-zinc-900 hover:underline dark:text-zinc-100"
                  >
                    <span>Яндекс.Карты</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                  </a>
                  <a
                    href={BARBERSHOP_INFO.links.twoGisReviews}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-10 items-center justify-between text-xs font-medium text-zinc-900 hover:underline dark:text-zinc-100"
                  >
                    <span>2ГИС</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
