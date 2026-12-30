// Junta el juego (www-src) con la parte nativa (src) en www
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';

const falso = !!process.env.FALSO, out = falso ? 'www-prueba' : 'www';
const cfg = JSON.parse(readFileSync('app.config.json', 'utf8'));
delete cfg._ayuda;
cfg.prueba = process.env.ANUNCIOS !== 'reales';
if (cfg.prueba) cfg.admobRecompensa = cfg.admobRecompensaPrueba;
delete cfg.admobRecompensaPrueba;
rmSync(out, { recursive: true, force: true });
cpSync('www-src', out, { recursive: true });
let h = readFileSync(out + '/index.html', 'utf8');
const s = [...h.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
if (s.at(-1) !== 'juego.js') throw new Error('No encuentro los scripts del juego en index.html');
h = h.replace(/(<script src="[^"]+"><\/script>)+/, '<script src="nativo.js"></script>');
writeFileSync(out + '/index.html', h);
await build({
  entryPoints: ['src/nativo.js'], bundle: true, minify: true, format: 'iife', target: 'safari15', outfile: out + '/nativo.js',
  plugins: falso ? [{ name: 'falso', setup: b => b.onResolve({ filter: /^@cap/ }, () => ({ path: process.cwd() + '/pruebas/falso.js' })) }] : [],
  define: { __CONFIG__: JSON.stringify(cfg), __SCRIPTS__: JSON.stringify(s) },
});
console.log(out, 'lista con', s.length, 'scripts, anuncios', cfg.prueba ? 'de prueba' : 'REALES');
