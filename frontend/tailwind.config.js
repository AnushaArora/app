/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        border: '#E2E0D6',
        input: '#E2E0D6',
        ring: '#7C9A92',
        background: '#FDFCF8',
        foreground: '#2C332B',
        primary: {
          DEFAULT: '#7C9A92',
          foreground: '#FFFFFF',
          hover: '#6B8880'
        },
        secondary: {
          DEFAULT: '#E8F3F1',
          foreground: '#2C332B',
          hover: '#D6EBE8'
        },
        accent: {
          DEFAULT: '#D4A373',
          foreground: '#FFFFFF'
        },
        muted: {
          DEFAULT: '#F2F0E9',
          foreground: '#6E756D'
        },
        card: {
          DEFAULT: '#FFFFFF',
          foreground: '#2C332B'
        },
        destructive: {
          DEFAULT: '#ef4444',
          foreground: '#FFFFFF'
        },
        popover: {
          DEFAULT: '#FFFFFF',
          foreground: '#2C332B'
        },
        chart: {
          1: '#7C9A92',
          2: '#D4A373',
          3: '#6B8880',
          4: '#E8F3F1',
          5: '#2C332B'
        }
      },
      borderRadius: {
        lg: '1rem',
        md: '0.75rem',
        sm: '0.5rem'
      },
      fontFamily: {
        heading: ['Libre Baskerville', 'serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace']
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(44, 51, 43, 0.05)',
        hover: '0 10px 25px -5px rgba(44, 51, 43, 0.1)',
        glass: '0 8px 32px 0 rgba(31, 38, 135, 0.05)'
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' }
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' }
        },
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' }
        }
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'fade-in': 'fade-in 0.4s ease-out forwards'
      }
    }
  },
  plugins: [require('tailwindcss-animate')]
}
