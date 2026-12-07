import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { BARBERSHOP_INFO, SERVICES, WORK_PHOTOS, formatPrice } from '../data/barbershop';
import type { WorkPhoto } from '../types';
import { CornerGlow } from './ui/CornerGlow';

interface WorksGalleryProps {
  onBookService: (serviceId: string) => void;
}

const EASE_SNAPPY: [number, number, number, number] = [0.16, 1, 0.3, 1];

const SLIDE_VARIANTS = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir === 0 ? 0 : dir > 0 ? 32 : -32,
    scale: dir === 0 ? 0.96 : 0.99,
  }),
  center: { opacity: 1, x: 0, scale: 1 },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir === 0 ? 0 : dir > 0 ? -32 : 32,
    scale: 0.99,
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
      className="scroll-mt-16 px-4 py-5 sm:px-6 sm:py-9"
    >
      <div className="mx-auto max-w-4xl">
        <div className="flex items-end justify-between gap-3">
          <div>
            <div className="mb-1 font-mono text-[10px] uppercase tracking-[0.2em] opacity-40">
              02 / РАБОТЫ
            </div>
            <h2 className="font-sans text-lg font-semibold tracking-tight text-[#18181B] dark:text-[#F4F4F5] sm:text-xl">
              Работы
            </h2>
            <p className="mt-0.5 text-xs text-[#78716C] dark:text-[#8A8A94]">
              Фото стрижек из карточки салона
            </p>
          </div>

          <a
            href={BARBERSHOP_INFO.links.yandexGallery}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#57534E] transition-colors hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
          >
            <span>Яндекс.Карты</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-4">
          {WORK_PHOTOS.map((photo, idx) => (
            <motion.button
              key={photo.id}
              type="button"
              onClick={() => openPhoto(idx)}
              aria-label={`Открыть фото: ${photo.title}`}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{
                duration: 0.42,
                delay: (idx % 4) * 0.04,
                ease: EASE_SNAPPY,
              }}
              className="card-solid card-alive group relative flex w-full flex-col overflow-hidden rounded-xl text-left transition-[transform,border-color] duration-150 hover:border-[#B5792E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B5792E] active:scale-[0.98] dark:hover:border-[#C88A3B] dark:focus-visible:ring-[#C88A3B] touch-manipulation"
            >
              <CornerGlow variant="rim" delaySec={(idx % 4) * -2.4} />
              <div className="aspect-[3/4] w-full overflow-hidden bg-[#141416]">
                <img
                  src={photo.src}
                  alt={photo.alt}
                  width={photo.width}
                  height={photo.height}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="h-full w-full object-cover object-top grayscale contrast-[1.04] transition-transform duration-500 ease-out will-change-transform group-hover:scale-[1.03]"
                />
              </div>

              <div className="flex items-baseline justify-between gap-2 border-t border-[#E4E0D8] bg-[#FFFFFF] px-2.5 py-2 dark:border-[#222226] dark:bg-[#141416] sm:px-3 sm:py-2.5">
                <span className="truncate text-xs font-medium text-[#18181B] dark:text-[#F4F4F5]">
                  {photo.title}
                </span>
                <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#78716C] dark:text-[#76767F]">
                  {photo.indexLabel}
                </span>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Плотный полноэкранный лайтбокс (100% непрозрачный) */}
      <AnimatePresence>
        {activePhoto && activeIndex !== null && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activePhoto.title}
            className="fixed inset-0 z-50 flex flex-col justify-between bg-[#0A0A0B] text-[#F4F4F5]"
          >
            <motion.div
              key="lightbox-bg"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={closePhoto}
              className="absolute inset-0 bg-[#0A0A0B]"
            />

            {/* Верхняя панель */}
            <div className="relative z-10 border-b border-[#222226] bg-[#141416]">
              <div className="mx-auto flex w-full max-w-4xl items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:px-6">
                <span className="font-mono text-xs tabular-nums tracking-widest text-[#A1A1AA]">
                  {activePhoto.indexLabel} / 0{WORK_PHOTOS.length}
                </span>
                <button
                  type="button"
                  onClick={closePhoto}
                  aria-label="Закрыть просмотр"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#2B2B31] bg-[#1C1C20] text-[#F4F4F5] transition-colors hover:border-[#3A3A42] hover:bg-[#24242A] active:scale-[0.98] touch-manipulation"
                >
                  <X className="h-4 w-4" strokeWidth={1.8} />
                </button>
              </div>
            </div>

            {/* Фото + стрелки + свайп */}
            <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-4 py-4 sm:px-16">
              <button
                type="button"
                onClick={() => stepPhoto(-1)}
                aria-label="Предыдущее фото"
                className="absolute left-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl border border-[#222226] bg-[#141416] text-[#F4F4F5] transition-colors hover:border-[#3A3A42] hover:bg-[#1C1C20] active:scale-[0.98] sm:flex"
              >
                <ChevronLeft className="h-5 w-5" strokeWidth={1.7} />
              </button>

              <div className="relative flex h-full max-h-[70dvh] w-full max-w-[440px] items-center justify-center overflow-hidden">
                <AnimatePresence mode="wait" initial={false} custom={slideDir}>
                  <motion.div
                    key={activePhoto.id}
                    custom={slideDir}
                    variants={SLIDE_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.22, ease: EASE_SNAPPY }}
                    drag="x"
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.16}
                    onDragEnd={handleDragEnd}
                    className="aspect-[3/4] max-h-[70dvh] w-auto max-w-full cursor-grab overflow-hidden rounded-2xl border border-[#222226] bg-[#141416] active:cursor-grabbing"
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
                className="absolute right-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl border border-[#222226] bg-[#141416] text-[#F4F4F5] transition-colors hover:border-[#3A3A42] hover:bg-[#1C1C20] active:scale-[0.98] sm:flex"
              >
                <ChevronRight className="h-5 w-5" strokeWidth={1.7} />
              </button>
            </div>

            {/* Нижняя плотная панель с подписью и записью */}
            <div className="relative z-10 border-t border-[#222226] bg-[#141416]">
              <div className="mx-auto flex w-full max-w-lg flex-col gap-3 px-4 pt-3 pb-[max(0.9rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="flex items-center justify-between gap-3 sm:block">
                  <div>
                    <div className="text-sm font-semibold text-[#F4F4F5]">
                      {activePhoto.title}
                    </div>
                    <div className="mt-0.5 text-xs text-[#A1A1AA]">
                      {activePhoto.subtitle}
                      {activeService ? ` · ${formatPrice(activeService.price)}` : ''}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 sm:hidden">
                    <button
                      type="button"
                      onClick={() => stepPhoto(-1)}
                      aria-label="Предыдущее"
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#2B2B31] bg-[#1C1C20] text-[#F4F4F5] active:scale-[0.98] touch-manipulation"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepPhoto(1)}
                      aria-label="Следующее"
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#2B2B31] bg-[#1C1C20] text-[#F4F4F5] active:scale-[0.98] touch-manipulation"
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
                  className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl border border-[#C88A3B] bg-[#C88A3B] px-5 text-xs font-semibold text-[#0A0A0B] transition-colors hover:bg-[#D59748] active:scale-[0.98] touch-manipulation"
                >
                  Записаться на такую
                </button>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
