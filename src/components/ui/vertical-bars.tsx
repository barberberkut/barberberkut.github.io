'use client';

import { useCallback, useEffect, useRef } from 'react';

export interface VerticalBarsNoiseProps {
  backgroundColor?: string;
  lineColor?: string;
  barColor?: string;
  lineWidth?: number;
  animationSpeed?: number;
  /** Минимальная прозрачность штрихов (по умолчанию 0.25) */
  minBarAlpha?: number;
  /** Максимальная прозрачность штрихов (по умолчанию 0.35) */
  maxBarAlpha?: number;
  /** Прозрачность фоновых горизонтальных направляющих (по умолчанию 0.55) */
  lineAlpha?: number;
}

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

const hexToRgb = (hex: string): RgbColor => {
  let cleanHex = hex.trim().replace(/^#/, '');
  if (cleanHex.length === 3) {
    cleanHex = cleanHex
      .split('')
      .map((ch) => ch + ch)
      .join('');
  }
  const r = Number.parseInt(cleanHex.substring(0, 2), 16);
  const g = Number.parseInt(cleanHex.substring(2, 4), 16);
  const b = Number.parseInt(cleanHex.substring(4, 6), 16);
  return {
    r: Number.isFinite(r) ? r : 0,
    g: Number.isFinite(g) ? g : 0,
    b: Number.isFinite(b) ? b : 0,
  };
};

const lerp = (from: number, to: number, t: number): number =>
  from + (to - from) * t;

const lerpRgb = (current: RgbColor, target: RgbColor, t: number): RgbColor => ({
  r: lerp(current.r, target.r, t),
  g: lerp(current.g, target.g, t),
  b: lerp(current.b, target.b, t),
});

const noise = (x: number, y: number, t: number): number => {
  const n =
    Math.sin(x * 0.01 + t) * Math.cos(y * 0.01 + t) +
    Math.sin(x * 0.015 - t) * Math.cos(y * 0.005 + t);
  return (n + 1) / 2;
};

export const VerticalBarsNoise = ({
  backgroundColor = '#09090B',
  lineColor = '#1C1917',
  barColor = '#C88A3B',
  lineWidth = 1,
  animationSpeed = 0.0003,
  minBarAlpha = 0.25,
  maxBarAlpha = 0.35,
  lineAlpha = 0.55,
}: VerticalBarsNoiseProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timeRef = useRef<number>(0);
  const animationFrameId = useRef<number | null>(null);
  const dprRef = useRef<number>(1);
  const sizeRef = useRef<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  // Храним целевые и текущие RGB-цвета в ref, чтобы при переключении темы
  // перетекание шло плавно (~500 мс) без перезапуска rAF и сброса фазы анимации.
  const targetColorsRef = useRef({
    bg: hexToRgb(backgroundColor),
    line: hexToRgb(lineColor),
    bar: hexToRgb(barColor),
  });
  const currentColorsRef = useRef({
    bg: hexToRgb(backgroundColor),
    line: hexToRgb(lineColor),
    bar: hexToRgb(barColor),
  });

  const configRef = useRef({
    lineWidth,
    animationSpeed,
    minBarAlpha,
    maxBarAlpha,
    lineAlpha,
  });

  useEffect(() => {
    targetColorsRef.current = {
      bg: hexToRgb(backgroundColor),
      line: hexToRgb(lineColor),
      bar: hexToRgb(barColor),
    };
  }, [backgroundColor, lineColor, barColor]);

  useEffect(() => {
    configRef.current = {
      lineWidth,
      animationSpeed,
      minBarAlpha,
      maxBarAlpha,
      lineAlpha,
    };
  }, [lineWidth, animationSpeed, minBarAlpha, maxBarAlpha, lineAlpha]);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    dprRef.current = dpr;

    const displayWidth = window.innerWidth;
    const displayHeight = window.innerHeight;
    sizeRef.current = { width: displayWidth, height: displayHeight };

    canvas.width = Math.max(1, Math.floor(displayWidth * dpr));
    canvas.height = Math.max(1, Math.floor(displayHeight * dpr));

    canvas.style.width = `${displayWidth}px`;
    canvas.style.height = `${displayHeight}px`;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }, []);

  const renderFrame = useCallback((instantColorSnap = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width: canvasWidth, height: canvasHeight } = sizeRef.current;
    if (canvasWidth <= 0 || canvasHeight <= 0) return;

    const {
      lineWidth: strokeWidth,
      minBarAlpha: alphaMin,
      maxBarAlpha: alphaMax,
      lineAlpha: guideAlpha,
    } = configRef.current;

    if (instantColorSnap) {
      currentColorsRef.current = {
        bg: { ...targetColorsRef.current.bg },
        line: { ...targetColorsRef.current.line },
        bar: { ...targetColorsRef.current.bar },
      };
    } else {
      const blend = 0.08;
      currentColorsRef.current = {
        bg: lerpRgb(currentColorsRef.current.bg, targetColorsRef.current.bg, blend),
        line: lerpRgb(
          currentColorsRef.current.line,
          targetColorsRef.current.line,
          blend
        ),
        bar: lerpRgb(
          currentColorsRef.current.bar,
          targetColorsRef.current.bar,
          blend
        ),
      };
    }

    const { bg, line, bar } = currentColorsRef.current;
    const t = timeRef.current;

    const numLines = Math.max(1, Math.floor(canvasHeight / 11));
    const lineSpacing = canvasHeight / numLines;

    // Сплошная заливка фона темы
    ctx.fillStyle = `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})`;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Тонкие горизонтальные направляющие одним батчем для плавных 60 FPS
    ctx.beginPath();
    ctx.strokeStyle = `rgba(${Math.round(line.r)}, ${Math.round(line.g)}, ${Math.round(line.b)}, ${guideAlpha})`;
    ctx.lineWidth = strokeWidth;
    for (let i = 0; i < numLines; i += 1) {
      const y = i * lineSpacing + lineSpacing / 2;
      ctx.moveTo(0, y);
      ctx.lineTo(canvasWidth, y);
    }
    ctx.stroke();

    // Автономные медленные шумовые штрихи (alpha в диапазоне 0.25–0.35)
    const barR = Math.round(bar.r);
    const barG = Math.round(bar.g);
    const barB = Math.round(bar.b);
    const threshold = 0.5;
    const alphaSpan = alphaMax - alphaMin;

    // Квантуем прозрачность в 5 уровней, чтобы минимизировать переключения fillStyle
    const buckets: Array<Array<[number, number, number, number]>> = [
      [],
      [],
      [],
      [],
      [],
    ];

    for (let i = 0; i < numLines; i += 1) {
      const y = i * lineSpacing + lineSpacing / 2;
      const rowWave = Math.sin(t + y * 0.0375) * 20;

      for (let x = 0; x < canvasWidth; x += 8) {
        const noiseVal = noise(x, y, t);
        if (noiseVal > threshold) {
          const barWidth = 3 + noiseVal * 10;
          const barHeight = 2 + noiseVal * 3;
          const animatedX = x + rowWave * noiseVal;

          // Нормализуем noiseVal из [0.5 .. 1.5] в [0 .. 1]
          const norm = Math.min(1, Math.max(0, (noiseVal - threshold) / 0.9));
          const bucketIdx = Math.min(4, Math.floor(norm * 5));

          buckets[bucketIdx].push([
            animatedX - barWidth / 2,
            y - barHeight / 2,
            barWidth,
            barHeight,
          ]);
        }
      }
    }

    for (let b = 0; b < buckets.length; b += 1) {
      const rects = buckets[b];
      if (rects.length === 0) continue;
      const alpha = (alphaMin + (b / 4) * alphaSpan).toFixed(3);
      ctx.fillStyle = `rgba(${barR}, ${barG}, ${barB}, ${alpha})`;
      for (let k = 0; k < rects.length; k += 1) {
        const [rx, ry, rw, rh] = rects[k];
        ctx.fillRect(rx, ry, rw, rh);
      }
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    resizeCanvas();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      renderFrame(true);
      const handleReducedResize = () => {
        resizeCanvas();
        renderFrame(true);
      };
      window.addEventListener('resize', handleReducedResize);
      return () => {
        window.removeEventListener('resize', handleReducedResize);
      };
    }

    let isRunning = true;
    let lastTimestamp = performance.now();

    const tick = (now: number) => {
      if (!isRunning) return;
      // Нормализуем шаг к 60 FPS (16.67 мс), чтобы скорость была одинаковой на 60 Гц и 120 Гц экранах
      const deltaFrames = Math.min((now - lastTimestamp) / 16.6667, 3);
      lastTimestamp = now;

      timeRef.current += configRef.current.animationSpeed * deltaFrames;
      renderFrame(false);
      animationFrameId.current = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (animationFrameId.current !== null) return;
      lastTimestamp = performance.now();
      animationFrameId.current = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (animationFrameId.current !== null) {
        window.cancelAnimationFrame(animationFrameId.current);
        animationFrameId.current = null;
      }
    };

    const handleResize = () => {
      resizeCanvas();
      renderFrame(false);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    startLoop();

    return () => {
      isRunning = false;
      stopLoop();
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [resizeCanvas, renderFrame]);

  // Перерисовка статичного кадра при смене темы в режиме prefers-reduced-motion
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      renderFrame(true);
    }
  }, [backgroundColor, lineColor, barColor, renderFrame]);

  return (
    <canvas
      ref={canvasRef}
      id="berkut-live-background"
      aria-hidden="true"
      className="fixed inset-0 -z-10 w-full h-full pointer-events-none"
    />
  );
};

export default VerticalBarsNoise;
