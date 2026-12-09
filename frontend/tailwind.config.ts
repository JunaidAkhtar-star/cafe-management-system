import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        espresso: {
          DEFAULT: 'rgb(var(--rgb-espresso) / <alpha-value>)',
          50: '#F9F4F3',
          100: '#F0E3E0',
          200: '#DFC5BF',
          300: '#C69B92',
          400: '#A96F63',
          500: '#8A5146',
          600: 'rgb(var(--rgb-espresso) / 0.88)',
          700: 'rgb(var(--rgb-espresso) / <alpha-value>)',
          800: 'rgb(var(--rgb-espresso-900) / 0.92)',
          900: 'rgb(var(--rgb-espresso-900) / <alpha-value>)',
          950: 'rgb(var(--rgb-espresso-950) / <alpha-value>)',
        },
        caramel: {
          DEFAULT: 'rgb(var(--rgb-caramel) / <alpha-value>)',
          50: '#FBF7F3',
          100: '#F5EBDF',
          200: '#E9D2B8',
          300: 'rgb(var(--rgb-gold) / <alpha-value>)',
          400: 'rgb(var(--rgb-caramel) / <alpha-value>)',
          500: 'rgb(var(--rgb-caramel) / 0.88)',
          600: 'rgb(var(--rgb-caramel) / 0.78)',
          700: 'rgb(var(--rgb-espresso) / 0.9)',
        },
        cream: {
          DEFAULT: 'rgb(var(--rgb-cream) / <alpha-value>)',
          50: 'rgb(var(--rgb-cream-50) / <alpha-value>)',
          100: 'rgb(var(--rgb-cream) / <alpha-value>)',
          200: '#EFE0CF',
          300: '#E2C9AE',
        },
        forest: {
          DEFAULT: 'rgb(var(--rgb-forest) / <alpha-value>)',
          50: '#F2F7F4',
          100: '#DCECE2',
          500: 'rgb(var(--rgb-forest) / 0.85)',
          600: 'rgb(var(--rgb-forest) / <alpha-value>)',
          700: 'rgb(var(--rgb-forest) / 0.95)',
        },
        gold: {
          DEFAULT: 'rgb(var(--rgb-gold) / <alpha-value>)',
          400: 'rgb(var(--rgb-gold) / <alpha-value>)',
          500: 'rgb(var(--rgb-gold) / <alpha-value>)',
          600: 'rgb(var(--rgb-caramel) / <alpha-value>)',
        },
      },
      fontFamily: {
        serif: ['var(--font-playfair)', 'Georgia', 'serif'],
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        warm: '0 12px 38px -12px rgba(var(--rgb-espresso) / 0.22)',
        glass: '0 8px 32px 0 rgba(var(--rgb-espresso) / 0.12)',
      },
    },
  },
  plugins: [],
};

export default config;
