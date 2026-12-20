// What the pages do on a click or a key. Every page also reads well without it.
{
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const fr = document.documentElement.lang === 'fr';

  /* Copy buttons */
  for (const b of $$('[data-copy]')) {
    const word = b.textContent = fr ? 'Copier' : 'Copy';
    const code = $('code', b.parentNode);
    b.setAttribute('aria-label', `${word}: ${code.textContent}`);
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(code.textContent); b.textContent = fr ? 'Copié' : 'Copied'; }
      catch { getSelection().selectAllChildren(code); b.textContent = fr ? 'Sélectionné' : 'Selected'; }
      setTimeout(() => { b.textContent = word; }, 1600);
    });
  }

  /* Toolset: the three examples */
  const picks = $$('.picks button');
  picks.forEach((b, i) => b.addEventListener('click', () => {
    $$('.demos .swap').forEach((s, n) => { s.hidden = n !== i; });
    picks.forEach((o) => o.setAttribute('aria-pressed', o === b));
  }));

  /* Toolset: the tape measure names each tool */
  const items = $$('#families li'), tape = $('[data-read]'), read = $('.read');
  if (tape) {
    const idle = read.textContent, marks = $$('i', tape);
    tape.addEventListener('pointerover', (e) => {
      const n = marks.indexOf(e.target.closest('i')); if (n < 0) return;
      const name = $('a', items[n]).textContent, strong = document.createElement('strong');
      strong.textContent = `${n + 1}. ${name}`;
      read.replaceChildren(strong, ` ${items[n].textContent.slice(name.length)}`);
    });
    tape.addEventListener('pointerleave', () => { read.textContent = idle; });
  }

  /* Toolset: the search */
  const q = $('#q');
  if (q) {
    // One space before each word. Every sign that is not a letter or a digit separates two words.
    const plain = (s) => ` ${s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim()}`;
    // A word matches the start of a word. It may run over two words: "qrcode" finds "qr code".
    const starts = (text, w) => {
      for (let i = w.length; i > 1 || i === w.length; i--) if (text.includes(i === w.length ? ` ${w}` : ` ${w.slice(0, i)} ${w.slice(i)}`)) return true;
      return false;
    };
    const fams = $$('.fam').map((f) => ({
      f, small: $('small', f), all: $('small', f).textContent,
      tools: $$('li', f).map((li) => ({ li, text: plain(`${$('a', li).textContent} ${li.lastChild.textContent} ${li.dataset.words} ${$('h3', f).firstChild.textContent}`) })),
    }));
    const search = () => {
      const words = plain(q.value).split(' ').filter((w) => w && !/^(tool|outil)s?$/.test(w)); let total = 0;
      for (const { f, tools, small, all } of fams) {
        let n = 0; for (const t of tools) { const hit = words.every((w) => starts(t.text, w)); t.li.hidden = !hit; n += hit; }
        f.hidden = !n; total += n;
        small.textContent = n === tools.length ? all : `${n} ${fr ? (n === 1 ? 'outil' : 'outils') : (n === 1 ? 'tool' : 'tools')}`;
      }
      const out = $('#count'); out.textContent = (!words.length ? out.dataset.all : total === 1 ? out.dataset.one : out.dataset.some).replace('{n}', total);
      $('#none').hidden = total > 0;
    };
    q.addEventListener('input', search); if (q.value) search();
  }
}
