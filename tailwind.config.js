/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'], display: ['Poppins', '"Inter Variable"', 'system-ui', 'sans-serif'] },
      // Wszystkie kolory przez zmienne CSS (src/index.css) – ten sam zestaw klas działa w jasnym i ciemnym wyglądzie
      colors: {
        "canvas": "rgb(var(--canvas) / <alpha-value>)",
        "surface": "rgb(var(--surface) / <alpha-value>)",
        "navy": {
                "50": "rgb(var(--navy-50) / <alpha-value>)",
                "100": "rgb(var(--navy-100) / <alpha-value>)",
                "200": "rgb(var(--navy-200) / <alpha-value>)",
                "300": "rgb(var(--navy-300) / <alpha-value>)",
                "400": "rgb(var(--navy-400) / <alpha-value>)",
                "500": "rgb(var(--navy-500) / <alpha-value>)",
                "600": "rgb(var(--navy-600) / <alpha-value>)",
                "700": "rgb(var(--navy-700) / <alpha-value>)",
                "800": "rgb(var(--navy-800) / <alpha-value>)",
                "900": "rgb(var(--navy-900) / <alpha-value>)",
                "DEFAULT": "rgb(var(--navy-900) / <alpha-value>)"
        },
        "teal": {
                "50": "rgb(var(--teal-50) / <alpha-value>)",
                "100": "rgb(var(--teal-100) / <alpha-value>)",
                "200": "rgb(var(--teal-200) / <alpha-value>)",
                "300": "rgb(var(--teal-300) / <alpha-value>)",
                "400": "rgb(var(--teal-400) / <alpha-value>)",
                "500": "rgb(var(--teal-500) / <alpha-value>)",
                "600": "rgb(var(--teal-600) / <alpha-value>)",
                "700": "rgb(var(--teal-700) / <alpha-value>)",
                "800": "rgb(var(--teal-800) / <alpha-value>)",
                "900": "rgb(var(--teal-900) / <alpha-value>)",
                "DEFAULT": "rgb(var(--teal-600) / <alpha-value>)"
        },
        "amber": {
                "50": "rgb(var(--amber-50) / <alpha-value>)",
                "100": "rgb(var(--amber-100) / <alpha-value>)",
                "200": "rgb(var(--amber-200) / <alpha-value>)",
                "300": "rgb(var(--amber-300) / <alpha-value>)",
                "400": "rgb(var(--amber-400) / <alpha-value>)",
                "500": "rgb(var(--amber-500) / <alpha-value>)",
                "600": "rgb(var(--amber-600) / <alpha-value>)",
                "700": "rgb(var(--amber-700) / <alpha-value>)",
                "800": "rgb(var(--amber-800) / <alpha-value>)",
                "900": "rgb(var(--amber-900) / <alpha-value>)"
        },
        "red": {
                "50": "rgb(var(--red-50) / <alpha-value>)",
                "100": "rgb(var(--red-100) / <alpha-value>)",
                "200": "rgb(var(--red-200) / <alpha-value>)",
                "300": "rgb(var(--red-300) / <alpha-value>)",
                "400": "rgb(var(--red-400) / <alpha-value>)",
                "500": "rgb(var(--red-500) / <alpha-value>)",
                "600": "rgb(var(--red-600) / <alpha-value>)",
                "700": "rgb(var(--red-700) / <alpha-value>)",
                "800": "rgb(var(--red-800) / <alpha-value>)",
                "900": "rgb(var(--red-900) / <alpha-value>)"
        },
        "sky": {
                "50": "rgb(var(--sky-50) / <alpha-value>)",
                "100": "rgb(var(--sky-100) / <alpha-value>)",
                "200": "rgb(var(--sky-200) / <alpha-value>)",
                "300": "rgb(var(--sky-300) / <alpha-value>)",
                "400": "rgb(var(--sky-400) / <alpha-value>)",
                "500": "rgb(var(--sky-500) / <alpha-value>)",
                "600": "rgb(var(--sky-600) / <alpha-value>)",
                "700": "rgb(var(--sky-700) / <alpha-value>)",
                "800": "rgb(var(--sky-800) / <alpha-value>)",
                "900": "rgb(var(--sky-900) / <alpha-value>)"
        },
        "violet": {
                "50": "rgb(var(--violet-50) / <alpha-value>)",
                "100": "rgb(var(--violet-100) / <alpha-value>)",
                "200": "rgb(var(--violet-200) / <alpha-value>)",
                "300": "rgb(var(--violet-300) / <alpha-value>)",
                "400": "rgb(var(--violet-400) / <alpha-value>)",
                "500": "rgb(var(--violet-500) / <alpha-value>)",
                "600": "rgb(var(--violet-600) / <alpha-value>)",
                "700": "rgb(var(--violet-700) / <alpha-value>)",
                "800": "rgb(var(--violet-800) / <alpha-value>)",
                "900": "rgb(var(--violet-900) / <alpha-value>)"
        },
        "mint": {
                "DEFAULT": "rgb(var(--mint) / <alpha-value>)",
                "200": "rgb(var(--mint-200) / <alpha-value>)"
        },
        "sand": {
                "DEFAULT": "rgb(var(--sand) / <alpha-value>)",
                "200": "rgb(var(--sand-200) / <alpha-value>)",
                "400": "rgb(var(--sand-400) / <alpha-value>)"
        }
      },
      // Rozmiary w rem (skalują się z ustawieniem wielkości tekstu); śledzenie zależne od rozmiaru: małe +, duże −
      fontSize: {
        xs: ['0.75rem', { lineHeight: '1.05rem', letterSpacing: '0.01em' }],
        sm: ['0.875rem', { lineHeight: '1.3rem', letterSpacing: '0.003em' }],
        base: ['1rem', { lineHeight: '1.55rem' }],
        lg: ['1.125rem', { lineHeight: '1.6rem', letterSpacing: '-0.01em' }],
        xl: ['1.25rem', { lineHeight: '1.65rem', letterSpacing: '-0.012em' }],
        '2xl': ['1.5rem', { lineHeight: '1.9rem', letterSpacing: '-0.018em' }],
        '3xl': ['1.875rem', { lineHeight: '2.15rem', letterSpacing: '-0.022em' }],
        display: ['clamp(1.5rem, 1.15rem + 1.1vw, 1.75rem)', { lineHeight: '1.18', letterSpacing: '-0.022em' }],
      },
      boxShadow: {
        card: '0 1px 2px rgb(22 36 63 / 0.04), 0 2px 8px rgb(22 36 63 / 0.05)',
        pop: '0 12px 40px rgb(10 18 34 / 0.18), 0 2px 6px rgb(10 18 34 / 0.08)',
      },
      borderRadius: { xl: '0.875rem', '2xl': '1.125rem' },
    },
  },
  plugins: [],
}
