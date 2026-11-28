import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getDriveClient, getFolderFiles, downloadFile, getFileMetadata } from './client';
import { CONTENT_DIRS, GalleryImage } from '../content-types';

/**
 * Build a publicly embeddable Google Drive image URL.
 * Uses the Drive thumbnail endpoint, which serves image bytes directly.
 * The `uc?export=download` webContentLink endpoint is blocked by the
 * browser (Cross-Origin blocking / ERR_BLOCKED_BY_ORB) when hotlinked via
 * an <img> src, so gallery images must use the thumbnail endpoint to render.
 */
export function getDriveImageUrl(fileId: string, size = 'w1600'): string {
  return `https://drive.google.com/thumbnail?id=${fileId}&sz=${size}`;
}

/**
 * Resolve local gallery image metadata from content/gallery/<image>.json
 * when it exists, so saved metadata (title, description, category, url)
 * can take precedence over Drive-derived defaults.
 */
function getLocalGalleryImage(fileName: string): GalleryImage | null {
  const metadataPath = path.join(CONTENT_DIRS.gallery, `${path.parse(fileName).name}.json`);
  if (!fs.existsSync(metadataPath)) return null;
  try {
    const content = fs.readFileSync(metadataPath, 'utf-8');
    const metadata = JSON.parse(content) as GalleryImage;
    if (metadata) return metadata;
  } catch {
    // Ignore invalid local metadata and fall back to Drive defaults.
  }
  return null;
}

/**
 * Fetch all gallery images from Google Drive
 */
export async function fetchGalleryImages() {
  try {
    const drive = getDriveClient();
    const galleryFolderId = process.env.GOOGLE_DRIVE_GALLERY_FOLDER_ID;

    if (!galleryFolderId) {
      console.warn('Gallery folder ID not configured');
      return [];
    }

    const files = (await getFolderFiles('gallery', 'image/jpeg,image/png,image/webp')).filter(
      (file) => !file.name?.startsWith('.')
    );

    const images = await Promise.all(
      files.map(async (file) => {
        try {
          // Download to verify
          const content = await downloadFile(file.id || '');

          // Determine dimensions
          const dimensions = await getImageDimensions(content);

          const localImage = getLocalGalleryImage(file.name || '');
          if (localImage) {
            return { ...localImage, url: getDriveImageUrl(file.id || ''), indexable: true };
          }

          return {
            id: file.id!,
            filename: file.name!,
            title: file.name!.replace(/\.(jpg|jpeg|png|webp)$/i, ''),
            description: '',
            category: 'general',
            tags: [],
            date: file.modifiedTime?.split('T')[0] || new Date().toISOString().split('T')[0],
            featured: false,
            width: dimensions.width || 0,
            height: dimensions.height || 0,
            WebContentLink: file.webContentLink || '',
            webViewLink: file.webViewLink || '',
            mimeType: file.mimeType || 'image/jpeg',
            url: file.id ? getDriveImageUrl(file.id) : (file.webContentLink || file.webViewLink || ''),
            indexable: !file.name?.startsWith('.'),
          };
        } catch (error) {
          console.error(`Error fetching image ${file.name}:`, error);
          return null;
        }
      })
    );

    // Filter nulls and sort by date
    return images.filter(Boolean).sort((a, b) =>
      new Date(b?.date ?? 0).getTime() - new Date(a?.date ?? 0).getTime()
    );
  } catch (error) {
    console.error('Error fetching gallery images:', error);
    return [];
  }
}

/**
 * Get dimensions from image file
 */
async function getImageDimensions(content: Buffer): Promise<{ width: number; height: number }> {
  // Use Node.js built-in modules for basic image processing
  // For robust dimension detection, you might want to use sharp library
  return new Promise((resolve) => {
    const { width, height } = { width: 0, height: 0 };

    // Simplified: assume standard resolution or add real dimension detection
    resolve({ width, height });
  });
}

/**
 * Download image file from Google Drive
 */
export async function downloadImage(fileId: string): Promise<Buffer> {
  try {
    const drive = getDriveClient();
    const response = await drive.files.get({
      fileId,
      alt: 'media',
    });

    return response.data as unknown as Buffer;
  } catch (error) {
    console.error('Error downloading image:', error);
    throw error;
  }
}