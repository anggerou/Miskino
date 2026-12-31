import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

function localApiDevPlugin(): Plugin {
  return {
    name: 'local-api-dev',
    configureServer(server) {
      const env = loadEnv('development', process.cwd(), '');
      for (const [k, v] of Object.entries(env)) {
        if (!process.env[k]) process.env[k] = v;
      }

      server.middlewares.use('/api/scan-receipt', async (req, res) => {
        const chunks: Buffer[] = [];
        req.on('data', (c: Buffer) => chunks.push(c));
        req.on('end', async () => {
          try {
            const raw = Buffer.concat(chunks).toString('utf8');
            const headers = new Headers();
            for (const [key, value] of Object.entries(req.headers)) {
              if (Array.isArray(value)) headers.set(key, value.join(', '));
              else if (typeof value === 'string') headers.set(key, value);
            }
            const method = req.method ?? 'GET';
            const request = new Request(`http://localhost${req.url ?? '/api/scan-receipt'}`, {
              method,
              headers,
              body: method === 'GET' || method === 'HEAD' ? undefined : raw,
            });
            const { default: handler } = await import('./api/scan-receipt');
            const response = await handler(request);
            res.statusCode = response.status;
            response.headers.forEach((value, key) => res.setHeader(key, value));
            res.end(await response.text());
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: String(err) }));
          }
        });
      });

      server.middlewares.use('/api/scan-health', async (req, res) => {
        const { default: handler } = await import('./api/scan-health');
        const mockRes = {
          status(code: number) {
            res.statusCode = code;
            return this;
          },
          json(data: unknown) {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(data));
          },
        };
        handler({ method: req.method, headers: req.headers }, mockRes);
      });
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    localApiDevPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: false, // Use public/site.webmanifest directly with user's Miskino icons
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'miskino-google-fonts',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
            },
          },
        ],
      },
    }),
  ],
  build: {
    target: 'safari14',
  },
  server: {
    port: 5173,
    host: true,
  },
});
