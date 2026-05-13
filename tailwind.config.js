/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        lux: {
          bg: '#262626',
          surface: '#1a1a1a',
          border: '#333333',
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
