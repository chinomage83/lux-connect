/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        lux: {
          bg: '#222222',
          surface: '#181818',
          card: '#2a2a2a',
          border: '#2e2e2e',
          yellow: '#FABB26',
          orange: '#F95806',
          blue: '#06A7F9',
        },
      },
      fontFamily: {
        headline: ['"Barlow Condensed"', 'sans-serif'],
        body: ['"Open Sans"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
