"use client"

import { Suspense, lazy, useEffect, useState } from "react"
import { motion } from "framer-motion"
import { ArrowDown } from "lucide-react"

const BerkutHeroCanvas = lazy(() =>
  import("./berkut-hero-canvas").then((m) => ({ default: m.BerkutHeroCanvas }))
)

interface Berkut3DHeroProps {
  isDark?: boolean
  onScrollToPrice: () => void
}

function CanvasSkeleton() {
  return (
    <>
      <div className="flex h-[270px] w-full items-center justify-center sm:h-[340px]">
        <span className="font-mono text-xs uppercase tracking-[0.3em] text-black/45 dark:text-white/45">
          БЕРКУТ · МАРЬИНО
        </span>
      </div>
      <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.22em] text-black/35 dark:text-white/35">
        Загрузка 3D-сцены...
      </span>
    </>
  )
}

/** Тянем 3D-модель уже после первого кадра, чтобы текст и прайс появлялись сразу. */
function DeferredCanvas({ isDark }: { isDark: boolean }) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setReady(true), { timeout: 1200 })
      return () => w.cancelIdleCallback?.(id)
    }
    const id = window.setTimeout(() => setReady(true), 400)
    return () => window.clearTimeout(id)
  }, [])

  if (!ready) return <CanvasSkeleton />

  return (
    <Suspense fallback={<CanvasSkeleton />}>
      <BerkutHeroCanvas isDark={isDark} />
    </Suspense>
  )
}

export function Berkut3DHero({ isDark = true, onScrollToPrice }: Berkut3DHeroProps) {
  return (
    <section
      id="top"
      className="relative mx-auto flex min-h-[calc(100dvh-52px)] max-w-4xl flex-col justify-between px-4 pt-4 pb-24 sm:px-6 sm:pb-28"
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-black/50 dark:text-white/50"
      >
        <span>МАРЬИНО · ЛЮБЛИНСКАЯ 102А</span>
        <span>10:00 — 22:00</span>
      </motion.div>

      <div className="relative my-auto flex flex-col items-center justify-center">
        <DeferredCanvas isDark={isDark} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.1 }}
        className="space-y-4"
      >
        <div>
          <h1 className="max-w-2xl text-2xl font-semibold leading-[1.15] tracking-tight sm:text-4xl">
            Место, где мужская стрижка возведена в искусство
          </h1>
          <p className="mt-2 max-w-md text-sm text-black/60 dark:text-white/60">
            Чёткая форма, моделирование бороды и опасное бритьё в Марьино. Без лишней суеты.
          </p>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onScrollToPrice}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#B5792E] px-5 text-sm font-medium text-white transition-transform active:scale-[0.97] dark:bg-[#C88A3B] dark:text-[#0A0A0B] touch-manipulation"
          >
            <span>Смотреть прайс</span>
            <ArrowDown className="h-4 w-4" />
          </button>
          <span className="font-mono text-[11px] text-black/45 dark:text-white/45">
            или листай вниз
          </span>
        </div>
      </motion.div>
    </section>
  )
}
