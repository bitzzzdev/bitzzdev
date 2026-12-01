"use client";

import { useState, useRef, useEffect } from 'react';

interface GalleryImageZoomProps {
  imageUrl: string;
  alt: string;
  title: string;
  description: string | undefined;
  date: string;
  tags: string[];
}

export default function GalleryImageZoom({ imageUrl, alt, title, description, date, tags }: GalleryImageZoomProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Reset fullscreen state when image changes
  const prevImageUrl = useRef(imageUrl);
  useEffect(() => {
    if (prevImageUrl.current !== imageUrl) {
      prevImageUrl.current = imageUrl;
      setIsFullscreen(false);
    }
  }, [imageUrl]);

  return (
    <figure className="gallery-image-figure">
      <div className={`gallery-image-wrapper ${isFullscreen ? 'is-fullscreen' : ''}`}>
        <button
          className={`gallery-image-zoom ${isFullscreen ? 'is-fullscreen' : ''}`}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'View image in fullscreen'}
          onClick={() => setIsFullscreen(!isFullscreen)}
        >
          {isFullscreen ? '✕' : '⛶'}
        </button>
        <img
          src={imageUrl}
          alt={alt}
          className={`gallery-image-main ${isFullscreen ? 'is-fullscreen' : ''}`}
        />
      </div>

      {isFullscreen && (
        <div className="gallery-fullscreen-overlay">
          <button
            className="gallery-fullscreen-close"
            onClick={() => setIsFullscreen(false)}
            aria-label="Exit fullscreen"
          >
            ✕
          </button>
          <div className="gallery-fullscreen-content">
            <img
              src={imageUrl}
              alt={alt}
              className="gallery-fullscreen-image"
            />
            <div className="gallery-fullscreen-meta">
              <h2 className="gallery-fullscreen-title">{title}</h2>
              {description && <p className="gallery-fullscreen-desc">{description}</p>}
              <div className="gallery-fullscreen-meta-row">
                <time dateTime={date}>{new Date(date).toLocaleDateString()}</time>
                {tags.length > 0 && (
                  <div className="gallery-fullscreen-tags">
                    {tags.map(tag => (
                      <span key={tag} className="repo-tag">{tag}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </figure>
  );
}
