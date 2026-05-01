/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#E8640C',
          dark: '#C4500A',
          secondary: '#F5A623',
          darkBg: '#1A1208',
          bg: '#FDF6EC',
          card: '#FFFFFF',
          green: '#2D6A4F',
          red: '#D62828',
          gray100: '#F8F5F0',
          gray200: '#EDE8E0',
          gray400: '#9C9189',
          gray600: '#5C5249',
          gray900: '#1A1208',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
