# DeskScribe page: plan

Goal: the home page has a DeskScribe band; it opens a page, in English and French, that describes DeskScribe and
sends the reader to https://deskscribe.fr (French) or https://deskscribe.fr/en/ (English).

Executor: one Sonnet agent, low effort. Review: rendering on a computer and a phone, light and dark.

Rules: DeskScribe is neither free, nor open source, nor downloadable today: no price, no "free", no download or
GitHub code link. French texts say "vous", in a professional tone, on the whole site. No em dash. Blue stays with jaycreation.
Only claims already made on deskscribe.fr.

## Files

- `assets/kit.css`: paint `[data-p=deskscribe]{--paint:#8445a6;--on:#fff}`, after home. `.talk{height:96px;background:#ecebf7}`,
  and `.talk` in the 64px `.band` rule. Violet titles `.three h3`, `.tour h3` keep enough contrast in the dark: border
  `light-dark(#8445a6,#d9b8ec)`. Footer grid: five sites instead of four on a wide screen, narrow screens unchanged.
- `strips.mjs`: strip `talk`, a voice (upright rounded bars, #8445a6) that becomes lines of text (#1d1a4b), repeated on 5600.
- `content.mjs`: helper for a picture with one light version (`deskscribe-*-{en,fr}.webp`, no `<picture>`); page
  `deskscribe` before Toolset; first band of the home page; home description, 170 characters at most.
- `build.mjs`: DeskScribe first in `sites` (menu and footer).
- `README.md`: nothing.

## Structured data

SoftwareApplication, BusinessApplication, no `offers`, `sameAs` the DeskScribe site.

## Done when

`node build.mjs && node check.mjs` ends with "Everything is right"; only the pages change, not `docs/toolset/app/`.
