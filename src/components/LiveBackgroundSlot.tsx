import { useTheme } from '../context/ThemeContext';
import VerticalBarsNoise from './ui/vertical-bars';

const THEME_PALETTES = {
  dark: {
    backgroundColor: '#09090B',
    lineColor: '#1C1917',
    barColor: '#C88A3B',
  },
  light: {
    backgroundColor: '#F0EEE6',
    lineColor: '#DFDDD4',
    barColor: '#A66E28',
  },
} as const;

/**
 * Живой фоновый слой сайта (`fixed inset-0 -z-10`),
 * динамически синхронизированный с тёмной и светлой темами барбершопа «БЕРКУТ».
 */
export function LiveBackgroundSlot() {
  const { isDark } = useTheme();
  const palette = isDark ? THEME_PALETTES.dark : THEME_PALETTES.light;

  return (
    <VerticalBarsNoise
      backgroundColor={palette.backgroundColor}
      lineColor={palette.lineColor}
      barColor={palette.barColor}
      lineWidth={1}
      animationSpeed={0.0003}
      minBarAlpha={0.25}
      maxBarAlpha={0.35}
    />
  );
}
