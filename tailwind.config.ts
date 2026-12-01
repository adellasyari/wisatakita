import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F8FAFC',
        surface: '#FFFFFF',
        skyaccent: '#38BDF8',
        iceblue: '#E0F2FE',
        editorial: '#EFF6FF',
        ocean: {
          DEFAULT: '#0284C7',
          pressed: '#0369A1',
        },
        ink: '#0F172A',
        muted: '#64748B',
        line: '#E2E8F0',
        placeholder: '#94A3B8',
        status: {
          successBg: '#DCFCE7',
          successText: '#15803D',
          warningBg: '#FEF3C7',
          warningText: '#B45309',
          dangerBg: '#FEF2F2',
          dangerBorder: '#EF4444',
          dangerText: '#DC2626',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      fontSize: {
        display: ['28px', { lineHeight: '36px', letterSpacing: '-0.02em', fontWeight: '700' }],
        title: ['22px', { lineHeight: '30px', letterSpacing: '-0.015em', fontWeight: '700' }],
        subtitle: ['18px', { lineHeight: '26px', letterSpacing: '-0.01em', fontWeight: '600' }],
        body: ['16px', { lineHeight: '24px', fontWeight: '400' }],
        label: ['14px', { lineHeight: '20px', fontWeight: '500' }],
        caption: ['12px', { lineHeight: '18px', fontWeight: '500' }],
      },
      borderRadius: {
        card: '16px',
        button: '12px',
        sheet: '24px',
        pill: '9999px',
      },
      boxShadow: {
        card: '0 4px 24px rgba(15, 23, 42, 0.06)',
        soft: '0 2px 12px rgba(15, 23, 42, 0.04)',
        sheet: '0 -8px 32px rgba(15, 23, 42, 0.08)',
        frame: '0 24px 64px rgba(15, 23, 42, 0.14)',
      },
    },
  },
  plugins: [],
};

export default config;

