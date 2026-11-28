/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#10110f',
        surface: {
          DEFAULT: '#181c15',
          elevated: '#191e15',
          border: 'rgba(198, 242, 119, 0.14)',
        },
        ink: {
          primary: '#f0f0e8',
          muted: '#a7aaa0',
          sage: '#b5c1a7',
          forest: '#182510',
          forestSoft: '#263d17',
        },
        lime: {
          acid: '#c6f277',
          glow: '#d8ff91',
        },
      },
      fontFamily: {
        display: ['"Manrope"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      letterSpacing: {
        editorial: '-0.055em',
        tightish: '-0.035em',
        micro: '0.16em',
      },
    },
  },
  plugins: [],
};
