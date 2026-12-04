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

export default function DashPage() {
  const [authOk, setAuthOk] = useState<boolean | null>(null);
  const [status, setStatus] = useState<{ type: 'info' | 'success' | 'error'; text: string } | null>(null);
  const [writings, setWritings] = useState<WritingPost[]>([]);
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>([]);

  const [gFile, setGFile] = useState<File | null>(null);
  const [gTitle, setGTitle] = useState('');
  const [gDesc, setGDesc] = useState('');
  const [gCategory, setGCategory] = useState('nature');
  const [gTags, setGTags] = useState('');
  const [gDate, setGDate] = useState('');

  const [wSlug, setWSlug] = useState('');
  const [wTitle, setWTitle] = useState('');
  const [wDesc, setWDesc] = useState('');
  const [wCategory, setWCategory] = useState('personal');
  const [wTags, setWTags] = useState('');
  const [wDate, setWDate] = useState('');
  const [wPublished, setWPublished] = useState(true);
  const [wContent, setWContent] = useState('');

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

  return (
    <div
      style={{
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        background: '#040406',
        color: '#e8e8e8',
        padding: '2rem',
      }}
    >
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        <h1
          style={{
            fontSize: '1.5rem',
            fontWeight: '600',
            marginBottom: '0.5rem',
            color: '#fff',
          }}
        >
          Dashboard
        </h1>
        <p
          className="sub"
          style={{
            fontSize: '0.9rem',
            color: '#888',
            marginBottom: '2rem',
          }}
        >
          Upload gallery images and writings, then push to remotes.
        </p>
        {status && (
          <div
            style={{
              padding: '0.75rem 1rem',
              borderRadius: '6px',
              marginBottom: '1rem',
              fontSize: '0.9rem',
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

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '1.5rem',
          }}
        >
          <div
            className="card"
            style={{
              background: '#0a0a0e',
              border: '1px solid rgba(255,255,255,0.10)',
              borderRadius: '8px',
              padding: '1.5rem',
            }}
          >
            <h2
              style={{
                fontSize: '0.8rem',
                fontWeight: '600',
                marginBottom: '1rem',
                color: '#fff',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Upload Gallery Image
            </h2>
            <form onSubmit={handleGalleryUpload}>
              <div
                style={{
                  marginBottom: '1rem',
                }}
              >
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.85rem',
                    fontWeight: '500',
                    color: '#ccc',
                    marginBottom: '0.4rem',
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
                    width: '100%',
                    padding: '0.75rem 1rem',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '6px',
                    color: '#fff',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                  }}
                />
              </div>
              <div
                style={{
                  marginBottom: '1rem',
                }}
              >
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.85rem',
                    fontWeight: '500',
                    color: '#ccc',
                    marginBottom: '0.4rem',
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
                    width: '100%',
                    padding: '0.75rem 1rem',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '6px',
                    color: '#fff',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                  }}
                />
              </div>
              <div
                style={{
                  marginBottom: '1rem',
                }}
              >
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.85rem',
                    fontWeight: '500',
                    color: '#ccc',
                    marginBottom: '0.4rem',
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
                    width: '100%',
                    padding: '0.75rem 1rem',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '6px',
                    color: '#fff',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                  }}
                />
              </div>
              <div
                style={{
                  marginBottom: '1rem',
                }}
              >
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.85rem',
                    fontWeight: '500',
                    color: '#ccc',
                    marginBottom: '0.4rem',
                  }}
                >
                  Category
                </label>
                <select
                  required
                  value={gCategory}
                  onChange={(e) => setGCategory(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '6px',
                    color: '#fff',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                  }}
                >
                  <option value="nature">Nature</option>
                  <option value="personal">Personal</option>
                  <option value="college">College</option>
                  <option value="landscape">Landscape</option>
                  <option value="photography">Photography</option>
                </select>
              </div>
              <div
                style={{
                  marginBottom: '1rem',
                }}
              >
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.85rem',
                    fontWeight: '500',
                    color: '#ccc',
                    marginBottom: '0.4rem',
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
                    width: '100%',
                    padding: '0.75rem 1rem',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '6px',
                    color: '#fff',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                  }}
                />
              </div>
              <div
                style={{
                  marginBottom: '1rem',
                }}
              >
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.85rem',
                    fontWeight: '500',
                    color: '#ccc',
                    marginBottom: '0.4rem',
                  }}
                >
                  Date
                </label>
                <input
                  type="datetime-local"
                  value={gDate}
                  onChange={(e) => setGDate(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '6px',
                    color: '#fff',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                  }}
                />
              </div>
              <button
                type="submit"
                style={{
                  padding: '0.75rem 1.5rem',
                  background: '#fff',
                  color: '#040406',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '0.9rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  marginRight: '0.5rem',
                  marginTop: '0.5rem',
                }}
              >
                Upload Image
              </button>
            </form>
          </div>

          <div
            className="card"
            style={{
              background: '#0a0a0e',
              border: '1px solid rgba(255,255,255,0.10)',
              borderRadius: '8px',
              padding: '1.5rem',
            }}
          >
            <h2
              style={{
                fontSize: '0.8rem',
                fontWeight: '600',
                marginBottom: '1rem',
                color: '#fff',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Save Writing Post
            </h2>
            <form onSubmit={handleWritingUpload}>
              <div
                style={{
                  marginBottom: '1rem',
                }}
              >
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.85rem',
                    fontWeight: '500',
                    color: '#ccc',
                    marginBottom: '0.4rem',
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
                    width: '100%',
                    padding: '0.75rem 1rem',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '6px',
                    color: '#fff',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                  }}
                />
              </div>
              <div
                style={{
                  marginBottom: '1rem',
                }}
              >
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.85rem',
                    fontWeight: '500',
                    color: '#ccc',
                    marginBottom: '0.4rem',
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
                    width: '100%',
                    padding: '0.75rem 1rem',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '6px',
                    color: '#fff',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                  }}
                />
              </div>
              <div
                style={{
                  marginBottom: '1rem',
                }}
              >
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.85rem',
                    fontWeight: '500',
                    color: '#ccc',
                    marginBottom: '0.4rem',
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
                    width: '100%',
                    padding: '0.75rem 1rem',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '6px',
                    color: '#fff',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                  }}
                />
              </div>
              <div
                style={{
                  marginBottom: '1rem',
                }}
              >
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.85rem',
                    fontWeight: '500',
                    color: '#ccc',
                    marginBottom: '0.4rem',
                  }}
                >
                  Category
                </label>
                <select
                  required
                  value={wCategory}
                  onChange={(e) => setWCategory(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '6px',
                    color: '#fff',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                  }}
                >
                  <option value="personal">Personal</option>
                  <option value="nature">Nature</option>
                  <option value="college">College</option>
                  <option value="landscape">Landscape</option>
                  <option value="photography">Photography</option>
                </select>
              </div>
              <div
                style={{
                  marginBottom: '1rem',
                }}
              >
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.85rem',
                    fontWeight: '500',
                    color: '#ccc',
                    marginBottom: '0.4rem',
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
                    width: '100%',
                    padding: '0.75rem 1rem',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '6px',
                    color: '#fff',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                  }}
                />
              </div>
              <div
                style={{
                  marginBottom: '1rem',
                }}
              >
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.85rem',
                    fontWeight: '500',
                    color: '#ccc',
                    marginBottom: '0.4rem',
                  }}
                >
                  Date
                </label>
                <input
                  type="datetime-local"
                  value={wDate}
                  onChange={(e) => setWDate(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '6px',
                    color: '#fff',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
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
                  marginBottom: '1rem',
                }}
              >
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.85rem',
                    fontWeight: '500',
                    color: '#ccc',
                    marginBottom: '0.4rem',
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
                    minHeight: '120px',
                    resize: 'vertical',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '6px',
                    color: '#fff',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                  }}
                />
              </div>
              <button
                type="submit"
                style={{
                  padding: '0.75rem 1.5rem',
                  background: '#fff',
                  color: '#040406',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '0.9rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  marginRight: '0.5rem',
                  marginTop: '0.5rem',
                }}
              >
                Save Writing
              </button>
            </form>
          </div>
        </div>

        <div
          className="card"
          style={{
            background: '#0a0a0e',
            border: '1px solid rgba(255,255,255,0.10)',
            borderRadius: '8px',
            padding: '1.5rem',
            marginTop: '1.5rem',
          }}
        >
          <h2
            style={{
              fontSize: '0.8rem',
              fontWeight: '600',
              marginBottom: '1rem',
              color: '#fff',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
          >
            Git Push
          </h2>
          <p
            style={{
              fontSize: '0.85rem',
              color: '#888',
              marginBottom: '1rem',
            }}
          >
            Commit all changes and push to the selected remotes. This triggers CI/CD on GitHub.
          </p>
          <form onSubmit={handleGitPush}>
            <div
              style={{
                marginBottom: '1rem',
              }}
            >
              <label
                style={{
                  display: 'block',
                  fontSize: '0.85rem',
                  fontWeight: '500',
                  color: '#ccc',
                  marginBottom: '0.4rem',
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
                  width: '100%',
                  padding: '0.75rem 1rem',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '6px',
                  color: '#fff',
                  fontSize: '1rem',
                  fontFamily: 'inherit',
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
                Push to GitHub (github)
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
                Push to GitLab (gitlab)
              </label>
            </div>
            <button
              type="submit"
              style={{
                padding: '0.75rem 1.5rem',
                background: '#fff',
                color: '#040406',
                border: 'none',
                borderRadius: '6px',
                fontSize: '0.9rem',
                fontWeight: '600',
                cursor: 'pointer',
                marginRight: '0.5rem',
                marginTop: '0.5rem',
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
                border: '1px solid rgba(255,255,255,0.3)',
                borderRadius: '6px',
                fontSize: '0.9rem',
                fontWeight: '600',
                cursor: 'pointer',
                marginTop: '0.5rem',
              }}
            >
              Back to site
            </button>
          </form>
        </div>

        {visibleWritings.length > 0 || hiddenWritings.length > 0 && (
          <div
            className="card"
            style={{
              background: '#0a0a0e',
              border: '1px solid rgba(255,255,255,0.10)',
              borderRadius: '8px',
              padding: '1.5rem',
              marginTop: '1.5rem',
            }}
          >
            <h2
              style={{
                fontSize: '0.8rem',
                fontWeight: '600',
                marginBottom: '1rem',
                color: '#fff',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Writings
            </h2>
            <div
              style={{
                fontSize: '0.85rem',
                color: '#888',
              }}
            >
              {visibleWritings.map((w) => (
                <div
                  key={w.slug}
                  style={{
                    padding: '0.4rem 0',
                    borderBottom: '1px solid rgba(255,255,255,0.05)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span>{w.title}</span>
                    <span style={{ fontSize: '0.75rem', color: '#666', background: 'rgba(255,255,255,0.1)', padding: '0.1rem 0.4rem', borderRadius: '4px' }}>{w.category}</span>
                  </div>
                  <button
                    onClick={() => handleHide('writing', w.slug, !w.hidden)}
                    style={{
                      padding: '0.2rem 0.6rem',
                      fontSize: '0.75rem',
                      borderRadius: '4px',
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
                <div style={{ fontSize: '0.75rem', color: '#666', marginTop: '0.5rem' }}>
                  {hiddenWritings.length} hidden writing(s)
                </div>
              )}
            </div>
          </div>
        )}

        {visibleImages.length > 0 || hiddenImages.length > 0 && (
          <div
            className="card"
            style={{
              background: '#0a0a0e',
              border: '1px solid rgba(255,255,255,0.10)',
              borderRadius: '8px',
              padding: '1.5rem',
              marginTop: '1.5rem',
            }}
          >
            <h2
              style={{
                fontSize: '0.8rem',
                fontWeight: '600',
                marginBottom: '1rem',
                color: '#fff',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Gallery Images
            </h2>
            <div
              style={{
                fontSize: '0.85rem',
                color: '#888',
              }}
            >
              {visibleImages.map((img) => (
                <div
                  key={img.filename}
                  style={{
                    padding: '0.4rem 0',
                    borderBottom: '1px solid rgba(255,255,255,0.05)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span>{img.title}</span>
                    <span style={{ fontSize: '0.75rem', color: '#666', background: 'rgba(255,255,255,0.1)', padding: '0.1rem 0.4rem', borderRadius: '4px' }}>{img.category}</span>
                  </div>
                  <button
                    onClick={() => handleHide('gallery', img.filename, !img.hidden)}
                    style={{
                      padding: '0.2rem 0.6rem',
                      fontSize: '0.75rem',
                      borderRadius: '4px',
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
                <div style={{ fontSize: '0.75rem', color: '#666', marginTop: '0.5rem' }}>
                  {hiddenImages.length} hidden image(s)
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
