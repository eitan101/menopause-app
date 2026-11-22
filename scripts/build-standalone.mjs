import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distAssetsDir = path.join(rootDir, 'dist', 'assets');

const cssFiles = fs
  .readdirSync(distAssetsDir)
  .filter((f) => f.endsWith('.css'))
  .map((f) => fs.readFileSync(path.join(distAssetsDir, f), 'utf8'));

const combinedCss = cssFiles.join('\n');

async function bundleEntryToStandaloneHtml(entryFile, title, outRootName) {
  const jsBuild = await esbuild.build({
    entryPoints: [path.join(rootDir, 'src', entryFile)],
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['es2020'],
    jsx: 'automatic',
    define: {
      'process.env.NODE_ENV': '"production"'
    },
    plugins: [
      {
        name: 'ignore-css',
        setup(build) {
          build.onLoad({ filter: /\.css$/ }, () => ({ contents: '', loader: 'js' }));
        }
      }
    ],
    write: false
  });

  const rawJs = jsBuild.outputFiles[0].text;
  const safeInlineJs = rawJs.replace(/<\/script/gi, '<\\/script');

  const html = `<!doctype html>
<html lang="he" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Assistant:wght@400;600;700;800&family=Rubik:wght@400;500;600;700&display=swap"
      rel="stylesheet"
    />
    <style>${combinedCss}</style>
  </head>
  <body class="bg-slate-50 text-slate-800">
    <div id="root"></div>
    <script>${safeInlineJs}</script>
  </body>
</html>
`;

  fs.writeFileSync(path.join(rootDir, outRootName), html, 'utf8');
  fs.writeFileSync(path.join(rootDir, 'dist', outRootName), html, 'utf8');

  console.log(
    `[build-standalone] Generated ${outRootName} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB) from src/${entryFile}.`
  );
}

await bundleEntryToStandaloneHtml(
  'main.tsx',
  'ניהול גיל המעבר – מערכת קלינית תומכת החלטה (Zero-Server CDSS)',
  'standalone.html'
);

await bundleEntryToStandaloneHtml(
  'patient-main.tsx',
  'שאלון הכנה לקראת ביקור – מרפאת גיל המעבר',
  'patient-standalone.html'
);
