/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        syne: ['Syne', 'sans-serif'],
        grotesk: ['Space Grotesk', 'sans-serif'],
        playfair: ['Playfair Display', 'serif'],
        dm: ['DM Sans', 'sans-serif'],
      },
      colors: {
        bg: '#0a0e17',
        bg2: '#111827',
        bg3: '#1a2235',
        card: '#141d2e',
        gold: '#FFB800',
        gold2: '#FFD060',
        green: '#10B981',
        red: '#EF4444',
        orange: '#F97316',
        blue: '#3B82F6',
        purple: '#8B5CF6',
      },
      animation: {
        'spin-slow': 'spin 1.5s linear infinite',
        'pulse-dot': 'pulseDot 2s ease-in-out infinite',
        'slide-up': 'slideUp 0.35s cubic-bezier(0.4,0,0.2,1) both',
        'slide-right': 'slideRight 0.3s cubic-bezier(0.4,0,0.2,1) both',
        'pop-in': 'popIn 0.3s cubic-bezier(0.34,1.56,0.64,1) both',
        'fade-in': 'fadeIn 0.2s ease both',
        'toast-in': 'toastIn 0.3s ease both',
      },
      keyframes: {
        slideUp: {
          from: { opacity: '0', transform: 'translateY(24px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        slideRight: {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
        popIn: {
          from: { opacity: '0', transform: 'scale(0.92)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(-6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        toastIn: {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        pulseDot: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.5', transform: 'scale(0.8)' },
        },
      },
    },
  },
  plugins: [],
}
