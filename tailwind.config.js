/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      borderWidth: {
        '3': '3px',
      },
      colors: {
        // 60% Forest Green (#1f3d2b), 30% Sand Beige (#e8dcc4), 10% Vibrant Startup Orange (#f97316)
        forest: {
          DEFAULT: '#1f3d2b',
          900: '#152b1e',
          800: '#1f3d2b',
          700: '#2d543e',
          600: '#3c6d53',
        },
        sand: {
          DEFAULT: '#e8dcc4',
          50: '#f9f6f0',
          100: '#e8dcc4',
          200: '#d5c4a5',
          300: '#c2b08c',
        },
        orange: {
          DEFAULT: '#f97316',
          500: '#f97316',
          600: '#ea580c',
          700: '#c2410c',
          accent: '#f97316',
        },
        cream: {
          50: '#f9f6f0',
          100: '#e8dcc4',
          200: '#d5c4a5',
        },
        sage: {
          50: '#f4f0e6',
          100: '#e8dcc4',
          DEFAULT: '#d5c4a5',
        },
        ink: {
          950: '#131b15',
          900: '#1f3d2b',
          800: '#243428',
          700: '#334739',
          600: '#4a6251',
          500: '#617d6a',
          400: '#859c8b',
        },
        // Customer marketplace supporting colours (new names only, nothing existing is changed)
        page: '#F7F5EF',
        subtle: '#F0EFE8',
        moss: '#64756B',
        line: '#E4E2DA',
        gold: {
          DEFAULT: '#f5c66b',
          500: '#f5c66b',
        },
        warning: {
          100: '#fff3e0',
          500: '#f59e0b',
          700: '#b45309',
        },
        error: {
          100: '#fee2e2',
          500: '#ef4444',
          700: '#b91c1c',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      },
      boxShadow: {
        card: '0 4px 20px rgba(31, 61, 43, 0.08), 0 1px 3px rgba(31, 61, 43, 0.04)',
        'card-hover': '0 12px 32px rgba(31, 61, 43, 0.16), 0 4px 12px rgba(249, 115, 22, 0.1)',
        'warm': '0 8px 30px rgba(31, 61, 43, 0.25)',
        'spatial': '0 20px 50px rgba(31, 61, 43, 0.2), 0 0 20px rgba(249, 115, 22, 0.15)',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-up': 'slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
        'float-slow': 'floatSlow 8s ease-in-out infinite',
        'float-delayed': 'floatDelayed 10s ease-in-out infinite',
        'pulse-glow': 'pulseGlow 4s ease-in-out infinite',
        'card-in': 'cardIn 0.45s cubic-bezier(0.16, 1, 0.3, 1) backwards',
        'scale-in': 'scaleIn 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) backwards',
        'menu-in': 'menuIn 0.16s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        cardIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.6)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        menuIn: {
          '0%': { opacity: '0', transform: 'translateY(-4px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
          '50%': { transform: 'translateY(-12px) rotate(1.5deg)' },
        },
        floatDelayed: {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
          '50%': { transform: 'translateY(-16px) rotate(-2deg)' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '0.4', transform: 'scale(1)' },
          '50%': { opacity: '0.8', transform: 'scale(1.08)' },
        },
      },
    },
  },
  plugins: [],
};
