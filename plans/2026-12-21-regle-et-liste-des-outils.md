# Toolset ruler, list of all tools and mobile UX: plan

Goal: on https://jeremygachet.github.io/toolset/ and on every tool page, each mark of the ruler links to its
tool; every tool page ends with a collapsible list of all the tools; the list of tools exists in one place; the
pages work well on a phone.

Executor: Sonnet, one task after the other (all tasks touch the same files). Check after each task:
`node build.mjs && node check.mjs` must end with "Everything is right".

## What exists today

- `build.mjs` reads the 128 tools from the ai-toolset guide into `FAMILIES` and `TOOLS` (en and fr, same order).
  This is the only source of the tools. But the number "128" is also typed by hand in `content.mjs` (titles,
  descriptions, search counter, "Tool i of 128") and in the footer of `build.mjs`.
- `strips.mjs` `tape(tools, { on, link })` draws the ruler: one `<i>` per tool, `aria-hidden`. The Toolset page
  calls it with `link: true` (hover shows the name, read from `#families li` by `assets/kit.js`); tool pages call it
  with `on: name` (no hover, no link). The home page draws it inside `<a class="band">`, so it must never hold links there.
- On a phone (≤ 860 px) the 128 marks share ~360 px: under 3 px each, impossible to tap.

## Global rules

- English and French for every text, with `c.t(en, fr)`.
- No new dependency. Plain HTML, CSS and the existing `kit.js`. Pages still read well without JavaScript.
- The build only writes; it deletes nothing.
- The ruler stays `aria-hidden`, its links get `tabindex="-1"`: keyboard and screen-reader users use the list.

## Task 1: one source for the tools and their number

Files: `build.mjs`, `content.mjs`.

- `build.mjs`: `const COUNT = TOOLS.en.length;` and pass it to `makePages` with `FAMILIES`, `TOOLS`. Keep the check
  that the two lists match, without the literal 128.
- Replace every hand-typed "128" about tools in `content.mjs` and in the footer of `build.mjs` with `COUNT`
  (titles, descriptions, hero, search counter `data-some`/`data-one`/text, "Tool i of …"). The brand page's
  "1280 × 640" stays.
- Add one function that renders a tool link, used by `#families` and by task 3:
  `toolItem(c, x, { current })` → `<li …><a href="${c.url(`tool:${x.name}`)}"${current ? ' aria-current="page"' : ''}>${x.name}</a>${esc(x.does)}</li>`.
  `#families` keeps its `data-words` attribute for the search.

Done when: `grep -n 128 content.mjs build.mjs` finds no tool count, and the built pages are unchanged in text.

## Task 2: the ruler as a linked, reused component

Files: `strips.mjs`, `build.mjs` (context), `content.mjs`, `assets/kit.js`, `assets/kit.css`.

- `tape(tools, { on, link, href })`: with `link`, each mark is
  `<a class="… on?" href="${href(t.name)}" tabindex="-1" data-n="${n}" data-name="${t.name}" data-does="${t.does}">`
  (number label `<b>` kept); without `link`, `<i>` as today (home page band).
- `context().strip` passes `href: (name) => url(`tool:${name}`)` so links stay relative.
- The Toolset page and every tool page call the same `c.strip('tape', { link: true, on })`, followed by the same
  reading line (`<div class="wrap read">`). One helper in `content.mjs`, `ruler(c, on)`, returns both; the Toolset
  page and the tool pages use it. On a tool page the idle text of the reading line stays "Tool i of N, name, in family".
- `kit.js`: the reading line reads `data-n`, `data-name`, `data-does` from the mark (not from `#families`), so it
  works on every page. Mouse: hover shows "n. name does", leaving restores the idle text, a click follows the link.
  Touch: the first tap on a mark shows its name and does not navigate; a second tap on the same mark follows the
  link; the reading line then says "Tap again to open" / "Touche encore pour ouvrir".
- CSS: `.tape a` gets the same look as `.tape i`, `cursor: pointer`; the current mark (`.on`) stays thick.

Done when: on the Toolset page and on a tool page, hovering a mark shows its name, clicking it opens its page; the
home page band has no link inside.

## Task 3: the collapsible list of all tools, above the footer

Files: `content.mjs`, `build.mjs` (shell), `assets/kit.css`.

- `allTools(c, current)` in `content.mjs` renders, from `FAMILIES[c.l]` only:
  `<details class="all-tools wrap"><summary>All N tools / Les N outils</summary>` then, per family, `<h3>` and a
  `<ul>` of `toolItem(c, x, { current: x.name === current })`.
