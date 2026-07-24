import { fileURLToPath } from 'node:url';
import path from 'node:path';

const dir = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('tailwindcss').Config} */
export default {
  content: [path.join(dir, 'index.html'), path.join(dir, 'src/**/*.{js,jsx}')],
  theme: {
    extend: {
      colors: {
        ink: '#0A0A0A',
        cream: '#FDF8EE',
        yolk: '#FFD23F',
        cherry: '#FF5A5F',
        mint: '#3DDC97',
        grape: '#8C7AE6',
      },
      boxShadow: {
        sm: '2px 2px 0px 0px #0A0A0A',
        md: '4px 4px 0px 0px #0A0A0A',
        lg: '8px 8px 0px 0px #0A0A0A',
        hover: '6px 6px 0px 0px #0A0A0A',
      },
      keyframes: {
        heartbeat: {
          '0%, 100%': { transform: 'scale(1)' },
          '25%': { transform: 'scale(1.12)' },
          '50%': { transform: 'scale(1)' },
          '75%': { transform: 'scale(1.12)' },
        },
      },
      animation: {
        heartbeat: 'heartbeat 0.9s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
