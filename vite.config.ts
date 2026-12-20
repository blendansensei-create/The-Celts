import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Bundles JS, CSS, and the local Ancient Éire map image directly into
      // dist/index.html as a single offline-ready HTML file for locked-down school tablets.
      {
        name: 'bundle-offline-single-html',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const indexPath = path.resolve(distDir, 'index.html');
          if (!fs.existsSync(indexPath)) {
            return;
          }
          let html = fs.readFileSync(indexPath, 'utf8');

          // Inline stylesheet links
          html = html.replace(
            /<link\s+rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,
            (match, href: string) => {
              const cleanHref = href.replace(/^\.?\//, '');
              const cssPath = path.resolve(distDir, cleanHref);
              if (fs.existsSync(cssPath)) {
                const css = fs.readFileSync(cssPath, 'utf8');
                return `<style>${css}</style>`;
              }
              return match;
            }
          );

          // Inline module scripts (and embed local map, school crest, and all panorama images as base64 data URIs)
          const embedMap: Array<{ relUrl: string; filePath: string }> = [
            {
              relUrl: 'assets/aistudio/1797722029470_c21d8d47.jpg',
              filePath: path.resolve(__dirname, 'public/assets/aistudio/1797722029470_c21d8d47.jpg'),
            },
          ];
          const genImagesDir = path.resolve(__dirname, 'src/assets/images');
          if (fs.existsSync(genImagesDir)) {
            for (const fileName of fs.readdirSync(genImagesDir)) {
              if (/^(pano_.*|st_kierans_crest)\.(jpg|jpeg|png)$/i.test(fileName)) {
                embedMap.push({
                  relUrl: `src/assets/images/${fileName}`,
                  filePath: path.resolve(genImagesDir, fileName),
                });
              }
            }
          }

          html = html.replace(
            /<script\s+type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g,
            (match, src: string) => {
              const cleanSrc = src.replace(/^\.?\//, '');
              const jsPath = path.resolve(distDir, cleanSrc);
              if (fs.existsSync(jsPath)) {
                let js = fs.readFileSync(jsPath, 'utf8');
                for (const entry of embedMap) {
                  if (fs.existsSync(entry.filePath)) {
                    const ext = path.extname(entry.filePath).toLowerCase() === '.png' ? 'png' : 'jpeg';
                    const dataUri = `data:image/${ext};base64,${fs.readFileSync(entry.filePath).toString('base64')}`;
                    js = js.split(`/${entry.relUrl}`).join(dataUri);
                    js = js.split(entry.relUrl).join(dataUri);
                  }
                }
                // Avoid closing script tag collisions
                js = js.replace(/<\/script>/gi, '<\\/script>');
                return `<script type="module">${js}</script>`;
              }
              return match;
            }
          );

          fs.writeFileSync(indexPath, html, 'utf8');
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
