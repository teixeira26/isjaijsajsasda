const defaultTheme = require('tailwindcss/defaultTheme');

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'media',
  content: ['./src/**/*.{html,js,jsx,ts,tsx}', './src/index.js', './src/app/index.js', './public/index.html'],
  theme: {
    fontSize: {
      ...defaultTheme.fontSize,
      xs: ['12px', '18px'],
      sm: ['14px', '20px'],
      base: ['16px', '24px'],
      lg: ['18px', '24px'],
      xl: ['20px', '28px'],
      '2xl': ['24px', '32px'],
      '3xl': ['32px', '48px']
    },
    extend: {
      animation: {
        appear: 'appear 150ms ease-in-out',
        disappear: 'disappear 150ms ease-in-out'
      },
      keyframes: {
        appear: {
          from: { opacity: 0 },
          to: { opacity: 1 }
        },
        disappear: {
          from: { opacity: 1 },
          to: { opacity: 0 }
        }
      },
      screens: {
        xxs: { max: '320px' },
        xs: { max: '450px' },
        sm: { max: '576px' },
        md: { max: '768px' },
        lg: { max: '992px' },
        xl: { max: '1200px' },
        '2xl': { max: '1440px' },
        '3xl': { max: '1920px' }
      },
      ringOffsetWidth: {
        3: '3px',
        6: '6px',
        10: '10px'
      },
      borderWidth: {
        sm: '1.5px'
      },
      fontFamily: {
        barlow: ['Barlow', 'sans-serif'],
        nunito: ['Nunito Sans', 'sans-serif']
      },
      colors: {
        transparent: 'transparent',
        current: 'currentColor',
        white: '#FFFFFF',
        neutral: {
          50: '#FAFAFB',
          190: '#F4F5F7',
          200: '#E9EBEE',
          300: '#CDD1D7',
          400: '#9CA3AF',
          500: '#6B7280',
          600: '#374151',
          700: '#2B3039'
        },
        primary: {
          100: '#05DDD1',
          150: '#4D9FAA',
          200: '#0BABAC',
          300: '#117F8D',
          400: '#165F75',
          500: '#003C4F'
        },
        secondary: {
          100: '#C6FFF5',
          200: '#64E5CE',
          300: '#1ECAAB'
        },
        success: {
          50: '#E1FCF4',
          100: '#B6FCE7',
          300: '#0AF4AE'
        },
        danger: {
          50: '#FFEBEB',
          100: '#FCC6C6',
          200: '#F0D5D5',
          300: '#DC2626'
        },
        warning: {
          50: '#FFF7E9',
          100: '#FFEDCB',
          300: '#EBAC36'
        },
        aqua: {
          100: '#CCFFFB',
          200: '#F2F7F7',
          300: '#00FFE9'
        },
        violet: {
          100: '#D2DFFF',
          300: '#729AFF'
        },
        blue: {
          100: '#0056BB'
        },
        purple: {
          100: '#6045E8',
          200: '#F2F0FF'
        },
        tuna: '#353536',
        menu: '#F2F7FA',
        'table-row': '#F2F6F6',
        hover: '#B7FEF8',
        miniShaft: '#312E2E',
        'ubuntu-primary': '#2B3039',
        genoa: '#1B7857',
        iceberg: '#CCF2E7'
      },
      spacing: {
        15: '3.75rem',
        18: '4.5rem',
        22: '5.5rem',
        25: '6.25rem',
        30: '7.5rem',
        45: '11.25rem',
        55: '13.75rem',
        65: '16.25rem',
        75: '18.75rem',
        84: '21rem',
        88: '22rem',
        101: '25.25rem',
        104: '26rem',
        113: '28.25rem',
        116: '29rem',
        118: '29.5rem',
        121: '30.25rem',
        124: '31rem',
        128: '32rem',
        140: '35rem',
        146: '36.5rem',
        150: '37.5rem',
        176: '44rem',
        300: '75rem',
        '1/5': '20%',
        '2/5': '40%',
        '3/5': '60%',
        '4/5': '80%'
      },
      minHeight: {
        ...defaultTheme.spacing
      },
      minWidth: {
        ...defaultTheme.spacing,
        175: '43.75rem'
      },
      boxShadow: {
        '3xl': '0px 20px 25px -5px rgba(0, 0, 0, 0.1), 0px 10px 10px -5px rgba(0, 0, 0, 0.04)',
        modal: '0px 5px 10px rgba(20, 85, 104, 0.15)'
      }
    }
  },
  variants: {
    extend: {}
  },
  plugins: [require('@tailwindcss/line-clamp')]
};
