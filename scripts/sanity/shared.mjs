// Společné pro import do Sanity (push) a stažení obsahu (pull).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const CONTENT = path.join(ROOT, 'src/content');
export const DATA = path.join(ROOT, 'src/data');
export const ARCHIVE = path.join(ROOT, 'src/assets/archive');

export const PROJECT_ID = process.env.SANITY_PROJECT_ID || '04xnhblt';
export const DATASET = process.env.SANITY_DATASET || 'production';
export const API_VERSION = '2025-02-19';

/** Kolekce Astro ↔ typ dokumentu v Sanity. */
export const COLLECTIONS = {
  historie: 'kapitola',
  tabory: 'tabor',
  tradice: 'tradice',
  stranky: 'stranka',
};

/** Pořadí klíčů ve frontmatteru (aby výstup pullu byl stabilní). */
export const FRONTMATTER_KEYS = {
  historie: ['title', 'order', 'period', 'source', 'date', 'author', 'note', 'ban', 'layout', 'roster', 'images', 'dolepy'],
  tabory: ['number', 'kind', 'title', 'subtitle', 'yearFrom', 'yearTo', 'yearsLabel', 'district', 'dates', 'distance', 'source', 'lat', 'lon', 'gpxName', 'themes', 'images', 'noPhotos'],
  tradice: ['title', 'order', 'author', 'year', 'layout', 'images', 'dolepy'],
  stranky: ['title', 'author', 'year'],
};

export function readMd(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`Chybí frontmatter: ${file}`);
  return { data: JSON.parse(m[1]), body: m[2].trim() };
}

export function writeMd(file, data, body) {
  fs.writeFileSync(file, `---\n${JSON.stringify(data, null, 2)}\n---\n\n${body.trim()}\n`);
}

export const readJson = (name) => JSON.parse(fs.readFileSync(path.join(DATA, name), 'utf8'));
export const writeJson = (name, value) => fs.writeFileSync(path.join(DATA, name), JSON.stringify(value, null, 1) + '\n');

/** Soubor obrázku v archivu podle id (kategorie/název). */
export function archiveFile(id) {
  for (const ext of ['jpg', 'webp']) {
    const f = path.join(ARCHIVE, `${id}.${ext}`);
    if (fs.existsSync(f)) return f;
  }
  return null;
}

/** Název souboru při nahrání do Sanity nese id archivu: „kroniky__kroniky-1-kronika.webp“. */
export const assetFilename = (id, ext) => `${id.replace('/', '__')}.${ext}`;
export function idFromAssetFilename(name) {
  const m = name?.match(/^([a-z0-9-]+)__([a-z0-9-]+)\.(jpg|webp)$/);
  return m ? `${m[1]}/${m[2]}` : null;
}

// ---------- Markdown ↔ Portable Text (jen to, co texty kroniky používají) ----------

let keySeq = 0;
export const key = () => `k${(keySeq++).toString(36).padStart(5, '0')}`;
export const resetKeys = () => { keySeq = 0; };

function spans(text) {
  const out = [];
  const re = /\*\*((?:\\\*|[^*])+)\*\*|\*((?:\\\*|[^*])+)\*/g;
  let last = 0;
  const unescape = (s) => s.replace(/\\([*\\.#>_-])/g, '$1');
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push({ text: unescape(text.slice(last, m.index)), marks: [] });
    out.push({ text: unescape(m[1] ?? m[2]), marks: [m[1] ? 'strong' : 'em'] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: unescape(text.slice(last)), marks: [] });
  return out.map((s) => ({ _type: 'span', _key: key(), ...s }));
}

export function mdToPortable(md) {
  return md
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\n/g, ' ').trim())
    .filter(Boolean)
    .map((p) => {
      let style = 'normal';
      const h = p.match(/^(#{1,6})\s+(.*)$/);
      if (h) { style = 'h3'; p = h[2]; }
      else if (p.startsWith('> ')) { style = 'blockquote'; p = p.slice(2); }
      return { _type: 'block', _key: key(), style, markDefs: [], children: spans(p) };
    });
}

function escapeInline(s) {
  return s.replace(/([\\*])/g, '\\$1');
}

export function portableToMd(blocks = []) {
  return blocks
    .filter((b) => b._type === 'block')
    .map((b) => {
      let t = (b.children ?? [])
        .map((c) => {
          const s = escapeInline(c.text ?? '');
          if (!s.trim()) return s;
          const marks = c.marks ?? [];
          if (marks.includes('strong')) return `**${s}**`;
          if (marks.includes('em')) return `*${s}*`;
          return s;
        })
        .join('');
      if (b.style === 'h3' || b.style === 'h2') return `### ${t}`;
      // odstavec začínající „13. srpna“ nesmí být číslovaný seznam, ani „#“/„>“/„-“ jiný blok
      t = t.replace(/^(\d+)\. /, '$1\\. ').replace(/^([#>]|[-+] )/, '\\$1');
      if (b.style === 'blockquote') return `> ${t}`;
      return t;
    })
    .join('\n\n');
}
