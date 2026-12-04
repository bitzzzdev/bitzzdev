"use client";

import { useState, useEffect } from 'react';

interface GalleryImage {
  filename: string;
  title: string;
  description?: string;
  category: string;
  tags: string[];
  date: string;
  hidden?: boolean;
}

interface WritingPost {
  slug: string;
  title: string;
  description?: string;
  category: string;
  tags: string[];
  date: string;
  published: boolean;
  content: string;
  hidden?: boolean;
}

interface CategoryItem {
  name: string;
  count?: number;
}

const DEFAULT_CATEGORIES = ['nature', 'personal', 'college', 'landscape', 'photography'];

const MD_SYNTAX = `---
title: My Post Title
description: A short description of the post.
category: personal
tags: [thoughts, journal]
date: 2026-12-04
published: true
---

Write your markdown content here. The frontmatter above (between the two \`---\` lines) provides the title, description, category, tags, date, and published status.`;

const JSON_SYNTAX = `{
  "filename": "image.jpg",
  "title": "Image Title",
  "description": "A short description of the image.",
  "category": "nature",
  "tags": ["sunset", "landscape"],
  "date": "2026-12-04",
  "featured": false,
  "order": 0
}`;

export default function DashPage() {
  const [authOk, setAuthOk] = useState<boolean | null>(null);
  const [status, setStatus] = useState<{ type: 'info' | 'success' | 'error'; text: string } | null>(null);
  const [writings, setWritings] = useState<WritingPost[]>([]);
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>([]);
  const [customCategories, setCustomCategories] = useState<string[]>([]);

  // Gallery upload form
  const [gFile, setGFile] = useState<File | null>(null);
  const [gTitle, setGTitle] = useState('');
  const [gDesc, setGDesc] = useState('');
  const [gCategory, setGCategory] = useState('nature');
  const [gTags, setGTags] = useState('');
  const [gDate, setGDate] = useState('');

  // Writing upload form (form fields)
  const [wSlug, setWSlug] = useState('');
  const [wTitle, setWTitle] = useState('');
  const [wDesc, setWDesc] = useState('');
  const [wCategory, setWCategory] = useState('personal');
  const [wTags, setWTags] = useState('');
  const [wDate, setWDate] = useState('');
  const [wPublished, setWPublished] = useState(true);
  const [wContent, setWContent] = useState('');

  // Writing upload (MD file)
  const [wMdFile, setWMdFile] = useState<File | null>(null);
  const [mdPreview, setMdPreview] = useState<string>('');

  // Custom category
  const [newCategory, setNewCategory] = useState('');

  // Git push form
  const [pushMsg, setPushMsg] = useState('');
  const [pushGithub, setPushGithub] = useState(true);
  const [pushGitlab, setPushGitlab] = useState(true);

  async function checkAuth() {
    try {
      const res = await fetch('/api/dashboard/writings', { cache: 'no-store' });
      setAuthOk(res.ok);
      if (!res.ok) {
        window.location.href = '/dash/login';
      }
    } catch {
      setAuthOk(false);
    }
  }

  async function loadData() {
    try {
      const res = await fetch('/api/dashboard/writings', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setWritings(data.posts || []);
      }
    } catch {
      // ignore
    }
  }

  async function loadGalleryData() {
    try {
      const res = await fetch('/api/dashboard/gallery', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setGalleryImages(data.images || []);
      }
    } catch {
      // ignore
    }
  }

  function setStatusMsg(type: 'info' | 'success' | 'error', text: string) {
    setStatus((prev) => ({ type, text }));
    setTimeout(() => setStatus(null), 5000);
  }

  function getAllCategories(): string[] {
    const cats = new Set([...DEFAULT_CATEGORIES, ...customCategories]);
    return Array.from(cats).sort();
  }

  async function handleGalleryUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!gFile) {
      setStatusMsg('error', 'Please select an image file.');
      return;
    }
    if (!gTitle || !gCategory) {
      setStatusMsg('error', 'Title and category are required.');
      return;
    }

    const formData = new FormData();
    formData.append('type', 'gallery');
    formData.append('file', gFile);
    formData.append('title', gTitle);
    formData.append('description', gDesc);
    formData.append('category', gCategory);
    formData.append('tags', gTags);
    formData.append('date', gDate || new Date().toISOString());

    setStatusMsg('info', 'Uploading gallery image...');
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg('error', data.error || 'Upload failed');
        return;
      }
      setStatusMsg('success', `Gallery image uploaded: ${data.filename}`);
      setGFile(null);
      setGTitle('');
      setGDesc('');
      setGTags('');
      await loadGalleryData();
    } catch {
      setStatusMsg('error', 'Network error during upload.');
    }
  }

  async function parseMdFile(file: File): Promise<{
    slug: string;
    title: string;
    description: string;
    category: string;
    tags: string[];
    date: string;
    published: boolean;
    content: string;
  } | null> {
    try {
      const text = await file.text();
      const frontmatterMatch = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
      if (!frontmatterMatch) return null;

      const fmText = frontmatterMatch[1];
      const content = frontmatterMatch[2].trim();

      const fm: Record<string, string> = {};
      fmText.split('\n').forEach((line) => {
        const colonIdx = line.indexOf(':');
        if (colonIdx > 0) {
          const key = line.slice(0, colonIdx).trim();
          let val = line.slice(colonIdx + 1).trim();
          if (val.startsWith('[') && val.endsWith(']')) {
            val = val.slice(1, -1).split(',').map((t) => t.trim()).filter(Boolean).join(',');
          }
          fm[key] = val;
        }
      });

      const tags = fm.tags ? fm.tags.split(',').map((t) => t.trim()).filter(Boolean) : [];
      const slug = fm.slug || fm.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

      return {
        slug,
        title: fm.title || file.name.replace(/\.md$/i, ''),
        description: fm.description || '',
        category: fm.category || 'personal',
        tags,
        date: fm.date || new Date().toISOString(),
        published: fm.published !== 'false',
        content,
      };
    } catch {
      return null;
    }
  }

  async function handleMdFileChange(file: File) {
    setWMdFile(file);
    const parsed = await parseMdFile(file);
    if (parsed) {
      setWSlug(parsed.slug);
      setWTitle(parsed.title);
      setWDesc(parsed.description);
      setWCategory(parsed.category);
      setWTags(parsed.tags.join(', '));
      setWDate(parsed.date);
      setWPublished(parsed.published);
      setWContent(parsed.content);
      setMdPreview(file.name);
    } else {
      setMdPreview('Failed to parse frontmatter. Expected syntax shown below.');
    }
  }

  async function handleWritingUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!wSlug || !wTitle || !wCategory || !wContent) {
      setStatusMsg('error', 'Slug, title, category, and content are required.');
      return;
    }

    const formData = new FormData();
    formData.append('type', 'writing');
    formData.append('slug', wSlug);
    formData.append('title', wTitle);
    formData.append('description', wDesc);
    formData.append('category', wCategory);
    formData.append('tags', wTags);
    formData.append('date', wDate || new Date().toISOString());
    formData.append('published', wPublished ? 'true' : 'false');
    formData.append('content', wContent);

    setStatusMsg('info', 'Saving writing post...');
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg('error', data.error || 'Save failed');
        return;
      }
      setStatusMsg('success', `Writing saved: ${data.slug}`);
      setWSlug('');
      setWTitle('');
      setWDesc('');
      setWTags('');
      setWContent('');
      setWMdFile(null);
      setMdPreview('');
      await loadData();
    } catch {
      setStatusMsg('error', 'Network error during save.');
    }
  }

  async function handleHide(type: 'gallery' | 'writing', identifier: string, hidden: boolean) {
    setStatusMsg('info', `${hidden ? 'Hiding' : 'Unhiding'} ${identifier}...`);
    try {
      const res = await fetch('/api/dashboard/hide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, identifier, hidden }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg('error', data.error || 'Hide failed');
        return;
      }
      setStatusMsg('success', `${hidden ? 'Hidden' : 'Unhidden'}: ${identifier}`);
      await loadData();
      await loadGalleryData();
    } catch {
      setStatusMsg('error', 'Network error during hide.');
    }
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCategory.trim()) {
      setStatusMsg('error', 'Category name is required.');
      return;
    }
    const cat = newCategory.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (customCategories.includes(cat)) {
      setStatusMsg('error', 'Category already exists.');
      return;
    }
    setCustomCategories([...customCategories, cat]);
    setNewCategory('');
    setStatusMsg('success', `Category added: ${cat}`);
  }

  async function handleGitPush(e: React.FormEvent) {
    e.preventDefault();
    if (!pushMsg) {
      setStatusMsg('error', 'Commit message is required.');
      return;
    }

    const remotes: string[] = [];
    if (pushGithub) remotes.push('github');
    if (pushGitlab) remotes.push('gitlab');
    if (remotes.length === 0) {
      setStatusMsg('error', 'Select at least one remote.');
      return;
    }

    setStatusMsg('info', `Committing and pushing to ${remotes.join(', ')}...`);
    try {
      const res = await fetch('/api/git-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: pushMsg, remotes }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg('error', data.error || 'Push failed');
        return;
      }
      const okRemotes = data.pushes.filter((p: any) => p.success).map((p: any) => p.remote);
      const failRemotes = data.pushes.filter((p: any) => !p.success).map((p: any) => p.remote);
      let msg = `Committed: ${data.commit}. Pushed to ${okRemotes.join(', ')}.`;
      if (failRemotes.length > 0) {
        msg += ` Failed on ${failRemotes.join(', ')}.`;
      }
      setStatusMsg('success', msg);
      setPushMsg('');
    } catch {
      setStatusMsg('error', 'Network error during push.');
    }
  }

  useEffect(() => {
    (async () => {
      await checkAuth();
      await loadData();
      await loadGalleryData();
    })();
  }, []);

  if (!authOk) {
    return null;
  }

  const hiddenWritings = writings.filter(w => w.hidden);
  const visibleWritings = writings.filter(w => !w.hidden);
  const hiddenImages = galleryImages.filter(img => img.hidden);
  const visibleImages = galleryImages.filter(img => !img.hidden);
  const allCategories = getAllCategories();

  return (
    <div
      style={{
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        background: '#0a0a0f',
        color: '#e8e8e8',
        minHeight: '100vh',
        padding: '2rem',
      }}
    >
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '2.5rem',
          }}
        >
          <div>
            <h1
              style={{
                fontSize: '1.75rem',
                fontWeight: '700',
                margin: 0,
                color: '#fff',
                letterSpacing: '-0.02em',
              }}
            >
              Dashboard
            </h1>
            <p
              style={{
                fontSize: '0.9rem',
                color: '#888',
                margin: '0.25rem 0 0',
              }}
            >
              Manage gallery images, writings, and categories.
            </p>
          </div>
          <div
            style={{
              display: 'flex',
              gap: '0.5rem',
            }}
          >
            <button
              onClick={() => (window.location.href = '/')}
              style={{
                padding: '0.6rem 1rem',
                background: 'transparent',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => { (e.target as HTMLElement).style.background = 'rgba(255,255,255,0.05)'; }}
              onMouseLeave={(e) => { (e.target as HTMLElement).style.background = 'transparent'; }}
            >
              Back to site
            </button>
          </div>
        </header>

        {status && (
          <div
            style={{
              padding: '0.85rem 1rem',
              borderRadius: '8px',
              marginBottom: '1.5rem',
              fontSize: '0.85rem',
              background:
                status.type === 'info'
                  ? 'rgba(59,130,246,0.1)'
                  : status.type === 'success'
                  ? 'rgba(34,197,94,0.1)'
                  : 'rgba(239,68,68,0.1)',
              color:
                status.type === 'info'
                  ? '#93c5fd'
                  : status.type === 'success'
                  ? '#86efac'
                  : '#fca5a5',
              border: `1px solid ${
                status.type === 'info'
                  ? 'rgba(59,130,246,0.3)'
                  : status.type === 'success'
                  ? 'rgba(34,197,94,0.3)'
                  : 'rgba(239,68,68,0.3)'
              }`,
            }}
          >
            {status.text}
          </div>
        )}

        {/* Upload Gallery */}
        <section
          style={{
            background: '#0f0f15',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px',
            padding: '1.5rem',
            marginBottom: '1.5rem',
          }}
        >
          <h2
            style={{
              fontSize: '0.85rem',
              fontWeight: '600',
              marginBottom: '1rem',
              color: '#fff',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
            }}
          >
            Upload Gallery Image
          </h2>
          <form onSubmit={handleGalleryUpload}
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '1rem',
              alignItems: 'end',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <label
                style={{
                  fontSize: '0.8rem',
                  fontWeight: '500',
                  color: '#aaa',
                }}
              >
                Image file
              </label>
              <input
                type="file"
                accept="image/*"
                required
                onChange={(e) => setGFile(e.target.files?.[0] || null)}
                style={{
                  padding: '0.6rem',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              />
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <label
                style={{
                  fontSize: '0.8rem',
                  fontWeight: '500',
                  color: '#aaa',
                }}
              >
                Title
              </label>
              <input
                type="text"
                required
                value={gTitle}
                onChange={(e) => setGTitle(e.target.value)}
                placeholder="e.g. Nature sunset"
                style={{
                  padding: '0.6rem',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '0.85rem',
                }}
              />
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
                gridColumn: 'span 2',
              }}
            >
              <label
                style={{
                  fontSize: '0.8rem',
                  fontWeight: '500',
                  color: '#aaa',
                }}
              >
                Description
              </label>
              <input
                type="text"
                value={gDesc}
                onChange={(e) => setGDesc(e.target.value)}
                placeholder="Optional description"
                style={{
                  padding: '0.6rem',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '0.85rem',
                }}
              />
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <label
                style={{
                  fontSize: '0.8rem',
                  fontWeight: '500',
                  color: '#aaa',
                }}
              >
                Category
              </label>
              <select
                required
                value={gCategory}
                onChange={(e) => setGCategory(e.target.value)}
                style={{
                  padding: '0.6rem',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  appearance: 'none',
                  paddingRight: '2rem',
                }}
              >
                {allCategories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <label
                style={{
                  fontSize: '0.8rem',
                  fontWeight: '500',
                  color: '#aaa',
                }}
              >
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={gTags}
                onChange={(e) => setGTags(e.target.value)}
                placeholder="e.g. sunset, landscape"
                style={{
                  padding: '0.6rem',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '0.85rem',
                }}
              />
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <label
                style={{
                  fontSize: '0.8rem',
                  fontWeight: '500',
                  color: '#aaa',
                }}
              >
                Date
              </label>
              <input
                type="datetime-local"
                value={gDate}
                onChange={(e) => setGDate(e.target.value)}
                style={{
                  padding: '0.6rem',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '0.85rem',
                }}
              />
            </div>
            <button
              type="submit"
              style={{
                gridColumn: 'span 2',
                padding: '0.75rem 1.5rem',
                background: '#fff',
                color: '#0a0a0f',
                border: 'none',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => { (e.target as HTMLElement).style.opacity = '0.9'; }}
              onMouseLeave={(e) => { (e.target as HTMLElement).style.opacity = '1'; }}
            >
              Upload Image
            </button>
          </form>
        </section>

        {/* Upload Writing */}
        <section
          style={{
            background: '#0f0f15',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px',
            padding: '1.5rem',
            marginBottom: '1.5rem',
          }}
        >
          <h2
            style={{
              fontSize: '0.85rem',
              fontWeight: '600',
              marginBottom: '1rem',
              color: '#fff',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
            }}
          >
            Save Writing Post
          </h2>
          <form onSubmit={handleWritingUpload}
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '1rem',
              alignItems: 'end',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <label
                style={{
                  fontSize: '0.8rem',
                  fontWeight: '500',
                  color: '#aaa',
                }}
              >
                MD file (optional)
              </label>
              <input
                type="file"
                accept=".md"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleMdFileChange(f);
                }}
                style={{
                  padding: '0.6rem',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              />
              {wMdFile && (
                <div
                  style={{
                    fontSize: '0.75rem',
                    color: '#86efac',
                    marginTop: '0.25rem',
                  }}
                >
                  {mdPreview}
                </div>
              )}
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <label
                style={{
                  fontSize: '0.8rem',
                  fontWeight: '500',
                  color: '#aaa',
                }}
              >
                Slug
              </label>
              <input
                type="text"
                required
                value={wSlug}
                onChange={(e) => setWSlug(e.target.value)}
                placeholder="e.g. my-post"
                style={{
                  padding: '0.6rem',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '0.85rem',
                }}
              />
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <label
                style={{
                  fontSize: '0.8rem',
                  fontWeight: '500',
                  color: '#aaa',
                }}
              >
                Title
              </label>
              <input
                type="text"
                required
                value={wTitle}
                onChange={(e) => setWTitle(e.target.value)}
                style={{
                  padding: '0.6rem',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '0.85rem',
                }}
              />
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
                gridColumn: 'span 2',
              }}
            >
              <label
                style={{
                  fontSize: '0.8rem',
                  fontWeight: '500',
                  color: '#aaa',
                }}
              >
                Description
              </label>
              <input
                type="text"
                value={wDesc}
                onChange={(e) => setWDesc(e.target.value)}
                placeholder="Optional description"
                style={{
                  padding: '0.6rem',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '0.85rem',
                }}
              />
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <label
                style={{
                  fontSize: '0.8rem',
                  fontWeight: '500',
                  color: '#aaa',
                }}
              >
                Category
              </label>
              <select
                required
                value={wCategory}
                onChange={(e) => setWCategory(e.target.value)}
                style={{
                  padding: '0.6rem',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  appearance: 'none',
                  paddingRight: '2rem',
                }}
              >
                {allCategories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <label
                style={{
                  fontSize: '0.8rem',
                  fontWeight: '500',
                  color: '#aaa',
                }}
              >
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={wTags}
                onChange={(e) => setWTags(e.target.value)}
                placeholder="e.g. journal, thoughts"
                style={{
                  padding: '0.6rem',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '0.85rem',
                }}
              />
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <label
                style={{
                  fontSize: '0.8rem',
                  fontWeight: '500',
                  color: '#aaa',
                }}
              >
                Date
              </label>
              <input
                type="datetime-local"
                value={wDate}
                onChange={(e) => setWDate(e.target.value)}
                style={{
                  padding: '0.6rem',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '0.85rem',
                }}
              />
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '0.5rem',
              }}
            >
              <input
                type="checkbox"
                checked={wPublished}
                onChange={(e) => setWPublished(e.target.checked)}
                style={{ width: 'auto' }}
              />
              <label
                style={{
                  marginBottom: '0',
                  fontSize: '0.85rem',
                  color: '#ccc',
                }}
              >
                Published
              </label>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
                gridColumn: 'span 2',
              }}
            >
              <label
                style={{
                  fontSize: '0.8rem',
                  fontWeight: '500',
                  color: '#aaa',
                }}
              >
                Content
              </label>
              <textarea
                required
                value={wContent}
                onChange={(e) => setWContent(e.target.value)}
                placeholder="Write your post content here..."
                style={{
                  width: '100%',
                  minHeight: '160px',
                  resize: 'vertical',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '0.85rem',
                  fontFamily: 'inherit',
                }}
              />
            </div>
            <button
              type="submit"
              style={{
                gridColumn: 'span 2',
                padding: '0.75rem 1.5rem',
                background: '#fff',
                color: '#0a0a0f',
                border: 'none',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => { (e.target as HTMLElement).style.opacity = '0.9'; }}
              onMouseLeave={(e) => { (e.target as HTMLElement).style.opacity = '1'; }}
            >
              Save Writing
            </button>
          </form>
        </section>

        {/* Custom Categories */}
        <section
          style={{
            background: '#0f0f15',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px',
            padding: '1.5rem',
            marginBottom: '1.5rem',
          }}
        >
          <h2
            style={{
              fontSize: '0.85rem',
              fontWeight: '600',
              marginBottom: '1rem',
              color: '#fff',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
            }}
          >
            Custom Categories
          </h2>
          <form onSubmit={handleAddCategory}
            style={{
              display: 'flex',
              gap: '0.5rem',
              alignItems: 'center',
            }}
          >
            <input
              type="text"
              required
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="e.g. architecture"
              style={{
                padding: '0.6rem',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '0.85rem',
                flex: 1,
              }}
            />
            <button
              type="submit"
              style={{
                padding: '0.6rem 1rem',
                background: '#fff',
                color: '#0a0a0f',
                border: 'none',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              Add Category
            </button>
          </form>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.5rem',
              marginTop: '0.75rem',
            }}
          >
            {allCategories.map((cat) => (
              <span
                key={cat}
                style={{
                  padding: '0.3rem 0.7rem',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
                  color: '#ccc',
                }}
              >
                {cat}
              </span>
            ))}
          </div>
        </section>

        {/* Writings List */}
        {visibleWritings.length > 0 || hiddenWritings.length > 0 && (
          <section
            style={{
              background: '#0f0f15',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '12px',
              padding: '1.5rem',
              marginBottom: '1.5rem',
            }}
          >
            <h2
              style={{
                fontSize: '0.85rem',
                fontWeight: '600',
                marginBottom: '1rem',
                color: '#fff',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
              }}
            >
              Writings
            </h2>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              {visibleWritings.map((w) => (
                <div
                  key={w.slug}
                  style={{
                    padding: '0.6rem 0.8rem',
                    borderBottom: '1px solid rgba(255,255,255,0.05)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.85rem' }}>{w.title}</span>
                    <span style={{ fontSize: '0.7rem', color: '#666', background: 'rgba(255,255,255,0.1)', padding: '0.1rem 0.4rem', borderRadius: '4px' }}>{w.category}</span>
                  </div>
                  <button
                    onClick={() => handleHide('writing', w.slug, !w.hidden)}
                    style={{
                      padding: '0.2rem 0.6rem',
                      fontSize: '0.7rem',
                      borderRadius: '6px',
                      border: 'none',
                      background: w.hidden ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)',
                      color: w.hidden ? '#86efac' : '#fca5a5',
                      cursor: 'pointer',
                    }}
                  >
                    {w.hidden ? 'Unhide' : 'Hide'}
                  </button>
                </div>
              ))}
              {hiddenWritings.length > 0 && (
                <div style={{ fontSize: '0.7rem', color: '#666', marginTop: '0.5rem' }}>
                  {hiddenWritings.length} hidden writing(s)
                </div>
              )}
            </div>
          </section>
        )}

        {/* Gallery Images List */}
        {visibleImages.length > 0 || hiddenImages.length > 0 && (
          <section
            style={{
              background: '#0f0f15',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '12px',
              padding: '1.5rem',
              marginBottom: '1.5rem',
            }}
          >
            <h2
              style={{
                fontSize: '0.85rem',
                fontWeight: '600',
                marginBottom: '1rem',
                color: '#fff',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
              }}
            >
              Gallery Images
            </h2>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              {visibleImages.map((img) => (
                <div
                  key={img.filename}
                  style={{
                    padding: '0.6rem 0.8rem',
                    borderBottom: '1px solid rgba(255,255,255,0.05)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.85rem' }}>{img.title}</span>
                    <span style={{ fontSize: '0.7rem', color: '#666', background: 'rgba(255,255,255,0.1)', padding: '0.1rem 0.4rem', borderRadius: '4px' }}>{img.category}</span>
                  </div>
                  <button
                    onClick={() => handleHide('gallery', img.filename, !img.hidden)}
                    style={{
                      padding: '0.2rem 0.6rem',
                      fontSize: '0.7rem',
                      borderRadius: '6px',
                      border: 'none',
                      background: img.hidden ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)',
                      color: img.hidden ? '#86efac' : '#fca5a5',
                      cursor: 'pointer',
                    }}
                  >
                    {img.hidden ? 'Unhide' : 'Hide'}
                  </button>
                </div>
              ))}
              {hiddenImages.length > 0 && (
                <div style={{ fontSize: '0.7rem', color: '#666', marginTop: '0.5rem' }}>
                  {hiddenImages.length} hidden image(s)
                </div>
              )}
            </div>
          </section>
        )}

        {/* Git Push */}
        <section
          style={{
            background: '#0f0f15',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px',
            padding: '1.5rem',
            marginBottom: '1.5rem',
          }}
        >
          <h2
            style={{
              fontSize: '0.85rem',
              fontWeight: '600',
              marginBottom: '1rem',
              color: '#fff',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
            }}
          >
            Git Push
          </h2>
          <p
            style={{
              fontSize: '0.8rem',
              color: '#888',
              marginBottom: '1rem',
            }}
          >
            Commit all changes and push to remotes.
          </p>
          <form onSubmit={handleGitPush}>
            <div
              style={{
                marginBottom: '1rem',
              }}
            >
              <label
                style={{
                  fontSize: '0.8rem',
                  fontWeight: '500',
                  color: '#aaa',
                  marginBottom: '0.5rem',
                  display: 'block',
                }}
              >
                Commit message
              </label>
              <input
                type="text"
                required
                value={pushMsg}
                onChange={(e) => setPushMsg(e.target.value)}
                placeholder="e.g. feat: add new gallery images"
                style={{
                  padding: '0.6rem',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '0.85rem',
                }}
              />
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '1rem',
              }}
            >
              <input
                type="checkbox"
                checked={pushGithub}
                onChange={(e) => setPushGithub(e.target.checked)}
                style={{ width: 'auto' }}
              />
              <label
                style={{
                  marginBottom: '0',
                  fontSize: '0.85rem',
                  color: '#ccc',
                }}
              >
                Push to GitHub
              </label>
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '1rem',
              }}
            >
              <input
                type="checkbox"
                checked={pushGitlab}
                onChange={(e) => setPushGitlab(e.target.checked)}
                style={{ width: 'auto' }}
              />
              <label
                style={{
                  marginBottom: '0',
                  fontSize: '0.85rem',
                  color: '#ccc',
                }}
              >
                Push to GitLab
              </label>
            </div>
            <button
              type="submit"
              style={{
                padding: '0.75rem 1.5rem',
                background: '#fff',
                color: '#0a0a0f',
                border: 'none',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: '600',
                cursor: 'pointer',
                marginRight: '0.5rem',
              }}
            >
              Commit and Push
            </button>
            <button
              type="button"
              onClick={() => (window.location.href = '/')}
              style={{
                padding: '0.75rem 1.5rem',
                background: 'transparent',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              Back to site
            </button>
          </form>
        </section>

        {/* Syntax Examples */}
        <section
          style={{
            background: '#0f0f15',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px',
            padding: '1.5rem',
          }}
        >
          <h2
            style={{
              fontSize: '0.85rem',
              fontWeight: '600',
              marginBottom: '1rem',
              color: '#fff',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
            }}
          >
            File Syntax Reference
          </h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '1rem',
            }}
          >
            <div
              style={{
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '8px',
                padding: '1rem',
              }}
            >
              <h3
                style={{
                  fontSize: '0.75rem',
                  fontWeight: '600',
                  marginBottom: '0.75rem',
                  color: '#8b5cf6',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}
              >
                MD File Syntax
              </h3>
              <pre
                style={{
                  margin: 0,
                  padding: '0.75rem',
                  background: '#000',
                  borderRadius: '6px',
                  fontSize: '0.7rem',
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                  color: '#e8e8e8',
                  overflow: 'auto',
                }}
              >
{MD_SYNTAX}
              </pre>
            </div>
            <div
              style={{
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '8px',
                padding: '1rem',
              }}
            >
              <h3
                style={{
                  fontSize: '0.75rem',
                  fontWeight: '600',
                  marginBottom: '0.75rem',
                  color: '#06b6d4',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}
              >
                Gallery JSON Metadata
              </h3>
              <pre
                style={{
                  margin: 0,
                  padding: '0.75rem',
                  background: '#000',
                  borderRadius: '6px',
                  fontSize: '0.7rem',
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                  color: '#e8e8e8',
                  overflow: 'auto',
                }}
              >
{JSON_SYNTAX}
              </pre>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
