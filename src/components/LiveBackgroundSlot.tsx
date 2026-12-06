import { useTheme } from '../context/ThemeContext';
import VerticalBarsNoise from './ui/vertical-bars';

const THEME_PALETTES = {
  dark: {
    backgroundColor: '#09090B',
    lineColor: '#FFFFFF',
    barColor: '#FFFFFF',
    lineAlpha: 0.07,
    minBarAlpha: 0.12,
    maxBarAlpha: 0.26,
  },
  light: {
    backgroundColor: '#FFFFFF',
    lineColor: '#09090B',
    barColor: '#09090B',
    lineAlpha: 0.07,
    minBarAlpha: 0.11,
    maxBarAlpha: 0.24,
  },
} as const;

export function LiveBackgroundSlot() {
  const { isDark } = useTheme();
  const palette = isDark ? THEME_PALETTES.dark : THEME_PALETTES.light;

  return (
    <VerticalBarsNoise
      backgroundColor={palette.backgroundColor}
      lineColor={palette.lineColor}
      barColor={palette.barColor}
      lineWidth={1}
      lineAlpha={palette.lineAlpha}
      animationSpeed={0.0003}
      minBarAlpha={palette.minBarAlpha}
      maxBarAlpha={palette.maxBarAlpha}
    />
  );
}
