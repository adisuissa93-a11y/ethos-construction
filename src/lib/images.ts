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
  const steps = [480, 640, 828, 1080, 1280, 1600, 2000, 2400];
  const limit = Math.min(meta.width, max);
  const out = steps.filter((w) => w < limit);
  out.push(limit);
  return out;
}

export interface ViewerImage {
  src: string;
  srcset: string;
  width: number;
  height: number;
  alt: string;
}

/** A large rendition for the image viewer (and the no-JS link target). */
export async function viewerImage(name: string): Promise<ViewerImage> {
  const { getImage } = await import('astro:assets');
  const meta = getAsset(name);
  const widths = widthsFor(meta, 2400).filter((w) => w >= 960);
  // Same quality as the page renditions, so the viewer reuses those files.
  const set = await getImage({ src: meta, widths, format: 'webp', quality: 78 });
  const largest = widths[widths.length - 1];
  const full = await getImage({ src: meta, width: Math.min(meta.width, 2000), format: 'webp', quality: 78 });
  return {
    src: full.src,
    srcset: set.srcSet.attribute,
    width: largest,
    height: Math.round((meta.height / meta.width) * largest),
    alt: altFor(name),
  };
}
