import { ArrowUpRight, Camera } from 'lucide-react';
import { BARBERS } from '../data/barbershop';
import type { Barber } from '../types';

interface BarbersSectionProps {
  onSelectBarberForBooking: (barberId: string) => void;
}

function BarberAvatarPlaceholder({ barber }: { barber: Barber }) {
  if (barber.photoUrl) {
    return (
      <div className="relative h-28 w-full overflow-hidden rounded-xl border border-stone-200/80 dark:border-white/10">
        <img
          src={barber.photoUrl}
          alt={barber.name}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={[
        'relative flex h-32 w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed',
        'transition-colors duration-500',
        'border-stone-300/90 bg-stone-100/70',
        'dark:border-white/15 dark:bg-white/[0.03]',
      ].join(' ')}
    >
      {/* Декоративная диагональная линия */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.07] dark:opacity-[0.09] bg-[radial-gradient(circle_at_50%_0%,#C88A3B,transparent_68%)]" />

      {/* Монограмма / инициалы */}
      <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-[#A66E28]/35 bg-[#A66E28]/10 font-display text-2xl font-bold tracking-wider text-[#A66E28] dark:border-[#C88A3B]/40 dark:bg-[#C88A3B]/15 dark:text-[#C88A3B] transition-colors duration-500">
        {barber.initials}
      </div>

      {/* Аккуратная плашка-плейсхолдер */}
      <span className="mt-2.5 inline-flex items-center gap-1 rounded-full border border-stone-300/80 bg-white/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:border-white/10 dark:bg-zinc-900/80 dark:text-zinc-400">
        <Camera className="h-3 w-3" />
        Фото мастера
      </span>
    </div>
  );
}

export function BarbersSection({
  onSelectBarberForBooking,
}: BarbersSectionProps) {
  return (
    <section
      id="barbers"
      className="scroll-mt-24 px-4 py-10 sm:px-6 sm:py-16"
    >
      <div className="mx-auto w-full max-w-5xl">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A66E28] dark:text-[#C88A3B] transition-colors duration-500">
          Команда
        </p>
        <h2 className="mt-1.5 font-display text-3xl font-bold uppercase tracking-[0.03em] text-[#18181B] dark:text-[#FAFAFA] sm:text-4xl transition-colors duration-500">
          Мастера барбершопа
        </h2>
        <p className="mt-1.5 max-w-xl text-sm text-zinc-600 dark:text-zinc-400">
          Без стоковых портретов — вместо заглушек здесь размещаются реальные фотографии мастеров.
        </p>

        {/* Горизонтальный свайп на мобильном, 3 колонки на десктопе */}
        <div className="no-scrollbar -mx-4 mt-6 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
          {BARBERS.map((barber) => (
            <div
              key={barber.id}
              className={[
                'snap-start flex w-[76vw] max-w-[290px] shrink-0 flex-col rounded-2xl border p-4 sm:w-auto sm:max-w-none',
                'backdrop-blur-md transition-colors duration-500',
                'bg-white/80 border-stone-200/80',
                'dark:bg-zinc-950/75 dark:border-white/10',
              ].join(' ')}
            >
              <BarberAvatarPlaceholder barber={barber} />

              <div className="mt-4 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#18181B] dark:text-[#FAFAFA]">
                    {barber.name}
                  </h3>
                  <span className="rounded-lg border border-[#A66E28]/30 bg-[#A66E28]/10 px-2 py-0.5 text-[11px] font-semibold text-[#A66E28] dark:border-[#C88A3B]/35 dark:bg-[#C88A3B]/15 dark:text-[#E2AC63]">
                    {barber.role}
                  </span>
                </div>
                <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                  {barber.focus}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onSelectBarberForBooking(barber.id)}
                className={[
                  'mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold',
                  'touch-manipulation active:scale-[0.98] transition-colors duration-200',
                  'border-stone-300/80 bg-stone-100/80 text-[#18181B] hover:border-[#A66E28] hover:text-[#A66E28]',
                  'dark:border-white/10 dark:bg-white/[0.05] dark:text-[#FAFAFA] dark:hover:border-[#C88A3B] dark:hover:text-[#C88A3B]',
                ].join(' ')}
              >
                <span>Записаться</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
