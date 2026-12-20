// Checks docs/: links, anchors, pictures, languages, titles. Usage: node check.mjs [--web] (--web also tries the outside links)
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(import.meta.dirname, 'docs');
const files = fs.readdirSync(OUT, { recursive: true }).filter((f) => f.endsWith('index.html')).map((f) => f.replaceAll('\\', '/'));
const html = new Map(files.map((f) => [f, fs.readFileSync(path.join(OUT, f), 'utf8')]));
const ids = new Map([...html].map(([f, s]) => [f, [...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])]));
const bad = [], web = new Set(), titles = new Map(), descs = new Map();
const text = (s) => s.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>');

for (const [f, s] of html) {
  const say = (m) => bad.push(`${f}: ${m}`), lang = f.startsWith('fr/') ? 'fr' : 'en';
  if (!s.includes(`<html lang="${lang}">`)) say('wrong language');
  if (/undefined|\[object|NaN|\u0000/.test(s)) say('undefined value in the page');
  if ((s.match(/<h1[ >]/g) ?? []).length !== 1) say('needs exactly one h1');
  for (const i of new Set(ids.get(f))) if (ids.get(f).filter((x) => x === i).length > 1) say(`id used twice: ${i}`);
  const title = text(s.match(/<title>(.*?)<\/title>/)[1]), desc = text(s.match(/name="description" content="(.*?)"/)[1]);
  if (titles.has(title)) say(`same title as ${titles.get(title)}`); titles.set(title, f);
  if (descs.has(desc)) say(`same description as ${descs.get(desc)}`); descs.set(desc, f);
  if (desc.length > 170) say(`description of ${desc.length} characters`);
  for (const m of s.matchAll(/(?:href|src|srcset)="([^"]+)"/g)) {
    const u = text(m[1]);
    if (u.startsWith('#jay-')) continue;
    if (/^https?:/.test(u)) { if (!u.startsWith('https://jeremygachet.github.io')) web.add(u); continue; }
    const [p, hash] = u.split('#');
    let to = p ? path.posix.normalize(path.posix.join(path.posix.dirname(f), p)) : f;
    if (p && (p.endsWith('/') || to === '.')) to = path.posix.join(to, 'index.html');
    if (!fs.existsSync(path.join(OUT, to))) say(`missing ${u}`);
    else if (hash && !ids.get(to)?.includes(hash)) say(`missing anchor ${u}`);
  }
  const other = s.match(/hreflang="(?:en|fr)">(?:English|Français)<\/a><\/nav>/); if (!other) say('no language link');
}
if (process.argv.includes('--web')) {
  const list = [...web];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let u; (u = list.pop());) {
      const r = await fetch(u, { signal: AbortSignal.timeout(20000) }).catch((e) => ({ ok: false, status: e.name }));
      if (!r.ok) bad.push(`outside link ${u}: ${r.status}`);
    }
  }));
}
console.log(bad.length ? bad.join('\n') : 'Everything is right', `\n${html.size} pages, ${web.size} outside links${process.argv.includes('--web') ? ' tried' : ''}`);
process.exitCode = bad.length ? 1 : 0;
