import { getImageProps } from 'next/image';
import { canOptimizeGalleryImage } from '@/lib/gallery-images';

const sizes = {
  home: 'auto, (max-width: 360px) 100vw, (max-width: 520px) 50vw, (max-width: 768px) 33vw, 250px',
  grid: 'auto, (max-width: 631px) 100vw, (max-width: 975px) 50vw, (max-width: 1200px) 33vw, (max-width: 1223px) 50vw, (max-width: 1519px) 33vw, 350px',
  detail: '(max-width: 480px) calc(100vw - 42px), (max-width: 768px) calc(100vw - 58px), (max-width: 1200px) calc(100vw - 106px), (max-width: 1728px) calc(100vw - 354px), 1374px',
};

interface GalleryImageProps {
  src: string;
  alt: string;
  placement: keyof typeof sizes;
  className?: string;
  width?: number;
  height?: number;
}

export default function GalleryImage({
  src, alt, placement, className, width, height,
}: GalleryImageProps) {
  const detail = placement === 'detail';
  const hasDimensions = width && height && width > 0 && height > 0;
  const options = {
    src,
    alt,
    className,
    sizes: sizes[placement],
    loading: detail ? 'eager' : 'lazy',
    // Next needs dimensions to generate srcset. Only render known dimensions.
    width: hasDimensions ? width : 1,
    height: hasDimensions ? height : 1,
    unoptimized: !canOptimizeGalleryImage(src),
  } as const;
  const { props } = getImageProps({ ...options, quality: detail ? 72 : 55 });
  const image = (
    <img
      {...props}
      width={hasDimensions ? width : undefined}
      height={hasDimensions ? height : undefined}
    />
  );

  if (!detail || options.unoptimized) return image;

  const { props: mobile } = getImageProps({ ...options, quality: 60 });
  return (
    <picture>
      <source media="(max-width: 768px)" sizes={mobile.sizes} srcSet={mobile.srcSet} />
      {image}
    </picture>
  );
}
