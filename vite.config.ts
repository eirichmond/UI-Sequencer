import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';

export const RENDER_SERVER_PORT = 3101;

const LIBRARY = path.resolve(import.meta.dirname, 'library');
const TYPES: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };

/** Serves library/ (Simple apps' screenshots) at /library/, the same path
 *  staticFile() gives, so the Player finds them as the renderer does. */
const serveLibrary = (): Plugin => ({
  name: 'serve-library',
  configureServer(server) {
    server.middlewares.use('/library', (req, res, next) => {
      const rel = decodeURIComponent((req.url ?? '').split('?')[0]);
      const file = path.resolve(LIBRARY, `.${rel}`);
      const type = TYPES[path.extname(file).toLowerCase()];
      if (!file.startsWith(LIBRARY + path.sep) || !type || !fs.existsSync(file)) return next();
      res.setHeader('Content-Type', type);
      res.setHeader('Cache-Control', 'no-cache');
      fs.createReadStream(file).pipe(res);
    });
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), serveLibrary()],
  server: {
    port: 5173,
    proxy: {
      '/api': `http://localhost:${RENDER_SERVER_PORT}`,
    },
  },
});
