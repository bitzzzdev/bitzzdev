export const galleryImageOrigin = 'https://devdns.vercel.app';
export const galleryImagePath = '/public/images/';

export function canOptimizeGalleryImage(src: string): boolean {
  if (src.startsWith('/') && !src.startsWith('//')) return true;

  try {
    const url = new URL(src);
    return url.origin === galleryImageOrigin &&
      url.pathname.startsWith(galleryImagePath) &&
      !url.search;
  } catch {
    return false;
  }
}
