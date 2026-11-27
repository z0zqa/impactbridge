/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'] },
      colors: {
        canvas: '#FAF8F4',
        navy: { DEFAULT: '#16243F', 50: '#F1F3F7', 100: '#E1E6EF', 200: '#C3CCDD', 300: '#94A2BD', 400: '#64759A', 500: '#46587D', 600: '#334366', 700: '#263452', 800: '#1C2943', 900: '#16243F' },
        teal: { DEFAULT: '#0F766E', 50: '#EEF8F6', 100: '#D5EFEA', 200: '#ACDFD5', 300: '#78C8BA', 400: '#41A999', 500: '#1E8C7E', 600: '#0F766E', 700: '#0E5F59', 800: '#0E4C48', 900: '#0C3F3C' },
        mint: { DEFAULT: '#E4F4EE', 200: '#CDEBE0' },
        sand: { DEFAULT: '#F3ECE1', 200: '#E9DFCF', 400: '#C9B79A' },
      },
      boxShadow: {
        card: '0 1px 2px rgba(22,36,63,0.04), 0 2px 8px rgba(22,36,63,0.05)',
        pop: '0 8px 30px rgba(22,36,63,0.12)',
      },
      borderRadius: { xl: '0.875rem', '2xl': '1.125rem' },
    },
  },
  plugins: [],
}
