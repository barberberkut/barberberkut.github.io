/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#09090B',
        parchment: '#F0EEE6',
        bronze: {
          DEFAULT: '#C88A3B',
          light: '#A66E28',
          glow: '#E0A85C',
          deep: '#7D511B',
        },
      },
      fontFamily: {
        display: ['Oswald', 'Impact', 'system-ui', 'sans-serif'],
        sans: ['Manrope', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        bronze: '0 10px 34px -8px rgba(200, 138, 59, 0.42)',
        'bronze-light': '0 10px 30px -8px rgba(166, 110, 40, 0.35)',
        dock: '0 20px 50px -12px rgba(0, 0, 0, 0.65)',
        'dock-light': '0 18px 42px -12px rgba(24, 24, 27, 0.16)',
      },
    },
  },
  plugins: [],
};
