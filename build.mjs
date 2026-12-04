/* ==================================================================
   Dearloom · build
   Readable sources live in src/js and src/css. This writes small
   (minified) copies to public/ and stamps each file's address in the
   HTML with a fingerprint of its content (?v=…), so browsers can keep
   them for a year and still fetch a file the moment it changes.
   Files are minified one by one, not joined, so one problem in one file
   can never stop the others, exactly like before.
   Run:  npm run build      (then commit public/ and deploy as usual)
   ================================================================== */
import {transform} from 'esbuild';
import {readFile, writeFile, readdir, mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const stamp = {};
for (const [dir, loader] of [['js', 'js'], ['css', 'css']]) {
  await mkdir(`public/${dir}`, {recursive: true});
  for (const f of (await readdir(`src/${dir}`)).filter(f => f.endsWith('.' + dir))) {
    const src = await readFile(`src/${dir}/${f}`, 'utf8');
    const out = (await transform(src, {loader, minify: true, target: 'esnext', legalComments: 'none'})).code;
    await writeFile(`public/${dir}/${f}`, out);
    stamp[`/${dir}/${f}`] = createHash('sha256').update(out).digest('hex').slice(0, 10);
  }
}
for (const page of ['public/index.html', 'public/letter.html']) {
  let html = await readFile(page, 'utf8');
  html = html.replace(/(src|href)="(\/(?:js|css)\/[\w.-]+\.(?:js|css))(?:\?v=[\w]+)?"/g, (m, a, p) => stamp[p] ? `${a}="${p}?v=${stamp[p]}"` : m);
  await writeFile(page, html);
}
console.log(`Built ${Object.keys(stamp).length} files.`);
