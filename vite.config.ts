import { defineConfig, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function apkHeadersPlugin(): Plugin {
  const middleware: Connect.NextHandleFunction = (req, res, next) => {
    const reqUrl = (req as unknown as { url?: string }).url ?? '';
    const cleanUrl = reqUrl.split('?')[0].toLowerCase();
    if (cleanUrl.endsWith('.apk')) {
      const response = res as unknown as {
        setHeader: (name: string, value: string | number | readonly string[]) => unknown;
        writeHead: (...args: unknown[]) => unknown;
      };
      const origSetHeader = response.setHeader.bind(res);
      response.setHeader = (name: string, value: string | number | readonly string[]) => {
        if (name.toLowerCase() === 'content-type') {
          return origSetHeader('Content-Type', 'application/vnd.android.package-archive');
        }
        return origSetHeader(name, value);
      };

      const origWriteHead = response.writeHead.bind(res);
      response.writeHead = (...args: unknown[]) => {
        origSetHeader('Content-Type', 'application/vnd.android.package-archive');
        origSetHeader('Content-Disposition', 'attachment; filename="BibleNova-AI.apk"');
        origSetHeader('X-Content-Type-Options', 'nosniff');
        return origWriteHead(...args);
      };

      origSetHeader('Content-Type', 'application/vnd.android.package-archive');
      origSetHeader('Content-Disposition', 'attachment; filename="BibleNova-AI.apk"');
      origSetHeader('X-Content-Type-Options', 'nosniff');
    }
    next();
  };

  return {
    name: 'apk-headers-plugin',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

function htmlAdSensePlugin(): Plugin {
  return {
    name: 'html-adsense-plugin',
    transformIndexHtml(html) {
      const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
        ?.env;
      const raw = (env?.VITE_ADSENSE_PUBLISHER_ID ?? env?.ADSENSE_PUBLISHER_ID ?? '').trim();
      const pubId = /^ca-pub-\d{16}$/.test(raw)
        ? raw
        : /^pub-\d{16}$/.test(raw)
          ? `ca-${raw}`
          : '';
      if (!pubId) return html;

      const tags: {
        tag: string;
        attrs: Record<string, string | boolean>;
        injectTo: 'head';
      }[] = [];

      if (!/name=["']google-adsense-account["']/i.test(html)) {
        tags.push({
          tag: 'meta',
          attrs: { name: 'google-adsense-account', content: pubId },
          injectTo: 'head',
        });
      }

      if (!/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/i.test(html)) {
        tags.push({
          tag: 'script',
          attrs: {
            async: true,
            src: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${pubId}`,
            crossorigin: 'anonymous',
            'data-adsense-client': pubId,
          },
          injectTo: 'head',
        });
      }

      return tags.length > 0 ? tags : html;
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), apkHeadersPlugin(), htmlAdSensePlugin()],
  server: {
    watch: {
      ignored: ['**/public/downloads/**'],
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    minify: 'esbuild',
  },
});
