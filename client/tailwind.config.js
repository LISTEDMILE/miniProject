/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Manrope', 'system-ui', 'sans-serif'] },
      colors: {
        ink: '#07070d',
        panel: '#12121c',
        raised: '#191927',
        line: '#2a2a40',
        muted: '#a3a3bb',
        violet: { DEFAULT: '#a43cf0', soft: '#c58bf7' },
        azure: '#2f8bff',
        rose: '#ff2d95',
        good: '#35d49a',
        warn: '#f5b83d',
      },
    },
  },
  plugins: [],
};
