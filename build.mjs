// Builds the jaycreation website into docs/, in English (root) and French (fr/).
// Usage: node build.mjs            Nothing to install: Node.js 24 or later is enough.
import fs from 'node:fs';
import path from 'node:path';
import { esc, file, inline, markdown, sections, slug } from './markdown.mjs';
import { STRIPS } from './strips.mjs';
import { makePages } from './content.mjs';

/** The address the site will have once online. Change it here if you host it elsewhere. */
export const SITE = process.env.SITE ?? 'https://jeremygachet.github.io';
/** The ai-toolset project, which holds the texts of the tools. */
const TOOLSET = process.env.TOOLSET ?? path.resolve(import.meta.dirname, '../Jellykit');
const ROOT = import.meta.dirname, OUT = path.join(ROOT, 'docs');
const LANGS = ['en', 'fr'];
const read = (f) => fs.readFileSync(f, 'utf8').replaceAll('\r\n', '\n');
/** The browser version of ai-toolset. Its catalogue gives each tool page the entry of its form. */
const BROWSER = path.join(TOOLSET, 'dist/browser');
if (!fs.existsSync(BROWSER)) throw new Error(`${BROWSER} is missing: run "npm run build:browser" in ai-toolset first`);
const ENTRIES = JSON.parse(read(path.join(BROWSER, 'catalog.json'))).operations;

// --- The tools, read from their documentation -----------------------------
const GUIDE = { en: read(`${TOOLSET}/docs/toolset.md`), fr: read(`${TOOLSET}/docs/fr/toolset.md`) };
const FOLDER = { en: 'docs/tools', fr: 'docs/fr/outils' };

