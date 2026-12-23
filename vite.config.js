import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Configuración mínima de Vite + React.
export default defineConfig({
  plugins: [react()],
  build: {
    // three.js pesa bastante: subimos el límite del aviso para no ver ruido en el build.
    chunkSizeWarningLimit: 1500,
  },
});
