// Checks docs/: links, anchors, pictures, languages, titles. Usage: node check.mjs [--web] (--web also tries the outside links)
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(import.meta.dirname, 'docs');
const files = fs.readdirSync(OUT, { recursive: true }).filter((f) => f.endsWith('index.html')).map((f) => f.replaceAll('\\', '/'));
const html = new Map(files.map((f) => [f, fs.readFileSync(path.join(OUT, f), 'utf8')]));
const ids = new Map([...html].map(([f, s]) => [f, [...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])]));
const counts = {}, bad = [], web = new Set(), titles = new Map(), descs = new Map();
const APP = 'toolset/app', catalogFile = path.join(OUT, APP, 'catalog.json');
const catalog = fs.existsSync(catalogFile) ? JSON.parse(fs.readFileSync(catalogFile, 'utf8')) : { operations: {} };
const toolPages = (l) => files.filter((f) => /^(fr\/)?toolset\/(?:tools|outils)\/[^/]+\/index\.html$/.test(f) && (f.startsWith('fr/') ? 'fr' : 'en') === l);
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
  for (const m of s.matchAll(/(?:href|src|srcset|poster)="([^"]+)"/g)) {
    const u = text(m[1]);
    if (u.startsWith('#jay-')) continue;
    if (/^https?:/.test(u)) { if (!u.startsWith('https://jeremygachet.github.io')) web.add(u); continue; }
    const [p, hash] = u.split('#');
    let to = p ? path.posix.normalize(path.posix.join(path.posix.dirname(f), p)) : f;
    if (p && (p.endsWith('/') || to === '.')) to = path.posix.join(to, 'index.html');
    if (!fs.existsSync(path.join(OUT, to))) say(`missing ${u}`);
    else if (hash && !ids.get(to)?.includes(hash)) say(`missing anchor ${u}`);
  }
  // The ruler and the list of all tools: same count everywhere, every link goes to a tool page
  const tape = s.match(/<div class="strip tape"[^>]*>(.*?)<\/div>/s)?.[1], isTool = /^(fr\/)?toolset\/(?:tools|outils)\/[^/]+\/index\.html$/.test(f);
  const toolTarget = (u) => /^(fr\/)?toolset\/(?:tools|outils)\/[^/]+\/index\.html$/.test(path.posix.join(path.posix.dirname(f), text(u).split('#')[0]).replace(/\/?$/, '/index.html').replace('/index.html/index.html', '/index.html'));
  if (isTool || f === `${lang === 'fr' ? 'fr/' : ''}toolset/index.html`) {
    const marks = [...(tape ?? '').matchAll(/<a [^>]*>/g)].map((m) => m[0]), count = counts[lang] ??= marks.length;
    if (!tape) say('no ruler');
    else if (marks.length !== count || !marks.length) say(`ruler has ${marks.length} links, expected ${count}`);
    else if (marks.some((m) => !toolTarget(m.match(/href="([^"]*)"/)?.[1] ?? ''))) say('ruler link not to a tool page');
    if (isTool) {
      const on = marks.filter((m) => /class="[^"]*\bon\b/.test(m));
      if (on.length !== 1) say(`ruler has ${on.length} current marks`);
      else if (on[0].match(/href="([^"]*)"/)?.[1] !== './') say('current mark is not the page itself');
      const lists = s.match(/<details class="all-tools[ "]/g) ?? [], list = s.match(/<details class="all-tools.*?<\/details>/s)?.[0] ?? '';
      const n = (list.match(/<li[ >]/g) ?? []).length, cur = (list.match(/aria-current="page"/g) ?? []).length;
      if (lists.length !== 1) say(`needs one list of all tools, has ${lists.length}`);
      else if (n !== count || (list.match(/<a /g) ?? []).length !== count) say(`list of all tools has ${n} tools, expected ${count}`);
      else if (cur !== 1) say(`list of all tools has ${cur} current tools`);
    }
  } else if (tape && /<a[ >]/.test(tape)) say('link inside a ruler of the home page');
  // The Try it module: one section on every tool page, none elsewhere. Its tool is in the catalogue, and its app folder is docs/toolset/app/
  const tries = s.match(/<section [^>]*id="try"[^>]*>/g) ?? [];
  if (isTool) {
    const tool = tries[0]?.match(/data-tool="([^"]*)"/)?.[1] ?? '', app = tries[0]?.match(/data-app="([^"]*)"/)?.[1] ?? '';
    if (tries.length !== 1) say(`needs one section#try, has ${tries.length}`);
    else if (!tool) say('section#try has no tool');
    else if (!catalog.operations[tool]) say(`tool ${tool} is not in catalog.json`);
    const entry = s.match(/<script type="application\/json" class="try-entry">([\s\S]*?)<\/script>/)?.[1];
    if (!entry || entry !== JSON.stringify(catalog.operations[tool]).replaceAll('<', '\\u003c')) say('the form entry in the page is not the one of catalog.json');
    if (tool === 'transform_csv') {
      const steps = Object.keys(JSON.parse(s.match(/<script type="application\/json" class="try-steps">([\s\S]*?)<\/script>/)?.[1] ?? '{}'));
      if (steps.join() !== catalog.operations[tool].fields.steps.items.properties.operation.enum.join()) say('the steps in the page are not those of catalog.json');
    }
    if (tries.length === 1 && path.posix.normalize(path.posix.join(path.posix.dirname(f), app)).replace(/\/$/, '') !== APP) say(`data-app ${app} does not resolve to ${APP}/`);
  } else if (tries.length) say('section#try on a page that is not a tool page');
  // The Toolset page: one filter button per family, plus "All"
  if (f === `${lang === 'fr' ? 'fr/' : ''}toolset/index.html`) {
    const famIds = [...s.matchAll(/<div class="fam" id="([^"]+)"/g)].map((m) => m[1]), btnIds = [...s.matchAll(/<button type="button" data-fam="([^"]*)" aria-pressed=/g)].map((m) => m[1]);
    if (btnIds[0] !== '' || btnIds.slice(1).join() !== famIds.join() || !famIds.length) say('filter buttons do not match the family blocks');
  }
  // The metabar: one on every page, with the LinkedIn link and a link to the home page
  const bars = s.match(/<nav class="metabar"[^>]*>.*?<\/nav>/gs) ?? [];
  if (bars.length !== 1) say(`needs one metabar, has ${bars.length}`);
  else {
    if (!/href="https:\/\/www\.linkedin\.com\/in\/jeremy-gachet\/"[^>]*rel="me noopener"/.test(bars[0])) say('metabar has no LinkedIn link');
    const home = bars[0].match(/class="logo" href="([^"]*)"/)?.[1] ?? '', homeFile = path.posix.join(path.posix.normalize(path.posix.join(path.posix.dirname(f), home)), 'index.html');
    if (homeFile !== `${lang === 'fr' ? 'fr/' : ''}index.html`) say('metabar has no link to the home page');
  }
  const other = s.match(/hreflang="(?:en|fr)">(?:English|Français)<\/a><\/nav>/); if (!other) say('no language link');
}
// The Try it program, and the catalogue: one operation for each tool page, in each language
for (const f of ['catalog.json', 'toolset.mjs', 'worker.mjs']) if (!fs.existsSync(path.join(OUT, APP, f))) bad.push(`missing ${APP}/${f}`);
for (const l of ['en', 'fr']) if (toolPages(l).length !== Object.keys(catalog.operations).length) bad.push(`catalog.json has ${Object.keys(catalog.operations).length} operations, ${l} has ${toolPages(l).length} tool pages`);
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
