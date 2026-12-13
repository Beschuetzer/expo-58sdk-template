const path = require('node:path');

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
    path.join(
      __dirname,
      '../../libs/theme-aware-expo-58/src/**/*.{js,jsx,ts,tsx}',
    ),
  ],
  presets: [
    require('nativewind/preset'),
    require('theme-aware-expo-58/tailwind-preset'),
  ],
};
