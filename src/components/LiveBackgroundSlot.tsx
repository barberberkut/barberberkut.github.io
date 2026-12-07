import { ShaderBackground } from '@/components/ui/hero';

// Глубокий графит #0A0A0B с едва заметным тёплым бронзово-дымчатым дыханием в открытых участках
const PLASMA_COLORS = [
  '#0A0A0B',
  '#0A0A0B',
  '#0E0E10',
  '#161517',
  '#201C18',
  '#2E251B',
] as const;

export function LiveBackgroundSlot() {
  return (
    <ShaderBackground
      colors={PLASMA_COLORS}
      scale={1.3}
      intensity={0.22}
      contrast={0.96}
      brightness={-0.02}
      saturation={0.55}
      vignette={0.52}
      grain={0.0}
      seed={7.0}
      drift={0.2}
      timeScale={0.08}
      fallbackBackground="#0A0A0B"
    />
  );
}
