import { defineConfig } from 'electron-vite';

const rendererDefines = { 'process.env.DRAGGABLE_DEBUG': 'false' };

export default defineConfig(({ command }) => ({
  main: {},
  preload: {},
  renderer: {
    define: command === 'build' ? rendererDefines : undefined,
    optimizeDeps: {
      noDiscovery: true,
      include: ['react', 'react-dom/client', 'react-router-dom', 'react-rnd', 'lucide-react'],
      esbuildOptions: { define: rendererDefines },
    },
  },
}));
