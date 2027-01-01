// What the pages do on a click or a key. Every page also reads well without it.
{
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const fr = document.documentElement.lang === 'fr';

  /* Copy buttons */
  for (const b of $$('[data-copy]')) {
    const word = b.textContent = fr ? 'Copier' : 'Copy';
    const code = $('code', b.closest('.file') ?? b.parentNode);
    b.setAttribute('aria-label', `${word}: ${b.dataset.copy || code.textContent}`);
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

  /* Toolset: the ruler names each tool and links to it. A first tap shows the name, a second opens the page. */
  const tape = $('.tape[data-read]'), read = $('.read');
  if (tape && read) {
    // On a phone the ruler scrolls: bring the current tool's mark to the middle, without animation
    const cur = $('a.on', tape);
    if (cur && tape.scrollWidth > tape.clientWidth) tape.scrollLeft = cur.offsetLeft - (tape.clientWidth - cur.offsetWidth) / 2;
    const idle = read.innerHTML; let touch = false, armed = null;
    const show = (a, extra = '') => {
      const strong = document.createElement('strong'); strong.textContent = `${a.dataset.n}. ${a.dataset.name}`;
      read.replaceChildren(strong, ` ${a.dataset.does}${extra}`);
    };
    tape.addEventListener('pointerdown', (e) => { touch = e.pointerType === 'touch'; });
    tape.addEventListener('pointerover', (e) => { const a = e.target.closest('a'); if (a && e.pointerType !== 'touch') show(a); });
    tape.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') { read.innerHTML = idle; armed = null; } });
    tape.addEventListener('click', (e) => {
      const a = e.target.closest('a'); if (!a || !touch || a === armed) return;
      e.preventDefault(); armed = a; show(a, ` — ${document.documentElement.lang === 'fr' ? 'Touchez de nouveau pour ouvrir' : 'Tap again to open'}`);
    });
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
    // The category buttons (hidden without JavaScript). The choice lives in the address as ?cat=<id>.
    const cats = $('#cats'), btns = cats ? $$('button', cats) : []; let cat = '';
    const pick = (id) => { cat = btns.some((b) => b.dataset.fam === id) ? id : ''; for (const b of btns) b.setAttribute('aria-pressed', b.dataset.fam === cat); };
    // One update for the search and the category: a tool shows when it is in the category AND matches every word.
    const update = () => {
      const words = plain(q.value).split(' ').filter((w) => w && !/^(tool|outil)s?$/.test(w)); let total = 0;
      for (const { f, tools, small, all } of fams) {
        let n = 0; for (const t of tools) { const hit = (!cat || f.id === cat) && words.every((w) => starts(t.text, w)); t.li.hidden = !hit; n += hit; }
        f.hidden = !n; total += n;
        small.textContent = n === tools.length ? all : `${n} ${fr ? (n === 1 ? 'outil' : 'outils') : (n === 1 ? 'tool' : 'tools')}`;
      }
      const out = $('#count'); out.textContent = (!words.length && !cat ? out.dataset.all : total === 1 ? out.dataset.one : out.dataset.some).replace('{n}', total);
      $('#none').hidden = total > 0;
    };
    q.addEventListener('input', update);
    if (cats) {
      cats.hidden = false;
      cats.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        pick(b.dataset.fam); const u = new URL(location.href); cat ? u.searchParams.set('cat', cat) : u.searchParams.delete('cat');
        history.replaceState(null, '', u); update();
      });
      pick(new URLSearchParams(location.search).get('cat') ?? '');
    }
    if (q.value || cat) update();
  }
}

// Metabar: the menu is open in the HTML (works without JavaScript); on a narrow screen it starts closed, and follows a resize or a rotation
{ const phone = matchMedia('(max-width: 1159px)'), menu = document.querySelector('.metabar .menu'), sync = () => menu && (menu.open = !phone.matches); sync(); phone.addEventListener('change', sync); }
