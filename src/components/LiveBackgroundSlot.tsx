import { ShaderBackground } from '@/components/ui/hero';
import { useTheme } from '../context/ThemeContext';

const PLASMA_THEMES = {
  dark: {
    // Строгий чёрно-белый монохром: глубокий чёрный с мягкими дымчато-белыми волнами
    colors: ['#060606', '#060606', '#0D0D0D', '#1B1B1B', '#353535', '#585858'] as const,
    contrast: 1.0,
    brightness: -0.10,
    saturation: 0.0,
    vignette: 0.60,
    fallback:
      'radial-gradient(circle at 80% 18%, #242424 0%, #0E0E0E 42%, #060606 84%)',
  },
  light: {
    // Строгий бело-чёрный монохром: чистый белый с мягкими графитово-серыми волнами
    colors: ['#FFFFFF', '#FFFFFF', '#F5F5F5', '#E8E8E8', '#D8D8D8', '#C4C4C4'] as const,
    contrast: 0.95,
    brightness: 0.03,
    saturation: 0.0,
    vignette: 0.07,
    fallback:
      'radial-gradient(circle at 80% 18%, #DCDCDC 0%, #F2F2F2 42%, #FFFFFF 84%)',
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
