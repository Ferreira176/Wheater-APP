/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // Paleta mínima: papel e tinta, com uma cor de acento para chuva e avisos.
      colors: {
        paper: { DEFAULT: '#F5F5F2', dark: '#111214' },
        ink: { DEFAULT: '#151618', dark: '#ECECE8' },
        muted: { DEFAULT: '#8A8B8F', dark: '#7C7D82' },
        rain: '#5B8DEF',
        warning: '#E0A43A',
      },
      // Em React Native cada peso da Inter é uma família própria.
      fontFamily: {
        thin: ['Inter_200ExtraLight'],
        light: ['Inter_300Light'],
        sans: ['Inter_400Regular'],
        medium: ['Inter_500Medium'],
      },
    },
  },
  plugins: [],
};
