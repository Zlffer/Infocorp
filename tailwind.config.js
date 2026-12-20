/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0B0C0E',
        graphite: {
          950: '#0E1014',
          900: '#121418',
          850: '#161920',
          800: '#1B1F27',
          700: '#262B36',
          600: '#3D4556',
          500: '#566076',
        },
        ink: {
          primary: '#F2F3F5',
          secondary: '#B4BBC8',
          muted: '#8F98A9',
        },
        signal: {
          red: '#E1262D',
          bright: '#FF4D55',
          deep: '#B81C22',
          wash: 'rgba(225, 38, 45, 0.12)',
        },
        tier: {
          iconic: '#D4A843',
          tech: '#4DA8C7',
          smart: '#7B8CDE',
          power: '#A6AEBC',
          success: '#3BA577',
          warning: '#D98C2B',
        },
      },
      fontFamily: {
        display: ['Play', '"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        sans: ['"IBM Plex Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
