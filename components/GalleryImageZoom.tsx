"use client";

interface GalleryImageZoomProps {
  imageUrl: string;
  alt: string;
}

export default function GalleryImageZoom({ imageUrl, alt }: GalleryImageZoomProps) {
  return (
    <figure className="gallery-image-figure">
      <div className="gallery-image-wrapper">
        <img
          src={imageUrl}
          alt={alt}
          className="gallery-image-main"
          onClick={() => {
            window.open(imageUrl, "_blank", "noopener,noreferrer");
          }}
        />
      </div>
    </figure>
  );
}
