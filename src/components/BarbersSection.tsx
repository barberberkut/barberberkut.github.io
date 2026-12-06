import { motion } from 'framer-motion';
import { BARBERS } from '../data/barbershop';

interface BarbersSectionProps {
  onSelectBarberForBooking: (barberId: string) => void;
}

const EASE_LUX: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function BarbersSection({
  onSelectBarberForBooking,
}: BarbersSectionProps) {
  return (
    <section
      id="barbers"
      className="scroll-mt-20 px-4 py-8 sm:px-6 sm:py-12"
    >
      <div className="mx-auto max-w-4xl">
        <motion.h2
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.55, ease: EASE_LUX }}
          className="font-sans text-xl font-semibold tracking-tight text-[#0A0A0A] dark:text-white"
        >
          Мастера
        </motion.h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {BARBERS.map((barber, idx) => (
            <motion.div
              key={barber.id}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: idx * 0.06, ease: EASE_LUX }}
              className="surface-fade razor-sheen flex items-center justify-between gap-3 rounded-3xl p-4 sm:flex-col sm:items-start sm:p-5"
            >
              <div className="flex min-w-0 items-center gap-3 sm:w-full">
                {barber.photoUrl ? (
                  <img
                    src={barber.photoUrl}
                    alt={barber.name}
                    className="h-12 w-12 shrink-0 rounded-2xl border-t border-r border-black/15 object-cover grayscale dark:border-white/20"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-bl from-black/[0.14] via-black/[0.05] to-transparent border-t border-r border-black/25 text-sm font-semibold tracking-wider text-black dark:from-white/[0.18] dark:via-white/[0.06] dark:border-white/25 dark:text-white">
                    {barber.initials}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-[#0A0A0A] dark:text-white">
                    {barber.name}
                  </h3>
                  <div className="text-xs text-black/65 dark:text-white/65">
                    {barber.role}
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className="hidden self-start font-mono text-[10px] tracking-widest text-black/35 dark:text-white/35 sm:inline"
                >
                  0{idx + 1}
                </span>
              </div>

              <p className="hidden text-xs leading-relaxed text-black/70 dark:text-white/70 sm:block">
                {barber.focus}
              </p>

              <button
                type="button"
                onClick={() => onSelectBarberForBooking(barber.id)}
                className="btn-ghost-fade shrink-0 inline-flex h-10 items-center justify-center rounded-2xl px-4 text-xs font-medium touch-manipulation sm:mt-auto sm:w-full"
              >
                Выбрать
              </button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
