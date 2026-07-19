/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        kholapata: {
          DEFAULT: '#0f766e',
          dark: '#0b5952',
          light: '#14b8a6',
        },
      },
    },
  },
  plugins: [],
}
