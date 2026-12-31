// The drawn strip of each project, as wide as the page.
import { esc } from './markdown.mjs';

const long = (height, body) => `<svg viewBox="0 0 5600 ${height}" aria-hidden="true">${body}</svg>`;

/** Toolset: a tape measure with one mark for each tool. */
const tape = (tools, { on, link, href } = {}) => `<div class="strip tape" aria-hidden="true"${link ? ' data-read' : ''}>${tools.map((t, i) => {
  const n = i + 1, size = n % 10 ? (n % 5 ? '' : 'five') : 'ten', cls = [size, t.name === on ? 'on' : ''].filter(Boolean).join(' ');
  const num = n % 10 ? '' : `<b>${n}</b>`, c = cls ? ` class="${cls}"` : '';
  // With a link, each mark opens its tool; the home page band stays link-free because it sits inside a link.
  return link ? `<a${c} href="${href(t.name)}" tabindex="-1" data-n="${n}" data-name="${esc(t.name)}" data-does="${esc(t.does)}">${num}</a>` : `<i${c}>${num}</i>`;
}).join('')}</div>`;

/** DeskScribe: a voice that becomes lines of text. */
const talk = () => {
  const bars = [16, 34, 58, 26, 70, 44, 20, 52, 76, 38, 62, 30, 18];
  const widths = [[104, 66, 82], [72, 120, 56], [132, 48, 70]];
  let voice = '', text = '';
  for (let x = 0, n = 0; x < 5600; x += 560, n++) {
    bars.forEach((h, i) => { voice += `<rect x="${x + 20 + i * 20}" y="${48 - h / 2}" width="9" height="${h}" rx="4.5"/>`; });
    [23, 44, 65].forEach((y, row) => { let at = x + 300; for (const k of [0, 1]) { const w = widths[(n + row) % 3][(row + k) % 3]; text += `<rect x="${at}" y="${y}" width="${w}" height="9" rx="4.5"/>`; at += w + 18; } });
  }
  return `<div class="strip talk">${long(96, `<g fill="#8445a6">${voice}</g><g fill="#1d1a4b">${text}</g>`)}</div>`;
};

