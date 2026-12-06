import { BARBERS } from '../data/barbershop';

interface BarbersSectionProps {
  onSelectBarberForBooking: (barberId: string) => void;
}

export function BarbersSection({
  onSelectBarberForBooking,
}: BarbersSectionProps) {
  return (
    <section
      id="barbers"
      className="scroll-mt-16 px-4 py-6 sm:px-6 sm:py-10"
    >
      <div className="mx-auto max-w-4xl">
        <div className="rounded-lg border border-black/10 bg-white/85 backdrop-blur-md transition-colors duration-300 dark:border-white/10 dark:bg-[#09090B]/85">
          <div className="border-b border-black/10 px-4 py-4 dark:border-white/10 sm:px-6 sm:py-5">
            <h2 className="font-display text-2xl font-bold uppercase tracking-[0.04em] text-zinc-950 dark:text-white sm:text-3xl">
              Мастера
            </h2>
          </div>

          <div className="grid divide-y divide-black/10 dark:divide-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {BARBERS.map((barber) => (
              <div
                key={barber.id}
                className="flex items-center justify-between gap-3 p-4 sm:flex-col sm:items-start sm:p-5"
              >
                <div className="flex min-w-0 items-center gap-3 sm:w-full">
                  {barber.photoUrl ? (
                    <img
                      src={barber.photoUrl}
                      alt={barber.name}
                      className="h-11 w-11 shrink-0 rounded-md border border-black/10 object-cover grayscale dark:border-white/10"
                    />
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-black/15 bg-zinc-100 font-display text-base font-bold tracking-wider text-zinc-900 dark:border-white/15 dark:bg-zinc-900 dark:text-white">
                      {barber.initials}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-zinc-950 dark:text-white">
                      {barber.name}
                    </h3>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400">
                      {barber.role}
                    </div>
                  </div>
                </div>

                <p className="hidden text-xs text-zinc-600 dark:text-zinc-400 sm:block">
                  {barber.focus}
                </p>

                <button
                  type="button"
                  onClick={() => onSelectBarberForBooking(barber.id)}
                  className="shrink-0 inline-flex h-9 items-center justify-center rounded-md border border-black/15 px-3.5 text-xs font-semibold text-zinc-950 hover:bg-zinc-950 hover:text-white dark:border-white/15 dark:text-white dark:hover:bg-white dark:hover:text-zinc-950 transition-colors touch-manipulation sm:mt-auto sm:w-full"
                >
                  Записаться
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
