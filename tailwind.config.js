/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#FF6B35',
          dark: '#E55A2B',
        },
        background: '#FFFFFF',
        surface: '#FAFAFA',
        text: {
          DEFAULT: '#1A1A1A',
          secondary: '#9CA3AF',
        },
        border: '#E5E7EB',
        shadow: 'rgba(0, 0, 0, 0.1)',
      },
    },
  },
  plugins: [],
}
