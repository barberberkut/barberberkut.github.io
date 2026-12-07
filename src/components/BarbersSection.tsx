import { BARBERS } from '../data/barbershop';
import { CornerGlow } from './ui/CornerGlow';

export function BarbersSection() {
  const isSingle = BARBERS.length === 1;

  return (
    <section
      id="barbers"
      className="scroll-mt-16 px-4 py-5 sm:px-6 sm:py-9"
    >
      <div className="mx-auto max-w-4xl">
        <div>
          <div className="mb-1 font-mono text-[10px] uppercase tracking-[0.2em] opacity-40">
            {isSingle ? '03 / МАСТЕР' : '03 / МАСТЕРА'}
          </div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-[#F4F4F5] sm:text-xl">
            {isSingle ? 'Мастер' : 'Мастера'}
          </h2>
        </div>

        <div
          className={[
            'mt-3.5 grid gap-2.5 sm:gap-3',
            isSingle
              ? 'grid-cols-1'
              : BARBERS.length === 2
                ? 'sm:grid-cols-2'
                : 'sm:grid-cols-3',
          ].join(' ')}
        >
          {BARBERS.map((barber, idx) => (
            <div
              key={barber.id}
              className={[
                'card-solid card-alive relative flex min-w-0 items-center justify-between gap-4 overflow-hidden rounded-2xl p-4 sm:p-5',
                !isSingle ? 'sm:flex-col sm:items-start sm:p-4' : '',
              ].join(' ')}
            >
              <CornerGlow
                variant={isSingle ? 'wide' : 'default'}
                delaySec={idx * -3.2}
              />

              {!isSingle && (
                <div className="hidden w-full items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] opacity-40 sm:flex">
                  <span>BRB-{String(idx + 1).padStart(2, '0')}</span>
                  <span>{barber.role}</span>
                </div>
              )}

              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                {barber.photoUrl ? (
                  <img
                    src={barber.photoUrl}
                    alt={barber.name}
                    className="h-12 w-12 shrink-0 rounded-xl border border-[#222226] object-cover"
                  />
                ) : (
                  <div className="surface-inset flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-semibold tracking-wider text-[#C88A3B]">
                    {barber.initials}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="mb-0.5 font-mono text-[10px] uppercase tracking-[0.2em] opacity-40 sm:hidden">
                    BRB-{String(idx + 1).padStart(2, '0')} / {barber.role}
                  </div>
                  <h3 className="truncate text-sm font-semibold text-[#F4F4F5] sm:text-base">
                    {barber.name}
                  </h3>
                  <p className="mt-0.5 truncate text-xs text-[#A1A1AA] sm:whitespace-normal">
                    {barber.focus}
                  </p>
                </div>
              </div>

              {isSingle && (
                <div className="hidden shrink-0 items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] opacity-40 sm:flex">
                  <span>BRB-01</span>
                  <span>·</span>
                  <span>{barber.role}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
