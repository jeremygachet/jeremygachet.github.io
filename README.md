# jaycreation website

English at the root, French in `fr/`. The site is plain HTML in `docs/`, made by one script with nothing to install (Node.js 24 or later).

| Command | What it does |
|---|---|
| `node build.mjs` | Writes the site into `docs/` |
| `node check.mjs` | Checks links, anchors, pictures, languages and titles |
| `node check.mjs --web` | Also tries the links to other websites |
| `python -m http.server 8800 --directory docs` | Shows the site at http://localhost:8800 |

| File | Contents |
|---|---|
| `content.mjs` | The texts, in both languages side by side: `t('English', 'Français')` |
| `assets/kit.css` | The design. A project sets its colour in the first lines |
| `guides/` | The guides of Central Observability Connector, one Markdown file for each language. `configs/` holds the configurations, copied from the plugin's repository |
| `strips.mjs` | The drawn strip of each project |
| `assets/brand/` | The official logo and its versions |
| `build.mjs` | Page frame, language links, sitemap, `llms.txt`, copy of the Try it program |

The "Try it" module on each tool page (`assets/try.js` and `assets/try.css`) runs the tool in the visitor's browser, with the program copied by `build.mjs` from the browser version of [ai-toolset](https://github.com/jeremygachet/ai-toolset) into `docs/toolset/app/`. Run `npm run build:browser` in ai-toolset before `node build.mjs`, because the build fails without `dist/browser`.

The pages of the tools come from the documentation of [ai-toolset](https://github.com/jeremygachet/ai-toolset), read from `../Jellykit`. Set `TOOLSET` if it is elsewhere, and build again after a change there.

## Put it online with GitHub Pages

The site is at https://jeremygachet.github.io, from the repository `jeremygachet.github.io`: Settings, Pages, branch `main`, folder `/docs`. A push to `main` updates it. The address is set at the top of `build.mjs`. For another address, change that line or run the build with `SITE` set, then build again: the links between languages and the sitemap use it.

## Add a project

1. In `content.mjs`, copy the block of a project and change its texts.
2. In `assets/kit.css`, add its colour. Blue stays with jaycreation.
3. In `strips.mjs`, draw its strip.
4. Add it to the home list in `content.mjs` and to the footer in `build.mjs`.
