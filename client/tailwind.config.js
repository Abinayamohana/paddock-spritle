/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#f0f7ff',
          100: '#e0effe',
          200: '#bae0fd',
          500: '#0284c7', // Sky Blue primary
          600: '#0369a1',
          700: '#075985',
        },
        success: {
          50: '#f0fdf4',
          100: '#dcfce7',
          500: '#22c55e', // Emerald Success
        },
        warning: {
          50: '#fffbeb',
          500: '#f59e0b', // Amber Warning
        },
        danger: {
          50: '#fef2f2',
          500: '#ef4444', // Rose Danger
        }
      },
      boxShadow: {
        'premium': '0 4px 20px -2px rgba(148, 163, 184, 0.12), 0 2px 8px -1px rgba(148, 163, 184, 0.08)',
        'premium-hover': '0 12px 30px -4px rgba(148, 163, 184, 0.2), 0 4px 12px -2px rgba(148, 163, 184, 0.1)',
        'glass': '0 8px 32px 0 rgba(31, 38, 135, 0.04)',
      }
    },
  },
  plugins: [],
}
