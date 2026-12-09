import GalleryImage from '@/components/GalleryImage';

interface GalleryImageZoomProps {
  imageUrl: string;
  alt: string;
  width?: number;
  height?: number;
}

export default function GalleryImageZoom({ imageUrl, alt, width, height }: GalleryImageZoomProps) {
  return (
    <figure className="gallery-image-figure">
      <a href={imageUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open original image: ${alt}`}>
        <GalleryImage src={imageUrl} alt={alt} placement="detail" className="gallery-image-main" width={width} height={height} />
      </a>
    </figure>
  );
}
