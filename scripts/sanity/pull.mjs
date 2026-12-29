// Stáhne obsah ze Sanity do src/content a src/data (formát, který čte web).
// Spouští se před buildem: `npm run content:pull`.
// Obrázky z původního archivu se berou z repa; nově nahrané se stáhnou do src/assets/archive/sanity/.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {
  API_VERSION, ARCHIVE, COLLECTIONS, CONTENT, DATASET, FRONTMATTER_KEYS, PROJECT_ID,
  archiveFile, idFromAssetFilename, portableToMd, readJson, writeJson, writeMd,
} from './shared.mjs';

const TOKEN = process.env.SANITY_READ_TOKEN;

async function query(groq, params = {}) {
  const url = `https://${PROJECT_ID}.api.sanity.io/v${API_VERSION}/data/query/${DATASET}?perspective=published`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(TOKEN ? { authorization: `Bearer ${TOKEN}` } : {}) },
    body: JSON.stringify({ query: groq, params }),
  });
  if (!res.ok) throw new Error(`Sanity ${res.status}: ${await res.text()}`);
  return (await res.json()).result;
}

const [docs, assets] = await Promise.all([
  query('*[_type in $types] | order(_id)', { types: [...Object.values(COLLECTIONS), 'casovaOsa', 'vedeni', 'mezinarodni', 'archiv', 'nalepky'] }),
  query(`*[_type == "sanity.imageAsset"]{_id, originalFilename, url, metadata{hasAlpha, dimensions}}`),
]);

// ---------- obrázky ----------
const archive = readJson('archive.json');
const known = new Set(archive.map((a) => a.id));
const assetById = new Map(assets.map((a) => [a._id, a]));
const assetToId = new Map();
let downloaded = 0;

async function resolveImage(img) {
  const ref = img?.asset?._ref;
  if (!ref) return undefined;
  if (assetToId.has(ref)) return assetToId.get(ref);
  const asset = assetById.get(ref);
  if (!asset) throw new Error(`Chybí asset ${ref}`);
  let id = idFromAssetFilename(asset.originalFilename);
  if (!id || !archiveFile(id)) {
    id = `sanity/${ref.replace(/^image-/, '').replace(/-\w+$/, '').slice(0, 16)}`;
    if (!archiveFile(id)) {
      const alpha = Boolean(asset.metadata?.hasAlpha);
      const ext = alpha ? 'webp' : 'jpg';
      const res = await fetch(`${asset.url}?w=2000&fit=max&fm=${ext}&q=${alpha ? 82 : 80}`);
      if (!res.ok) throw new Error(`Stažení ${asset.url}: ${res.status}`);
      const file = path.join(ARCHIVE, `${id}.${ext}`);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
      const meta = await sharp(file).metadata();
      downloaded++;
      if (!known.has(id)) {
        archive.push({ id, file: path.relative(ARCHIVE, file), category: 'sanity', source: asset.url, width: meta.width, height: meta.height, alpha });
        known.add(id);
      }
    }
  }
  assetToId.set(ref, id);
  return id;
}

const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== ''));

async function image(img) {
  const id = await resolveImage(img);
  return id ? clean({ id, caption: img.caption, credit: img.credit }) : undefined;
}
const images = async (list) => (await Promise.all((list ?? []).map(image))).filter(Boolean);

// ---------- kolekce ----------
const ordered = (obj, keys) => Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));

for (const [dir, type] of Object.entries(COLLECTIONS)) {
  const target = path.join(CONTENT, dir);
  fs.mkdirSync(target, { recursive: true });
  const keep = new Set();
  for (const d of docs.filter((x) => x._type === type)) {
    const slug = d.slug?.current;
    if (!slug) { console.warn(`Přeskakuji ${d._id}: chybí slug`); continue; }
    const data = {
      ...d,
      lat: d.location?.lat,
      lon: d.location?.lng,
      roster: d.roster?.map((r) => [r.name ?? '', r.role ?? '']),
      themes: d.themes?.map((t) => ({ year: t.year, theme: t.theme ?? null })),
      images: await images(d.images),
      dolepy: await images(d.dolepy),
    };
    if (type === 'tabor') {
      data.number ??= null;
      data.yearTo ??= null;
      data.themes ??= [];
    }
    if (type === 'tradice' || type === 'kapitola') data.dolepy ??= [];
    writeMd(path.join(target, `${slug}.md`), ordered(data, FRONTMATTER_KEYS[dir]), portableToMd(d.body));
    keep.add(`${slug}.md`);
  }
  for (const f of fs.readdirSync(target)) if (f.endsWith('.md') && !keep.has(f)) fs.rmSync(path.join(target, f));
}

// ---------- jednorázové dokumenty ----------
const single = (id) => docs.find((d) => d._id === id);

const tl = single('casovaOsa');
if (tl) {
  writeJson('timeline.json', {
    from: tl.from, to: tl.to,
    bans: (tl.bans ?? []).map(({ from, to, label, note }) => clean({ from, to, label, note })),
    events: await Promise.all((tl.events ?? []).map(async (e) =>
      clean({ year: e.year, text: e.text, kind: e.kind, link: e.link, page: e.page, thumb: await resolveImage(e.thumb) }))),
  });
}

const ved = single('vedeni');
if (ved) {
  writeJson('vedeni.json', await Promise.all((ved.legs ?? []).map(async (l) => {
    const img = await image(l.image);
    const leg = clean({ from: l.from, to: l.to, date: l.date, leaders: l.leaders ?? [], deputies: l.deputies ?? [], image: img?.id, caption: img?.caption, credit: img?.credit });
    return { ...leg, to: l.to ?? null };
  })));
}

const mez = single('mezinarodni');
if (mez) {
  writeJson('mezinarodni.json', await Promise.all((mez.akce ?? []).map(async (a, i) => clean({
    number: i + 1, year: a.year, event: a.event, country: a.country, place: a.place,
    participants: a.participants ?? [], badge: await resolveImage(a.badge), lat: a.location?.lat, lon: a.location?.lng,
  }))));
}

const ar = single('archiv');
if (ar) {
  const svazky = (list) => Promise.all((list ?? []).map(async (s) =>
    clean({ number: s.number, title: s.title, years: s.years, format: s.format, image: await resolveImage(s.image) })));
  writeJson('archiv.json', {
    note: ar.note ?? '',
    kroniky: await svazky(ar.kroniky),
    alba: await svazky(ar.alba),
    digitalni: (ar.digitalni ?? []).map((d) => clean({ title: d.title, years: d.years })),
    kroniky10: await svazky(ar.kroniky10),
  });
  writeJson('pohledy.json', await Promise.all((ar.pohledy ?? []).map(async (p) => ({
    front: await resolveImage(p.front), back: await resolveImage(p.back), lines: p.lines ?? [],
  }))));
  writeJson('dolepy.json', await Promise.all((ar.dolepy ?? []).map(async (d) => ({ id: await resolveImage(d), caption: d.caption ?? '' }))));
}

const nal = single('nalepky');
if (nal) {
  writeJson('nalepky.json', await Promise.all((nal.items ?? []).map(async (n) => ({ id: await resolveImage(n), year: n.year ?? null }))));
}

writeJson('archive.json', archive);
console.log(`Sanity → ${docs.length} dokumentů, ${assetToId.size} obrázků (${downloaded} nově staženo)`);