- Pages may define `end(c)`; `shell` writes `p.end?.(c)` between `</main>` and `<footer>`.
- Every tool page sets `end: (c) => allTools(c, en.name)`. The Toolset page does not: it already shows the full,
  searchable list.
- CSS: closed by default; summary is a clear button-like line with a +/− sign, at least 44 px high; families in
  2 columns on desktop, 1 on a phone; the current tool in bold.

Done when: each tool page has one `details.all-tools` with N links, the current one marked `aria-current`.

## Task 4: mobile UX

Files: `assets/kit.css`, `assets/kit.js`.

- Ruler ≤ 860 px: horizontal scroll (`overflow-x: auto`, marks `min-width: 14px`, no visible scrollbar on touch,
  `scroll-snap-type: x proximity`); on a tool page, `kit.js` scrolls the `.on` mark to the middle on load
  (no animation, respects `prefers-reduced-motion`).
- Check at 375 × 812 and fix what breaks: nav wrapping, hero `.swap` block, wide code blocks and tables (scroll
  inside their box, never the page), the search field and its counter, tap targets of the reading line and of the
  list summary, footer columns. No horizontal scroll of the whole page.

Done when: at 375 px no page of the Toolset part scrolls sideways, and every mark can be tapped.

## Task 5: checks

File: `check.mjs`.

- Each tool page: one ruler with N links, each to an existing tool page, exactly one with class `on`, and that one
  is the page itself; one `details.all-tools` with N links.
- The Toolset page: one ruler with N links. The home page: no `<a>` inside `.band .tape`.

## Review

A fresh reviewer reads the diff against this plan. Then a visual check at 1280 px and 375 px, in both languages.

## Task 6: the metabar, on every page of the site

Files: `build.mjs` (shell), `assets/kit.css`, `assets/kit.js` only if needed.

- One component `metabar(c)` written by `shell` as the first element of `<body>` (after the SVG symbols and the
  skip link), on every page: home, brand, projects, Toolset and its tool pages, both languages. Not on 404.html
  unless it is trivial.
- Content, left to right: the jaycreation logo (the existing `#jay-mark` symbol + the word "jaycreation"), linked
  to the home page; a global menu: Home / Accueil, Toolset, KernelPulse, OCRia-nano, Scoreboard, Brand / Marque
  (the same targets as the footer, from one shared list in `build.mjs`, used by the footer too); on the right,
  "Contact" linking to https://www.linkedin.com/in/jeremy-gachet/ with `rel="me noopener"` and
  `target="_blank"`, and a visible hint that it opens LinkedIn (text or icon with an accessible name).
- `position: sticky; top: 0`, above the coloured project header; thin (≈ 44–48 px), neutral colours that work in
  light and dark, a bottom border; `aria-current="page"` on the current section (a tool page counts as Toolset).
- `<nav aria-label="jaycreation">`, so it is told apart from the project nav.
- Phone (≤ 560 px): logo + a "Menu" button that opens the list (a `<details>` works without JavaScript); Contact
  stays visible. No sideways scroll at 375 px.
- Anchor jumps (`#install`, `#tools`, families) must not hide their heading under the bar: `scroll-padding-top`.
- `check.mjs`: every page has exactly one metabar with the LinkedIn link and a link to the home page.

## Task 7: filter the Toolset list by category, together with the search

Files: `content.mjs` (Toolset page, `#tools` section), `assets/kit.js` (search block), `assets/kit.css`, `check.mjs`.

- Under the search field, one row of filter buttons built from `FAMILIES[c.l]` (the single source): "All" / "Tout"
  first, then one button per family with its number of tools, e.g. "PDF pages 14". Each button carries the family
  id (`data-fam="${f.id}"`), `type="button"` and `aria-pressed`. The row has a label for screen readers
  ("Filter by category" / "Filtrer par catégorie"). One category at a time; "All" resets.
- The filter and the search work together: a tool is shown when it is in the chosen family AND matches the words.
  The counter `#count` and the "no tool matches" message follow both. A family block with no visible tool is hidden.
- The choice is kept in the address as the query string `?cat=<id>`, written with `history.replaceState` and read
  on load, so a filtered list can be shared; an unknown id means "All".
- Without JavaScript the buttons are hidden (render them `hidden` and unhide in `kit.js`), and every tool shows.
- Phone: the row scrolls sideways inside itself (no page scroll), buttons at least 44 px high.
- `check.mjs`: the Toolset page has one filter button per family plus "All", each `data-fam` matching a family block id.
