import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { existsSync, readdirSync } from 'node:fs';

const squaresDir = new URL('./public/images/leaders/squares/', import.meta.url);
const leaderSquares = (existsSync(squaresDir) ? readdirSync(squaresDir) : [])
  .filter((name) => name.endsWith('.webp'))
  .map((name) => name.slice(0, -5));

// No GitHub Pages o site fica em /<repositório>/; localmente, na raiz.
export default defineConfig({
  base: process.env.SITE_BASE ?? '/',
  define: { __LEADER_SQUARES__: JSON.stringify(leaderSquares) },
  plugins: [react(), tailwindcss()],
});
