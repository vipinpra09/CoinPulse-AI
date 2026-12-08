/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        pulse: {
          blue: '#2563EB',
          cyan: '#06B6D4',
          navy: '#0B1220',
          cloud: '#F8FAFC',
          fg: '#0F172A',
          muted: '#64748B',
          border: '#E2E8F0',
          bullish: '#16A34A',
          bearish: '#DC2626',
          warning: '#D97706',
        },
      },
      fontFamily: {
        heading: ['Manrope', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
