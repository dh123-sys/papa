// npm run build -> dist/bundle.js (for index.html) and dist/cpu-rush.html (one file, double-click to play)
import * as esbuild from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
await esbuild.build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', outfile: 'dist/bundle.js', loader: { '.mp3': 'dataurl', '.jpg': 'dataurl' }, logLevel: 'warning' });
const js = readFileSync('dist/bundle.js', 'utf8').replace(/<\/script/gi, '<\\/script');
const css = readFileSync('style.css', 'utf8');
const html = readFileSync('index.html', 'utf8')
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`)
  .replace('<script src="dist/bundle.js"></script>', () => `<script>${js}</script>`);
writeFileSync('dist/cpu-rush.html', html);
console.log('built', (html.length / 1024 / 1024).toFixed(2), 'MB');
