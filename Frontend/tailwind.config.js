/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // MEDRAG Core Design System
        teal: {
          deep: '#0F766E',      // Primary Deep Teal
          DEFAULT: '#14B8A6',   // MEDRAG Teal
          light: '#CCFBF1',     // Light Teal
          dark: '#2DD4BF',      // Dark Mode Teal
          surface: '#F0FDFA',   // Secondary Surface Teal
        },
        indigo: {
          ai: '#6366F1',        // AI Indigo
          light: '#EEF2FF',     // AI Light Surface
          dark: '#818CF8',      // Dark Mode AI Indigo
        },
        slate: {
          primary: '#0F172A',   // Primary text
          secondary: '#475569', // Secondary text
          muted: '#64748B',     // Muted text
          border: '#E2E8F0',    // Standard border
          bg: '#F7FAFC',        // Neutral background
        },
        dark: {
          bg: '#07111F',        // Dark mode background
          surface: '#0B1728',   // Dark mode surface
          elevated: '#102238',  // Elevated dark surface
          border: '#1E3348',    // Dark border
          primary: '#F8FAFC',   // Dark primary text
          secondary: '#CBD5E1', // Dark secondary text
        },
        status: {
          success: '#16A34A',
          'success-bg': '#DCFCE7',
          warning: '#D97706',
          'warning-bg': '#FEF3C7',
          error: '#DC2626',
          'error-bg': '#FEE2E2',
          info: '#2563EB',
          'info-bg': '#DBEAFE',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      boxShadow: {
        'subtle': '0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 1px 2px -1px rgba(15, 23, 42, 0.04)',
        'card': '0 2px 8px -2px rgba(15, 23, 42, 0.06), 0 1px 4px -1px rgba(15, 23, 42, 0.04)',
        'card-hover': '0 10px 25px -4px rgba(15, 23, 42, 0.08), 0 4px 10px -2px rgba(15, 23, 42, 0.04)',
        'ai-glow': '0 0 24px -4px rgba(99, 102, 241, 0.35), 0 0 12px -2px rgba(20, 184, 166, 0.25)',
        'teal-glow': '0 0 20px -3px rgba(20, 184, 166, 0.35)',
      },
      backgroundImage: {
        'medrag-gradient': 'linear-gradient(135deg, #0F766E 0%, #14B8A6 45%, #6366F1 100%)',
        'medrag-soft': 'linear-gradient(135deg, rgba(15, 118, 110, 0.06) 0%, rgba(20, 184, 166, 0.04) 50%, rgba(99, 102, 241, 0.06) 100%)',
      },
      keyframes: {
        scanline: {
          '0%': { transform: 'translateY(0%)' },
          '50%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0%)' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.85', transform: 'scale(1.02)' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        checkIn: {
          '0%': { transform: 'scale(0.8)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' }
        }
      },
      animation: {
        'scan': 'scanline 2.5s ease-in-out infinite',
        'pulse-subtle': 'pulseSubtle 3s ease-in-out infinite',
        'fade-up': 'fadeUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'check-in': 'checkIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards',
      }
    },
  },
  plugins: [],
}
