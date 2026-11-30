import { GalleryImage, WritingPost, CONTENT_DIRS, GalleryCategory, WritingCategory, TagConfig, ALLOWED_IMAGE_EXTS, MAX_FILE_SIZE } from './content-types';

// Re-export constants for API routes
export { ALLOWED_IMAGE_EXTS, MAX_FILE_SIZE, CONTENT_DIRS } from './content-types';

/**
 * Tag configuration file path (DNS-only - tags come from DNS deployment)
 */
const TAGS_CONFIG_FILE = path.join(CONTENT_DIRS.tags, 'tags.json');

import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

/**
 * Read tag configuration (local only for dashboard)
 */
export function getTagConfig(): TagConfig[] {
  if (!fs.existsSync(TAGS_CONFIG_FILE)) {
    return [];
  }
  try {
    const content = fs.readFileSync(TAGS_CONFIG_FILE, 'utf-8');
    return JSON.parse(content) as TagConfig[];
  } catch {
    return [];
  }
}

/**
 * Save tag configuration (local only for dashboard)
 */
export function saveTagConfig(tags: TagConfig[]): void {
  fs.writeFileSync(TAGS_CONFIG_FILE, JSON.stringify(tags, null, 2));
}

/**
 * Get all tags sorted by order
 */
export function getSortedTags(): TagConfig[] {
  return getTagConfig().sort((a, b) => a.order - b.order);
}

/**
 * Get tag config by name
 */
export function getTagConfigByName(name: string): TagConfig | undefined {
  return getTagConfig().find(t => t.name === name);
}

/**
 * Create or update a tag
 */
export function upsertTagConfig(tag: TagConfig): void {
  const tags = getTagConfig();
  const existingIndex = tags.findIndex(t => t.name === tag.name);
  if (existingIndex >= 0) {
    tags[existingIndex] = tag;
  } else {
    tags.push(tag);
  }
  saveTagConfig(tags);
}

/**
 * Delete a tag
 */
export function deleteTagConfig(name: string): void {
  const tags = getTagConfig().filter(t => t.name !== name);
  saveTagConfig(tags);
}

/**
 * Reorder tags
 */
export function reorderTags(tagNames: string[]): void {
  const tags = getTagConfig();
  const tagMap = new Map(tags.map(t => [t.name, t]));
  const reordered = tagNames.map((name, index) => {
    const tag = tagMap.get(name);
    if (tag) {
      return { ...tag, order: index };
    }
    return null;
  }).filter(Boolean) as TagConfig[];
  
  const existingNames = new Set(tagNames);
  for (const tag of tags) {
    if (!existingNames.has(tag.name)) {
      reordered.push({ ...tag, order: reordered.length });
    }
  }
  saveTagConfig(reordered);
}

/**
 * Fetch gallery images from the DNS deployment.
 * Always fetches from DNS - no local fallback, no Google Drive.
 */
export async function getGalleryImages(): Promise<GalleryImage[]> {
  if (!process.env.DNS_ENV || !process.env.DNS_DEPLOYMENT_URL) {
    console.warn('DNS_ENV or DNS_DEPLOYMENT_URL not set, returning empty gallery');
    return [];
  }
  try {
    const res = await fetch(`${process.env.DNS_DEPLOYMENT_URL}/api/public/gallery`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!data || !Array.isArray(data.images)) return [];
    return data.images as GalleryImage[];
  } catch {
    return [];
  }
}

/**
 * Get gallery images by tag
 */
export async function getGalleryImagesByTag(tag: string): Promise<GalleryImage[]> {
  if (tag === 'all') return getGalleryImages();
  return (await getGalleryImages()).filter(img => img.tags.map(t => t.toLowerCase()).includes(tag.toLowerCase()));
}

/**
 * Get gallery images by category
 */
export async function getGalleryImagesByCategory(category: string): Promise<GalleryImage[]> {
  if (category === 'all') return getGalleryImages();
  return (await getGalleryImages()).filter(img => img.category.toLowerCase() === category.toLowerCase());
}

/**
 * Get all gallery categories with counts
 */
export async function getGalleryCategories(): Promise<GalleryCategory[]> {
  const images = await getGalleryImages();
  const categoryMap = new Map<string, { count: number; order: number }>();

  for (const img of images) {
    const cat = img.category.toLowerCase();
    const existing = categoryMap.get(cat);
    categoryMap.set(cat, { 
      count: (existing?.count || 0) + 1, 
      order: existing?.order ?? 0 
    });
  }

  return Array.from(categoryMap.entries())
    .map(([name, { count, order }]) => ({ name, count, order }))
    .sort((a, b) => a.order - b.order || b.count - a.count);
}

/**
 * Get a single gallery image by filename (from DNS)
 */
export async function getGalleryImage(filename: string): Promise<GalleryImage | null> {
  const images = await getGalleryImages();
  return images.find(img => img.filename === filename) ?? null;
}

/**
 * Fetch writing posts from the DNS deployment.
 * Always fetches from DNS - no local fallback, no Google Drive.
 */
export async function getWritingPosts(publishedOnly = true): Promise<WritingPost[]> {
  if (!process.env.DNS_ENV || !process.env.DNS_DEPLOYMENT_URL) {
    console.warn('DNS_ENV or DNS_DEPLOYMENT_URL not set, returning empty writings');
    return [];
  }
  try {
    const res = await fetch(`${process.env.DNS_DEPLOYMENT_URL}/api/public/writings`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!data || !Array.isArray(data.posts)) return [];
    let posts = data.posts as WritingPost[];
    if (publishedOnly) {
      posts = posts.filter(p => p.published);
    }
    return posts;
  } catch {
    return [];
  }
}

/**
 * Get writing posts by tag
 */
export async function getWritingPostsByTag(tag: string, publishedOnly = true): Promise<WritingPost[]> {
  if (tag === 'all') return getWritingPosts(publishedOnly);
  const posts = await getWritingPosts(publishedOnly);
  return posts.filter(p => p.tags.map(t => t.toLowerCase()).includes(tag.toLowerCase()));
}

/**
 * Get writing posts by category
 */
export async function getWritingPostsByCategory(category: string, publishedOnly = true): Promise<WritingPost[]> {
  if (category === 'all') return getWritingPosts(publishedOnly);
  const posts = await getWritingPosts(publishedOnly);
  return posts.filter(p => p.category.toLowerCase() === category.toLowerCase());
}

/**
 * Get all writing categories with counts
 */
export async function getWritingCategories(publishedOnly = true): Promise<WritingCategory[]> {
  const posts = await getWritingPosts(publishedOnly);
  const categoryMap = new Map<string, { count: number; order: number }>();

  for (const post of posts) {
    const cat = post.category.toLowerCase();
    const existing = categoryMap.get(cat);
    categoryMap.set(cat, { 
      count: (existing?.count || 0) + 1, 
      order: existing?.order ?? 0 
    });
  }

  return Array.from(categoryMap.entries())
    .map(([name, { count, order }]) => ({ name, count, order }))
    .sort((a, b) => a.order - b.order || b.count - a.count);
}

/**
 * Get a single writing post by slug (from DNS)
 */
export async function getWritingPost(slug: string): Promise<WritingPost | null> {
  const posts = await getWritingPosts();
  return posts.find(p => p.slug === slug) ?? null;
}

/**
 * Calculate reading time from markdown content
 */
export function calculateReadingTime(content: string): string {
  const wordsPerMinute = 200;
  const words = content.split(/\s+/).length;
  const minutes = Math.ceil(words / wordsPerMinute);
  return `${minutes} min read`;
}
