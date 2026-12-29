// Test-only build: the real app with firebase/* swapped for local mocks.
// Never used by `npm run build`.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const mock = (f) => fileURLToPath(new URL(`./mocks/${f}.js`, import.meta.url));
export default defineConfig({
  root: fileURLToPath(new URL('..', import.meta.url)),
  plugins: [react()],
  base: '/Workout/',
  resolve: { alias: { 'firebase/app': mock('app'), 'firebase/auth': mock('auth'), 'firebase/firestore': mock('firestore') } },
  build: { outDir: fileURLToPath(new URL('./.dist', import.meta.url)), emptyOutDir: true },
  preview: { port: 4179, strictPort: true },
});
