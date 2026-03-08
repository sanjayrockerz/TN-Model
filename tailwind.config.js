/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dmk: '#F97316',
        aiadmk: '#0066CC',
        tvk: '#FF6B35',
        bjp: '#FF9933',
        congress: '#1D4ED8',
        pmk: '#FED7AA',
        ntk: '#EF4444'
      },
    },
  },
  plugins: [],
}
