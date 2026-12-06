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
      className="scroll-mt-20 px-4 py-6 sm:px-6 sm:py-10"
    >
      <div className="mx-auto max-w-4xl">
        <h2 className="font-sans text-xl font-semibold tracking-tight text-[#191612] dark:text-[#F7F5F0]">
          Мастера
        </h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {BARBERS.map((barber) => (
            <div
              key={barber.id}
              className="surface-fade flex items-center justify-between gap-3 rounded-3xl p-4 sm:flex-col sm:items-start sm:p-5"
            >
              <div className="flex min-w-0 items-center gap-3 sm:w-full">
                {barber.photoUrl ? (
                  <img
                    src={barber.photoUrl}
                    alt={barber.name}
                    className="h-12 w-12 shrink-0 rounded-2xl border-t border-r border-white/20 object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-bl from-[#C88A3B]/25 via-[#C88A3B]/10 to-transparent border-t border-r border-[#C88A3B]/35 text-sm font-semibold tracking-wider text-[#6E491E] dark:text-[#E6B875]">
                    {barber.initials}
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-[#191612] dark:text-[#F7F5F0]">
                    {barber.name}
                  </h3>
                  <div className="text-xs text-[#191612]/55 dark:text-[#F7F5F0]/55">
                    {barber.role}
                  </div>
                </div>
              </div>

              <p className="hidden text-xs leading-relaxed text-[#191612]/65 dark:text-[#F7F5F0]/65 sm:block">
                {barber.focus}
              </p>

              <button
                type="button"
                onClick={() => onSelectBarberForBooking(barber.id)}
                className="btn-ghost-fade shrink-0 inline-flex h-10 items-center justify-center rounded-2xl px-4 text-xs font-medium touch-manipulation sm:mt-auto sm:w-full"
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
