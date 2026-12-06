import { ShaderBackground } from '@/components/ui/hero';
import { useTheme } from '../context/ThemeContext';

const PLASMA_THEMES = {
  dark: {
    // Строгий чёрно-белый монохром: глубокий чёрный с мягкими дымчато-белыми волнами
    colors: ['#060606', '#060606', '#0E0E0E', '#1F1F1F', '#3C3C3C', '#646464'] as const,
    contrast: 1.0,
    brightness: -0.09,
    saturation: 0.0,
    vignette: 0.58,
    fallback:
      'radial-gradient(circle at 80% 18%, #282828 0%, #101010 42%, #060606 84%)',
  },
  light: {
    // Строгий бело-чёрный монохром: чистый белый с мягкими графитово-серыми волнами
    colors: ['#FFFFFF', '#FFFFFF', '#F2F2F2', '#E2E2E2', '#CFCFCF', '#B8B8B8'] as const,
    contrast: 0.96,
    brightness: 0.02,
    saturation: 0.0,
    vignette: 0.08,
    fallback:
      'radial-gradient(circle at 80% 18%, #D4D4D4 0%, #EFEFEF 42%, #FFFFFF 84%)',
  },
} as const;

export function LiveBackgroundSlot() {
  const { isDark } = useTheme();
  const cfg = isDark ? PLASMA_THEMES.dark : PLASMA_THEMES.light;

  return (
    <ShaderBackground
      colors={cfg.colors}
      scale={1.25}
      intensity={0.26}
      contrast={cfg.contrast}
      brightness={cfg.brightness}
      saturation={cfg.saturation}
      vignette={cfg.vignette}
      grain={0.0}
      seed={7.0}
      drift={0.24}
      timeScale={0.12}
      fallbackBackground={cfg.fallback}
    />
  );
}