function readTool(l, file) {
  const text = read(`${TOOLSET}/${FOLDER[l]}/${file}`).replace(/\n---\n\nToolset [\s\S]*$/, '\n');
  const meta = Object.fromEntries([...text.match(/^---\n([\s\S]*?)\n---/)[1].matchAll(/^(\w+): "?(.*?)"?$/gm)].map((m) => [m[1], m[2]]));
  const body = text.slice(text.indexOf('\n# ') + 1);
  const intro = body.split('\n## ')[0].split(/\n\n+/).slice(1).map((s) => s.trim()).filter(Boolean);
  const parts = sections(body);
  if (parts.length < 6) throw new Error(`${file}: ${parts.length} sections`);
  const example = parts.find((p) => p.body.includes('```json'));
  const question = example.body.match(/^(?:You ask|Vous demandez|Tu demandes)\s*: ?(.+)$/m)[1].replace(/^[“"«]\s*|\s*[”"»]$/g, '');
  return { file, page: file.replace(/\.md$/, ''), title: body.match(/^# (.+)$/m)[1], desc: meta.description, intro: intro[0], parts, example, question, answer: example.body.split('```').at(-1).trim() };
}

const families = (l) => {
  const list = [];
  const start = l === 'en' ? '## Complete list' : '## Liste complète';
  const end = l === 'en' ? '## Frequently asked' : '## Questions fréquentes';
  for (const line of GUIDE[l].slice(GUIDE[l].indexOf(start), GUIDE[l].indexOf(end)).split('\n')) {
    const f = line.match(/^### (.+)$/), t = line.match(/^\| \[`([a-z0-9_]+)`\]\((?:tools|outils)\/([^)]+)\) \| (.+?) \| `/);
    if (f) list.push({ title: f[1], id: slug(f[1]), tools: [] });
    else if (t) list.at(-1).tools.push({ name: t[1], does: t[3].replace(/`/g, ''), ...readTool(l, t[2]) });
  }
  return list;
};
const FAMILIES = { en: families('en'), fr: families('fr') };
const TOOLS = { en: FAMILIES.en.flatMap((f) => f.tools), fr: FAMILIES.fr.flatMap((f) => f.tools) };
const COUNT = TOOLS.en.length;
if (TOOLS.fr.length !== COUNT || TOOLS.en.some((t, i) => t.name !== TOOLS.fr[i].name)) throw new Error('The two lists of tools do not match');

/** The fields of each step of transform_csv, without those given once for the table. Their descriptions come from the page of each tool. */
const SHARED = ['text', 'path', 'encoding', 'delimiter', 'has_header', 'output_path'];
const stepFields = (l, name) => {
  const { parts } = TOOLS[l].find((t) => t.name === name), { fields, required } = ENTRIES[name];
  const about = new Map(parts.flatMap((p) => [...p.body.matchAll(/^\| `(\w+)` \|.*(?<!\\)\| (.+) \|$/gm)]).map(([, field, text]) => [field, text.replaceAll('`', '').replaceAll('\\|', '|')]));
  const own = Object.keys(fields).filter((field) => !SHARED.includes(field));
  for (const field of own) if (!about.has(field)) throw new Error(`${name}: no description for ${field} (${l})`);
  return { fields: Object.fromEntries(own.map((field) => [field, { ...fields[field], about: about.get(field) }])), required: required.filter((field) => own.includes(field)) };
};
const STEPS = Object.fromEntries(LANGS.map((l) => [l, Object.fromEntries(ENTRIES.transform_csv.fields.steps.items.properties.operation.enum.map((name) => [name, stepFields(l, name)]))]));

/** The guides of Central Observability Connector. {{name}} is replaced by the file of guides/configs/, the same in both languages. */
const guide = (name) => Object.fromEntries(LANGS.map((l) => [l, sections(`\n${read(path.join(ROOT, `guides/${name}.${l}.md`)).replace(/^\{\{(.+)\}\}$/gm, (_, f) => file(f, read(path.join(ROOT, 'guides/configs', f)).trimEnd()))}`)]));
const OBSERVABILITY = { guide: guide('observability'), tools: guide('observability-tools') };

// --- Pages ---------------------------------------------------------------------
const pages = makePages({ FAMILIES, TOOLS, GUIDE, COUNT, OBSERVABILITY });
const byKey = new Map(pages.map((p) => [p.key, p]));
const dir = (p, l) => (l === 'fr' ? 'fr/' : '') + p.slug[l];

/** Tools for a page: links stay relative, so that the site works at any address. */
function context(p, l) {
  const from = dir(p, l);
  const rel = (to) => { const r = path.posix.relative(`/${from}`, `/${to}`); return r === '' ? './' : to.endsWith('/') || to === '' ? `${r}/` : r; };
  const url = (key, hash = '', lang = l) => {
    const [k, h] = key.split('#'), target = byKey.get(k); if (!target) throw new Error(`Unknown page ${k} in ${p.key}`);
    return rel(dir(target, lang)) + (hash || h ? `#${hash || h}` : '');
  };
  const ids = new Set(FAMILIES[l].map((f) => f.id));
  /** Turns the links of the Markdown files into links of the site. */
  const link = (href) => {
    if (/^https?:/.test(href)) return href;
    if (href.startsWith('page:')) return url(href.slice(5));
    const [file, hash] = href.split('#'), base = path.posix.basename(file, '.md');
    if (/^(complete-list|liste-compl)/.test(hash ?? '')) return url('toolset', 'tools');
    if (!file) return ids.has(hash) ? url('toolset', hash) : `#${hash}`;
    if (base === 'toolset') return ids.has(hash) ? url('toolset', hash) : url('toolset-guide', hash);
    const tool = TOOLS[l].find((t) => t.page === base);
    if (tool) return url(`tool:${tool.name}`);
    const local = path.posix.join(l === 'en' ? 'docs' : 'docs/fr', file);
    if (!fs.existsSync(path.join(TOOLSET, local))) throw new Error(`Unknown link ${href} in ${p.key}`);
    return `https://github.com/jeremygachet/ai-toolset/blob/main/${local}`;
  };
  return { l, t: (en, fr) => (l === 'en' ? en : fr), url, asset: (f) => rel(`assets/${f}`), app: rel('toolset/app/'), entry: (name) => ENTRIES[name], steps: STEPS[l], md: (s) => markdown(s, link), inline: (s) => inline(s, link), strip: (n, o) => STRIPS[n](TOOLS[l], { href: (name) => url(`tool:${name}`), ...o }) };
}

const symbols = read(path.join(ROOT, 'logo-symbols.svg')).trim();
const mark = '<svg aria-hidden="true"><use href="#jay-mark"/></svg>';

function shell(p, l) {
  const c = context(p, l), { t, url, asset } = c, other = l === 'en' ? 'fr' : 'en';
  const abs = (lang) => `${SITE}/${dir(p, lang)}`;
  const nav = p.nav(c).map(([text, href, here]) => `<a href="${href}"${here ? ' aria-current="page"' : ''}>${esc(text)}</a>`).join('');
  const name = p.brand
    ? `<a class="name" href="${url('home')}"><svg class="jay" role="img" aria-label="jaycreation"><use href="#jay-logo"/></svg></a>`
    : `<a class="name" href="${url(p.parent ?? p.key)}">${p.icon ? `<img src="${asset(p.icon)}" width="32" height="32" alt="">` : ''}${esc(p.name)}</a>`;
  const data = p.data?.(c, abs(l));
  // One list of the sites, for the metabar menu and the footer: key, menu name, footer name, footer line
  const sites = [['bilby', 'Bilby', 'Bilby', t('Stories for children', 'Histoires pour enfants')], ['deskscribe', 'DeskScribe', 'DeskScribe', t('Meeting transcripts', 'Transcription de réunions')], ['toolset', 'Toolset', 'Toolset', t(`${COUNT} tools for Claude Code`, `${COUNT} outils pour Claude Code`)], ['consent', t('Cookie consent', 'Cookies'), 'JS cookie consent auto-managed', t('Cookie consent for websites', 'Consentement aux cookies')], ['kernelpulse', 'KernelPulse', 'KernelPulse', t('Process monitor', 'Moniteur de processus')], ['ocria', 'OCRia-nano', 'OCRia-nano Desktop', t('PDF to Markdown', 'Du PDF au Markdown')], ['observability', t('Observability', 'Observabilité'), 'Central Observability Connector', t('Monitoring for WordPress', 'Supervision pour WordPress')], ['scoreboard', 'Scoreboard', 'Krakathon scoreboard', t('Scores for a coding contest', 'Scores d’un concours de code')]];
  // The bar shared by every page. A tool page counts as Toolset. The menu is open in the HTML: kit.js closes it on a phone, so it works without JavaScript
  const here = p.parent ?? p.key, item = (k, text) => `<li><a href="${url(k)}"${here === k ? ' aria-current="page"' : ''}>${text}</a></li>`;
  const metabar = `<nav class="metabar" aria-label="jaycreation"><div class="wrap"><a class="logo" href="${url('home')}">${mark}<span>jaycreation</span></a>
<details class="menu" open><summary>Menu</summary><ul>${item('home', t('Home', 'Accueil'))}${sites.map(([k, n]) => item(k, n)).join('')}${item('brand', t('Brand', 'Marque'))}</ul></details>
<a class="contact" href="https://www.linkedin.com/in/jeremy-gachet/" target="_blank" rel="me noopener">Contact<span aria-hidden="true"> ↗</span><span class="sr"> (${t('LinkedIn, opens in a new tab', 'LinkedIn, s’ouvre dans un nouvel onglet')})</span></a></div></nav>`;
  return `<!DOCTYPE html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title[l])}</title>
<meta name="description" content="${esc(p.desc[l])}">
<link rel="canonical" href="${abs(l)}">
<link rel="alternate" hreflang="en" href="${abs('en')}">
<link rel="alternate" hreflang="fr" href="${abs('fr')}">
<link rel="alternate" hreflang="x-default" href="${abs('en')}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="jaycreation">
<meta property="og:title" content="${esc(p.title[l])}">
<meta property="og:description" content="${esc(p.desc[l])}">
<meta property="og:url" content="${abs(l)}">
<meta property="og:image" content="${SITE}/assets/brand/image-partage-1280x640.png">
<meta property="og:locale" content="${t('en_GB', 'fr_FR')}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${asset('brand/favicon.svg')}" type="image/svg+xml">
<link rel="apple-touch-icon" href="${asset('brand/favicon-180.png')}">
<link rel="preload" href="${asset('archivo-latin.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${asset('kit.css')}">
${p.tool ? `<link rel="stylesheet" href="${asset('try.css')}">\n` : ''}${data ? `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>\n` : ''}</head>
<body data-p="${p.paint}">
${symbols}
<a class="skip" href="#main">${t('Skip to content', 'Aller au contenu')}</a>
${metabar}
<header class="paint"><div class="wrap">
<nav class="nav" aria-label="${esc(p.name)}">${name}${nav}<a href="${url(p.key, '', other)}" lang="${other}" hreflang="${other}">${other === 'fr' ? 'Français' : 'English'}</a></nav>
${p.hero(c)}
</div>${p.after?.(c) ?? ''}</header>
<main id="main"${p.wide ? '' : ' class="wrap"'}>
${p.main(c)}
</main>
${p.end?.(c) ?? ''}
${p.paint === 'toolset' ? `<aside class="inspired wrap"><p>✨ ${t('Inspired by <a href="https://jellykit.dev/">JellyKit</a>. Go and visit their website, it is worth the trip!', 'Inspiré par <a href="https://jellykit.dev/">JellyKit</a>. Allez visiter leur site, ça vaut le détour\u00a0!')}</p></aside>\n` : ''}<footer><div class="wrap"><h2 class="by">${mark}<span>${t('Projects by', 'Les projets de')} <a href="${url('home')}">jaycreation</a></span></h2>
<div class="more">${sites.map(([k, , n, d]) => `<p><a href="${url(k)}">${n}</a><br>${d}</p>`).join('')}</div>
<p class="legal"><a href="${url('brand')}">${t('Brand and logo', 'Marque et logo')}</a></p></div></footer>
<script src="${asset('kit.js')}" defer></script>
${p.tool ? `<script type="module" src="${asset('try.js')}"></script>\n` : ''}</body>
</html>
`;
}

// --- Writing --------------------------------------------------------------------
// The build deletes only the program of the Try it module (docs/toolset/app/), which it copies again each time. It names the other files that are no longer part of the site.
const written = new Set();
const write = (f, s) => { const to = path.join(OUT, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, s); written.add(path.normalize(f)); };
for (const f of fs.readdirSync(path.join(ROOT, 'assets'), { recursive: true, withFileTypes: true })) {
  if (!f.isFile()) continue;
  const from = path.join(f.parentPath, f.name); write(path.relative(ROOT, from), fs.readFileSync(from));
}
// The program of the Try it module, from the browser version of ai-toolset. Its files have hashes in their names, so the old copy goes first.
fs.rmSync(path.join(OUT, 'toolset/app'), { recursive: true, force: true });
for (const f of fs.readdirSync(BROWSER, { recursive: true, withFileTypes: true })) {
  if (!f.isFile()) continue;
  const from = path.join(f.parentPath, f.name), name = path.relative(BROWSER, from).replaceAll('\\', '/');
  if (name === 'index.html' || name === 'engine.mjs') continue; // A test page, and a file that no other file imports
  write(`toolset/app/${name}`, fs.readFileSync(from));
}
for (const p of pages) for (const l of LANGS) write(`${dir(p, l)}index.html`, shell(p, l));

write('.nojekyll', '');
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.w3.org/2000/svg" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n`.replace('http://www.w3.org/2000/svg', 'http://www.sitemaps.org/schemas/sitemap/0.9')
  + pages.flatMap((p) => LANGS.map((l) => `<url><loc>${SITE}/${dir(p, l)}</loc>${LANGS.map((o) => `<xhtml:link rel="alternate" hreflang="${o}" href="${SITE}/${dir(p, o)}"/>`).join('')}</url>`)).join('\n') + '\n</urlset>\n');
write('llms.txt', `# jaycreation\n\n> Next-generation code for AI, by AI. Backed by more than 20 years of software development.\n\n${pages.filter((p) => !p.tool).map((p) => `- [${p.title.en}](${SITE}/${dir(p, 'en')}): ${p.desc.en}`).join('\n')}\n\n## Toolset tools\n\n${pages.filter((p) => p.tool).map((p) => `- [${p.title.en}](${SITE}/${dir(p, 'en')}): ${p.desc.en}`).join('\n')}\n`);
write('404.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page not found | jaycreation</title><meta name="robots" content="noindex"><link rel="stylesheet" href="${SITE}/assets/kit.css"></head><body data-p="home"><main class="wrap" id="main"><section><h1>This page does not exist</h1><p class="lead">The address may have changed. Start again from the <a href="${SITE}/">home page</a>.</p><p class="lead" lang="fr">Cette page n’existe pas. Revenez à la <a href="${SITE}/fr/" hreflang="fr">page d’accueil</a>.</p></section></main></body></html>\n`);
const old = fs.readdirSync(OUT, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.relative(OUT, path.join(f.parentPath, f.name))).filter((f) => !written.has(f));
if (old.length) console.log(`No longer part of the site, to delete by hand:\n${old.join('\n')}`);
console.log(`${pages.length * 2} pages (${pages.length} in each language) written to docs/, for ${SITE}`);
