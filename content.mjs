// The pages and their texts, in English and French side by side: t('English', 'Français').
import { command, esc, sections, slug } from './markdown.mjs';

const GH = 'https://github.com/jeremygachet';
const spaces = (s) => s.replace(/ ([:;?!»%€])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const three = (items) => `<div class="three">${items.map(([h, p]) => `<div><h3>${h}</h3><p>${p}</p></div>`).join('')}</div>`;
/** Features shown one per row: the text, then a screenshot of it. Each item is [title, text, image name, alt text];
 *  a fifth value [width, height] marks a picture with a light version only,
 *  and a sixth, '', one picture for both languages. */
const tour = (c, items) => `<div class="tour">${items.map(([h, p, name, alt, size, lang]) => `<div><div><h3>${h}</h3><p>${p}</p></div>${size ? flat(c, name, ...size, alt, '', lang) : shot(c, name, 1440, 900, alt)}</div>`).join('')}</div>`;
const facts = (rows) => `<table class="stack"><tbody>${rows.map(([h, d]) => `<tr><th scope="row">${h}</th><td>${d}</td></tr>`).join('')}</tbody></table>`;
const steps = (items) => `<ol class="steps">${items.map(([h, b]) => `<li><div><h3>${h}</h3>${b}</div></li>`).join('')}</ol>`;
const cmds = (...c) => c.map(command).join('');
const split = (id, title, lead, body) => `<section class="split"${id ? ` id="${id}"` : ''}><div><h2>${title}</h2>${lead ? `<p class="lead">${lead}</p>` : ''}</div><div>${body}</div></section>`;
const hero = (title, text, acts, side = '') => `<div class="hero${side ? '' : ' solo'}"><div><h1>${title}</h1><p>${text}</p>${acts ? `<div class="acts">${acts}</div>` : ''}</div>${side}</div>`;
const shot = (c, name, w, h, alt, caption = '') => `<figure><picture><source srcset="${c.asset(`img/${name}-${c.l}-dark.webp`)}" media="(prefers-color-scheme: dark)"><img class="shot" src="${c.asset(`img/${name}-${c.l}-light.webp`)}" width="${w}" height="${h}" alt="${esc(alt)}"></picture>${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`;
/** A screenshot with a light version only; `lang` is '' when the same file serves both languages. */
const flat = (c, name, w, h, alt, caption = '', lang = `-${c.l}`) => `<figure><img class="shot" src="${c.asset(`img/${name}${lang}.webp`)}" width="${w}" height="${h}" alt="${esc(alt)}">${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`;
const app = (name, desc, os, licence) => (c, url) => ({ '@context': 'https://schema.org', '@type': 'SoftwareApplication', name, description: desc[c.l], url, operatingSystem: os, applicationCategory: 'UtilitiesApplication', offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' }, author: { '@type': 'Organization', name: 'jaycreation' }, ...(licence && { license: licence }) });

/** One tool as a list item: the single place where a tool link is drawn. */
const toolItem = (c, x, { current, words } = {}) => `<li${words ? ` data-words="${esc(`${x.title} ${x.page.replaceAll('-', ' ')}`)}"` : ''}><a href="${c.url(`tool:${x.name}`)}"${current ? ' aria-current="page"' : ''}>${x.name}</a>${esc(x.does)}</li>`;

/** The ruler and its reading line: one component for the Toolset page and every tool page. */
const ruler = (c, line, on) => `${c.strip('tape', { link: true, on })}<div class="wrap read"${on ? '' : ' aria-hidden="true"'}>${line}</div>`;

/** The collapsible list of every tool, drawn from the same data as the Toolset page; `current` is marked. */
const allTools = (c, families, current) => `<details class="all-tools wrap"><summary>${c.t(`All ${families.reduce((n, f) => n + f.tools.length, 0)} tools`, `Les ${families.reduce((n, f) => n + f.tools.length, 0)} outils`)}</summary>${families.map((f) => `<h3>${esc(f.title)}</h3><ul>${f.tools.map((x) => toolItem(c, x, { current: x.name === current })).join('')}</ul>`).join('')}</details>`;

export function makePages({ FAMILIES, TOOLS, GUIDE, COUNT, OBSERVABILITY }) {
  /** Every text goes through here, so that French spacing is right everywhere. */
  const w = (c) => ({ ...c, t: (en, fr) => (c.l === 'en' ? en : spaces(fr)) });
  const pages = [];
  const add = (p) => pages.push({ ...p, ...Object.fromEntries(['nav', 'hero', 'after', 'main', 'end'].filter((k) => p[k]).map((k) => [k, (c) => p[k](w(c))])) });

  const dsSite = (c) => (c.l === 'fr' ? 'https://deskscribe.fr/' : 'https://deskscribe.fr/en/');
  const site = 'https://bilby.fr/';

  // --- Home ---------------------------------------------------------------------
  add({
    key: 'home', paint: 'home', brand: true, wide: true, name: 'jaycreation', slug: { en: '', fr: '' },
    title: { en: 'jaycreation: next-generation code for AI, by AI', fr: 'jaycreation : du code nouvelle génération pour l’IA, par l’IA' },
    desc: { en: 'jaycreation projects: Bilby children’s stories, meeting transcripts, tools for Claude Code, cookie consent, a process monitor, PDF to Markdown and a scoreboard.', fr: 'Les projets de jaycreation : histoires Bilby, transcription de réunions, outils pour Claude Code, consentement aux cookies, moniteur de processus, PDF en Markdown.' },
    nav: ({ t, url }) => [[t('Websites', 'Sites web'), '#sites'], [t('Brand', 'Marque'), url('brand')], ['GitHub', GH]],
    hero: ({ t }) => `<div class="open"><h1>${t('Next-generation code for AI, by AI', 'Du code nouvelle génération pour l’IA, par l’IA')}</h1><p>${t('Backed by more than 20 years of software development. Pick a project to see what it does.', 'Avec plus de 20 ans de développement logiciel derrière. Choisissez un projet pour découvrir ce qu’il fait.')}</p></div>`,
    main: (c) => `<section class="sites wrap" id="sites"><h2>${c.t('Websites', 'Les sites web')}</h2><p class="lead">${c.t('Online now, open to everyone.', 'En ligne dès maintenant, ouverts à tous.')}</p><div>${[
      ['bilby', 'Bilby', c.t('Illustrated stories for children aged 3 to 11, free to read online. In French.', 'Des histoires illustrées pour les enfants de 3 à 11 ans, à lire gratuitement en ligne.'), site, c.t('Visit bilby.fr', 'Aller sur bilby.fr'), 'books'],
      ['deskscribe', 'DeskScribe', c.t('The website of the app that turns your meetings into text on your own computer.', 'Le site de l’application qui transcrit vos réunions sur votre ordinateur.'), dsSite(c), c.t('Visit deskscribe.fr', 'Aller sur deskscribe.fr'), 'talk'],
    ].map(([k, n, d, to, visit, s]) => `<div class="paint" data-p="${k}"><div class="in"><h3 class="name">${n}</h3><p>${d}</p><div class="acts"><a class="btn" href="${to}">${visit}</a><a href="${c.url(k)}">${c.t(`Discover ${n}`, `Découvrir ${n}`)}</a></div></div>${c.strip(s)}</div>`).join('')}</div></section>
<h2 class="wrap software">${c.t('Software', 'Les logiciels')}</h2>
` + [
      ['deskscribe', 'DeskScribe', c.t('Records your meetings and writes the text on your own computer. A lifetime licence, and your data stays with you.', 'Enregistre vos réunions et en rédige la transcription sur votre ordinateur. Licence à vie, et vos données restent sous votre contrôle.'), 'talk'],
      ['toolset', 'Toolset', c.t(`${COUNT} exact tools for Claude Code: calculations, money, dates, units, text, CSV, JSON, SQL, PDF, QR codes and barcodes.`, `${COUNT} outils exacts pour Claude Code : calculs, argent, dates, unités, textes, CSV, JSON, SQL, PDF, QR codes et codes-barres.`), 'tape'],
      ['consent', 'JS cookie consent <span class="whole">auto-managed</span>', c.t('Cookie consent for any JavaScript site: it detects cookies, then blocks and deletes the ones the visitor refuses.', 'Le consentement aux cookies pour tout site JavaScript : il détecte les cookies, puis bloque et supprime ceux que le visiteur refuse.'), 'cookies'],
      ['kernelpulse', 'KernelPulse', c.t('A process monitor for Windows and Linux that names every program in plain language.', 'Un moniteur de processus pour Windows et Linux qui nomme chaque programme en langage clair.'), 'beat'],
      ['ocria', 'OCRia-nano Desktop', c.t('Drop a PDF on the window and get Markdown, text or JSON, on Windows and Ubuntu.', 'Déposez un PDF sur la fenêtre et récupérez du Markdown, du texte ou du JSON, sous Windows et Ubuntu.'), 'scan'],
      ['observability', 'Central Observability Connector', c.t('A WordPress plugin that brings a site into your monitoring tool when you cannot install an agent on its server.', 'Une extension WordPress qui relie un site à votre outil de supervision quand vous ne pouvez pas installer d’agent sur son serveur.'), 'gather'],
      ['scoreboard', 'Krakathon scoreboard', c.t('A live scoreboard for a coding contest, where every team is a boat. Built in 2018.', 'Un tableau de scores en direct pour un concours de code, où chaque équipe est un bateau. Créé en 2018.'), 'race'],
    ].map(([k, n, d, s]) => `<a class="band paint" data-p="${k}" href="${c.url(k)}"><div class="wrap"><h3 class="name">${n}</h3><p>${d}</p></div>${c.strip(s)}</a>`).join('\n'),
    data: (c, url) => ({ '@context': 'https://schema.org', '@type': 'Organization', name: 'jaycreation', url, slogan: 'Next-generation code for AI, by AI', sameAs: [GH] }),
  });

  // --- Bilby ----------------------------------------------------------------------
  const bbDesc = { en: 'Bilby is a French website of illustrated stories for children aged 3 to 11. More than 50 are free to read without an account, classic tales included.', fr: 'Bilby propose des histoires illustrées pour les enfants de 3 à 11 ans. Plus de 50 se lisent gratuitement et sans compte, contes classiques compris.' };
  add({
    key: 'bilby', paint: 'bilby', name: 'Bilby', icon: 'img/bilby-icon.png', slug: { en: 'bilby/', fr: 'bilby/' },
    title: { en: 'Bilby: illustrated bedtime stories to read for free', fr: 'Bilby : des histoires du soir illustrées à lire gratuitement' }, desc: bbDesc,
    data: (c) => ({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Bilby', description: bbDesc[c.l], url: site, inLanguage: 'fr', author: { '@type': 'Organization', name: 'jaycreation' } }),
    nav: (c) => [[c.t('Features', 'Fonctions'), '#features'], [c.t('Facts', 'L’essentiel'), '#facts'], ['bilby.fr', site]],
    hero: (c) => hero(c.t('A story for tonight', 'Une histoire pour ce soir'), c.t('Bilby is a website of illustrated stories for children aged 3 to 11, to read together or alone. The site is in French.', 'Bilby est un site d’histoires illustrées pour les enfants de 3 à 11 ans, à lire ensemble ou seul.'),
      `<a class="btn" href="${site}">${c.t('Visit bilby.fr', 'Aller sur bilby.fr')}</a><a href="#features">${c.t('See what it offers', 'Voir ce qu’il propose')}</a>`,
      flat(c, 'bilby-accueil', 1440, 900, c.t('The Bilby home page: the story of the week, then stories to choose by age', 'La page d’accueil de Bilby : l’histoire de la semaine, puis des histoires à choisir selon l’âge'), '', '')),
    after: (c) => c.strip('books'),
    main: (c) => `<section id="features"><h2>${c.t('From the choice to the last page', 'Du choix à la dernière page')}</h2>${tour(c, [
      [c.t('Choose by age and length', 'Choisissez selon l’âge et la durée'), c.t('Three age groups, from 3 to 11, and stories of about 3 to 10 minutes. You can also filter by theme or by style of pictures.', 'Trois tranches d’âge, de 3 à 11 ans, et des histoires de 3 à 10 minutes environ. Vous pouvez aussi filtrer par thème ou par style d’images.'), 'bilby-histoires', c.t('The list of stories on Bilby, with filters and the cover of each story', 'La liste des histoires sur Bilby, avec les filtres et la couverture de chaque histoire'), [1440, 900], ''],
      [c.t('Turn the pages', 'Tournez les pages'), c.t('The book opens on the screen, with a picture on one side and the text on the other. The text can be enlarged, and a night mode softens the screen.', 'Le livre s’ouvre à l’écran, l’image d’un côté et le texte de l’autre. Le texte s’agrandit, et un mode veilleuse adoucit l’écran.'), 'bilby-livre', c.t('A Bilby story open like a book: an illustration on one page, the text on the other', 'Une histoire Bilby ouverte comme un livre : une illustration sur une page, le texte sur l’autre'), [1440, 900], ''],
      [c.t('Find the classic tales again', 'Retrouvez les contes classiques'), c.t('Goldilocks, Cinderella, Puss in Boots and others, retold for a given age, with the original text alongside.', 'Boucle d’or, Cendrillon, le Chat botté et d’autres, racontés pour un âge précis, avec le texte original à côté.'), 'bilby-classiques', c.t('The classic tales page of Bilby, with the cover of each tale', 'La page des contes classiques de Bilby, avec la couverture de chaque conte'), [1440, 900], '']])}</section>
${split('facts', c.t('Facts', 'L’essentiel'), '', facts([
      [c.t('Address', 'Adresse'), `<a href="${site}">bilby.fr</a>`],
      [c.t('Age', 'Âge'), c.t('3 to 11', 'De 3 à 11 ans')],
      [c.t('Language', 'Langue'), c.t('French', 'Français')],
      [c.t('Price', 'Prix'), c.t('More than 50 stories are free without an account. A free account opens more of them.', 'Plus de 50 histoires sont gratuites sans compte. Un compte gratuit en ouvre davantage.')],
      [c.t('Data', 'Données'), c.t('Hosted in France', 'Hébergées en France')],
      [c.t('Coming next', 'À venir'), c.t('Personalised stories where the child is the hero', 'Des histoires personnalisées dont l’enfant est le héros')]])
      + `<div class="note"><h3>${c.t('Read a story now', 'Lire une histoire maintenant')}</h3><p><a href="${site}">${c.t('Open bilby.fr', 'Ouvrir bilby.fr')}</a></p></div>`)}`,
  });

  // --- DeskScribe ----------------------------------------------------------------
  const dsDesc = { en: 'DeskScribe records meetings and dictated notes and writes the text on your computer, without a connection. Lifetime licence, and a company version with its own server.', fr: 'DeskScribe enregistre réunions et notes dictées et rédige le texte sur votre ordinateur, sans connexion. Licence à vie, et version entreprise avec son propre serveur.' };
  add({
    key: 'deskscribe', paint: 'deskscribe', name: 'DeskScribe', icon: 'img/deskscribe-icon.svg', slug: { en: 'deskscribe/', fr: 'deskscribe/' },
    title: { en: 'DeskScribe: meetings transcribed on your own computer', fr: 'DeskScribe : vos réunions transcrites sur votre ordinateur' }, desc: dsDesc,
    data: (c, url) => ({ '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'DeskScribe', description: dsDesc[c.l], url, applicationCategory: 'BusinessApplication', sameAs: [dsSite(c)], author: { '@type': 'Organization', name: 'jaycreation' } }),
    nav: (c) => [[c.t('Features', 'Fonctions'), '#features'], [c.t('Company', 'Entreprise'), '#company'], ['deskscribe.fr', dsSite(c)]],
    hero: (c) => hero(c.t('Your meetings transcribed, your data kept in-house', 'Vos réunions transcrites, vos données chez vous'), c.t('DeskScribe records a meeting or a dictated note and writes the text on your own computer. Once installed, it works without an Internet connection.', 'DeskScribe enregistre une réunion ou une note dictée et en rédige la transcription sur votre ordinateur. Une fois installé, il fonctionne sans connexion Internet.'),
      `<a class="btn" href="${dsSite(c)}">${c.t('Visit deskscribe.fr', 'Voir le site deskscribe.fr')}</a><a href="${dsSite(c)}contact/">${c.t('Hear about the release', 'Être prévenu de la sortie')}</a>`,
      flat(c, 'deskscribe-text', 1590, 1073, c.t('A finished meeting in DeskScribe: the text by speaker with the time of each passage, and the people and tags on the right', 'Une réunion terminée dans DeskScribe : le texte par personne avec l’heure de chaque passage, et les personnes et les tags à droite'), c.t('The text of a meeting, with sample data', 'Le texte d’une réunion, avec des données d’exemple'))),
    after: (c) => c.strip('talk'),
    main: (c) => `<section id="features"><h2>${c.t('From the conversation to the text', 'De l’échange à la transcription')}</h2>${tour(c, [
      [c.t('The participants’ agreement', 'L’accord des participants'), c.t('Before a meeting, you confirm that the participants know they are recorded and accept it. DeskScribe keeps a dated record of it.', 'Avant une réunion, vous confirmez que les participants sont informés de l’enregistrement et l’acceptent. DeskScribe en conserve une attestation datée.'), 'deskscribe-record', c.t('Before the recording: in a call or in person, the title of the meeting, and the box that confirms everyone agrees', 'Avant l’enregistrement : en visio ou sur place, le titre du rendez-vous et la case qui confirme l’accord de tous'), [1590, 1050]],
      [c.t('Transcription during the conversation', 'La transcription pendant l’échange'), c.t('The transcription runs on your computer during the recording. You can pause, and type notes at the right moment.', 'Le texte est rédigé sur votre ordinateur au cours de l’enregistrement. Vous pouvez faire une pause et saisir des notes à tout moment.'), 'deskscribe-live', c.t('During the recording: the time, the sound level, the text already written and a field for notes', 'Pendant l’enregistrement : la durée, le niveau du son, le texte déjà écrit et un champ pour les notes'), [1590, 1080]],
      [c.t('Search, correction and export', 'Recherche, correction et export'), c.t('Search a word in all your texts, correct a passage, identify the speakers, then export to Word, PDF, text or subtitles.', 'Recherchez un mot dans l’ensemble de vos textes, corrigez un passage, identifiez les intervenants, puis exportez au format Word, PDF, texte ou sous-titres.'), 'deskscribe-search', c.t('The search: three texts contain the word, which is highlighted in each passage', 'La recherche : trois textes contiennent le mot, surligné dans chaque passage'), [1590, 986]]])}
<div class="note"><h3>${c.t('In development', 'En cours de développement')}</h3><p>${c.t(`DeskScribe is being tested on Windows and Ubuntu, and there is no public installer yet. On Windows, a call is recorded with the microphone only for now. The <a href="${dsSite(c)}roadmap/">roadmap</a> says what comes next.`, `DeskScribe est en cours de test sous Windows et Ubuntu ; aucun installateur public n’est encore disponible. Sous Windows, une visioconférence est pour l’instant enregistrée avec le microphone seul. La <a href="${dsSite(c)}roadmap/">roadmap</a> présente les prochaines étapes.`)}</p></div></section>
<section><h2>${c.t('Your data stays under your control', 'Vos données restent sous votre contrôle')}</h2>${three([
      [c.t('No intermediate server', 'Aucun serveur intermédiaire'), c.t('The local version writes the text on your computer. Online transcription is off by default, and it is your choice to turn it on.', 'La version locale rédige le texte sur votre ordinateur. La transcription en ligne est désactivée par défaut ; vous seul décidez de l’activer.')],
      [c.t('Encrypted data', 'Des données chiffrées'), c.t('Recordings and texts are encrypted on your computer. By default, the audio is deleted once the text is complete.', 'Les enregistrements et les textes sont chiffrés sur votre ordinateur. Par défaut, l’enregistrement audio est supprimé une fois la transcription terminée.')],
      [c.t('A lifetime licence', 'Une licence à vie'), c.t('The local version is paid for once, without a subscription. The price will be announced at launch.', 'La version locale fait l’objet d’un paiement unique, sans abonnement. Le tarif sera annoncé à la sortie.')]])}
<p class="lead">${c.t(`Details are on the <a href="${dsSite(c)}data-and-security/">data and security</a> page.`, `Le détail figure sur la page <a href="${dsSite(c)}donnees-et-securite/">données et sécurité</a>.`)}</p></section>
${split('company', c.t('For companies', 'Pour les entreprises'), c.t('A server installed at the company, or hosted for it, with a yearly subscription.', 'Un serveur installé dans l’entreprise, ou hébergé pour elle, avec un abonnement annuel.'), facts([
      [c.t('Reports', 'Comptes rendus'), c.t('Meeting templates and summaries, written by an AI model the company chooses and always to be reviewed by a person', 'Des modèles par type de réunion et des résumés, rédigés par le modèle d’IA que l’entreprise choisit et toujours soumis à relecture')],
      [c.t('Follow-up', 'Suivi'), c.t('Points and actions carried from one meeting to the next', 'Les points et les actions reportés d’une réunion à l’autre')],
      [c.t('Accounts', 'Comptes'), c.t('Teams, roles, retention periods and an activity log. Sign-in with Google Workspace or Microsoft Entra ID', 'Équipes, rôles, durées de conservation et journal d’activité. Connexion avec Google Workspace ou Microsoft Entra ID')],
      [c.t('Languages', 'Langues'), c.t('Interface in French and English', 'Interface en français et en anglais')]]) + `<p class="lead"><a href="${dsSite(c)}${c.l === 'fr' ? 'entreprise' : 'enterprise'}/">${c.t('See the company version', 'Découvrir la version entreprise')}</a></p>`)}`,
  });

  // --- Toolset ------------------------------------------------------------------
  const toolsetNav = (here) => ({ t, url }) => [[t('Tools', 'Outils'), url('toolset', 'tools')], [t('Install', 'Installer'), url('toolset', 'install')], ['Guide', url('toolset-guide'), here === 'guide'], ['GitHub', `${GH}/ai-toolset`]];
  const demos = ({ t }) => [
    [t('Working days', 'Jours ouvrés'), t('/toolset how many working days from 4 January to 26 March 2027, both days included, without public holidays?', '/toolset combien de jours ouvrés du 4 janvier au 26 mars 2027, les deux jours compris, sans jour férié ?'), t('60 days', '60 jours'), [t('82 calendar days, 22 of them at the weekend', '82 jours calendaires, dont 22 le week-end'), t('No public holiday was given, so none is left out', 'Aucun jour férié n’est donné, donc aucun n’est retiré'), t('Tool used: count_working_days', 'Outil utilisé : count_working_days')]],
    [t('A loan', 'Un prêt'), t('/toolset what is the monthly payment for €15,000 at 4.5% over 48 months?', '/toolset quelle mensualité pour 15 000 € à 4,5 % sur 48 mois ?'), t('€342.05', '342,05 €'), [t('Total interest: €1,418.51', 'Total des intérêts : 1 418,51 €'), t('Tool used: loan', 'Outil utilisé : loan')]],
    [t('Two contracts', 'Deux contrats'), t('/toolset what changed between contrat.pdf and contrat-v2.pdf?', '/toolset qu’est-ce qui a changé entre contrat.pdf et contrat-v2.pdf ?'), 'Page 3', [t('Before: Le prix est de 1200 euros HT.', 'Avant : Le prix est de 1200 euros HT.'), t('After: Le prix est de 1350 euros HT.', 'Après : Le prix est de 1350 euros HT.'), t('Only the text is compared, not the layout', 'Seul le texte est comparé, pas la mise en page'), t('Tool used: compare_text', 'Outil utilisé : compare_text')]],
  ];
  const toolsetDesc = { en: `${COUNT} exact local tools for Claude Code: calculations, money, dates, units, text, CSV, JSON, SQL, PDF, QR codes and barcodes. Type /toolset and ask in your own words.`, fr: `${COUNT} outils exacts et locaux pour Claude Code : calculs, argent, dates, unités, textes, CSV, JSON, SQL, PDF, QR codes, codes-barres. Saisissez /toolset et demandez.` };
  add({
    key: 'toolset', paint: 'toolset', name: 'Toolset', slug: { en: 'toolset/', fr: 'toolset/' },
    title: { en: `Toolset: ${COUNT} exact tools for Claude Code`, fr: `Toolset : ${COUNT} outils exacts pour Claude Code` }, desc: toolsetDesc,
    nav: toolsetNav(), data: app('Toolset', toolsetDesc, 'Windows, macOS, Linux', 'https://www.apache.org/licenses/LICENSE-2.0'),
    hero: (c) => hero(c.t(`${COUNT} exact tools for Claude Code`, `${COUNT} outils exacts pour Claude Code`), c.t('Type /toolset and ask in your own words. A program on your computer does the calculation, and Claude gives you the answer.', 'Saisissez /toolset et formulez votre demande avec vos propres mots. Un programme sur votre ordinateur effectue le calcul, et Claude vous donne la réponse.'),
      `<a class="btn" href="#install">${c.t('Install Toolset', 'Installer Toolset')}</a><a href="#tools">${c.t('Find a tool', 'Trouver un outil')}</a>`,
      `<div class="demos">${demos(c).map(([, ask, big, lines], i) => `<div class="swap"${i ? ' hidden' : ''}><div class="ask"><h3>${c.t('You type', 'Votre demande')}</h3><pre>${esc(ask)}</pre></div><div class="give"><h3>${c.t('You get', 'Résultat')}</h3><div class="big">${esc(big)}</div><ul>${lines.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`).join('')}<div class="picks">${demos(c).map(([n], i) => `<button type="button" aria-pressed="${!i}">${n}</button>`).join('')}</div></div>`),
    after: (c) => ruler(c, c.t('One mark per tool. Point at a mark, or tap it, to see which one it is.', 'Un trait par outil. Survolez un trait, ou touchez-le, pour voir à quel outil il correspond.')),
    main: (c) => `${split('video', c.t('See it in 23 seconds', 'Découvrez-le en 23 secondes'), c.t('Three questions, three exact answers, and the command to install it. With music, no voice.', 'Trois questions, trois réponses exactes, et la commande d’installation. Textes en anglais, musique, sans voix.'), `<video controls playsinline preload="none" width="1920" height="1080" poster="${c.asset('video/toolset-en.webp')}" aria-label="${esc(c.t('Toolset counts the working days between two dates, finds what changed between two PDFs and checks an SQL query', 'Toolset compte les jours ouvrés entre deux dates, trouve ce qui a changé entre deux PDF et vérifie une requête SQL'))}"><source src="${c.asset('video/toolset-en.mp4')}" type="video/mp4"><a href="${c.asset('video/toolset-en.mp4')}">${c.t('Watch the video', 'Regarder la vidéo')}</a></video>`)}
<section id="tools"><h2>${c.t('Find the tool you need', 'Trouvez l’outil qu’il vous faut')}</h2>
<div class="find"><label for="q">${c.t('Search by task or by name', 'Recherchez par tâche ou par nom')}<input id="q" type="search" placeholder="${c.t('merge pdf', 'fusionner pdf')}" autocomplete="off"></label><output id="count" for="q" data-all="${c.t('{n} tools', '{n} outils')}" data-some="${c.t(`{n} of ${COUNT} tools`, `{n} outils sur ${COUNT}`)}" data-one="${c.t(`1 of ${COUNT} tools`, `1 outil sur ${COUNT}`)}">${c.t(`${COUNT} tools`, `${COUNT} outils`)}</output></div>
<div class="cats" id="cats" role="group" aria-label="${c.t('Filter by category', 'Filtrer par catégorie')}" hidden><button type="button" data-fam="" aria-pressed="true">${c.t('All', 'Tout')} <span>${COUNT}</span></button>${FAMILIES[c.l].map((f) => `<button type="button" data-fam="${f.id}" aria-pressed="false">${esc(f.title)} <span>${f.tools.length}</span></button>`).join('')}</div>
<p class="lead" id="none" hidden>${c.t('No tool matches these words. Try a shorter word, such as “date”, “pdf” or “loan”.', 'Aucun outil ne correspond à ces mots. Essayez un mot plus court, comme « date », « pdf » ou « prêt ».')}</p>
<div id="families">${FAMILIES[c.l].map((f) => `<div class="fam" id="${f.id}"><h3>${esc(f.title)}<small>${f.tools.length} ${c.t('tools', 'outils')}</small></h3><ul>${f.tools.map((x) => `${toolItem(c, x, { words: true })}`).join('')}</ul></div>`).join('')}</div></section>
${split('install', c.t('Install it with one command', 'Installez-le en une commande'), c.t('You need Claude Code and Node.js 24 or later.', 'Il faut Claude Code et Node.js 24 ou plus récent.'), steps([
  [c.t('In Claude Code, install the plugin', 'Dans Claude Code, installez le plugin'), cmds('/plugin install toolset --marketplace jeremygachet/ai-toolset', '/reload-plugins')],
  [c.t('Check that it answers', 'Vérifiez qu’il répond'), cmds('/toolset list')]]) + `<p class="lead">${c.t('Before version 2.1.275 of Claude Code, type these two commands in place of the first one:', 'Avant la version 2.1.275 de Claude Code, saisissez ces deux commandes à la place de la première :')}</p>${cmds('/plugin marketplace add jeremygachet/ai-toolset', '/plugin install toolset@jaycreation')}<p class="lead">${c.t(`To update it, or to build it from the sources, follow the <a href="${c.url('toolset-guide')}">guide</a>.`, `Pour le mettre à jour, ou le construire depuis les sources, suivez le <a href="${c.url('toolset-guide')}">guide</a>.`)}</p>`)}
<section><h2>${c.t('What you can count on', 'Ce sur quoi vous pouvez compter')}</h2>${three([
  [c.t('It waits for you', 'Il attend votre demande'), c.t('Claude never starts Toolset on its own. It runs only when you type /toolset.', 'Claude ne lance jamais Toolset de lui-même. Il ne fonctionne que lorsque vous saisissez /toolset.')],
  [c.t('It says when it is unsure', 'Il dit quand il doute'), c.t('A doubtful value gives an error that explains what to fix, not a wrong number.', 'Une valeur douteuse donne une erreur qui explique quoi corriger, pas un chiffre faux.')],
  [c.t('Your files stay as they are', 'Vos fichiers restent intacts'), c.t('Toolset never replaces an existing file. Results go to a new one.', 'Toolset ne remplace jamais un fichier existant. Le résultat va dans un nouveau.')]])}<p class="lead">${c.t('Free and open source, under the <a href="https://github.com/jeremygachet/ai-toolset/blob/main/LICENSE">Apache 2.0 license</a>. The engines come from <a href="https://github.com/jellykitsite/jellykitsite.github.io">JellyKit</a>, under the MIT license.', 'Gratuit et libre, sous <a href="https://github.com/jeremygachet/ai-toolset/blob/main/LICENSE">licence Apache 2.0</a>. Les moteurs viennent de <a href="https://github.com/jellykitsite/jellykitsite.github.io">JellyKit</a>, sous licence MIT.')}</p></section>`,
  });

  /** The sections of a guide, one under the other, each with its anchor. */
  const guideSections = (c, list) => list.map((s) => `<section class="split prose" id="${slug(s.title)}"><h2>${c.inline(s.title)}</h2><div>${c.md(s.body)}</div></section>`).join('\n');
  const guideBody = (l) => sections(GUIDE[l].replace(/\n---\n\nToolset [\s\S]*$/, '\n')).filter((s) => !/^(Complete list|Liste complète)/.test(s.title));
  add({
    key: 'toolset-guide', paint: 'toolset', name: 'Toolset', parent: 'toolset', slug: { en: 'toolset/guide/', fr: 'toolset/guide/' },
    title: { en: 'Toolset guide: install it and use it in Claude Code', fr: 'Guide de Toolset : l’installer et l’utiliser dans Claude Code' },
    desc: { en: 'Install, use and update Toolset in Claude Code, with examples for VAT, dates, CSV and PDF, the rules for your files, and answers to common questions.', fr: 'Installer, utiliser et mettre à jour Toolset dans Claude Code, avec des exemples (TVA, dates, CSV, PDF), les règles pour vos fichiers et les questions fréquentes.' },
    nav: toolsetNav('guide'),
    hero: (c) => hero(c.t('How to use Toolset', 'Comment utiliser Toolset'), c.t('Installation, daily use, examples and the rules that protect your files.', 'L’installation, l’usage au quotidien, des exemples et les règles qui protègent vos fichiers.'), ''),
    main: (c) => guideSections(c, guideBody(c.l)),
  });

  TOOLS.en.forEach((en, i) => {
    const both = { en, fr: TOOLS.fr[i] };
    const family = (l) => FAMILIES[l].find((f) => f.tools.includes(both[l]));
    const qa = (l) => both[l].parts.find((p) => /^(Frequently asked|Questions fréquentes)/.test(p.title))?.body.split(/(?:^|\n)### /).slice(1).map((s) => [s.slice(0, s.indexOf('\n')), s.slice(s.indexOf('\n')).trim()]) ?? [];
    const plain = (s) => s.replace(/```[\s\S]*?```/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`*]/g, '').replace(/\s+/g, ' ').trim();
    add({
      key: `tool:${en.name}`, tool: true, paint: 'toolset', name: 'Toolset', parent: 'toolset',
      slug: { en: `toolset/tools/${en.page}/`, fr: `toolset/outils/${both.fr.page}/` },
      title: { en: `${en.title} | Toolset`, fr: `${both.fr.title} | Toolset` }, desc: { en: en.desc, fr: both.fr.desc },
      nav: toolsetNav(),
      data: (c, url) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', url, inLanguage: c.l, mainEntity: qa(c.l).map(([q, a]) => ({ '@type': 'Question', name: plain(q), acceptedAnswer: { '@type': 'Answer', text: plain(a) } })) }),
      hero: (c) => { const x = both[c.l]; return `<div class="hero tool"><div><h1>${c.inline(x.title)}</h1><p>${c.inline(x.intro)}</p></div><div class="swap"><div class="ask"><h3>${c.t('You type', 'Votre demande')}</h3><pre>/toolset ${esc(x.question)}</pre></div><div><h3>${c.t('You get', 'Résultat')}</h3>${c.md(x.answer)}</div></div></div>`; },
      after: (c) => ruler(c, `${c.t(`Tool ${i + 1} of ${COUNT}, <code>${en.name}</code>, in`, `Outil ${i + 1} sur ${COUNT}, <code>${en.name}</code>, dans`)} <a href="${c.url('toolset', family(c.l).id)}">${esc(family(c.l).title)}</a>`, en.name),
      end: (c) => allTools(c, FAMILIES[c.l], en.name),
      main: (c) => `<section class="split prose" id="try" data-tool="${en.name}" data-app="${c.app}" hidden><h2>${c.t(`Try <code>${en.name}</code> in your browser`, `Essayez <code>${en.name}</code> dans votre navigateur`)}</h2><div class="try"></div><script type="application/json" class="try-entry">${JSON.stringify(c.entry(en.name)).replaceAll('<', '\\u003c')}</script>${en.name === 'transform_csv' ? `<script type="application/json" class="try-steps">${JSON.stringify(c.steps).replaceAll('<', '\\u003c')}</script>` : ''}</section>\n` + both[c.l].parts.map((p) => {
        const faq = /^(Frequently asked|Questions fréquentes)/.test(p.title);
        const body = faq ? `<dl>${qa(c.l).map(([q, a]) => `<dt>${c.inline(q)}</dt><dd>${c.md(a)}</dd>`).join('')}</dl>` : c.md(p.body);
        return `<section class="split prose"><h2>${c.inline(p.title)}</h2><div>${body}</div></section>`;
      }).join('\n'),
    });
  });

  // --- JS cookie consent auto-managed ---------------------------------------------
  const cc = `${GH}/js-cookie-consent-auto-managed`, ccName = 'JS cookie consent auto-managed';
  const ccDesc = { en: 'An open source cookie consent module for any JavaScript site. It detects cookies, blocks and deletes the ones that are not accepted, and shows a banner you can restyle.', fr: 'Un module libre de consentement aux cookies pour tout site JavaScript. Il détecte les cookies, bloque et supprime les refusés, et affiche un bandeau à vos couleurs.' };
  const ccLook = (c, template, text) => shot(c, `consent-${template}`, 1440, 900, c.t(`The ${template} template on a sample site`, `Le modèle ${template} sur un site d’exemple`), `<strong>${template}</strong>, ${text}`);
  add({
    key: 'consent', paint: 'consent', name: ccName, slug: { en: 'js-cookie-consent-auto-managed/', fr: 'js-cookie-consent-auto-managed/' },
    title: { en: 'JS cookie consent auto-managed: open source cookie banner', fr: 'JS cookie consent auto-managed : bandeau cookies open source' }, desc: ccDesc,
    data: app(ccName, ccDesc, 'Any', `${cc}/blob/main/LICENSE`),
    nav: (c) => [[c.t('Features', 'Fonctions'), '#features'], [c.t('Templates', 'Modèles'), '#templates'], [c.t('Install', 'Installer'), '#install'], [c.t('Rules', 'Règles'), '#rules'], ['GitHub', cc]],
    hero: (c) => hero(c.t('Cookie consent that enforces the answer', 'Un bandeau cookies qui applique le choix du visiteur'), c.t('An open source module for any JavaScript site. It finds the cookies your pages create, asks the visitor, then blocks and deletes the ones that are not accepted.', 'Un module libre pour tout site JavaScript. Il repère les cookies créés par vos pages, interroge le visiteur, puis bloque et supprime ceux qui ne sont pas acceptés.'),
      `<a class="btn" href="#install">${c.t('Install the module', 'Installer le module')}</a><a href="${cc}">${c.t('Read the code', 'Lire le code')}</a>`,
      shot(c, 'consent-card', 1440, 900, c.t('The cookie banner on a sample site: three purposes, then two identical buttons, Reject all and Accept all', 'Le bandeau sur un site d’exemple : trois finalités, puis deux boutons identiques, Tout refuser et Tout accepter'), c.t('The default banner, on a sample site', 'Le bandeau par défaut, sur un site d’exemple'))),
    after: (c) => c.strip('cookies'),
    main: (c) => `<section id="features"><h2>${c.t('From the cookie to the choice', 'Du cookie au choix du visiteur')}</h2>${three([
      [c.t('It notices every new cookie', 'Il repère chaque nouveau cookie'), c.t('Cookies, <code>localStorage</code> and <code>sessionStorage</code> are watched while the page runs. About 40 vendors are recognised by name.', 'Les cookies, le <code>localStorage</code> et le <code>sessionStorage</code> sont surveillés pendant que la page fonctionne. Une quarantaine de fournisseurs sont reconnus par leur nom.')],
      [c.t('It refuses what it does not know', 'Il refuse ce qu’il ne connaît pas'), c.t('An unknown cookie is never called necessary by guesswork. It stays blocked until you declare it, even after “Accept all”.', 'Un cookie inconnu n’est jamais classé « nécessaire » par déduction. Il reste bloqué tant que vous ne l’avez pas déclaré, même après « Tout accepter ».')],
      [c.t('It deletes what was refused', 'Il supprime ce qui est refusé'), c.t('Refused cookies are deleted at the start, when consent is withdrawn and while the page is open.', 'Les cookies refusés sont supprimés au démarrage, au retrait du consentement et tant que la page est ouverte.')]])}
${tour(c, [[c.t('A detailed choice', 'Un choix détaillé'), c.t('The visitor sees the name, provider, purpose and duration of each cookie, and turns on only what they agree to. A button on the page reopens this panel at any time.', 'Le visiteur voit le nom, le fournisseur, la finalité et la durée de chaque cookie, et n’active que ce qu’il accepte. Un bouton sur la page rouvre ce panneau à tout moment.'), 'consent-panel', c.t('The preferences panel: necessary cookies are always active, and the other categories are off by default', 'Le panneau des préférences : les cookies nécessaires sont toujours actifs, les autres catégories sont désactivées par défaut')]])}</section>
<section id="templates"><h2>${c.t('Six animated templates', 'Six modèles animés')}</h2><p class="lead">${c.t('Colours, fonts, corners, transparency and rhythm change with 21 CSS variables. Every template has a light and a dark version, and respects the reduced motion setting.', 'Les couleurs, les polices, les arrondis, la transparence et le rythme se règlent avec 21 variables CSS. Chaque modèle a une version claire et une version sombre, et respecte le réglage de réduction des animations.')}</p><div class="vers">
${ccLook(c, 'card', c.t('a sober card in a corner', 'une carte sobre dans un angle'))}
${ccLook(c, 'bar', c.t('a dark strip across the bottom', 'un bandeau sombre en bas de page'))}
${ccLook(c, 'glass', c.t('a pane that takes the colours of the page', 'une vitre qui prend les couleurs de la page'))}
${ccLook(c, 'center', c.t('in the middle of the screen', 'au milieu de l’écran'))}
${ccLook(c, 'paper', c.t('a school notebook, for stories and children’s sites', 'un cahier d’écolier, pour les histoires et les sites pour enfants'))}
${ccLook(c, 'arcade', c.t('pixel corners, for games', 'des angles en pixels, pour les jeux'))}
</div></section>
${split('install', c.t('Install it', 'Installez-le'), c.t('You need Node.js 18.19 or later. The module is not on npm yet: this command takes it from GitHub.', 'Il faut Node.js 18.19 ou plus récent. Le module n’est pas encore sur npm : cette commande le récupère sur GitHub.'), steps([
      [c.t('Add the module', 'Ajoutez le module'), cmds('npm install github:jeremygachet/js-cookie-consent-auto-managed#v1.0')],
      [c.t('Start by observing', 'Commencez par observer'), `<p>${c.t('Import this file before any code that writes cookies. In this mode, nothing is blocked or deleted.', 'Importez ce fichier avant tout code qui écrit des cookies. Dans ce mode, rien n’est bloqué ni supprimé.')}</p><pre class="code">${esc(`import { createCookieConsent } from "js-cookie-consent-auto-managed";

createCookieConsent({
  mode: "observe",
  registry: [
    { name: "_ga*", category: "analytics", vendor: "Google Analytics" },
  ],
  banner: { template: "card", privacyUrl: "${c.t('/privacy', '/confidentialite')}" },
}).start();`)}</pre>`],
      [c.t('Declare your cookies', 'Déclarez vos cookies'), `<p>${c.t('Browse your site: the console names each undeclared cookie. Add yours to <code>registry</code>.', 'Parcourez votre site : la console nomme chaque cookie non déclaré. Ajoutez les vôtres à <code>registry</code>.')}</p>`],
      [c.t('Enforce the choices', 'Appliquez les choix'), `<p>${c.t('Remove <code>mode: "observe"</code>. From then on, anything undeclared or refused is blocked and deleted, including your own cookies if you forgot them.', 'Retirez <code>mode: "observe"</code>. Dès lors, tout ce qui n’est pas déclaré ou est refusé est bloqué et supprimé, y compris vos propres cookies si vous les avez oubliés.')}</p>`]])
      + `<p class="lead">${c.t(`The <a href="${cc}#frameworks">README</a> has an example for each framework.`, `Le <a href="${cc}#frameworks">README</a>, en anglais, donne un exemple pour chaque framework.`)}</p>`)}
${split('rules', c.t('Designed around GDPR and CNIL rules', 'Conçu autour des règles du RGPD et de la CNIL'), c.t('What the module does for each rule.', 'Ce que fait le module pour chaque règle.'), facts([
      [c.t('Before the answer', 'Avant la réponse'), c.t('No cookie that needs consent is kept. Silence is a refusal', 'Aucun cookie soumis au consentement n’est conservé. Le silence vaut refus')],
      [c.t('Refusing', 'Refuser'), c.t('One click, with a button identical to the one that accepts', 'Un clic, avec un bouton identique à celui qui accepte')],
      [c.t('Remembering', 'Mémoriser'), c.t('The choice is kept in the browser for 182 days, then asked again', 'Le choix est conservé dans le navigateur pendant 182 jours, puis redemandé')],
      [c.t('Proving', 'Prouver'), c.t('Each choice can also be sent to an address of your own site', 'Chaque choix peut aussi être envoyé à une adresse de votre propre site')]])
      + `<div class="note"><h3>${c.t('A help, not a certificate', 'Une aide, pas une certification')}</h3><p>${c.t('Your declarations, your wording and your privacy policy remain your responsibility. A script cannot see <code>HttpOnly</code> cookies: the module has a server part for them, for Express and Connect.', 'Vos déclarations, vos textes et votre politique de confidentialité restent sous votre responsabilité. Un script ne voit pas les cookies <code>HttpOnly</code> : le module a une partie serveur pour eux, pour Express et Connect.')}</p></div>`)}
${split('', c.t('Facts', 'L’essentiel'), '', facts([
      ['Frameworks', c.t('React, Next.js, Vue, Nuxt, Svelte, Angular, Solid, Stimulus, Rails and plain HTML. The Salesforce components (LWC) have not been tried in a real org yet', 'React, Next.js, Vue, Nuxt, Svelte, Angular, Solid, Stimulus, Rails et HTML simple. Les composants Salesforce (LWC) n’ont pas encore été essayés dans une organisation réelle')],
      [c.t('Languages', 'Langues'), c.t('English, French, German, Spanish and Italian', 'Français, anglais, allemand, espagnol et italien')],
      [c.t('Weight', 'Poids'), c.t('Less than 20 kB compressed, with no other package to load', 'Moins de 20 Ko compressé, sans autre paquet à charger')],
      ['Tests', c.t('Every line of code is covered, with tests in Chromium. Firefox, Safari and screen readers have not been tested yet', 'Chaque ligne de code est couverte, avec des tests dans Chromium. Firefox, Safari et les lecteurs d’écran n’ont pas encore été testés')],
      [c.t('License', 'Licence'), `<a href="${cc}/blob/main/LICENSE">MIT</a>`]]))}`,
  });

  // --- KernelPulse --------------------------------------------------------------
  const kp = `${GH}/kernelpulse`, kpDoc = (c, f) => `${kp}/blob/master/docs/${f}${c.l === 'fr' ? '.fr' : ''}.md`;
  const kpDesc = { en: 'KernelPulse is a light process monitor for Windows and Linux, written in Rust. It names each program in plain language and keeps a local history.', fr: 'KernelPulse est un moniteur de processus léger pour Windows et Linux, écrit en Rust. Il nomme chaque programme en langage clair et garde un historique local.' };
  add({
    key: 'kernelpulse', paint: 'kernelpulse', name: 'KernelPulse', icon: 'img/kernelpulse-icon.png', slug: { en: 'kernelpulse/', fr: 'kernelpulse/' },
    title: { en: 'KernelPulse: a process monitor for Windows and Linux', fr: 'KernelPulse : un moniteur de processus pour Windows et Linux' }, desc: kpDesc,
    data: app('KernelPulse', kpDesc, 'Linux, Windows 10, Windows 11', 'https://www.apache.org/licenses/LICENSE-2.0'),
    nav: (c) => [[c.t('Video', 'Vidéo'), '#video'], [c.t('What’s new', 'Nouveautés'), '#new'], [c.t('Features', 'Fonctions'), '#features'], [c.t('Build', 'Compiler'), '#build'], ['Guide', kpDoc(c, 'USER-GUIDE')], ['GitHub', kp]],
    hero: (c) => hero(c.t('See what every program is doing', 'Voyez ce que fait chaque programme'), c.t('KernelPulse is a light process monitor for Windows and Linux. It names each program in plain language and keeps a history on your machine.', 'KernelPulse est un moniteur de processus léger pour Windows et Linux. Il nomme chaque programme en langage clair et conserve un historique sur votre machine.'),
      `<a class="btn" href="#build">${c.t('Build KernelPulse', 'Compiler KernelPulse')}</a><a href="${kp}">${c.t('Read the code', 'Lire le code')}</a>`,
      shot(c, 'kernelpulse', 1440, 900, c.t('KernelPulse in advanced mode: one gauge per processor core and a table of processes sorted by CPU use', 'KernelPulse en mode avancé : une jauge par cœur du processeur et un tableau des processus trié par usage du processeur'), c.t('Advanced mode, with test data', 'Mode avancé, avec des données de test'))),
    after: (c) => c.strip('beat'),
    main: (c) => `${split('video', c.t('See it in 36 seconds', 'Découvrez-le en 36 secondes'), c.t('A slow PC, an alert, an AI diagnosis, then the advanced mode. Fictional data. With music, no voice.', 'Un PC ralenti, une alerte, un diagnostic par IA, puis le mode avancé. Données fictives, musique, sans voix.'), `<video controls playsinline preload="none" width="1920" height="1080" poster="${c.asset(`video/kernelpulse-${c.l}.jpg`)}" aria-label="${esc(c.t('KernelPulse shows what slows a PC down, spots anomalies and explains them with the AI of your choice', 'KernelPulse montre ce qui ralentit un PC, repère les anomalies et les explique avec l’IA de votre choix'))}"><source src="${c.asset(`video/kernelpulse-${c.l}.mp4`)}" type="video/mp4"><a href="${c.asset(`video/kernelpulse-${c.l}.mp4`)}">${c.t('Watch the video', 'Regarder la vidéo')}</a></video>`)}
${split('new', c.t('What’s new', 'Nouveautés'), c.t('December 2026', 'Décembre 2026'), facts([
      [c.t('Alerts', 'Alertes'), c.t('Each alert has a button that explains it with an AI, even after the process is gone. Nothing is sent before you click.', 'Chaque alerte a un bouton qui la fait expliquer par une IA, même quand le processus a disparu. Rien n’est envoyé avant votre clic.')],
      [c.t('Without AI', 'Sans IA'), c.t('The usual level of each program, memory that rises slowly and alerts grouped into incidents are computed on your machine.', 'Le niveau habituel de chaque programme, la mémoire qui monte lentement et les alertes regroupées en incidents sont calculés sur votre machine.')],
      [c.t('Simple mode', 'Mode simple'), c.t('A period from 5 minutes to 30 days, a list you can sort, camera, microphone and location icons, and the GPU per process.', 'Une période de 5 minutes à 30 jours, une liste à trier, des icônes caméra, micro et localisation, et le GPU par processus.')],
      [c.t('Comfort', 'Confort'), c.t('A Diagnostic tab, settings that apply at once, background tasks you can pause, and clean install and uninstall scripts.', 'Un onglet Diagnostic, des réglages appliqués tout de suite, des tâches de fond qu’on peut suspendre et des scripts d’installation et de désinstallation propres.')]]))}
<section id="features"><h2>${c.t('Two ways to look at your machine', 'Deux façons d’observer votre machine')}</h2>${tour(c, [
      [c.t('Simple mode', 'Mode simple'), c.t('One row per application, with a card that says what it is, who publishes it and how much it uses.', 'Une ligne par application, avec une fiche qui dit ce que c’est, qui l’édite et ce qu’elle consomme.'), 'kernelpulse-simple', c.t('Simple mode: the curves of the last hour, one row per application with its publisher and its use, and two alerts on the right', 'Mode simple : les courbes de la dernière heure, une ligne par application avec son éditeur et sa consommation, et deux alertes à droite')],
      [c.t('Advanced mode', 'Mode avancé'), c.t('The full htop-style view: a gauge per core, memory, load and a process table you can sort and filter.', 'La vue complète façon htop : une jauge par cœur, la mémoire, la charge et un tableau des processus à trier et filtrer.'), 'kernelpulse-advanced', c.t('Advanced mode: a gauge per core, the process table, and the details of firefox with its curves', 'Mode avancé : une jauge par cœur, le tableau des processus, et le détail de firefox avec ses courbes')],
      [c.t('Alerts', 'Alertes'), c.t('A notice when a program appears for the first time, uses a known system name from the wrong place or consumes too much. One click explains it.', 'Un avis quand un programme apparaît pour la première fois, porte un nom système connu depuis le mauvais endroit ou consomme trop. Un clic pour l’expliquer.'), 'kernelpulse-alerts', c.t('The Problems tab: a critical alert for a program posing as systemd and a warning for a new program, each with buttons to view, analyze, explain or terminate', 'L’onglet Problèmes : une alerte critique pour un programme qui se fait passer pour systemd et un avertissement pour un nouveau programme, chacun avec les boutons pour voir, analyser, expliquer ou terminer')]])}
<div class="note"><h3>${c.t('KernelPulse is not an antivirus', 'KernelPulse n’est pas un antivirus')}</h3><p>${c.t('It helps you understand what is running. It does not detect, block or remove malware, so keep your antivirus on.', 'Il vous aide à comprendre ce qui fonctionne. Il ne détecte, ne bloque et ne supprime aucun logiciel malveillant : conservez votre antivirus activé.')}</p></div></section>
<section><h2>${c.t('A history you keep', 'Un historique conservé chez vous')}</h2>${tour(c, [
      [c.t('Recorded in the background', 'Enregistré en arrière-plan'), c.t('A small collector without a window takes a sample every 5 seconds.', 'Un petit collecteur sans fenêtre prend une mesure toutes les 5 secondes.'), 'kernelpulse-collector', c.t('The Settings tab: how often the collector measures, and how long each level of detail of the history is kept', 'L’onglet Réglages : à quelle fréquence le collecteur mesure, et combien de temps chaque niveau de détail de l’historique est gardé')],
      [c.t('From 5 minutes to 30 days', 'De 5 minutes à 30 jours'), c.t('Pick a period, zoom on a peak and see which application caused it.', 'Choisissez une période, zoomez sur un pic et voyez quelle application l’a causé.'), 'kernelpulse-history', c.t('The History tab: the curves of the last hour with a peak, and the applications that used the most', 'L’onglet Historique : les courbes de la dernière heure avec un pic, et les applications qui ont le plus consommé')],
      [c.t('AI only if you ask', 'L’IA uniquement à votre demande'), c.t('An AI can explain an alert, a program or a period: a short sheet, then your questions. It never happens on its own.', 'Une IA peut expliquer une alerte, un programme ou une période : une fiche courte, puis vos questions. Cela n’arrive jamais tout seul.'), 'kernelpulse-ai', c.t('The AI analysis tab: a short sheet about a program posing as systemd, then a field for your own questions', 'L’onglet Analyse IA : une fiche courte sur un programme qui se fait passer pour systemd, puis un champ pour vos questions')]])}</section>
${split('', c.t('Facts', 'L’essentiel'), '', facts([
      [c.t('Platforms', 'Systèmes'), c.t('Linux, and Windows 10 and 11. Built and used on Windows 11; the Windows checklist is not finished.', 'Linux, et Windows 10 et 11. Compilé et utilisé sous Windows 11 ; la liste de contrôle Windows n’est pas terminée.')],
      [c.t('Status', 'État'), c.t('Pre-release. No binaries yet: build it from source.', 'Préversion. Pas encore de programme prêt à l’emploi : il faut compiler les sources.')],
      [c.t('Load on the machine', 'Charge sur la machine'), c.t(`The resource targets are not met on Linux yet. <a href="${kp}#readme">See the measurements</a>`, `Les objectifs de consommation ne sont pas encore tenus sous Linux. <a href="${kp}/blob/master/README.fr.md#quelle-charge-cpu-et-ram-">Voir les mesures</a>`)],
      [c.t('Storage', 'Stockage'), c.t('A local SQLite database. Nothing leaves your machine unless you send an AI analysis yourself.', 'Une base SQLite locale. Rien ne quitte votre machine, sauf si vous envoyez vous-même une analyse à une IA.')],
      [c.t('Languages', 'Langues'), c.t('English and French', 'Anglais et français')],
      [c.t('License', 'Licence'), 'Apache-2.0']]))}
${split('build', c.t('Build it from source', 'Compilez-le depuis les sources'), c.t('On Windows, install Visual Studio Build Tools and rustup in place of step 2.', 'Sous Windows, installez Visual Studio Build Tools et rustup à la place de l’étape 2.'), steps([
      [c.t('Get the project', 'Récupérez le projet'), cmds(`git clone ${kp}.git`, 'cd kernelpulse')],
      [c.t('Install the dependencies (Ubuntu)', 'Installez les dépendances (Ubuntu)'), cmds('sudo apt install build-essential pkg-config libxkbcommon-dev libgtk-3-dev libdbus-1-dev')],
      [c.t('Build both programs', 'Compilez les deux programmes'), cmds('cargo build --release -p kernelpulse -p kernelpulse-collector')],
      [c.t('Start KernelPulse', 'Lancez KernelPulse'), cmds('./target/release/kernelpulse')]]) + `<p class="lead">${c.t(`To install it for your user, or to remove it, follow the <a href="${kpDoc(c, 'BUILD')}">build guide</a>.`, `Pour l’installer pour votre compte, ou le retirer, suivez le <a href="${kpDoc(c, 'BUILD')}">guide de compilation</a>.`)}</p>`)}`,
  });

  // --- OCRia-nano Desktop --------------------------------------------------------
  const oc = `${GH}/rust-ocria-windows-linux`, rel = `${oc}/releases/latest`;
  const ocDesc = { en: 'A free desktop app that turns PDF files into Markdown, text or JSON on your own computer, on Windows and Ubuntu, with the OCRia-nano model.', fr: 'Une application gratuite qui transforme vos PDF en Markdown, texte ou JSON sur votre ordinateur, sous Windows et Ubuntu, avec le modèle OCRia-nano.' };
  add({
    key: 'ocria', paint: 'ocria', name: 'OCRia-nano Desktop', icon: 'img/ocria-icon.png', slug: { en: 'ocria-nano-desktop/', fr: 'ocria-nano-desktop/' },
    title: { en: 'OCRia-nano Desktop: convert PDF to Markdown on your computer', fr: 'OCRia-nano Desktop : convertir un PDF en Markdown sur votre ordinateur' }, desc: ocDesc,
    data: app('OCRia-nano Desktop', ocDesc, 'Windows 10, Windows 11, Ubuntu 22.04', 'https://www.apache.org/licenses/LICENSE-2.0'),
    nav: (c) => [[c.t('Features', 'Fonctions'), '#features'], [c.t('Install', 'Installer'), '#install'], ['Claude Code', '#plugin'], ['Guide', `${oc}/blob/main/docs/user-guide.${c.l}.md`], ['GitHub', oc]],
    hero: (c) => hero(c.t('Drop a PDF, get Markdown', 'Déposez un PDF, récupérez du Markdown'), c.t('A free desktop app that turns PDF files into Markdown, text or JSON. The conversion runs on your computer, on Windows and Ubuntu.', 'Une application gratuite qui transforme vos PDF en Markdown, texte ou JSON. La conversion se fait sur votre ordinateur, sous Windows et Ubuntu.'),
      `<a class="btn" href="${rel}">${c.t('Download the app', 'Télécharger l’application')}</a><a href="#install">${c.t('See what it needs', 'Voir ce qu’il faut')}</a>`,
      shot(c, 'ocria', 1120, 800, c.t('The main window: a format list, a drop zone and a list of converted files', 'La fenêtre principale : le choix du format, une zone de dépôt et la liste des fichiers convertis'))),
    after: (c) => c.strip('scan'),
    main: (c) => `<section id="features"><h2>${c.t('Made for a pile of files', 'Fait pour une pile de fichiers')}</h2>${three([
      [c.t('It starts by itself', 'Il démarre tout seul'), c.t('Add up to 10 PDFs at once. They convert two at a time, in the order you added them.', 'Ajoutez jusqu’à 10 PDF à la fois. Ils sont convertis deux par deux, dans l’ordre où vous les avez ajoutés.')],
      [c.t('It never overwrites', 'Il n’écrase rien'), c.t('If report.md exists, the new file becomes report (1).md.', 'Si report.md existe, le nouveau fichier devient report (1).md.')],
      [c.t('It works offline', 'Il marche hors ligne'), c.t('Once the model is installed, the app makes no network calls of its own.', 'Une fois le modèle installé, l’application ne fait aucun appel réseau.')]])}
<div class="note"><h3>${c.t('Check the model’s licence before using it for work', 'Vérifiez la licence du modèle avant un usage professionnel')}</h3><p>${c.t('The app is free. The OCRia-nano model has its own licence, and some organisations need a commercial one from LlamaIndex.', 'L’application est gratuite. Le modèle OCRia-nano a sa propre licence, et certaines organisations ont besoin d’une licence commerciale de LlamaIndex.')} <a href="https://huggingface.co/llamaindex/OCRia-nano/blob/main/LICENSE">${c.t('Read the model’s licence', 'Lire la licence du modèle')}</a></p></div></section>
${split('install', c.t('Install it', 'Installez-la'), c.t('The app fetches the engine and the model for you, each after a click of yours.', 'L’application va chercher le moteur et le modèle pour vous, chacun après un clic de votre part.'), steps([
      [c.t('Install Rust, CMake and a C++ compiler', 'Installez Rust, CMake et un compilateur C++'), `<p>${c.t('Rust 1.95 or later comes from <a href="https://rustup.rs">rustup.rs</a>. They build LiteParse, the engine that reads the PDF.', 'Rust 1.95 ou plus récent s’installe avec <a href="https://rustup.rs">rustup.rs</a>. Ils servent à compiler LiteParse, le moteur qui lit le PDF.')}</p>`],
      [c.t('Download the app', 'Téléchargez l’application'), `<p>${c.t(`Take the Windows or Ubuntu file from the <a href="${rel}">latest release</a>. On Ubuntu, run <code>chmod +x</code> on it.`, `Prenez le fichier Windows ou Ubuntu de la <a href="${rel}">dernière version</a>. Sous Ubuntu, lancez <code>chmod +x</code> dessus.`)}</p>`],
      [c.t('Start it and accept LiteParse', 'Lancez-la et acceptez LiteParse'), `<p>${c.t('The app shows the command before it runs it. The installation takes several minutes.', 'L’application montre la commande avant de la lancer. L’installation prend plusieurs minutes.')}</p>`],
      [c.t('Install the model', 'Installez le modèle'), `<p>${c.t('One click, about 90 MB, once.', 'Un clic, environ 90 Mo, une seule fois.')}</p>`]]))}
${split('plugin', c.t('Use it from Claude Code', 'Utilisez-le dans Claude Code'), c.t('A plugin converts PDFs when you ask Claude. It works without the desktop app and without Rust, with Node.js 18 or later.', 'Un plugin convertit les PDF quand vous le demandez à Claude. Il marche sans l’application et sans Rust, avec Node.js 18 ou plus récent.'), cmds('/plugin marketplace add jeremygachet/rust-ocria-windows-linux', '/plugin install ocria-nano@jeremygachet', '/reload-plugins') + `<p class="lead">${c.t('The PDF is converted on your computer, but the text that Claude reads from the result is sent to Claude.', 'Le PDF est converti sur votre ordinateur, mais le texte que Claude lit dans le résultat est envoyé à Claude.')}</p>`)}
${split('', c.t('Facts', 'L’essentiel'), '', facts([
      [c.t('System', 'Système'), c.t('Windows 10 or 11, or Ubuntu 22.04 and later, on x86_64', 'Windows 10 ou 11, ou Ubuntu 22.04 et plus récent, en x86_64')],
      [c.t('Output', 'Formats de sortie'), c.t('Markdown, text or JSON', 'Markdown, texte ou JSON')],
      [c.t('Languages', 'Langues'), c.t('English and French', 'Anglais et français')],
      [c.t('Engine and model', 'Moteur et modèle'), c.t('LiteParse and OCRia-nano, both published by LlamaIndex. This app is a separate project that calls them.', 'LiteParse et OCRia-nano, tous deux publiés par LlamaIndex. Cette application est un projet distinct qui les utilise.')],
      [c.t('License', 'Licence'), c.t('MIT or Apache-2.0 for the app', 'MIT ou Apache-2.0 pour l’application')]]))}`,
  });

  // --- Central Observability Connector --------------------------------------------
  const ob = `${GH}/central-observability-connector`, obZip = `${ob}/releases/latest/download/central-observability-connector.zip`, obRead = (c) => (c.l === 'fr' ? `${ob}/blob/main/README.fr.md` : `${ob}#readme`);
  const obNav = (here) => ({ t, url }) => [[t('Features', 'Fonctions'), url('observability', 'features')], [t('Privacy', 'Vie privée'), url('observability', 'privacy')], [t('Install', 'Installer'), url('observability', 'install')], ['Guide', url('observability-guide'), here === 'guide'], [t('Tools', 'Outils'), url('observability-tools'), here === 'tools'], ['GitHub', ob]];
  const obDesc = { en: 'A WordPress plugin that measures each request without personal data. A script on your own machine pulls the results into the monitoring tool you already use.', fr: 'Une extension WordPress qui mesure chaque requête sans donnée personnelle. Un script sur votre machine relève les résultats pour votre outil de supervision.' };
  add({
    key: 'observability', paint: 'observability', name: 'Central Observability Connector', slug: { en: 'central-observability-connector/', fr: 'central-observability-connector/' },
    title: { en: 'Central Observability Connector: monitoring for WordPress', fr: 'Central Observability Connector : superviser un site WordPress' }, desc: obDesc,
    data: app('Central Observability Connector', obDesc, 'WordPress 6.5', 'https://www.gnu.org/licenses/gpl-2.0.html'),
    nav: obNav(),
    hero: (c) => hero(c.t('Monitor a WordPress site without an agent on its server', 'Supervisez un site WordPress sans agent sur son serveur'), c.t('On shared hosting, you cannot install a monitoring agent. This plugin measures the site from the inside, and a script on your machine collects the results for the tool you already use.', 'En hébergement mutualisé, impossible d’installer un agent de supervision. Cette extension mesure le site de l’intérieur, et un script sur votre machine relève les résultats pour l’outil que vous utilisez déjà.'),
      `<a class="btn" href="${obZip}">${c.t('Download the plugin', 'Télécharger l’extension')}</a><a href="#install">${c.t('See how to install it', 'Voir comment l’installer')}</a>`,
      `<div class="swap"><div class="ask"><h3>${c.t('A visitor opens', 'Un visiteur ouvre')}</h3><pre>/book/moby-dick/?email=ishmael@example.com</pre></div><div><h3>${c.t('The plugin records (shortened example)', 'L’extension enregistre (exemple abrégé)')}</h3><pre>{
  "event_name": "request",
  "method": "GET",
  "route": "page:book",
  "status": 200,
  "duration_ms": 184.2,
  "db_queries": 31,
  "memory_peak_mb": 12
}</pre></div></div>`),
    after: (c) => c.strip('gather'),
    main: (c) => `<section id="features"><h2>${c.t('What you see from your monitoring tool', 'Ce que vous voyez depuis votre outil de supervision')}</h2>${three([
      [c.t('Slow pages', 'Les pages lentes'), c.t('The duration, database queries and memory of each request, by kind of page, and the outside services that slow it down.', 'La durée, les requêtes SQL et la mémoire de chaque requête, par type de page, et les services externes qui la ralentissent.')],
      [c.t('Failures', 'Les pannes'), c.t('PHP fatal errors, with the file and the line, scheduled tasks that fail and e-mails that were not sent.', 'Les erreurs fatales de PHP, avec le fichier et la ligne, les tâches planifiées en échec et les e-mails non envoyés.')],
      [c.t('Attacks and changes', 'Les attaques et les changements'), c.t('Known attacks, failed logins, new administrators, plugins and themes that were installed or changed, and pending updates.', 'Les attaques connues, les connexions ratées, les nouveaux administrateurs, les extensions et thèmes installés ou modifiés, et les mises à jour en attente.')]])}
<div class="note"><h3>${c.t('It observes, it does not protect', 'Elle observe, elle ne protège pas')}</h3><p>${c.t('Nothing is blocked, and a recognised attack is a hint, not proof. Pages served by a cache do not go through PHP, so they are not counted.', 'Rien n’est bloqué, et une attaque reconnue est un indice, pas une preuve. Les pages servies par un cache ne passent pas par PHP : elles ne sont pas comptées.')}</p></div></section>
<section><h2>${c.t('From the site to your tool', 'Du site à votre outil')}</h2>${three([
      [c.t('The site keeps', 'Le site garde'), c.t('The plugin writes one row per request in a table of the site, and keeps about three days of them.', 'L’extension écrit une ligne par requête dans une table du site, et en garde environ trois jours.')],
      [c.t('Your machine collects', 'Votre machine relève'), c.t('The script pulls the new rows every minute over HTTPS, with a token. The site never connects to you, and you open no port.', 'Le script vient chercher les nouvelles lignes chaque minute en HTTPS, avec un jeton. Le site ne se connecte jamais chez vous, et vous n’ouvrez aucun port.')],
      [c.t('Your tool reads', 'Votre outil lit'), c.t(`The output follows the OpenTelemetry standard, or is simple JSON. See the <a href="${c.url('observability-tools')}">configurations for Logstash, Filebeat, Vector and others</a>.`, `La sortie suit la norme OpenTelemetry, ou reste du JSON simple. Voyez les <a href="${c.url('observability-tools')}">configurations pour Logstash, Filebeat, Vector et d’autres</a>.`)]])}</section>
${split('privacy', c.t('What stays out of the records', 'Ce qui n’est pas enregistré'), c.t('The page address and the browser name are compared in memory with known attacks, then forgotten.', 'L’adresse de la page et le navigateur sont comparés en mémoire à des attaques connues, puis oubliés.'), facts([
      [c.t('Visitors', 'Les visiteurs'), c.t('No IP address, browser, cookies, user name or e-mail', 'Ni adresse IP, ni navigateur, ni cookies, ni nom d’utilisateur, ni e-mail')],
      [c.t('Their visits', 'Leurs visites'), c.t('No page address, search terms, referrer or submitted content', 'Ni adresse de page, ni mots cherchés, ni page d’origine, ni contenu envoyé')],
      [c.t('Errors', 'Les erreurs'), c.t('No text of error messages, unless you turn that option on. The text is masked, without guarantee: a name could get through', 'Aucun texte de message d’erreur, sauf si vous activez cette option. Le texte est masqué, sans garantie : un nom pourrait passer')],
      [c.t('What can appear', 'Ce qui peut apparaître'), c.t(`Technical names chosen by you or your developers: content types, theme and plugin folders, scheduled tasks, servers called. With some plugins, the full path of a REST route too. <a href="${c.url('observability-guide', 'what-stays-out')}">See the details</a>`, `Des noms techniques choisis par vous ou vos développeurs : types de contenu, dossiers du thème et des extensions, tâches planifiées, serveurs appelés. Avec certaines extensions, le chemin complet d’une route REST aussi. <a href="${c.url('observability-guide', 'ce-qui-reste-exclu')}">Voir le détail</a>`)],
      [c.t('Malicious addresses', 'Adresses malveillantes'), c.t('Off by default. If you turn it on, your server downloads the IPsum list from GitHub once a day, and only the word “malicious” or “suspicious” is kept.', 'Désactivé par défaut. Si vous l’activez, votre serveur télécharge la liste IPsum depuis GitHub une fois par jour, et seul le mot « malicious » ou « suspicious » est gardé.')]]))}
${split('install', c.t('Install it from the WordPress admin', 'Installez-la depuis l’administration de WordPress'), c.t('No command line and no FTP: an administrator account is enough. To update, do the same with the new zip, after updating the collector if you use it.', 'Ni ligne de commande, ni FTP : un compte administrateur suffit. Pour mettre à jour, faites de même avec le nouveau zip, après avoir mis à jour le collecteur si vous l’utilisez.'), steps([
      [c.t('Download the plugin', 'Téléchargez l’extension'), `<p>${c.t(`Get <a href="${obZip}">central-observability-connector.zip</a> and do not unzip it.`, `Récupérez <a href="${obZip}">central-observability-connector.zip</a>, sans le décompresser.`)}</p>`],
      [c.t('Add it to WordPress', 'Ajoutez-la à WordPress'), `<p>${c.t('In the admin, open Plugins, choose Add, then Upload Plugin. Pick the zip, select Install Now, then activate the plugin.', 'Dans l’administration, ouvrez Extensions, choisissez Ajouter, puis Téléverser une extension. Sélectionnez le zip, cliquez sur Installer maintenant, puis activez l’extension.')}</p>`],
      [c.t('See what it records', 'Voyez ce qu’elle enregistre'), `<p>${c.t('Open Settings, then Observability. The plugin already records, and this page shows how many events are stored.', 'Ouvrez Réglages, puis Observabilité. L’extension enregistre déjà, et cette page montre le nombre d’événements gardés.')}</p>`]]))}
${split('connect', c.t('Connect your monitoring', 'Reliez votre supervision'), c.t('This part happens on your monitoring machine, not on the site.', 'Cette partie se passe sur votre machine de supervision, pas sur le site.'), steps([
      [c.t('Create the token', 'Créez le jeton'), cmds(`git clone ${ob}.git`, 'cd central-observability-connector', 'python3 collector/collector.py --new-token example.token') + `<p>${c.t('The token stays on this machine. The last command prints its fingerprint.', 'Le jeton reste sur cette machine. La dernière commande affiche son empreinte.')}</p>`],
      [c.t('Paste the fingerprint into WordPress', 'Collez l’empreinte dans WordPress'), `<p>${c.t('Open Settings, then Observability. Paste the fingerprint and save.', 'Ouvrez Réglages, puis Observabilité. Collez l’empreinte et enregistrez.')}</p>`],
      [c.t('Start the collector', 'Lancez le collecteur'), cmds('python3 collector/collector.py --url https://example.com --site example.com --token example.token --state example.state --output example.jsonl') + `<p>${c.t(`Replace example.com with your site, then let your <a href="${c.url('observability-tools')}">monitoring tool</a> read example.jsonl.`, `Remplacez example.com par votre site, puis faites lire example.jsonl par votre <a href="${c.url('observability-tools')}">outil de supervision</a>.`)}</p>`]]))}
${split('', c.t('Facts', 'L’essentiel'), '', facts([
      ['WordPress', c.t('6.5 or later, with 64-bit PHP 8.1 or later, MySQL or MariaDB, and HTTPS. Multisite is not supported', '6.5 ou plus récent, avec PHP 8.1 ou plus récent en 64 bits, MySQL ou MariaDB, et HTTPS. Le multisite n’est pas pris en charge')],
      [c.t('Collector', 'Collecteur'), c.t('Python 3.12 or later on Linux or macOS, and nothing else', 'Python 3.12 ou plus récent sous Linux ou macOS, et rien d’autre')],
      [c.t('Cost', 'Coût'), c.t('1 to 3 ms per page in most of our tests, 4.5 ms on a busy machine', 'De 1 à 3 ms par page dans la plupart de nos tests, 4,5 ms sur une machine chargée')],
      [c.t('Status', 'État'), c.t('Version 0.2.0. The plugin is not in the WordPress.org directory, so WordPress does not find it by search', 'Version 0.2.0. L’extension n’est pas dans l’annuaire WordPress.org : la recherche de WordPress ne la trouve pas')],
      [c.t('Languages', 'Langues'), c.t('English and French', 'Anglais et français')],
      [c.t('License', 'Licence'), `<a href="${ob}/blob/main/LICENSE">GPL-2.0-or-later</a>`]])
      + `<p class="lead">${c.t(`The <a href="${c.url('observability-guide')}">guide</a> covers the options, the data and the access. The <a href="${obRead(c)}">README</a> lists all the known limits. Elasticsearch is a trademark of Elasticsearch B.V. This project is not affiliated with or endorsed by Elastic.`, `Le <a href="${c.url('observability-guide')}">guide</a> détaille les options, les données et les accès. Le <a href="${obRead(c)}">README</a> décrit les limites connues. Elasticsearch est une marque d’Elasticsearch B.V. Ce projet n’est ni affilié à Elastic, ni approuvé par cette société.`)}</p>`)}`,
  });

  const obGuide = (c, list) => `<nav class="contents" aria-label="${c.t('On this page', 'Sur cette page')}"><ul>${list.map((s) => `<li><a href="#${slug(s.title)}">${esc(s.title)}</a></li>`).join('')}</ul></nav>\n${guideSections(c, list)}`;
  add({
    key: 'observability-guide', paint: 'observability', name: 'Central Observability Connector', parent: 'observability', slug: { en: 'central-observability-connector/guide/', fr: 'central-observability-connector/guide/' },
    title: { en: 'Central Observability Connector guide: install, connect, update', fr: 'Guide de Central Observability Connector : installer, relier, suivre' },
    desc: { en: 'Install the WordPress plugin, connect your monitoring tool, and see which data is recorded, what stays out, who has access and what to do if a reading fails.', fr: 'Installer l’extension WordPress, relier votre outil de supervision, savoir ce qui est enregistré ou exclu, qui y a accès et que faire si une lecture échoue.' },
    nav: obNav('guide'),
    hero: (c) => hero(c.t('How to use Central Observability Connector', 'Comment utiliser Central Observability Connector'), c.t('Installation, connection, recorded data, access, options and troubleshooting, for version 0.2.0.', 'L’installation, la connexion, les données enregistrées, les accès, les options et le dépannage, pour la version 0.2.0.'), ''),
    main: (c) => obGuide(c, OBSERVABILITY.guide[c.l]),
  });
  add({
    key: 'observability-tools', paint: 'observability', name: 'Central Observability Connector', parent: 'observability', slug: { en: 'central-observability-connector/tools/', fr: 'central-observability-connector/outils/' },
    title: { en: 'WordPress events in Logstash, OpenTelemetry and other tools', fr: 'Les événements WordPress dans Logstash, OpenTelemetry et d’autres outils' },
    desc: { en: 'Configurations to read the events of Central Observability Connector with the OpenTelemetry Collector, Filebeat, Logstash, Vector, Fluent Bit, Grafana Alloy or curl.', fr: 'Des configurations pour lire les événements de Central Observability Connector avec OpenTelemetry, Filebeat, Logstash, Vector, Fluent Bit, Grafana Alloy ou curl.' },
    nav: obNav('tools'),
    hero: (c) => hero(c.t('Logstash, OpenTelemetry and other tools', 'Logstash, OpenTelemetry et autres outils'), c.t('A configuration to copy for each tool, and what to know before you choose.', 'Une configuration à copier pour chaque outil, et ce qu’il faut savoir avant de choisir.'), ''),
    main: (c) => obGuide(c, OBSERVABILITY.tools[c.l]),
  });

  // --- Krakathon scoreboard -------------------------------------------------------
  const sb = `${GH}/scoreboard`;
  const sbDesc = { en: 'The live scoreboard of the Krakathon coding contest in Mauritius: teams sail as boats, staff validate exercises, scores go out by email and JSON. Ruby on Rails, 2018.', fr: 'Le tableau de scores du Krakathon, un concours de code à l’île Maurice : les équipes sont des bateaux, les scores partent par e-mail et en JSON. Ruby on Rails, 2018.' };
  add({
    key: 'scoreboard', paint: 'scoreboard', name: 'Krakathon scoreboard', slug: { en: 'krakathon-scoreboard/', fr: 'krakathon-scoreboard/' },
    title: { en: 'Krakathon scoreboard: live scores for a coding contest', fr: 'Krakathon scoreboard : les scores en direct d’un concours de code' }, desc: sbDesc,
    nav: (c) => [[c.t('Features', 'Fonctions'), '#features'], ['API', '#api'], [c.t('Run it', 'Lancer'), '#run'], ['GitHub', sb]],
    hero: (c) => hero(c.t('A coding contest scored as a boat race', 'Un concours de code joué comme une course de bateaux'), c.t('The scoreboard of the Krakathon, a coding contest in Mauritius. Every team is a boat on the map, next to its name and score.', 'Le tableau de scores du Krakathon, un concours de code à l’île Maurice. Chaque équipe est un bateau sur la carte, avec son nom et son score.'),
      `<a class="btn" href="${sb}">${c.t('Read the code', 'Lire le code')}</a><a href="#run">${c.t('Run it yourself', 'Le lancer chez vous')}</a>`,
      `<div class="swap"><div class="ask"><h3>${c.t('You send', 'Requête')}</h3><pre>GET /api/v1/score</pre></div><div><h3>${c.t('You get (shortened)', 'Résultat (extrait)')}</h3><pre>{
  "score": [{
    "team": { "name": "team 42", "total_score": 1600 },
    "exo": { "name": "Create a Krakhenboard", "points": 1500 }
  }],
  "published": true
}</pre></div></div>`),
    after: (c) => c.strip('race'),
    main: (c) => `<section id="features"><h2>${c.t('From the exercise to the big screen', 'De l’exercice au grand écran')}</h2>${three([
      [c.t('Staff validate', 'L’organisation valide'), c.t('In the admin area, one validation links a team to an exercise. The same exercise cannot count twice for a team.', 'Dans l’administration, une validation relie une équipe à un exercice. Un même exercice ne compte pas deux fois pour une équipe.')],
      [c.t('The total follows', 'Le total suit'), c.t('The team’s score is recalculated, and a full copy of the results is kept at every step.', 'Le score de l’équipe est recalculé, et une copie complète des résultats est gardée à chaque étape.')],
      [c.t('You choose when to publish', 'Vous choisissez quand publier'), c.t('Publishing a score or a piece of news updates the board and emails the teammates.', 'Publier un score ou une actualité met le tableau à jour et prévient les équipiers par e-mail.')]])}</section>
${split('api', 'API', c.t('Public, read-only, in JSON.', 'Publique, en lecture seule, en JSON.'), facts([
      ['<code>GET /api/v1/score</code>', c.t('The last published score, with its details', 'Le dernier score publié, avec le détail')],
      ['<code>GET /api/v1/scores_history</code>', c.t('The published scores, newest first, up to 200', 'Les scores publiés, du plus récent au plus ancien, 200 au maximum')],
      ['<code>GET /api/v1/teams</code>', c.t('The teams', 'Les équipes')],
      ['<code>GET /api/v1/news</code>', c.t('The published news', 'Les actualités publiées')]]))}
${split('run', c.t('Run it', 'Lancez-le'), c.t('You need Ruby 2.4.1 and PostgreSQL. Set your database in config/database.yml before step 3.', 'Il faut Ruby 2.4.1 et PostgreSQL. Configurez votre base dans config/database.yml avant l’étape 3.'), steps([
      [c.t('Get the project', 'Récupérez le projet'), cmds(`git clone ${sb}.git`, 'cd scoreboard')],
      [c.t('Install the packages', 'Installez les paquets'), cmds('bundle')],
      [c.t('Prepare the database', 'Préparez la base'), cmds('rails db:migrate', 'rails db:seed')],
      [c.t('Start the server', 'Lancez le serveur'), cmds('rails s') + `<p>${c.t('Then open localhost:3000/admin.', 'Ouvrez ensuite localhost:3000/admin.')}</p>`]])
      + `<div class="note"><h3>${c.t('An archive from 2018', 'Une archive de 2018')}</h3><p>${c.t('Ruby 2.4 and Rails 5.2 no longer get security updates, and the first admin account has a password written in the code. Keep it on your own machine.', 'Ruby 2.4 et Rails 5.2 ne reçoivent plus de correctifs de sécurité, et le premier compte administrateur a un mot de passe écrit dans le code. Conservez-le sur votre machine.')}</p></div><p>${c.t(`Open source, under the <a href="${sb}/blob/master/LICENSE">Apache 2.0 license</a>.`, `Libre, sous <a href="${sb}/blob/master/LICENSE">licence Apache 2.0</a>.`)}</p>`)}`,
  });

  // --- Brand ------------------------------------------------------------------------
  const file = (c, f, text) => `<a href="${c.asset(`brand/${f}`)}" download>${text}</a>`;
  const version = (c, f, ground, name, use, png) => `<figure class="ver"><div class="ground ${ground}"><img src="${c.asset(`brand/${f}.svg`)}" alt="${esc(name)}"></div><figcaption><span><strong>${name}</strong> ${use}</span><span class="get">${file(c, `${f}.svg`, 'SVG')}${png ? file(c, `${png}.png`, 'PNG') : ''}</span></figcaption></figure>`;
  add({
    key: 'brand', paint: 'brand', brand: true, name: 'jaycreation', slug: { en: 'brand/', fr: 'marque/' },
    title: { en: 'jaycreation brand: logo, colours and type', fr: 'Identité de marque jaycreation : logo, couleurs et typographie' },
    desc: { en: 'The jaycreation logo, a jay’s feather in the shape of a J, with its versions, colours, typefaces, rules of use and files to download in SVG and PNG.', fr: 'Le logo jaycreation, une plume de geai en forme de J, avec ses versions, ses couleurs, ses typographies, ses règles d’usage et les fichiers SVG et PNG.' },
    nav: (c) => [['Logo', '#logo'], [c.t('Colours', 'Couleurs'), '#colours'], [c.t('Type', 'Typographie'), '#type'], [c.t('Files', 'Fichiers'), '#files'], ['GitHub', GH]],
    hero: (c) => `<div class="hero emblem"><div><h1>${c.t('A jay’s feather that writes a J', 'Une plume de geai qui trace un J')}</h1><p>${c.t('Jay is the English name of a bird with blue, black-barred feathers on its wings. A feather is also the first writing tool. Ours writes code.', '« Jay » est le nom anglais du geai, un oiseau aux plumes bleues barrées de noir sur les ailes. Une plume sert aussi à écrire. La nôtre écrit du code.')}</p><div class="acts"><a class="btn" href="${c.asset('brand/jaycreation-logo.zip')}" download>${c.t('Download the logo files', 'Télécharger les fichiers du logo')}</a></div></div><img src="${c.asset('brand/signe-sombre.svg')}" width="918" height="1292" alt="${c.t('The jaycreation feather: a blue side with four black bars, a white side, and a quill curved like a J', 'La plume jaycreation : un côté bleu barré de quatre traits noirs, un côté blanc et une tige courbée comme un J')}"></div>`,
    after: (c) => c.strip('feather'),
    main: (c) => `<section id="logo"><h2>${c.t('One logo, a version for each background', 'Un logo, une version pour chaque fond')}</h2>
<div class="vers">
${version(c, 'logo-baseline-clair', 'white', c.t('Main logo', 'Logo principal'), c.t('on a light background', 'sur fond clair'), 'logo-baseline-clair')}
${version(c, 'logo-baseline-sombre', 'black', c.t('Main logo', 'Logo principal'), c.t('on a dark background', 'sur fond sombre'), 'logo-baseline-sombre')}
${version(c, 'logo-blanc', 'blue', c.t('All white', 'Tout blanc'), c.t('on blue, or on a photo', 'sur le bleu ou sur une photo'))}
${version(c, 'logo-noir', 'white', c.t('One colour', 'Une seule couleur'), c.t('for a stamp, an engraving or a black print', 'pour un tampon, une gravure ou une impression en noir'))}
${version(c, 'logo-vertical-clair', 'white', 'Vertical', c.t('when the space is narrow', 'quand la place est étroite'))}
${version(c, 'avatar-noir', 'fill', 'Avatar', c.t('for GitHub and social accounts', 'pour GitHub et les réseaux'), 'avatar-noir-1024')}
</div></section>
${split('', c.t('Space and size', 'Espace et taille'), '', three([
      [c.t('Room around it', 'De l’air autour'), c.t('Leave at least the height of the letter “a” free on every side.', 'Laissez au moins la hauteur de la lettre « a » libre de chaque côté.')],
      [c.t('With the tagline', 'Avec la baseline'), c.t('At least 240 pixels or 50 mm wide. Below that, use the logo without it.', 'Au moins 240 pixels ou 50 mm de large. En dessous, prenez le logo sans baseline.')],
      [c.t('The feather alone', 'La plume seule'), c.t('At least 20 pixels or 6 mm high, for icons and avatars.', 'Au moins 20 pixels ou 6 mm de haut, pour les icônes et les avatars.')]]))}
<section><h2>${c.t('What to avoid', 'À éviter')}</h2><div class="vers bad">
<figure class="ver"><div class="ground white"><img src="${c.asset('brand/logo-clair.svg')}" alt="" style="transform:scale(1.25,.62)"></div><figcaption>${c.t('Stretching or squashing it', 'L’étirer ou l’écraser')}</figcaption></figure>
<figure class="ver"><div class="ground white"><img src="${c.asset('brand/logo-clair.svg')}" alt="" style="filter:hue-rotate(150deg)"></div><figcaption>${c.t('Changing its colours', 'Changer ses couleurs')}</figcaption></figure>
<figure class="ver"><div class="ground black"><img src="${c.asset('brand/logo-clair.svg')}" alt=""></div><figcaption>${c.t('Using the light version on a dark background', 'Poser la version claire sur un fond sombre')}</figcaption></figure>
</div></section>
<section id="colours"><h2>${c.t('Three colours', 'Trois couleurs')}</h2><div class="inks">
<div class="ink blue"><strong>${c.t('Jay blue', 'Bleu geai')}</strong><span>#2F7DE1<br>rgb(47 125 225)</span></div>
<div class="ink black"><strong>${c.t('Feather black', 'Noir plume')}</strong><span>#0A0A0A<br>rgb(10 10 10)</span></div>
<div class="ink white"><strong>${c.t('White', 'Blanc')}</strong><span>#FFFFFF<br>rgb(255 255 255)</span></div></div>
<p class="lead">${c.t('On blue, write small text in black. White on this blue is only clear enough for large text and for the logo (contrast of 4.1 to 1).', 'Sur le bleu, écrivez les petits textes en noir. Le blanc sur ce bleu n’est assez lisible que pour les grands textes et pour le logo (contraste de 4,1 pour 1).')}</p></section>
<section><h2>${c.t('One colour and one strip for each project', 'Une couleur et une frise par projet')}</h2><p class="lead">${c.t('Blue stays with jaycreation. Each project has its own colour, and a strip that shows what it does.', 'Le bleu reste à jaycreation. Chaque projet a sa couleur, et une frise qui montre ce qu’il fait.')}</p><div class="projects">${[['bilby', 'Bilby', '#D31B57', 'books'], ['deskscribe', 'DeskScribe', '#8445A6', 'talk'], ['toolset', 'Toolset', '#FFC91F', 'tape'], ['consent', 'JS cookie consent auto-managed', '#7A4420', 'cookies'], ['kernelpulse', 'KernelPulse', '#2DD4BF', 'beat'], ['ocria', 'OCRia-nano Desktop', '#3E2F8F', 'scan'], ['observability', 'Central Observability Connector', '#1E6B3C', 'gather'], ['scoreboard', 'Krakathon scoreboard', '#FF9478', 'race']].map(([k, n, hex, s]) => `<a class="band paint" data-p="${k}" href="${c.url(k)}"><div class="in"><h3>${n}</h3><span>${hex}</span></div>${c.strip(s)}</a>`).join('')}</div></section>
${split('type', c.t('Two typefaces', 'Deux typographies'), c.t('Both are free, under the Open Font License.', 'Les deux sont libres, sous licence Open Font License.'), `<div class="faces"><div><img src="${c.asset('brand/logo-clair.svg')}" class="only-light" alt=""><img src="${c.asset('brand/logo-sombre.svg')}" class="only-dark" alt=""><h3>Inter</h3><p>${c.t('The name and the tagline in the logo. They are already drawn as shapes, so there is nothing to install.', 'Le nom et la baseline du logo. Ils sont déjà dessinés en formes : rien à installer.')}</p></div><div><div class="aa">Archivo</div><h3>Archivo</h3><p>${c.t('Titles and text on the websites. Wide and heavy for titles, regular for text.', 'Les titres et les textes des sites. Large et grasse pour les titres, normale pour les textes.')}</p></div></div>`)}
${split('', c.t('The words', 'Les mots'), '', facts([
      [c.t('Name', 'Nom'), c.t('jaycreation, in one word and lower case, even at the start of a sentence', 'jaycreation, en un mot et en minuscules, même en début de phrase')],
      ['Baseline', c.t('Next-generation code for AI, by AI', '<span lang="en">Next-generation code for AI, by AI</span>. Elle reste en anglais dans le logo. Dans un texte français : « Du code nouvelle génération pour l’IA, par l’IA ».')],
      [c.t('Short description', 'Description courte'), c.t('Next-generation code for AI, by AI. Backed by more than 20 years of software development.', 'Du code nouvelle génération pour l’IA, par l’IA. Avec plus de 20 ans de développement logiciel derrière.')]]))}
${split('files', c.t('Files', 'Fichiers'), c.t('SVG stays sharp at any size. PNG is for places that refuse SVG, such as a GitHub avatar.', 'Le SVG reste net à toutes les tailles. Le PNG sert là où le SVG est refusé, comme pour un avatar GitHub.'), facts([
      [c.t('Everything', 'Tout'), file(c, 'jaycreation-logo.zip', c.t('All versions, in one ZIP file', 'Toutes les versions, dans un fichier ZIP'))],
      ['Avatar', [['noir', c.t('black', 'noir')], ['bleu', c.t('blue', 'bleu')], ['blanc', c.t('white', 'blanc')]].map(([f, n]) => file(c, `avatar-${f}-1024.png`, `PNG 1024 × 1024, ${n}`)).join('<br>')],
      [c.t('Sharing picture', 'Image de partage'), file(c, `image-partage-1280x640.png`, `PNG 1280 × 640`)],
      [c.t('Website icon', 'Icône de site'), `${file(c, 'favicon.svg', 'SVG')}<br>${file(c, 'favicon-180.png', 'PNG 180 × 180')}<br>${file(c, 'favicon-32.png', 'PNG 32 × 32')}`],
      [c.t('Feather alone', 'Plume seule'), [['clair', c.t('for a light background', 'pour fond clair')], ['sombre', c.t('for a dark background', 'pour fond sombre')], ['blanc', c.t('all white', 'toute blanche')], ['noir', c.t('all black', 'toute noire')]].map(([f, n]) => file(c, `signe-${f}.svg`, `SVG, ${n}`)).join('<br>')]]))}`,
  });
  return pages;
}
