// Bundles the debug view into one self-contained HTML file: dist/debug-view.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const stamp = new Date().toISOString().slice(5, 16).replace('T', ' ');
const r = await build({ entryPoints: ['packages/debug-view/src/main.ts'], bundle: true, format: 'iife', target: 'es2020', minify: true, write: false, define: { __BUILD__: JSON.stringify(stamp) } });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync('packages/debug-view/index.template.html', 'utf8').replace('/*BUNDLE*/', () => js);
mkdirSync('dist', { recursive: true });
writeFileSync('dist/debug-view.html', html);
console.log(`dist/debug-view.html ${(html.length / 1024).toFixed(0)} KB`);
