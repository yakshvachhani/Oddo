/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/features/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#14243A',
          light: '#1E334F',
          dark: '#0E1A2A',
        },
        ocean: {
          DEFAULT: '#263F5B',
          light: '#325275',
          dark: '#1C3046',
        },
        ivory: {
          DEFAULT: '#F8F6F1',
          dark: '#F1EDE4',
        },
        surface: '#FFFFFF',
        gold: {
          DEFAULT: '#C6A66B',
          light: '#D4BA88',
          dark: '#A8894F',
          subtle: '#F6F0E4',
        },
        sage: {
          DEFAULT: '#879786',
          light: '#A1B0A0',
          dark: '#6D7D6C',
          subtle: '#EEF2EE',
        },
        ink: '#252A31',
        muted: '#77808C',
        sand: '#EAE5DA',
        primary: {
          50: '#F8F6F1',
          100: '#EAE5DA',
          200: '#D4CBB8',
          300: '#C6A66B',
          400: '#879786',
          500: '#263F5B',
          600: '#14243A',
          700: '#14243A',
          800: '#0E1A2A',
          900: '#09111C',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
        serif: ['Cormorant Garamond', 'Georgia', 'serif'],
      },
      boxShadow: {
        luxury: '0 4px 20px -2px rgba(20, 36, 58, 0.06), 0 1px 4px -1px rgba(20, 36, 58, 0.04)',
        'luxury-hover': '0 10px 30px -4px rgba(20, 36, 58, 0.10), 0 4px 10px -2px rgba(20, 36, 58, 0.05)',
      },
    },
  },
  plugins: [],
}
