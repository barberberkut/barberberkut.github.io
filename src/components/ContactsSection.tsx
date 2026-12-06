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
      className="scroll-mt-20 px-4 py-6 sm:px-6 sm:py-10"
    >
      <div className="mx-auto max-w-4xl">
        <h2 className="font-sans text-xl font-semibold tracking-tight text-[#191612] dark:text-[#F7F5F0]">
          Контакты
        </h2>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {/* Адрес и режим */}
          <div className="surface-fade flex flex-col justify-between gap-5 rounded-3xl p-5 text-sm sm:p-6">
            <div className="space-y-4">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-[#191612]/50 dark:text-[#F7F5F0]/50">
                  Адрес
                </div>
                <div className="mt-1 font-medium text-[#191612] dark:text-[#F7F5F0]">
                  {BARBERSHOP_INFO.addressFull}
                </div>
                <div className="mt-0.5 text-xs text-[#191612]/55 dark:text-[#F7F5F0]/55">
                  {BARBERSHOP_INFO.buildingNote}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-[#191612]/50 dark:text-[#F7F5F0]/50">
                  Метро
                </div>
                <div className="mt-1 text-[#191612]/85 dark:text-[#F7F5F0]/85">
                  {BARBERSHOP_INFO.metro
                    .map((m) => `${m.name} (${m.walk})`)
                    .join(', ')}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[#191612]/50 dark:text-[#F7F5F0]/50">
                    Режим работы
                  </div>
                  <div className="mt-1 font-medium text-[#191612] dark:text-[#F7F5F0]">
                    10:00–22:00
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[#191612]/50 dark:text-[#F7F5F0]/50">
                    Оплата
                  </div>
                  <div className="mt-1 text-[#191612]/85 dark:text-[#F7F5F0]/85">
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
                className="btn-bronze-fade inline-flex h-10 flex-1 items-center justify-center rounded-2xl px-4 text-xs font-semibold"
              >
                Маршрут
              </a>
              <button
                type="button"
                onClick={handleCopyAddress}
                className="btn-ghost-fade inline-flex h-10 items-center justify-center rounded-2xl px-4 text-xs font-medium"
              >
                {copied ? 'Скопировано' : 'Копировать'}
              </button>
            </div>
          </div>

          {/* Связь и карты */}
          <div className="surface-fade flex flex-col justify-between gap-5 rounded-3xl p-5 sm:p-6">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#191612]/50 dark:text-[#F7F5F0]/50">
                Телефон
              </div>
              <a
                href={BARBERSHOP_INFO.phoneHref}
                className="mt-1 inline-block font-mono text-xl font-semibold tracking-tight text-[#191612] hover:text-[#7D511B] dark:text-[#F7F5F0] dark:hover:text-[#E6B875] transition-colors"
              >
                {BARBERSHOP_INFO.phoneDisplay}
              </a>

              <div className="mt-3.5 flex gap-2">
                <a
                  href={BARBERSHOP_INFO.links.telegram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost-fade inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-2xl px-3 text-xs font-medium"
                >
                  <span>Telegram</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                </a>
                <a
                  href={BARBERSHOP_INFO.links.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost-fade inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-2xl px-3 text-xs font-medium"
                >
                  <span>WhatsApp</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                </a>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#191612]/50 dark:text-[#F7F5F0]/50">
                Отзывы на картах
              </div>
              <div className="mt-2.5 flex flex-col gap-2">
                <a
                  href={BARBERSHOP_INFO.links.yandexReviews}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="surface-fade-soft flex h-10 items-center justify-between rounded-2xl px-3.5 text-xs font-medium text-[#191612]/85 hover:text-[#191612] dark:text-[#F7F5F0]/85 dark:hover:text-[#F7F5F0] transition-colors"
                >
                  <span>Яндекс.Карты</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                </a>
                <a
                  href={BARBERSHOP_INFO.links.twoGisReviews}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="surface-fade-soft flex h-10 items-center justify-between rounded-2xl px-3.5 text-xs font-medium text-[#191612]/85 hover:text-[#191612] dark:text-[#F7F5F0]/85 dark:hover:text-[#F7F5F0] transition-colors"
                >
                  <span>2ГИС</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
