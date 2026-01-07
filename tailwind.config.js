/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ghost: {
          black: '#000000',
          surface: '#0a0a0a',
          elevated: '#141414',
          border: '#1a1a1a',
          'border-light': '#262626',
          text: '#fafafa',
          'text-secondary': '#a3a3a3',
          'text-muted': '#666666',
          accent: '#3b82f6',
          'accent-hover': '#2563eb',
          success: '#22c55e',
          warning: '#f59e0b',
          error: '#ef4444',
          info: '#06b6d4',
        },
      },
      fontSize: {
        'xxs': '0.625rem',
      },
    },
  },
  plugins: [],
};
