/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0f4ff',
          100: '#e0e9ff',
          500: '#4f6ef7',
          600: '#3b55e6',
          700: '#2d43d4',
          900: '#1a2880',
        },
        surface: {
          0: '#ffffff',
          50: '#f8f9fc',
          100: '#f1f3f9',
          200: '#e4e7f0',
          300: '#d0d5e8',
        },
        ink: {
          900: '#0f1117',
          700: '#2d3148',
          500: '#5a607a',
          300: '#9aa0b8',
          100: '#c8ccdb',
        },
        success: { 50: '#f0fdf4', 500: '#22c55e', 700: '#15803d' },
        warning: { 50: '#fffbeb', 500: '#f59e0b', 700: '#b45309' },
        danger: { 50: '#fef2f2', 500: '#ef4444', 700: '#b91c1c' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      borderRadius: {
        'xl': '12px',
        '2xl': '16px',
        '3xl': '24px',
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(15,17,23,0.06), 0 1px 2px -1px rgba(15,17,23,0.04)',
        'card-hover': '0 4px 12px 0 rgba(15,17,23,0.10), 0 2px 4px -1px rgba(15,17,23,0.06)',
        'modal': '0 20px 60px -10px rgba(15,17,23,0.20)',
      },
    },
  },
  plugins: [],
}