/** JS cookie consent auto-managed: the accepted cookies stay whole, the refused ones leave an empty outline. */
const cookies = () => {
  const chips = [[-17, -9, 5], [-6, -21, 4], [-19, 7, 4], [-2, 3, 5.5], [15, 11, 4.5], [-6, 20, 4]];
  const shape = 'M8-31A32 32 0 1 0 31 8A12 12 0 0 1 17-6A13 13 0 0 1 8-31z';
  const kept = [1, 1, 0, 1, 0, 0, 1, 1, 1, 0];
  let s = ''; for (let x = 50, n = 0; x < 5600; x += 92, n++) s += `<g transform="translate(${x} 48) rotate(${n * 47 % 360})">${kept[n % 10] ? `<path d="${shape}" fill="#d08a45"/><g fill="#4a2510">${chips.map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`).join('')}</g>` : `<path d="${shape}" fill="none" stroke="#7a4420" stroke-width="3" stroke-dasharray="7 6"/>`}</g>`;
  return `<div class="strip cookies">${long(96, s)}</div>`;
};

/** KernelPulse: a pulse. */
const beat = () => {
  let d = 'M0 50'; for (let x = 60; x < 5600; x += 280) d += `H${x}l16-36 22 72 22-52 14 16`;
  return `<div class="strip beat">${long(100, `<path d="${d}H5600" fill="none" stroke="#2dd4bf" stroke-width="6" stroke-linejoin="round"/>`)}</div>`;
};

/** OCRia-nano Desktop: lines of text and the line of the scanner. */
const scan = () => {
  const widths = [150, 90, 210, 60, 170, 120, 240, 80, 190, 110];
  const row = (y, from) => { let x = 20, s = '', i = from; while (x < 5600) { const w = widths[i++ % 10]; s += `<rect x="${x}" y="${y}" width="${w}" height="9" rx="4.5"/>`; x += w + 18; } return s; };
  return `<div class="strip scan">${long(96, `<g fill="#3e2f8f">${row(14, 0)}${row(73, 4)}</g><rect y="40" width="5600" height="16" fill="#ffc53d"/>`)}</div>`;
};

/** Central Observability Connector: the requests of several sites, pulled into one line. A ring is a request that failed. */
const gather = () => {
  const lanes = [16, 48, 80], failed = { 1: 2, 5: 0, 6: 3 };
  let lines = '', dots = '';
  for (let x = 0, n = 0; x < 5600; x += 560) {
    for (const y of lanes) {
      lines += `<path d="M${x + 24} ${y}H${x + 210}C${x + 270} ${y} ${x + 270} 48 ${x + 330} 48H${x + 480}"/>`;
      dots += `<rect x="${x + 14}" y="${y - 11}" width="30" height="22" rx="4"/>`;
      for (let i = 0; i < 4; i++) dots += `<circle cx="${x + 78 + i * 36 + (y === 48 ? 14 : 0)}" cy="${y}" r="${failed[n % 9] === i ? '6" fill="#dff3e4" stroke="#1e6b3c" stroke-width="4' : 7}"/>`;
      n++;
    }
    dots += `<rect x="${x + 350}" y="26" width="170" height="44" rx="6"/>`;
    [37, 52].forEach((y, row) => { dots += `<g fill="#dff3e4"><rect x="${x + 366}" y="${y}" width="${row ? 92 : 58}" height="7" rx="3.5"/><rect x="${x + (row ? 468 : 434)}" y="${y}" width="${row ? 36 : 70}" height="7" rx="3.5"/></g>`; });
  }
  return `<div class="strip gather">${long(96, `<g fill="none" stroke="#1e6b3c" stroke-width="4">${lines}</g><g fill="#1e6b3c">${dots}</g>`)}</div>`;
};

/** Scoreboard: every team is a boat, at its own distance. */
const race = () => {
  let wave = 'M0 74'; for (let x = 0; x < 5600; x += 56) wave += 'q14-13 28 0t28 0';
  const boat = (x) => `<g transform="translate(${x} 0)"><path d="M0 52h76l-13 22H13z" fill="#ff9478"/><path d="M36 8v40H8zM42 16v32h24z" fill="#fff"/></g>`;
  const boats = [90, 330, 420, 760, 980, 1290, 1400, 1830, 2100, 2240, 2610, 2950, 3080, 3420, 3800, 3990, 4340, 4700, 4830, 5230].map(boat).join('');
  return `<div class="strip race">${long(96, `${boats}<path d="${wave}V96H0z" fill="#0d3b4a"/><path d="${wave}" fill="none" stroke="#fff" stroke-width="4"/>`)}</div>`;
};

/** Bilby: open books under the stars and the moon. */
const books = () => {
  const book = (x, cover) => `<g transform="translate(${x} 0)"><path d="M-48 30q24-9 48 5q24-14 48-5v44q-24-9-48 5q-24-14-48-5z" fill="${cover}"/><path d="M-41 26q22-7 39 7v40q-18-13-39-7zM41 26q-22-7-39 7v40q18-13 39-7z" fill="#fff"/></g>`;
  const star = (x, y, size) => `<path transform="translate(${x} ${y}) scale(${size})" d="M0-10l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#fbc514"/>`;
  let s = '';
  for (let x = 0; x < 5600; x += 560) s += book(x + 80, '#2f9be9') + star(x + 190, 34, 1.3) + star(x + 222, 66, .7) + book(x + 340, '#d31b57') + `<path transform="translate(${x + 470} 48)" d="M0-20a20 20 0 1 0 20 20a15 15 0 0 1-20-20z" fill="#fbc514"/>` + star(x + 530, 28, .8);
  return `<div class="strip books">${long(96, `<rect width="5600" height="96" fill="#1b2a4e"/>${s}`)}</div>`;
};

/** jaycreation: the bars of the feather. */
const feather = () => {
  let s = ''; for (let x = -120; x < 5600; x += 84) s += `<path d="M${x} 0h36l84 96h-36z"/>`;
  return `<div class="strip feather">${long(96, `<rect width="5600" height="96" fill="#2f7de1"/><g fill="#0a0a0a">${s}</g>`)}</div>`;
};

export const STRIPS = { tape, talk, cookies, beat, scan, gather, race, books, feather };
