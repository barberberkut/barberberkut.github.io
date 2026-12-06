import { ShaderBackground } from '@/components/ui/hero';
import { useTheme } from '../context/ThemeContext';

const PLASMA_THEMES = {
  dark: {
    // Глубокий графит #0A0A0B с едва заметным тёплым бронзово-дымчатым дыханием в открытых участках
    colors: ['#0A0A0B', '#0A0A0B', '#0E0E10', '#161517', '#201C18', '#2E251B'] as const,
    contrast: 0.96,
    brightness: -0.02,
    saturation: 0.55,
    vignette: 0.52,
    fallback: '#0A0A0B',
  },
  light: {
    // Тёплая хлопковая бумага #F4F1EA с едва заметным тёплым движением на открытых участках
    colors: ['#F4F1EA', '#F4F1EA', '#F2EEE6', '#EEE9DF', '#E9E3D7', '#E3DCCE'] as const,
    contrast: 0.9,
    brightness: 0.025,
    saturation: 0.55,
    vignette: 0.02,
    fallback: '#F4F1EA',
  },
} as const;

export function LiveBackgroundSlot() {
  const { isDark } = useTheme();
  const cfg = isDark ? PLASMA_THEMES.dark : PLASMA_THEMES.light;

  return (
    <ShaderBackground
      colors={cfg.colors}
      scale={1.3}
      intensity={0.22}
      contrast={cfg.contrast}
      brightness={cfg.brightness}
      saturation={cfg.saturation}
      vignette={cfg.vignette}
      grain={0.0}
      seed={7.0}
      drift={0.2}
      timeScale={0.08}
      fallbackBackground={cfg.fallback}
    />
  );
}
