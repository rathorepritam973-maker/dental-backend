/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        teal: {
          50: '#e8f4f5',
          100: '#b2dde0',
          500: '#2a7c82',
          600: '#1a5a64',
          700: '#0d2d35',
        },
        accent: '#c9a96e',
      },
      fontFamily: {
        sans: ['DM Sans', 'sans-serif'],
        serif: ['Cormorant Garamond', 'serif'],
      },
    },
  },
  plugins: [],
};
