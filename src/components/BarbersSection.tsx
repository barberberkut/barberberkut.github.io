import { BARBERS } from '../data/barbershop';
import { CornerTicks } from './ui/CornerTicks';

interface BarbersSectionProps {
  onSelectBarberForBooking: (barberId: string) => void;
}

export function BarbersSection({
  onSelectBarberForBooking,
}: BarbersSectionProps) {
  return (
    <section
      id="barbers"
      className="scroll-mt-16 px-4 py-5 sm:px-6 sm:py-9"
    >
      <div className="mx-auto max-w-4xl">
        <div>
          <div className="mb-1 font-mono text-[10px] uppercase tracking-[0.2em] opacity-40">
            03 / МАСТЕРА
          </div>
          <h2 className="font-sans text-lg font-semibold tracking-tight text-[#18181B] dark:text-[#F4F4F5] sm:text-xl">
            Мастера
          </h2>
        </div>

        <div className="mt-3.5 grid gap-2.5 sm:grid-cols-3 sm:gap-3">
          {BARBERS.map((barber, idx) => (
            <div
              key={barber.id}
              className="card-solid relative flex min-w-0 items-center justify-between gap-3 rounded-2xl p-4 sm:flex-col sm:items-start sm:p-4"
            >
              <CornerTicks />

              <div className="hidden w-full items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] opacity-40 sm:flex">
                <span>BRB-{String(idx + 1).padStart(2, '0')}</span>
                <span>{barber.role}</span>
              </div>

              <div className="flex min-w-0 flex-1 items-center gap-3 sm:w-full">
                {barber.photoUrl ? (
                  <img
                    src={barber.photoUrl}
                    alt={barber.name}
                    className="h-11 w-11 shrink-0 rounded-xl border border-[#E4E0D8] object-cover grayscale dark:border-[#222226]"
                  />
                ) : (
                  <div className="surface-inset flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-semibold tracking-wider text-[#18181B] dark:text-[#C88A3B]">
                    {barber.initials}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="mb-0.5 font-mono text-[10px] uppercase tracking-[0.2em] opacity-40 sm:hidden">
                    BRB-{String(idx + 1).padStart(2, '0')} / {barber.role}
                  </div>
                  <div className="flex items-baseline gap-2">
                    <h3 className="truncate text-sm font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                      {barber.name}
                    </h3>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[#57534E] dark:text-[#A1A1AA] sm:whitespace-normal">
                    {barber.focus}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSelectBarberForBooking(barber.id)}
                className="btn-secondary inline-flex h-9 shrink-0 items-center justify-center rounded-xl px-3.5 text-xs touch-manipulation sm:mt-1 sm:h-10 sm:w-full"
              >
                Выбрать
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
