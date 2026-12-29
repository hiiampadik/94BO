// Kóduje PNG ze stagingu: obrázky s průhledností → WebP s alfou, ostatní → JPG.
// Zapisuje src/assets/archive/<kategorie>/<stem>.(jpg|webp) a src/data/archive.json.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const [manifestPath, outDir] = process.argv.slice(2);
const items = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
const result = [];

async function hasRealAlpha(img) {
  const meta = await img.metadata();
  if (!meta.hasAlpha) return false;
  const { channels } = await img.clone().stats();
  return channels[channels.length - 1].min < 250;
}

const queue = [...items];
async function worker() {
  for (let it; (it = queue.shift()); ) {
    const img = sharp(it.staged, { limitInputPixels: false });
    const alpha = await hasRealAlpha(img);
    const ext = alpha ? 'webp' : 'jpg';
    const rel = `${it.category}/${it.stem}.${ext}`;
    const dst = path.join(outDir, rel);
    await fs.mkdir(path.dirname(dst), { recursive: true });
    const pipe = img.rotate().toColorspace('srgb');
    const out = alpha
      ? await pipe.webp({ quality: 82, alphaQuality: 90 }).toFile(dst)
      : await pipe.flatten({ background: '#ffffff' }).jpeg({ quality: 80, mozjpeg: true }).toFile(dst);
    result.push({ id: `${it.category}/${it.stem}`, file: rel, category: it.category, source: it.source, width: out.width, height: out.height, alpha });
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
result.sort((a, b) => a.id.localeCompare(b.id, 'cs'));
const dataFile = path.resolve(outDir, '../../data/archive.json');
await fs.mkdir(path.dirname(dataFile), { recursive: true });
await fs.writeFile(dataFile, JSON.stringify(result, null, 1));
console.log(`zakódováno ${result.length} → ${dataFile}`);
