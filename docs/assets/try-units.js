// The units that the tools accept, with the names that the menus of the Try it module show.

const fr = document.documentElement.lang === 'fr';
const L = (en, other) => (fr ? other : en);

const METRIC = L('Metric', 'Métrique');
const US_UK = L('US and British', 'États-Unis et Royaume-Uni');
const OTHER = L('Other', 'Autres');

/** For each type of measure: its title, the two units chosen at first, and its units in groups, from small to large. */
export const UNITS = {
  length: { title: L('Length', 'Longueur'), pair: ['mi', 'km'], groups: [
    [METRIC, { nm: L('nanometre (nm)', 'nanomètre (nm)'), um: L('micrometre (µm)', 'micromètre (µm)'), mm: L('millimetre (mm)', 'millimètre (mm)'), cm: L('centimetre (cm)', 'centimètre (cm)'), m: L('metre (m)', 'mètre (m)'), km: L('kilometre (km)', 'kilomètre (km)') }],
    [US_UK, { in: L('inch (in)', 'pouce (in)'), ft: L('foot (ft)', 'pied (ft)'), yd: 'yard (yd)', mi: 'mile (mi)' }],
    [OTHER, { nmi: L('nautical mile (nmi)', 'mille marin (nmi)'), ly: L('light-year (ly)', 'année-lumière (al)') }]
  ] },
  weight: { title: L('Weight', 'Poids'), pair: ['kg', 'lb'], groups: [
    [METRIC, { mcg: L('microgram (µg)', 'microgramme (µg)'), mg: L('milligram (mg)', 'milligramme (mg)'), g: L('gram (g)', 'gramme (g)'), kg: L('kilogram (kg)', 'kilogramme (kg)'), t: 'tonne (t)' }],
    [US_UK, { oz: L('ounce (oz)', 'once (oz)'), lb: L('pound (lb)', 'livre (lb)'), st: 'stone (st)', ton_us: L('US short ton', 'tonne courte américaine'), ton_uk: L('UK long ton', 'tonne longue britannique') }],
    [OTHER, { ct: 'carat (ct)' }]
  ] },
  volume: { title: 'Volume', pair: ['l', 'gal_us'], groups: [
    [METRIC, { ml: 'millilitre (ml)', cl: 'centilitre (cl)', l: 'litre (l)', m3: L('cubic metre (m³)', 'mètre cube (m³)') }],
    [US_UK, { tsp_us: L('US teaspoon', 'cuillère à café américaine'), tbsp_us: L('US tablespoon', 'cuillère à soupe américaine'), in3: L('cubic inch (in³)', 'pouce cube (in³)'), fl_oz_us: L('US fluid ounce (fl oz)', 'once liquide américaine (fl oz)'), cup_us: L('US cup', 'tasse américaine (cup)'), pt_us: L('US pint', 'pinte américaine'), qt_us: L('US quart', 'quart américain'), gal_us: L('US gallon', 'gallon américain'), gal_imp: L('imperial gallon', 'gallon britannique'), ft3: L('cubic foot (ft³)', 'pied cube (ft³)') }]
  ] },
  area: { title: L('Area', 'Surface'), pair: ['m2', 'ft2'], groups: [
    [METRIC, { mm2: L('square millimetre (mm²)', 'millimètre carré (mm²)'), cm2: L('square centimetre (cm²)', 'centimètre carré (cm²)'), m2: L('square metre (m²)', 'mètre carré (m²)'), ha: 'hectare (ha)', km2: L('square kilometre (km²)', 'kilomètre carré (km²)') }],
    [US_UK, { in2: L('square inch (in²)', 'pouce carré (in²)'), ft2: L('square foot (ft²)', 'pied carré (ft²)'), yd2: L('square yard (yd²)', 'yard carré (yd²)'), ac: 'acre (ac)', mi2: L('square mile (mi²)', 'mile carré (mi²)') }]
  ] },
  speed: { title: L('Speed', 'Vitesse'), pair: ['kph', 'mph'], groups: [
    [METRIC, { kph: L('kilometres per hour (km/h)', 'kilomètres par heure (km/h)'), mps: L('metres per second (m/s)', 'mètres par seconde (m/s)') }],
    [US_UK, { fps: L('feet per second (ft/s)', 'pieds par seconde (ft/s)'), mph: L('miles per hour (mph)', 'miles par heure (mph)') }],
    [OTHER, { knot: L('knot (kn)', 'nœud (kn)'), mach: 'Mach', c: L('speed of light (c)', 'vitesse de la lumière (c)') }]
  ] },
  temperature: { title: L('Temperature', 'Température'), pair: ['C', 'F'], groups: [
    [L('Common', 'Courantes'), { C: 'Celsius (°C)', F: 'Fahrenheit (°F)', K: 'kelvin (K)' }],
    [OTHER, { R: 'Rankine (°R)', Re: 'Réaumur (°Ré)' }]
  ] },
  bytes: { title: L('File size and data', 'Taille de fichier et données'), pair: ['GB', 'GiB'], groups: [
    [L('Bytes, by 1,000', 'Octets, par 1 000'), { B: L('byte (B)', 'octet (o)'), KB: L('kilobyte (KB)', 'kilooctet (ko)'), MB: L('megabyte (MB)', 'mégaoctet (Mo)'), GB: L('gigabyte (GB)', 'gigaoctet (Go)'), TB: L('terabyte (TB)', 'téraoctet (To)'), PB: L('petabyte (PB)', 'pétaoctet (Po)') }],
    [L('Bytes, by 1,024', 'Octets, par 1 024'), { KiB: L('kibibyte (KiB)', 'kibioctet (Kio)'), MiB: L('mebibyte (MiB)', 'mébioctet (Mio)'), GiB: L('gibibyte (GiB)', 'gibioctet (Gio)'), TiB: L('tebibyte (TiB)', 'tébioctet (Tio)'), PiB: L('pebibyte (PiB)', 'pébioctet (Pio)') }],
    [L('Bits, by 1,000', 'Bits, par 1 000'), { bit: 'bit', Kbit: 'kilobit (kbit)', Mbit: L('megabit (Mbit)', 'mégabit (Mbit)'), Gbit: 'gigabit (Gbit)' }],
    [L('Bits, by 1,024', 'Bits, par 1 024'), { Kibit: 'kibibit (Kibit)', Mibit: L('mebibit (Mibit)', 'mébibit (Mibit)'), Gibit: 'gibibit (Gibit)' }]
  ] }
};

export const unitName = (category, id) => UNITS[category].groups.map(([, units]) => units[id]).find(Boolean) ?? id;

/** The units of compare_unit_prices, with the same names. */
export const PRICE_UNITS = [
  [L('By the piece', 'À la pièce'), { pcs: L('piece', 'pièce'), dozen: L('dozen', 'douzaine') }],
  ...Object.entries({ weight: ['mg', 'g', 'kg', 'oz', 'lb'], volume: ['ml', 'l', 'fl_oz_us', 'gal_us'], length: ['cm', 'm', 'ft'] })
    .map(([category, ids]) => [UNITS[category].title, Object.fromEntries(ids.map((id) => [id, unitName(category, id)]))])
];
