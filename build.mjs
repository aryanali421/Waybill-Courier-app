/* ==================================================================
   Dearloom · build
   Readable code lives in src/:
     src/js   9 scripts, grouped by what works together, in load order
     src/css  4 style groups, in load order
   This writes small (minified) copies to public/:
     public/js   one file per script group
     public/css  site.css, the 4 style groups joined in order (identical
                 to loading them one after another)
   and stamps each address in the HTML with a fingerprint (?v=…), so
   browsers keep files for a year and fetch them again the moment they change.
   Run:  npm run build      (then commit public/ and deploy as usual)
   ================================================================== */
import {transform} from 'esbuild';
import {readFile, writeFile, readdir, mkdir, rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const CSS_ORDER = ['fonts', 'base', 'looks', 'desk', 'finish'];
const stamp = {}, fp = s => createHash('sha256').update(s).digest('hex').slice(0, 10);
const min = async (code, loader) => (await transform(code, {loader, minify: true, target: 'esnext', legalComments: 'none'})).code;

await rm('public/js', {recursive: true, force: true}); await rm('public/css', {recursive: true, force: true});
await mkdir('public/js', {recursive: true}); await mkdir('public/css', {recursive: true});
for (const f of (await readdir('src/js')).filter(f => f.endsWith('.js'))) {
  const out = await min(await readFile(`src/js/${f}`, 'utf8'), 'js');
  await writeFile(`public/js/${f}`, out); stamp[`/js/${f}`] = fp(out);
}
const css = (await Promise.all(CSS_ORDER.map(n => readFile(`src/css/${n}.css`, 'utf8')))).join('\n');
const cssOut = await min(css, 'css');
await writeFile('public/css/site.css', cssOut); stamp['/css/site.css'] = fp(cssOut);

for (const page of ['public/index.html', 'public/letter.html']) {
  let html = await readFile(page, 'utf8');
  html = html.replace(/(src|href)="(\/(?:js|css)\/[\w.-]+\.(?:js|css))(?:\?v=\w+)?"/g, (m, a, p) => stamp[p] ? `${a}="${p}?v=${stamp[p]}"` : m);
  await writeFile(page, html);
}
console.log(`Built ${Object.keys(stamp).length} files.`);
