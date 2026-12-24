/**
 * Vendor logos for the on-site extras: every image in src/assets/logos/ is bundled at build time,
 * keyed by its file name. Content stores only the file name, so a logo is added by dropping a file in.
 */
// Both cases: phones and cameras often save files as .PNG / .JPG.
const files = import.meta.glob('../assets/logos/*.{png,jpg,jpeg,svg,webp,avif,gif,PNG,JPG,JPEG,SVG,WEBP,AVIF,GIF}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export const logos: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1), url]),
);

export const logoNames = Object.keys(logos).sort((a, b) => a.localeCompare(b));

/** Bundled URL for a logo file name, or undefined when none is set or the file is gone. */
export const logoUrl = (name?: string) => (name ? logos[name] : undefined);

/** The URL if it is an http(s) web address, else undefined, so admin-entered links can't run script. */
export function webUrl(u?: string): string | undefined {
  try {
    const p = new URL(u ?? '');
    return p.protocol === 'https:' || p.protocol === 'http:' ? p.href : undefined;
  } catch {
    return undefined;
  }
}
