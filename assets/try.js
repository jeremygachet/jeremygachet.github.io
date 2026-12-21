// "Try it here": runs the tool of a page in the browser, on this device, from the catalogue alone.
// Plain ES module. The form, the result and the files are all made from the catalogue entry; no code is written for one tool.
// Nothing from the visitor, the catalogue or the result is ever put in a page as HTML: every node is made with textContent.

const fr = document.documentElement.lang === 'fr';
const L = (en, other) => (fr ? other : en);

/* ---------- Small helpers ---------- */

// h('div', { class: 'x', onclick }, child, 'text', ...): a node, built without any HTML string
const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    if (key === 'class') el.className = value;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  el.append(...kids.flat().filter((kid) => kid != null && kid !== false));
  return el;
};
const code = (text) => h('code', {}, text);

const SCALARS = ['string', 'number', 'integer'];
const types = (field) => (Array.isArray(field.type) ? field.type : field.type ? [field.type] : []);
const isScalar = (value) => value === null || typeof value !== 'object';
const isFlat = (value) => value !== null && typeof value === 'object' && !Array.isArray(value) && Object.values(value).every(isScalar);

/** What kind of control a field gets. Anything that has no friendly control is JSON. */
function kindOf(field) {
  const own = types(field);
  if (field.enum) return 'enum';
  if (own.length === 1) {
    if (own[0] === 'boolean') return 'bool';
    if (own[0] === 'string') return 'string';
    if (own[0] === 'number' || own[0] === 'integer') return 'number';
    if (own[0] === 'array' && field.items) {
      if (field.items.enum) return 'enums';
      const inner = types(field.items);
      if (inner.length && inner.every((type) => SCALARS.includes(type))) return 'lines';
    }
  }
  if (own.length > 1 && own.every((type) => SCALARS.includes(type))) return 'scalar';
  return 'json';
}

/** A piece of text that may be a number: "12" becomes 12, "MCMXCIV" stays text, a number too big to be exact stays text. */
function smart(text, own) {
  const value = Number(text);
  if (text.trim() !== '' && Number.isFinite(value) && String(value) === text.trim() && (own.includes('number') || own.includes('integer'))) return value;
  if (own.includes('string')) return text;
  return Number.isFinite(value) && text.trim() !== '' ? value : undefined;
}

const OUTPUTS = ['output_path', 'output_folder', 'output_dir'];
const SLOTS = [
  { sfx: '', names: ['text', 'path', 'paths'] },
  { sfx: '_b', names: ['text_b', 'path_b'] }
];
const BIG_TEXT = /^(text|text_b|csv|json|sql|html|markdown|content|schema|data|body|input|source|code)$/;
const FILE_NAME = (name) => /^paths?(_b)?$/.test(name);

