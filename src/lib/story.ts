/**
 * Photos for the Our story carousel: every image in src/assets/story/, bundled at build time and
 * shown in file-name order ("chapter-2" before "chapter-10"). Add a photo by dropping a file in.
 */
const files = import.meta.glob('../assets/story/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const byName = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export const storyPhotos: string[] = Object.keys(files)
  .sort((a, b) => byName.compare(a, b))
  .map((path) => files[path]);
