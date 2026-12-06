import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { BARBERSHOP_INFO, SERVICES, WORK_PHOTOS, formatPrice } from '../data/barbershop';
import type { WorkPhoto } from '../types';

interface WorksGalleryProps {
  onBookService: (serviceId: string) => void;
}

const EASE_LUX: [number, number, number, number] = [0.16, 1, 0.3, 1];

const SLIDE_VARIANTS = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir === 0 ? 0 : dir > 0 ? 36 : -36,
    scale: dir === 0 ? 0.94 : 0.985,
  }),
  center: { opacity: 1, x: 0, scale: 1 },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir === 0 ? 0 : dir > 0 ? -36 : 36,
    scale: 0.985,
  }),
};

export function WorksGallery({ onBookService }: WorksGalleryProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [slideDir, setSlideDir] = useState<number>(0);

  const activePhoto: WorkPhoto | null =
    activeIndex !== null ? WORK_PHOTOS[activeIndex] ?? null : null;

  const activeService = activePhoto
    ? SERVICES.find((s) => s.id === activePhoto.serviceId) ?? null
    : null;

  const openPhoto = useCallback((idx: number) => {
    setSlideDir(0);
    setActiveIndex(idx);
  }, []);

  const closePhoto = useCallback(() => {
    setActiveIndex(null);
  }, []);

  const stepPhoto = useCallback((delta: number) => {
    setSlideDir(delta);
    setActiveIndex((prev) => {
      if (prev === null) return null;
      return (prev + delta + WORK_PHOTOS.length) % WORK_PHOTOS.length;
    });
  }, []);

  useEffect(() => {
    if (activeIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closePhoto();
      } else if (e.key === 'ArrowRight') {
        stepPhoto(1);
      } else if (e.key === 'ArrowLeft') {
        stepPhoto(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex, closePhoto, stepPhoto]);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x < -55 || info.velocity.x < -350) {
      stepPhoto(1);
    } else if (info.offset.x > 55 || info.velocity.x > 350) {
      stepPhoto(-1);
    } else if (info.offset.y > 95 || info.velocity.y > 450) {
      closePhoto();
    }
  };

  return (
    <section
      id="works"
      className="scroll-mt-20 px-4 py-8 sm:px-6 sm:py-12"
    >
      <div className="mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.55, ease: EASE_LUX }}
          className="flex items-end justify-between gap-3"
        >
          <div>
            <h2 className="font-sans text-xl font-semibold tracking-tight text-[#0A0A0A] dark:text-white">
              Работы
            </h2>
            <p className="mt-1 text-xs text-black/65 dark:text-white/65">
              Реальные стрижки гостей салона
            </p>
          </div>

          <a
            href={BARBERSHOP_INFO.links.yandexGallery}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-black/65 hover:text-black dark:text-white/65 dark:hover:text-white transition-colors"
          >
            <span>Яндекс.Карты</span>
            <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
          </a>
        </motion.div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3.5 md:grid-cols-4">
          {WORK_PHOTOS.map((photo, idx) => (
            <motion.button
              key={photo.id}
              type="button"
              onClick={() => openPhoto(idx)}
              aria-label={`Открыть фото: ${photo.title}`}
              initial={{
                opacity: 0,
                y: 14,
                clipPath: 'inset(8% 0% 0% 0% round 16px)',
              }}
              whileInView={{
                opacity: 1,
                y: 0,
                clipPath: 'inset(0% 0% 0% 0% round 16px)',
              }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{
                duration: 0.62,
                delay: (idx % 4) * 0.055,
                ease: EASE_LUX,
              }}
              className="group relative aspect-[3/4] w-full overflow-hidden rounded-2xl border-t border-r border-black/25 bg-black/10 text-left focus:outline-none focus-visible:ring-1 focus-visible:ring-black dark:border-white/25 dark:bg-white/5 dark:focus-visible:ring-white sm:rounded-3xl touch-manipulation"
            >
              <img
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="h-full w-full object-cover object-top grayscale contrast-[1.04] brightness-[0.96] transition-transform duration-700 ease-out will-change-transform group-hover:scale-[1.04] group-hover:contrast-[1.10] group-hover:brightness-100"
              />

              {/* Мягкая виньетка снизу для читаемой подписи без лишних плашек */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/90 via-black/40 to-transparent transition-opacity duration-500 sm:opacity-85 sm:group-hover:opacity-100"
              />

              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 right-3 hidden font-mono text-[10px] tracking-widest text-white/0 transition-all duration-300 group-hover:text-white/75 sm:inline"
              >
                {photo.indexLabel}
              </span>

              <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 sm:p-3.5">
                <div className="truncate text-xs font-medium text-white transition-transform duration-300 ease-out sm:group-hover:-translate-y-0.5">
                  {photo.title}
                </div>
                <div className="mt-0.5 hidden truncate text-[11px] text-white/65 opacity-0 transition-all duration-300 ease-out sm:block sm:translate-y-1 sm:group-hover:translate-y-0 sm:group-hover:opacity-100">
                  {photo.subtitle}
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Полноэкранный лайтбокс */}
      <AnimatePresence>
        {activePhoto && activeIndex !== null && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activePhoto.title}
            className="fixed inset-0 z-50 flex flex-col justify-between bg-[#060606] text-white"
          >
            <motion.div
              key="lightbox-bg"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={closePhoto}
              className="absolute inset-0"
            />

            {/* Верхняя строка */}
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="relative z-10 mx-auto flex w-full max-w-4xl items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2 sm:px-6"
            >
              <span className="font-mono text-xs tabular-nums tracking-widest text-white/70">
                {activePhoto.indexLabel} / 0{WORK_PHOTOS.length}
              </span>
              <button
                type="button"
                onClick={closePhoto}
                aria-label="Закрыть просмотр"
                className="flex h-10 w-10 items-center justify-center rounded-2xl border-t border-r border-white/25 bg-gradient-to-bl from-white/15 via-white/5 to-transparent text-white transition-colors hover:from-white/25 touch-manipulation"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </motion.div>

            {/* Фото + стрелки + свайп */}
            <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-4 py-2 sm:px-14">
              <button
                type="button"
                onClick={() => stepPhoto(-1)}
                aria-label="Предыдущее фото"
                className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 h-11 w-11 items-center justify-center rounded-2xl border-t border-r border-white/25 bg-gradient-to-bl from-white/15 via-white/5 to-transparent text-white transition-all hover:from-white/25 active:scale-95"
              >
                <ChevronLeft className="h-5 w-5" strokeWidth={1.6} />
              </button>

              <div className="relative flex h-full max-h-[72dvh] w-full max-w-[460px] items-center justify-center overflow-hidden">
                <AnimatePresence mode="wait" initial={false} custom={slideDir}>
                  <motion.div
                    key={activePhoto.id}
                    custom={slideDir}
                    variants={SLIDE_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.26, ease: EASE_LUX }}
                    drag="x"
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.18}
                    onDragEnd={handleDragEnd}
                    className="aspect-[3/4] max-h-[72dvh] w-auto max-w-full cursor-grab overflow-hidden rounded-3xl border-t border-r border-white/25 bg-black active:cursor-grabbing"
                  >
                    <img
                      src={activePhoto.src}
                      alt={activePhoto.alt}
                      width={activePhoto.width}
                      height={activePhoto.height}
                      draggable={false}
                      className="h-full w-full select-none object-cover object-top grayscale contrast-[1.06]"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>

              <button
                type="button"
                onClick={() => stepPhoto(1)}
                aria-label="Следующее фото"
                className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 h-11 w-11 items-center justify-center rounded-2xl border-t border-r border-white/25 bg-gradient-to-bl from-white/15 via-white/5 to-transparent text-white transition-all hover:from-white/25 active:scale-95"
              >
                <ChevronRight className="h-5 w-5" strokeWidth={1.6} />
              </button>
            </div>

            {/* Подпись + быстрая запись на такую же стрижку */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.22 }}
              className="relative z-10 mx-auto flex w-full max-w-md flex-col gap-3 px-4 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:max-w-lg sm:flex-row sm:items-center sm:justify-between sm:px-6"
            >
              <div className="flex items-center justify-between gap-3 sm:block">
                <div>
                  <div className="text-sm font-semibold text-white">
                    {activePhoto.title}
                  </div>
                  <div className="mt-0.5 text-xs text-white/60">
                    {activePhoto.subtitle}
                    {activeService ? ` · ${formatPrice(activeService.price)}` : ''}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:hidden">
                  <button
                    type="button"
                    onClick={() => stepPhoto(-1)}
                    aria-label="Предыдущее"
                    className="flex h-9 w-9 items-center justify-center rounded-2xl border-t border-r border-white/25 bg-white/10 text-white touch-manipulation"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepPhoto(1)}
                    aria-label="Следующее"
                    className="flex h-9 w-9 items-center justify-center rounded-2xl border-t border-r border-white/25 bg-white/10 text-white touch-manipulation"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const sid = activePhoto.serviceId;
                  closePhoto();
                  onBookService(sid);
                }}
                className="inline-flex h-11 shrink-0 items-center justify-center rounded-2xl border-t border-r border-white/95 bg-gradient-to-bl from-white via-white/90 to-white/65 px-5 text-xs font-semibold text-[#060606] transition-all hover:to-white/80 active:scale-[0.985] touch-manipulation"
              >
                Записаться на такую
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
