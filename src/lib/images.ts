import type { ImageMetadata } from 'astro';
import alts from '../content/alt-text.json';

/**
 * Images are referenced in content by their original WordPress filename (see
 * docs/asset-manifest.md). This map resolves a filename to Astro's optimisable asset.
 */
const files = import.meta.glob<{ default: ImageMetadata }>('../assets/images/**/*.{jpg,jpeg,png}', { eager: true });

const byName = new Map<string, ImageMetadata>();
for (const [path, mod] of Object.entries(files)) {
  const name = path.split('/').pop()!;
  if (byName.has(name)) throw new Error(`Duplicate image filename: ${name}`);
  byName.set(name, mod.default);
}

export function getAsset(name: string): ImageMetadata {
  const meta = byName.get(name);
  if (!meta) throw new Error(`Image not found in src/assets/images: ${name}`);
  return meta;
}

export function altFor(name: string): string {
  const alt = (alts as Record<string, string>)[name];
  if (alt === undefined) throw new Error(`No alt text recorded for ${name}`);
  return alt;
}

/** Width steps for responsive srcsets, capped at the original's width. */
export function widthsFor(meta: ImageMetadata, max = 2400): number[] {
  const steps = [480, 720, 960, 1280, 1600, 2000, 2400];
  const limit = Math.min(meta.width, max);
  const out = steps.filter((w) => w < limit);
  out.push(limit);
  return out;
}
