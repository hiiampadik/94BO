import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';

const modules = import.meta.glob<{ default: ImageMetadata }>('../assets/archive/**/*.{jpg,webp}', { eager: true });

const byId = new Map<string, ImageMetadata>();
for (const [path, mod] of Object.entries(modules)) {
  byId.set(path.replace('../assets/archive/', '').replace(/\.(jpg|webp)$/, ''), mod.default);
}

export function image(id: string): ImageMetadata {
  const img = byId.get(id);
  if (!img) throw new Error(`Chybí obrázek v archivu: ${id}`);
  return img;
}

export function imageIds(prefix: string): string[] {
  return [...byId.keys()].filter((id) => id.startsWith(prefix)).sort((a, b) => a.localeCompare(b, 'cs', { numeric: true }));
}

/** Zmenšený obrázek pro React ostrůvky (ty nemůžou použít <Image>). */
export interface ClientImage {
  src: string;
  width: number;
  height: number;
}

export async function clientImage(id: string, width = 640): Promise<ClientImage> {
  const src = image(id);
  const w = Math.min(width, src.width);
  const out = await getImage({ src, width: w, format: 'webp', quality: 78 });
  return { src: out.src, width: w, height: Math.round((src.height / src.width) * w) };
}
