// The small part of Markdown that the Toolset documentation uses.
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** Same anchors as GitHub: lower case, no punctuation, spaces become hyphens. */
export const slug = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-');

export function inline(s, link = (h) => h) {
  const kept = [];
  const keep = (html) => `\u0000${kept.push(html) - 1}\u0000`;
  let out = s.replace(/`([^`]+)`/g, (_, c) => keep(`<code>${esc(c)}</code>`));
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text, href) => `${keep(`<a href="${esc(link(href))}">`)}${text}${keep('</a>')}`);
  out = esc(out).replace(/ ([:;?!»%€])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  while (/\u0000\d+\u0000/.test(out)) out = out.replace(/\u0000(\d+)\u0000/g, (_, i) => kept[i]);
  return out;
}

/** A command with its copy button; the script writes the button's words. */
export const command = (c) => `<div class="cmd"><code>${esc(c)}</code><button type="button" data-copy></button></div>`;
/** Files and data stay in one block; anything else is a list of commands to copy. */
/** A whole file with its copy button, named after the file. */
export const file = (name, body) => `<div class="file"><div><span>${esc(name)}</span><button type="button" data-copy="${esc(name)}"></button></div><pre tabindex="0"><code>${esc(body)}</code></pre></div>`;
const code = (lang, body) => (['json', 'php'].includes(lang) ? `<pre class="code">${esc(body)}</pre>` : body.split('\n').filter(Boolean).map(command).join(''));
const cells = (row) => row.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replaceAll('\\|', '|'));

export function markdown(text, link) {
  const lines = text.split('\n'), out = []; let i = 0;
  const run = (test) => { const got = []; while (i < lines.length && test(lines[i])) got.push(lines[i++]); return got; };
  while (i < lines.length) {
    const line = lines[i]; let m;
    if (!line.trim()) { i++; continue; }
    if ((m = line.match(/^```(\w*)/))) { i++; const body = run((x) => !x.startsWith('```')); i++; out.push(code(m[1], body.join('\n'))); continue; }
    if ((m = line.match(/^(#{2,4}) (.+)$/))) { i++; out.push(`<h${m[1].length} id="${slug(m[2])}">${inline(m[2], link)}</h${m[1].length}>`); continue; }
    if (line.startsWith('<div class="file">')) { const end = lines.findIndex((x, n) => n >= i && x.endsWith('</pre></div>')); out.push(lines.slice(i, end + 1).join('\n')); i = end + 1; continue; }
    if (line.startsWith('|')) {
      const [head, , ...rows] = run((x) => x.startsWith('|')).map(cells);
      out.push(`<table class="stack c${head.length}"><thead><tr>${head.map((c) => `<th>${inline(c, link)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, n) => (n ? `<td data-th="${esc(head[n])}">${inline(c, link)}</td>` : `<th scope="row">${inline(c, link)}</th>`)).join('')}</tr>`).join('')}</tbody></table>`);
      continue;
    }
    if (line.startsWith('- ')) { out.push(`<ul>${run((x) => x.startsWith('- ')).map((x) => `<li>${inline(x.slice(2), link)}</li>`).join('')}</ul>`); continue; }
    if (/^\d+\. /.test(line)) {
      const items = [];
      while (i < lines.length && (/^\d+\. /.test(lines[i]) || /^ {3}/.test(lines[i]) || (!lines[i].trim() && /^(\d+\. | {3})/.test(lines[i + 1] ?? '')))) {
        const x = lines[i++]; if (/^\d+\. /.test(x)) items.push([x.replace(/^\d+\. /, '')]); else items.at(-1).push(x.replace(/^ {3}/, ''));
      }
      out.push(`<ol class="steps">${items.map((x) => `<li><div>${markdown(x.join('\n'), link)}</div></li>`).join('')}</ol>`);
      continue;
    }
    out.push(`<p>${inline(run((x) => x.trim() && !/^(```|#|\||- |\d+\. )/.test(x)).join(' ') || lines[i++], link)}</p>`);
  }
  return out.join('\n');
}

/** The level-2 sections of a page: [{ title, body }]. */
export const sections = (text) => text.split(/\n## /).slice(1).map((s) => { const n = s.indexOf('\n'); return { title: s.slice(0, n).trim(), body: s.slice(n + 1).trim() }; });
