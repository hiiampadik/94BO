// Jednorázový import stávajícího obsahu (src/content + src/data) do Sanity.
// Vytvoří NDJSON s odkazy na obrázky; nahraje ho `sanity dataset import`:
//
//   node scripts/sanity/push.mjs            → $TMPDIR/94bo-sanity/data.ndjson
//   cd studio && npx sanity dataset import "$TMPDIR/94bo-sanity/data.ndjson" production --replace
//
// POZOR: --replace přepíše dokumenty se stejným _id. Po začátku práce v CMS už nespouštět.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  COLLECTIONS, CONTENT, archiveFile, assetFilename, key, mdToPortable, readJson, readMd,
} from './shared.mjs';

const OUT = process.argv[2] || path.join(process.env.TMPDIR || os.tmpdir(), '94bo-sanity');
const ASSETS = path.join(OUT, 'assets');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(ASSETS, { recursive: true });

const missing = [];

/** Obrázek z archivu → pole typu foto (nebo jiného typu obrázku). */
function foto(id, extra = {}, type = 'foto') {
  if (!id) return undefined;
  const file = archiveFile(id);
  if (!file) { missing.push(id); return undefined; }
  const staged = path.join(ASSETS, assetFilename(id, path.extname(file).slice(1)));
  if (!fs.existsSync(staged)) fs.copyFileSync(file, staged);
  const out = { _type: type, _sanityAsset: `image@file://${staged}` };
  for (const [k, v] of Object.entries(extra)) if (v !== undefined && v !== null && v !== '') out[k] = v;
  return out;
}
const fotoItem = (img) => ({ _key: key(), ...foto(img.id, { caption: img.caption, credit: img.credit }) });
const fotky = (list = []) => list.map(fotoItem).filter((x) => x._sanityAsset);
const strip = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0)));
const geo = (lat, lon) => (lat == null || lon == null ? undefined : { _type: 'geopoint', lat, lng: lon });

const docs = [];

for (const [dir, type] of Object.entries(COLLECTIONS)) {
  for (const f of fs.readdirSync(path.join(CONTENT, dir)).filter((n) => n.endsWith('.md')).sort()) {
    const slug = f.replace(/\.md$/, '');
    const { data, body } = readMd(path.join(CONTENT, dir, f));
    const { images, dolepy, roster, lat, lon, themes, ...rest } = data;
    docs.push(strip({
      _id: `${type}-${slug}`,
      _type: type,
      ...rest,
      slug: { _type: 'slug', current: slug },
      location: geo(lat, lon),
      roster: roster?.map(([name, role]) => ({ _key: key(), _type: 'clen', name, role })),
      themes: themes?.map((t) => strip({ _key: key(), _type: 'tema', ...t })),
      images: images && fotky(images),
      dolepy: dolepy && fotky(dolepy),
      body: body ? mdToPortable(body) : undefined,
    }));
  }
}

const tl = readJson('timeline.json');
docs.push({
  _id: 'casovaOsa', _type: 'casovaOsa', from: tl.from, to: tl.to,
  bans: tl.bans.map((b) => ({ _key: key(), _type: 'zakaz', ...b })),
  events: tl.events.map(({ thumb, ...e }) => strip({ _key: key(), _type: 'udalost', ...e, thumb: foto(thumb) })),
});

docs.push({
  _id: 'vedeni', _type: 'vedeni',
  legs: readJson('vedeni.json').map(({ image, caption, credit, ...l }) =>
    strip({ _key: key(), _type: 'obdobi', ...l, image: foto(image, { caption, credit }) })),
});

docs.push({
  _id: 'mezinarodni', _type: 'mezinarodni',
  akce: readJson('mezinarodni.json').map(({ number, badge, lat, lon, ...a }) =>
    strip({ _key: key(), _type: 'akce', ...a, location: geo(lat, lon), badge: foto(badge) })),
});

const ar = readJson('archiv.json');
const svazky = (list, type) => list.map(({ image, ...s }) => strip({ _key: key(), _type: type, ...s, image: foto(image) }));
docs.push(strip({
  _id: 'archiv', _type: 'archiv', note: ar.note,
  kroniky: svazky(ar.kroniky, 'kronika'),
  alba: svazky(ar.alba, 'album'),
  digitalni: ar.digitalni.map((d) => ({ _key: key(), _type: 'digitalni', ...d })),
  kroniky10: svazky(ar.kroniky10, 'kronika10'),
  pohledy: readJson('pohledy.json').map((p) => ({ _key: key(), _type: 'pohled', front: foto(p.front), back: foto(p.back), lines: p.lines })),
  dolepy: readJson('dolepy.json').map(({ id, caption }) => ({ _key: key(), ...foto(id, { caption }) })),
}));

docs.push({
  _id: 'nalepky', _type: 'nalepky',
  items: readJson('nalepky.json').map(({ id, year }) => ({ _key: key(), ...foto(id, { year }, 'nalepka') })),
});

if (missing.length) {
  console.error('Chybí obrázky:', [...new Set(missing)].join(', '));
  process.exit(1);
}
fs.writeFileSync(path.join(OUT, 'data.ndjson'), docs.map((d) => JSON.stringify(d)).join('\n') + '\n');
console.log(`${docs.length} dokumentů, ${fs.readdirSync(ASSETS).length} obrázků → ${path.join(OUT, 'data.ndjson')}`);
