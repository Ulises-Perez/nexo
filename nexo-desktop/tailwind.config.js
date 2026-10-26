/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Warm graphite stone + a copper signal.
        // The ramp is deliberately warm-neutral (OKLCH hue ~58-62, chroma
        // <=0.007) so it never reads as the cold blue-grey of the products
        // this one is measured against. Signal Copper is OKLCH H45.6, a 227
        // degree rotation away from the indigo/blurple family.
        app: {
          window: '#0d0b0a',
          surface: '#13110f',
          sidebar: '#1a1715',
          elevated: '#221e1c',
          seam: 'rgba(255, 241, 226, 0.07)',
          accent: '#ab5930',
          accentHover: '#9f4a1a',
          accentText: '#c37f59',
          accentMuted: 'rgba(171, 89, 48, 0.12)',
          textPrimary: '#f5f3f1',
          textSecondary: '#a79c92',
          textMuted: '#948679',
        },
      },
      borderRadius: {
        custom: '10px',
      },
      fontFamily: {
        sans: ["'Geist Sans'", 'system-ui', '-apple-system', 'sans-serif'],
        mono: ["'Geist Mono'", 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
