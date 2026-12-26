/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    // All of src: some class names live in shared constants (e.g. src/types)
    './src/**/*.{js,ts,jsx,tsx,mdx}',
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
          // Gold for text on light backgrounds (the accent itself is only 2.3:1)
          ink: '#765A26',
        },
        sage: {
          DEFAULT: '#879786',
          light: '#A1B0A0',
          dark: '#6D7D6C',
          subtle: '#EEF2EE',
          ink: '#4D5D4C',
        },
        ink: '#252A31',
        // Secondary text: at least 4.5:1 on white, ivory and ivory-dark
        muted: '#5B6470',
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
      // The two small sizes grow on phones; see the variables in globals.css
      fontSize: {
        xs: ['var(--text-xs)', { lineHeight: 'var(--leading-xs)' }],
        sm: ['var(--text-sm)', { lineHeight: 'var(--leading-sm)' }],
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
