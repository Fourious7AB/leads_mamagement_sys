import base44 from "@base44/vite-plugin"
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxyTarget = env.VITE_PROXY_TARGET || 'http://localhost:8080';

  const proxy = {
    '/api': {
      target: proxyTarget,
      changeOrigin: true,
      configure(proxyServer) {
        proxyServer.on('error', (_err, _req, res) => {
          if (res && !res.headersSent && typeof res.writeHead === 'function') {
            res.writeHead(503, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
              code: 'BACKEND_UNAVAILABLE',
              message: `CRM backend (${proxyTarget}) is unreachable. Ensure lead_backend is running.`,
              error: {
                code: 'BACKEND_UNAVAILABLE',
                message: `CRM backend (${proxyTarget}) is unreachable. Ensure lead_backend is running.`,
              },
            }));
          }
        });
      },
    },
    '/ws-user-apps': {
      target: proxyTarget,
      ws: true,
      changeOrigin: true,
    },
  };

  return {
    plugins: [
      base44({
        // Support for legacy code that imports the base44 SDK with @/integrations, @/entities, etc.
        // can be removed if the code has been updated to use the new SDK imports from @base44/sdk
        legacySDKImports: process.env.BASE44_LEGACY_SDK_IMPORTS === 'true',
        hmrNotifier: true,
        navigationNotifier: true,
        analyticsTracker: true,
        visualEditAgent: true
      }),
      react(),
    ],
    server: {
      proxy,
    },
    preview: {
      proxy,
    },
  };
});
