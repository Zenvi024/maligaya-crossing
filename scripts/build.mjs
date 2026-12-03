import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';

const root = process.cwd();
const watch = process.argv.includes('--watch');

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });

async function buildAll() {
  // 1. Bundle modular ES source into clean IIFE bundle (works on GitHub Pages, localhost & file://)
  await esbuild.build({
    entryPoints: [path.join(root, 'src/main.js')],
    outfile: path.join(root, 'dist/maligaya-crossing.bundle.js'),
    bundle: true,
    format: 'iife',
    target: ['es2020'],
    minify: !watch,
    sourcemap: watch
  });

  // 2. Minify/copy styles.css
  const cssResult = await esbuild.build({
    entryPoints: [path.join(root, 'src/styles.css')],
    outfile: path.join(root, 'dist/styles.css'),
    bundle: true,
    minify: !watch
  });

  // 3. Also build a 100% self-contained single-file HTML for Google Sites Embed Code option
  const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const cssCode = fs.readFileSync(path.join(root, 'dist/styles.css'), 'utf8');
  const jsCode = fs.readFileSync(path.join(root, 'dist/maligaya-crossing.bundle.js'), 'utf8');

  const logoWebpPath = path.join(root, 'assets/maligaya-crossing-logo.webp');
  const logoPngPath = path.join(root, 'assets/maligaya-crossing-logo.png');
  const favPath = path.join(root, 'assets/favicon.png');

  const logoDataUri = fs.existsSync(logoWebpPath)
    ? 'data:image/webp;base64,' + fs.readFileSync(logoWebpPath).toString('base64')
    : 'data:image/png;base64,' + fs.readFileSync(logoPngPath).toString('base64');
  const favDataUri = fs.existsSync(favPath)
    ? 'data:image/png;base64,' + fs.readFileSync(favPath).toString('base64')
    : '';

  const signsDir = path.join(root, 'assets/signs');
  const signUris = {};
  if (fs.existsSync(signsDir)) {
    for (const f of fs.readdirSync(signsDir).sort()) {
      if (f.endsWith('.webp')) {
        const key = f.replace(/\.webp$/, '');
        signUris[key] = 'data:image/webp;base64,' + fs.readFileSync(path.join(signsDir, f)).toString('base64');
      }
    }
  }
  const signScript = Object.keys(signUris).length
    ? `<script>window.__MALIGAYA_SIGN_URIS__=${JSON.stringify(signUris)};</script>\n`
    : '';

  let standalone = indexHtml
    .replace('<link rel="icon" type="image/png" href="./assets/favicon.png">', () => (favDataUri ? `<link rel="icon" type="image/png" href="${favDataUri}">` : ''))
    .replace('<link rel="stylesheet" href="./dist/styles.css">', () => `<style>\n${cssCode}\n</style>`)
    .replace(
      /<picture>[\s\S]*?<\/picture>/,
      () => `<img class="title-logo-img" src="${logoDataUri}" alt="Maligaya Crossing - Philippines Simulator Logo" width="390" height="252">`
    )
    .replace('<script src="./dist/maligaya-crossing.bundle.js"></script>', () => `${signScript}<script>\n${jsCode}\n</script>`);

  fs.writeFileSync(path.join(root, 'google-sites-embed.html'), standalone, 'utf8');

  const jsKB = (fs.statSync(path.join(root, 'dist/maligaya-crossing.bundle.js')).size / 1024).toFixed(1);
  const cssKB = (fs.statSync(path.join(root, 'dist/styles.css')).size / 1024).toFixed(1);
  const embedKB = (fs.statSync(path.join(root, 'google-sites-embed.html')).size / 1024).toFixed(1);
  console.log(`Built Maligaya Crossing -> dist/bundle (${jsKB} KB), dist/styles (${cssKB} KB), google-sites-embed.html (${embedKB} KB)`);
}

if (watch) {
  await buildAll();
  console.log('Watching src/ for changes...');
  fs.watch(path.join(root, 'src'), { recursive: true }, async () => {
    try { await buildAll(); } catch (e) { console.error(e); }
  });
} else {
  await buildAll();
}