/** The folder of the examples is the folder of the new files. */
const toOut = (value) => {
  const path = String(value).replace(/^[A-Za-z]:[\\/]dossier/, '/out');
  return path.startsWith('/out') ? path : `/out/${path.split(/[\\/]/).pop()}`;
};
const withOut = (value) => JSON.parse(JSON.stringify(value).replaceAll('C:/dossier', '/out'));
/** The request as Claude would get it: paths of a real folder instead of the memory of this page. */
const forClaude = (key, value) => (typeof value === 'string' ? value.replace(/^\/in\//, 'C:/dossier/').replace(/^\/out(?=\/|$)/, 'C:/dossier') : value);

const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', pdf: 'application/pdf', csv: 'text/csv', json: 'application/json', txt: 'text/plain', sql: 'text/plain', md: 'text/plain' };
const IMAGES = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg']);
const extOf = (name) => (/\.([A-Za-z0-9]+)$/.exec(name)?.[1] ?? '').toLowerCase();
const baseOf = (path) => path.split('/').pop();
const size = (bytes) => (bytes < 1000 ? `${bytes} B` : bytes < 1e6 ? `${(bytes / 1e3).toLocaleString(fr ? 'fr' : 'en', { maximumFractionDigits: 1 })} KB` : `${(bytes / 1e6).toLocaleString(fr ? 'fr' : 'en', { maximumFractionDigits: 1 })} MB`);

const words = {
  required: L('This is needed.', 'Il faut le remplir.'),
  pickFile: L('Pick a file.', 'Choisis un fichier.'),
  notNumber: L('This is not a number.', "Ce n'est pas un nombre."),
  notJson: L('This is not valid JSON.', "Ce JSON n'est pas valide."),
  yes: L('yes', 'oui'),
  no: L('no', 'non'),
  byDefault: L('(default)', '(par défaut)'),
  choose: L('(choose)', '(à choisir)')
};

/* ---------- The tools, loaded once and only when asked ---------- */

const engines = new Map();
function load(app) {
  if (!engines.has(app.href)) {
    const loading = import(new URL('toolset.mjs', app).href).then(async (module) => {
      const toolset = module.createToolset(app.href);
      return { toolset, catalog: await toolset.catalog() };
    });
    loading.catch(() => engines.delete(app.href));
    engines.set(app.href, loading);
  }
  return engines.get(app.href);
}

let instances = 0;

/**
 * Makes the module of one page. section: the element with data-tool and data-app. Returns what a test needs.
 * Nothing is loaded until start() runs, which the button does.
 */
export function mount(section, options = {}) {
  const tool = options.tool ?? section.dataset.tool;
  const app = new URL(options.app ?? section.dataset.app, document.baseURI);
  const box = section.querySelector('.try');
  const number = ++instances;
  let toolset, entry, form, busy = false, starting, collect, warming, isWarm = false, job;
  let urls = [];

  const state = (value, detail) => {
    box.dataset.state = value;
    if (detail) box.dataset.code = detail;
    else delete box.dataset.code;
  };

  const startEl = h('div', { class: 'try-start' });
  const formEl = h('form', { class: 'try-form', novalidate: true, hidden: true, 'aria-label': L('Try the tool', "Essayer l'outil") });
  const statusEl = h('p', { class: 'try-status', role: 'status' });
  const resultEl = h('div', { class: 'try-result', tabindex: '-1', hidden: true });
  const requestEl = h('details', { class: 'try-request', hidden: true });
  box.replaceChildren(startEl, formEl, statusEl, resultEl, requestEl);
  section.hidden = false;

  const say = (text) => {
    statusEl.textContent = text;
  };
  const revoke = () => {
    for (const url of urls) URL.revokeObjectURL(url);
    urls = [];
  };

  /* ----- The button, then the load ----- */

  const note = h('p', { class: 'try-note' }, L('Everything runs on this device. Nothing you type or pick is sent anywhere.', "Tout se passe sur cet appareil : rien de ce que tu écris ou choisis n'est envoyé."));
  function intro(problem) {
    const go = h('button', { type: 'button', class: 'try-btn try-primary', onclick: () => start() }, problem ? L('Try again', 'Réessayer') : L('Try it here', 'Essayer ici'));
    startEl.replaceChildren(
      ...(problem ? [h('p', { class: 'try-problem', role: 'alert' }, h('strong', {}, L('The tool could not be loaded. ', "L'outil n'a pas pu se charger. ")), problem)] : []),
      go,
      note
    );
    state(problem ? 'failed' : 'idle');
    return go;
  }
  intro();

  const ready = () => load(app).then((loaded) => (toolset = loaded.toolset));
  /** Loads the code of the tool while the visitor fills the form, with a call on the example whose answer is not used. */
  function warm() {
    warming ??= ready()
      .then((loaded) => loaded.run({ operation: tool, args: withOut(entry.example ?? {}) }))
      .then(() => {
        isWarm = true;
      })
      .catch(() => {
        warming = undefined;
      });
    return warming;
  }

  /** The catalogue entry is in the page, so the form needs no download. A page without it reads the catalogue. */
  async function findEntry() {
    const inPage = section.querySelector('script.try-entry');
    if (inPage) return JSON.parse(inPage.textContent);
    return (await load(app)).catalog.operations[tool];
  }

  function start() {
    if (box.dataset.state === 'ready' || box.dataset.state === 'running') return Promise.resolve();
    if (starting) return starting;
    const go = startEl.querySelector('button');
    go.disabled = true;
    go.textContent = L('Loading…', 'Chargement…');
    state('loading');
    say(L('Loading the tool…', "Chargement de l'outil…"));
    starting = findEntry()
      .then((found) => {
        entry = found;
        if (!entry) throw new Error(L(`The catalogue has no tool named ${tool}.`, `Le catalogue n'a pas d'outil nommé ${tool}.`));
        build();
        startEl.replaceChildren(note);
        formEl.hidden = false;
        requestEl.hidden = false;
        say('');
        state('ready');
        form.focusFirst();
        warm();
      })
      .catch((error) => {
        say('');
        intro(String(error?.message ?? error));
        startEl.querySelector('button').focus();
      })
      .finally(() => {
        starting = undefined;
      });
    return starting;
  }

  /* ----- The form, made from the catalogue entry ----- */

  // The description of a field: the translated one of the table of the page when there is one, else the catalogue's
  function describe(name, field) {
    for (const cell of section.ownerDocument.querySelectorAll('th[scope=row] code')) {
      if (cell.textContent !== name) continue;
      const td = cell.closest('tr')?.querySelector('td[data-th="Description"]') ?? cell.closest('tr')?.lastElementChild;
      if (!td) break;
      return [...td.childNodes].map((node) => (node.nodeName === 'CODE' ? code(node.textContent) : document.createTextNode(node.textContent)));
    }
    return field.description ? [field.description] : [];
  }

  function build() {
    const fields = entry.fields;
    const required = new Set(entry.required);
    const example = entry.example ?? {};
    const has = (name) => Object.hasOwn(fields, name);
    const controls = new Map();
    const conditions = [];
    const items = [];
    const slots = {};
    const id = (name) => `try${number}-${name}`;

    // One control with its label, its description and its error line. make() builds the control itself.
    function field(name, spec, make, { group = false, desc: own, title = code(name) } = {}) {
      const base = id(name);
      const text = own ?? describe(name, spec);
      const desc = text.length ? h('p', { class: 'try-desc', id: `${base}-d` }, ...text) : null;
      const err = h('p', { class: 'try-error', id: `${base}-e`, hidden: true });
      const made = make(base, [desc && `${base}-d`, `${base}-e`].filter(Boolean).join(' '));
      const row = group
        ? h('fieldset', { class: 'try-field try-group' }, h('legend', {}, title), desc, made.node, err)
        : h('div', { class: 'try-field' }, h('label', { for: base }, code(name)), desc, made.node, err);
      const control = {
        row,
        read: made.read,
        setError(message) {
          err.textContent = message;
          err.hidden = !message;
          if (!group) made.focus.setAttribute('aria-invalid', message ? 'true' : 'false');
        },
        focus: () => made.focus.focus()
      };
      controls.set(name, control);
      return control;
    }

    const need = (isRequired, value) => (value === undefined && isRequired ? { error: words.required } : { value });

    /** The codes of create_qr: one text for each code, and one format for all. The page names the files. */
    function qrCodes(name, spec, sample) {
      return field(name, spec, (base, described) => {
        const list = h('div', { class: 'try-rows' });
        const format = h('select', { id: `${base}-format` }, h('option', { value: 'png' }, L('PNG (image)', 'PNG (image)')), h('option', { value: 'svg' }, L('SVG (for print, any size)', 'SVG (pour imprimer, toutes tailles)')));
        const areas = () => [...list.querySelectorAll('textarea')];
        const add = h('button', { type: 'button', class: 'try-btn', onclick: () => addRow('').focus() }, L('Add a code', 'Ajouter un code'));
        const focus = { focus: () => (areas().find((area) => !area.value.trim()) ?? areas()[0]).focus(), setAttribute: (key, value) => areas()[0].setAttribute(key, value) };
        let made = 0;
        function renumber() {
          const rows = [...list.children];
          rows.forEach((row, index) => {
            const label = rows.length > 1 ? L(`Text or web address of code ${index + 1}`, `Texte ou adresse web du code ${index + 1}`) : L('Text or web address', 'Texte ou adresse web');
            row.querySelector('label').textContent = label;
            const remove = row.querySelector('button');
            remove.hidden = rows.length === 1;
            remove.setAttribute('aria-label', L(`Remove code ${index + 1}`, `Retirer le code ${index + 1}`));
          });
          add.hidden = rows.length >= spec.maxItems;
        }
        function addRow(text) {
          const area = h('textarea', { id: `${base}-${++made}`, rows: 2, 'aria-describedby': described, spellcheck: 'false', autocomplete: 'off' });
          area.value = text;
          const row = h('div', { class: 'try-row' }, h('label', { for: area.id }), area, h('button', { type: 'button', class: 'try-btn', onclick: () => { row.remove(); renumber(); focus.focus(); } }, L('Remove', 'Retirer')));
          list.append(row);
          renumber();
          return area;
        }
        for (const { text } of sample) addRow(text);
        return {
          node: h('div', { class: 'try-rows' }, list, h('div', {}, add), h('div', { class: 'try-row' }, h('label', { for: format.id }, 'Format'), format)),
          focus,
          read() {
            const texts = areas().map((area) => area.value.trim()).filter(Boolean);
            if (!texts.length) return { error: words.required };
            return { value: texts.map((text, index) => ({ text, output_path: `/out/${texts.length > 1 ? `code-${index + 1}` : 'code'}.${format.value}` })) };
          }
        };
      }, { group: true, title: L('Your QR codes', 'Tes QR codes'), desc: [L('Each code gives one file to download.', 'Chaque code donne un fichier à télécharger.')] });
    }

    /** A control for the type of the field. */
    function makeFor(name, spec, isRequired, sample) {
      if (tool === 'create_qr' && name === 'codes') return qrCodes(name, spec, sample);
      const kind = kindOf(spec);
      if (kind === 'string' || kind === 'lines' || kind === 'json' || kind === 'scalar') {
        const own = types(spec);
        let value = '';
        if (kind === 'string' && typeof sample === 'string') value = sample;
        else if (kind === 'lines' && Array.isArray(sample)) value = sample.map(String).join('\n');
        else if (kind === 'json' && sample !== undefined) value = JSON.stringify(withOut(sample), null, 2);
        else if (kind === 'scalar' && sample !== undefined) value = String(sample);
        const big = kind === 'lines' || kind === 'json' || (kind === 'string' && (BIG_TEXT.test(name) || value.includes('\n') || value.length > 60));
        return field(name, spec, (base, described) => {
          const attrs = { id: base, 'aria-describedby': described, spellcheck: 'false', autocomplete: 'off' };
          const el = big
            ? h('textarea', { ...attrs, rows: Math.min(12, Math.max(3, value.split('\n').length + 1)), class: kind === 'string' ? '' : 'try-code' })
            : h('input', { ...attrs, type: 'text' });
          el.value = value;
          return {
            node: el,
            focus: el,
            read() {
              if (el.value.trim() === '' && !(kind === 'string' && el.value !== '')) return need(isRequired, undefined);
              if (kind === 'string') return { value: el.value };
              if (kind === 'scalar') return { value: smart(el.value, own) ?? el.value };
              if (kind === 'json') {
                try {
                  return { value: JSON.parse(el.value) };
                } catch {
                  return { error: words.notJson };
                }
              }
              const inner = types(spec.items);
              const out = [];
              for (const line of el.value.split(/\r?\n/)) {
                if (line.trim() === '') continue;
                const item = inner.length === 1 && inner[0] === 'string' ? line.trim() : smart(line.trim(), inner);
                if (item === undefined) return { error: words.notNumber };
                out.push(item);
              }
              return need(isRequired, out.length ? out : undefined);
            }
          };
        });
      }
      if (kind === 'number') {
        return field(name, spec, (base, described) => {
          const el = h('input', { id: base, type: 'number', step: spec.type === 'integer' ? '1' : 'any', min: spec.minimum ?? null, max: spec.maximum ?? null, 'aria-describedby': described });
          if (typeof sample === 'number' || typeof sample === 'string') el.value = String(sample);
          return {
            node: el,
            focus: el,
            read() {
              if (el.validity.badInput) return { error: words.notNumber };
              return need(isRequired, el.value === '' ? undefined : Number(el.value));
            }
          };
        });
      }
      if (kind === 'bool' || kind === 'enum') {
        const choices = kind === 'bool' ? [true, false] : spec.enum;
        return field(name, spec, (base, described) => {
          const labels = kind === 'bool' ? [words.yes, words.no] : choices.map(String);
          const el = h('select', { id: base, 'aria-describedby': described });
          const empty = !(kind === 'enum' && isRequired);
          if (empty) el.append(h('option', { value: '' }, kind === 'bool' && isRequired ? words.choose : words.byDefault));
          labels.forEach((label, index) => el.append(h('option', { value: String(index) }, label)));
          const at = choices.indexOf(sample);
          el.value = at >= 0 ? String(at) : empty ? '' : '0';
          return {
            node: el,
            focus: el,
            read: () => need(isRequired, el.value === '' ? undefined : choices[Number(el.value)])
          };
        });
      }
      // enums: a list of some of the values of an enum
      return field(
        name,
        spec,
        (base, described) => {
          const boxes = spec.items.enum.map((choice, index) => {
            const input = h('input', { type: 'checkbox', id: `${base}-${index}`, value: String(index), 'aria-describedby': described });
            input.checked = Array.isArray(sample) && sample.includes(choice);
            return { choice, input, label: h('label', { class: 'try-check', for: `${base}-${index}` }, input, h('span', {}, String(choice))) };
          });
          return {
            node: h('div', { class: 'try-checks' }, ...boxes.map((entry2) => entry2.label)),
            focus: boxes[0].input,
            read() {
              const picked = boxes.filter(({ input }) => input.checked).map(({ choice }) => choice);
              return need(isRequired, picked.length ? picked : undefined);
            }
          };
        },
        { group: true }
      );
    }

    /** A picker for files. The args get /in/<name>; the files are collected when the call runs. */
    function fileField(name, spec, isRequired) {
      const multiple = spec.type === 'array';
      const sampleName = [].concat(example[name] ?? example.path ?? example.paths ?? '')[0];
      const ext = extOf(String(sampleName));
      const accept = ext === 'pdf' ? '.pdf,application/pdf' : IMAGES.has(ext) ? 'image/*' : null;
      const hint = multiple ? L('One or several files from this device.', 'Un ou plusieurs fichiers de cet appareil.') : L('A file from this device.', 'Un fichier de cet appareil.');
      return field(name, spec, (base, described) => {
        const el = h('input', { id: base, type: 'file', multiple, accept, 'aria-describedby': described });
        return {
          node: el,
          focus: el,
          read(context) {
            const picked = [...el.files];
            if (!picked.length) return isRequired ? { error: words.pickFile } : {};
            const paths = picked.map((file) => context.add(file));
            return { value: multiple ? paths : paths[0] };
          }
        };
      }, { desc: [hint] });
    }

    const used = new Set(OUTPUTS);
    for (const { sfx, names } of SLOTS) if (names.some(has)) [...names, `encoding${sfx}`].forEach((name) => used.add(name));
    const modeOf = (sfx) => slots[sfx]?.mode() ?? null;

    /** The text of a source and the files of a source: the visitor chooses one, never both. */
    function slot({ sfx, names }) {
      const alts = names.filter(has);
      const isRequired = alts.some((name) => required.has(name) || example[name] !== undefined);
      // A source that is not needed starts on "None": then nothing is sent for it
      const withNone = !isRequired && alts.length > 1;
      const first = alts.find((name) => example[name] !== undefined && !FILE_NAME(name)) ?? alts.find((name) => example[name] !== undefined) ?? alts[0];
      let chosen = withNone ? '' : first;
      const built = alts.map((name) => (FILE_NAME(name) ? fileField(name, fields[name], isRequired) : makeFor(name, fields[name], isRequired, example[name])));
      const label = { '': L('None', 'Aucun'), text: L('Type text', 'Écrire du texte'), text_b: L('Type text', 'Écrire du texte'), path: L('Pick a file', 'Choisir un fichier'), path_b: L('Pick a file', 'Choisir un fichier'), paths: L('Pick several files', 'Choisir plusieurs fichiers') };
      slots[sfx] = { mode: () => chosen, alts };
      const nodes = [];
      if (alts.length > 1) {
        const choices = withNone ? ['', ...alts] : alts;
        const group = `try${number}-src${sfx}`;
        const radios = choices.map((name) => {
          const input = h('input', { type: 'radio', name: group, id: `${group}-${name || 'none'}`, value: name, onchange: () => { chosen = name; refresh(); } });
          input.checked = name === chosen;
          return h('label', { class: 'try-check', for: input.id }, input, h('span', {}, label[name]));
        });
        nodes.push(h('fieldset', { class: 'try-field try-source' }, h('legend', {}, sfx ? L('Second content', 'Deuxième contenu') : L('Content', 'Contenu')), h('div', { class: 'try-checks' }, ...radios), ...built.map((control) => control.row)));
        alts.forEach((name, index) => conditions.push([built[index].row, () => chosen === name]));
      } else {
        nodes.push(built[0].row);
      }
      items.push({ nodes, isRequired });
      if (has(`encoding${sfx}`)) {
        const encoding = makeFor(`encoding${sfx}`, fields[`encoding${sfx}`], false, example[`encoding${sfx}`]);
        conditions.push([encoding.row, () => FILE_NAME(chosen)]);
        items.push({ nodes: [encoding.row], isRequired: false });
      }
    }

    // In the order of the catalogue; a source is placed where its first field is
    const doneSlots = new Set();
    for (const name of Object.keys(fields)) {
      const owner = SLOTS.find(({ names }) => names.includes(name));
      if (owner) {
        if (!doneSlots.has(owner.sfx)) {
          doneSlots.add(owner.sfx);
          slot(owner);
        }
        continue;
      }
      if (used.has(name)) continue;
      const control = makeFor(name, fields[name], required.has(name), example[name]);
      if (name === 'suffix' && has('output_folder')) conditions.push([control.row, () => modeOf('') === 'paths']);
      items.push({ nodes: [control.row], isRequired: required.has(name) });
    }

    const main = items.filter((item) => item.isRequired).flatMap((item) => item.nodes);
    const optional = items.filter((item) => !item.isRequired).flatMap((item) => item.nodes);
    const run = h('button', { type: 'submit', class: 'try-btn try-primary' }, L('Run', 'Lancer'));
    const stop = h('button', { type: 'button', class: 'try-btn', disabled: true, onclick: () => job?.stop() }, L('Stop', 'Arrêter'));
    formEl.replaceChildren(
      ...(entry.hint && !fr ? [h('p', { class: 'try-hint' }, entry.hint.charAt(0).toUpperCase() + entry.hint.slice(1))] : []),
      ...main,
      // When nothing is required, the options are the whole form: no need to fold them
      ...(optional.length && main.length === 0 ? [h('div', { class: 'try-fields' }, ...optional)] : optional.length
        ? [h('details', { class: 'try-more', open: main.length === 0 }, h('summary', {}, `${L('More options', "Plus d'options")} (${optional.length})`), h('div', { class: 'try-fields' }, ...optional))]
        : []),
      h('div', { class: 'try-actions' }, run, stop, h('span', { class: 'try-keys' }, L('Ctrl+Enter runs', 'Ctrl+Entrée lance'))),
      h('p', { class: 'try-errors', id: `try${number}-errors`, role: 'alert', hidden: true })
    );

    function refresh() {
      for (const [row, test] of conditions) row.hidden = !test();
    }
    refresh();
    form = {
      run,
      stop,
      focusFirst() {
        for (const name of Object.keys(fields)) {
          const row = controls.get(name)?.row;
          if (row && !row.closest('[hidden], details:not([open])')) return controls.get(name).focus();
        }
      }
    };

    /** The args from the form. Files are named /in/<name>, and two different files of the same name are told apart. */
    collect = () => {
      const args = {};
      const files = {};
      const errors = [];
      const context = {
        add(file) {
          let name = file.name || 'file';
          for (let n = 2; files[name] && files[name] !== file; n++) name = file.name.replace(/(\.[^.]*)?$/, ` (${n})$1`);
          files[name] = file;
          return `/in/${name}`;
        }
      };
      for (const name of Object.keys(fields)) {
        const control = controls.get(name);
        if (!control || control.row.hidden || control.row.closest('[hidden]')) continue;
        const read = control.read(context);
        control.setError(read.error ?? '');
        if (read.error) errors.push({ name, message: read.error, control });
        else if (read.value !== undefined) args[name] = read.value;
      }
      // The files that the tool writes: a name that suits the tool, always under /out
      const many = modeOf('') === 'paths';
      const wanted = (name) => has(name) && (required.has(name) || example[name] !== undefined);
      if (wanted('output_folder') && many) args.output_folder = '/out';
      if (wanted('output_dir')) args.output_dir = '/out';
      if (wanted('output_path') && !(many && has('output_folder'))) args.output_path = toOut(example.output_path ?? '/out/result.txt');
      return { args, files, errors };
    };
  }

  /* ----- A call ----- */

  // For an answer that is too long: a name that suits what the tool writes
  function savedName(args) {
    const f = entry.fields;
    const describes = f.output_path?.description ?? '';
    const sample = String(entry.example?.text ?? '');
    const format = f.format?.enum?.includes('json') ? (args.format ?? 'json') : null;
    const ext = format ? format : /_to_(json|csv|sql)$/.exec(tool)?.[1] ?? (/JSON/.test(describes) ? 'json' : Object.hasOwn(f, 'delimiter') ? 'csv' : /^\s*[[{]/.test(sample) ? 'json' : Object.hasOwn(f, 'dialect') ? 'sql' : 'txt');
    return `/out/result.${ext}`;
  }

  async function call(request, files) {
    const failed = (errorCode, message) => ({ response: { error: { code: errorCode, message } }, files: {} });
    const mine = {};
    job = mine;
    // Stop works at once, even while the code of the tool is still loading
    const stopped = new Promise((done) => {
      mine.stop = () => {
        mine.isOff = true;
        toolset?.cancel();
        done(failed('CANCELLED', ''));
      };
    });
    const work = async () => {
      await warm();
      const loaded = await ready();
      return mine.isOff ? failed('CANCELLED', '') : loaded.run(request, files);
    };
    return Promise.race([stopped, work().catch((error) => failed('INTERNAL', `${L('The tool could not be loaded. Check the connection, then run it again.', "L'outil n'a pas pu se charger. Vérifie la connexion, puis relance.")} (${error?.message ?? error})`))]);
  }

  async function run() {
    if (busy || !entry) return null;
    const { args, files, errors } = collect();
    const summary = formEl.querySelector('.try-errors');
    summary.hidden = errors.length === 0;
    summary.textContent = errors.length ? `${errors.length === 1 ? L('One field to check', 'Un champ à vérifier') : L(`${errors.length} fields to check`, `${errors.length} champs à vérifier`)}: ${errors.map((e) => e.name).join(', ')}.` : '';
    if (errors.length) {
      errors[0].control.focus();
      state('invalid');
      return null;
    }
    busy = true;
    form.run.disabled = true;
    form.stop.disabled = false;
    resultEl.setAttribute('aria-busy', 'true');
    state('running');
    say(isWarm ? L('Running…', 'Calcul en cours…') : L('Loading the tool, then running…', "Chargement de l'outil, puis calcul…"));
    revoke();
    resultEl.hidden = true;
    resultEl.replaceChildren();
    let used = args;
    let answer = await call({ operation: tool, args }, files);
    let saved = false;
    // A long answer goes to a file: ask again with a name for it
    if (answer.response?.error?.code === 'TOO_LARGE' && Object.hasOwn(entry.fields, 'output_path') && args.output_path === undefined) {
      say(L('The answer is long. Saving it to a file…', 'La réponse est longue. Je la mets dans un fichier…'));
      used = { ...args, output_path: savedName(args) };
      answer = await call({ operation: tool, args: used }, files);
      saved = !answer.response?.error;
    }
    busy = false;
    form.run.disabled = false;
    form.stop.disabled = true;
    resultEl.removeAttribute('aria-busy');
    const failure = answer.response?.error;
    if (failure?.code === 'CANCELLED') {
      say(L('Stopped.', 'Arrêté.'));
      state('stopped');
      return answer;
    }
    show(answer, saved);
    const count = Object.keys(answer.files ?? {}).length;
    say(failure ? L('There is a problem, see below.', 'Il y a un problème, voir ci-dessous.') : count ? count === 1 ? L('Done. One new file below.', 'Terminé. Un nouveau fichier ci-dessous.') : L(`Done. ${count} new files below.`, `Terminé. ${count} nouveaux fichiers ci-dessous.`) : L('Done.', 'Terminé.'));
    state(failure ? 'error' : 'done', failure?.code);
    describeRequest(used);
    resultEl.hidden = false;
    for (const area of resultEl.querySelectorAll('.try-scroll')) {
      if (area.scrollHeight > area.clientHeight + 1 || area.scrollWidth > area.clientWidth + 1) area.tabIndex = 0;
    }
    resultEl.scrollIntoView({ block: 'nearest' });
    return answer;
  }

  /* ----- The result, for a person ----- */

  const scrolling = (el) => h('div', { class: 'try-scroll', role: 'region', 'aria-label': L('Long result: scroll to read it', 'Long résultat : fais défiler pour le lire') }, el);
  const LIMIT = 500;

  /** Any value of a result: numbers and text as they are, lists as lists or tables, objects as definition lists. */
  function value(data, depth = 0) {
    if (data === null || data === undefined) return h('span', { class: 'try-nil' }, '—');
    if (typeof data === 'boolean') return h('span', {}, data ? words.yes : words.no);
    if (typeof data !== 'object') return h('span', { class: 'try-text' }, String(data));
    if (depth > 5) return h('pre', {}, JSON.stringify(data, null, 2));
    if (Array.isArray(data)) {
      if (!data.length) return h('span', { class: 'try-nil' }, L('none', 'aucun'));
      const shown = data.slice(0, LIMIT);
      const more = data.length > shown.length ? h('p', { class: 'try-more-rows' }, L(`The first ${LIMIT} of ${data.length} are shown. Copy the result to get all of them.`, `Les ${LIMIT} premiers sur ${data.length} sont affichés. Copie le résultat pour tous les avoir.`)) : null;
      if (shown.every(isFlat)) {
        const columns = [...new Set(shown.flatMap((row) => Object.keys(row)))].slice(0, 40);
        return h('div', {}, scrolling(h('table', {}, h('thead', {}, h('tr', {}, ...columns.map((column) => h('th', { scope: 'col' }, column)))), h('tbody', {}, ...shown.map((row) => h('tr', {}, ...columns.map((column) => h('td', {}, row[column] === undefined ? '' : value(row[column]))))))) ), more);
      }
      const list = h('ul', { class: 'try-list' }, ...shown.map((item) => h('li', {}, value(item, depth + 1))));
      return h('div', {}, shown.length > 8 ? scrolling(list) : list, more);
    }
    const entries = Object.entries(data);
    if (!entries.length) return h('span', { class: 'try-nil' }, L('empty', 'vide'));
    return h('dl', { class: 'try-dl' }, ...entries.flatMap(([key, item]) => [h('dt', {}, code(key)), h('dd', {}, value(item, depth + 1))]));
  }

  const section2 = (title, ...kids) => h('div', { class: 'try-part' }, h('h3', {}, title), ...kids);
  const copyButton = (text, label) => {
    const button = h('button', { type: 'button', class: 'try-btn' }, label);
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(text());
        button.textContent = L('Copied', 'Copié');
        say(L('Copied.', 'Copié.'));
      } catch {
        button.textContent = L('Not copied: select the text and copy it', 'Pas copié : sélectionne le texte et copie-le');
      }
      setTimeout(() => {
        button.textContent = label;
      }, 2200);
    });
    return button;
  };

  function show(answer, saved) {
    const response = answer.response ?? {};
    if (response.error) {
      const { message, fix, code: errorCode } = response.error;
      resultEl.replaceChildren(h('div', { class: 'try-bad' }, h('p', { class: 'try-msg' }, h('strong', {}, message)), fix ? h('p', {}, h('strong', {}, L('How to fix it: ', 'Pour corriger : ')), fix) : null, h('p', { class: 'try-code-line' }, code(errorCode))));
      return;
    }
    const parts = [];
    const copy = [];
    if (response.result !== undefined) {
      const scalar = isScalar(response.result);
      parts.push(section2(L('Result', 'Résultat'), scalar ? h('p', { class: 'try-big' }, typeof response.result === 'boolean' ? (response.result ? words.yes : words.no) : String(response.result)) : value(response.result)));
      copy.push(scalar ? String(response.result) : JSON.stringify(response.result, null, 2));
    }
    if (response.untrusted_content !== undefined) {
      const content = typeof response.untrusted_content === 'string' ? response.untrusted_content : JSON.stringify(response.untrusted_content, null, 2);
      parts.push(section2(L('Text', 'Texte'), scrolling(h('pre', {}, content))));
      copy.push(content);
    }
    if (saved) parts.push(h('p', { class: 'try-note' }, L('The answer was too long to show, so it is in a file.', 'La réponse était trop longue pour être affichée, elle est donc dans un fichier.')));
    const names = Object.keys(answer.files ?? {});
    if (names.length) {
      let previews = 0;
      const list = names.map((path) => {
        const bytes = answer.files[path];
        const name = baseOf(path);
        const ext = extOf(name);
        const url = URL.createObjectURL(new Blob([bytes], { type: MIME[ext] ?? 'application/octet-stream' }));
        urls.push(url);
        const preview = IMAGES.has(ext) && previews++ < 8 && bytes.length < 8e6 ? h('img', { class: 'try-img', src: url, alt: `${L('Preview of', 'Aperçu de')} ${name}` }) : null;
        return h('li', { class: 'try-file' }, preview, h('p', {}, h('a', { href: url, download: name, class: 'try-download' }, `${L('Download', 'Télécharger')} ${name}`), ` (${size(bytes.length)})`));
      });
      parts.push(section2(names.length === 1 ? L('New file', 'Nouveau fichier') : L('New files', 'Nouveaux fichiers'), names.length > 12 ? scrolling(h('ul', { class: 'try-files' }, ...list)) : h('ul', { class: 'try-files' }, ...list)));
    }
    if (response.warnings?.length) parts.push(section2(L('Warnings', 'Avertissements'), h('ul', { class: 'try-list' }, ...response.warnings.map((text) => h('li', {}, text)))));
    if (response.assumptions?.length) parts.push(section2(L('Assumptions', 'Hypothèses'), h('ul', { class: 'try-list' }, ...response.assumptions.map((text) => h('li', {}, text)))));
    if (!parts.length) parts.push(h('p', {}, L('Done: this tool gave nothing to show.', "Terminé : cet outil n'a rien à afficher.")));
    if (copy.length) parts.push(h('div', { class: 'try-actions' }, copyButton(() => copy.join('\n\n'), L('Copy the result', 'Copier le résultat'))));
    resultEl.replaceChildren(...parts);
  }

  /* ----- The same request for Claude ----- */

  function describeRequest(args) {
    const json = JSON.stringify({ operation: tool, args }, forClaude, 2);
    const pre = h('pre', { class: 'code' }, json);
    requestEl.replaceChildren(h('summary', {}, L('The same request for Claude', 'La même demande pour Claude')), h('div', { class: 'try-req' }, h('p', { class: 'try-desc' }, L('Files are shown with a folder of your own: use their real paths.', 'Les fichiers sont montrés avec un dossier fictif : mets leurs vrais chemins.')), pre, copyButton(() => json, L('Copy the request', 'Copier la demande'))));
  }
  requestEl.addEventListener('toggle', () => {
    if (!requestEl.open || !collect) return;
    const { args, errors } = collect();
    if (!errors.length) describeRequest(args);
  });
  // The requestEl starts as an empty summary
  requestEl.append(h('summary', {}, L('The same request for Claude', 'La même demande pour Claude')));

  formEl.addEventListener('submit', (event) => {
    event.preventDefault();
    run();
  });
  formEl.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      run();
    }
  });

  return { box, start, run, collect: () => collect?.(), entry: () => entry, close: () => { revoke(); toolset?.close(); } };
}

const page = document.getElementById('try');
if (page?.dataset.tool && page.dataset.app) mount(page);
