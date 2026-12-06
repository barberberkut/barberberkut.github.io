import { ShaderBackground } from '@/components/ui/hero';
import { useTheme } from '../context/ThemeContext';

const PLASMA_THEMES = {
  dark: {
    // Глубокий чёрный, тёмный шоколад, приглушённая бронза и янтарь
    // Преобладают #08080A и #1A120B для высокой читаемости белого текста
    colors: ['#08080A', '#08080A', '#1A120B', '#1A120B', '#6E491E', '#9C6B2B'] as const,
    contrast: 0.94,
    brightness: -0.07,
    saturation: 0.88,
    vignette: 0.58,
    grain: 0.045,
    fallback:
      'radial-gradient(circle at 80% 18%, rgba(156,107,43,0.34) 0%, rgba(110,73,30,0.22) 26%, #1A120B 56%, #08080A 88%)',
  },
  light: {
    // Молочный, бежевый и песочный
    colors: ['#F5F4F0', '#F5F4F0', '#EAE4D7', '#D6B88D'] as const,
    contrast: 0.92,
    brightness: 0.02,
    saturation: 0.85,
    vignette: 0.1,
    grain: 0.035,
    fallback:
      'radial-gradient(circle at 80% 18%, #D6B88D 0%, #EAE4D7 42%, #F5F4F0 85%)',
  },
} as const;

export function LiveBackgroundSlot() {
  const { isDark } = useTheme();
  const cfg = isDark ? PLASMA_THEMES.dark : PLASMA_THEMES.light;

  return (
    <ShaderBackground
      className="fixed inset-0 -z-10 pointer-events-none"
      colors={cfg.colors}
      scale={1.25}
      intensity={0.28}
      warp={0.0}
      detail={1.6}
      contrast={cfg.contrast}
      brightness={cfg.brightness}
      saturation={cfg.saturation}
      vignette={cfg.vignette}
      blur={0.0}
      grain={cfg.grain}
      seed={7.0}
      drift={0.26}
      timeScale={0.14}
      oklab={false}
      fallbackBackground={cfg.fallback}
    />
  );
}
