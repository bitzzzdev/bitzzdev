import { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import JsonLd from '@/components/JsonLd';
import GalleryGrid from '@/components/GalleryGrid';
import { getGalleryImages, getGalleryCategories } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Gallery | Dev Borah',
  description: 'A curated gallery of screenshots, diagrams, and visual work from projects and experiments.',
  alternates: { canonical: 'https://bitz.is-a.dev/gallery' },
  openGraph: {
    type: 'website',
    url: 'https://bitz.is-a.dev/gallery',
    siteName: 'Bitz: Dev Borah',
    title: 'Gallery | Dev Borah',
    description: 'Screenshots, diagrams, and visual work from projects and experiments.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Gallery | Dev Borah',
    description: 'A curated gallery of visual work from projects and experiments.',
  },
};

export default async function GalleryPage() {
  const images = await getGalleryImages();
  const categories = await getGalleryCategories();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ImageGallery',
        '@id': 'https://bitz.is-a.dev/gallery#gallery',
        name: 'Gallery',
        description: 'A curated gallery of screenshots, diagrams, and visual work from projects and experiments.',
        image: images.filter(img => img.indexable).map(img => `https://bitz.is-a.dev/gallery/${img.filename}`),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://bitz.is-a.dev' },
          { '@type': 'ListItem', position: 2, name: 'Gallery', item: 'https://bitz.is-a.dev/gallery' },
        ],
      },
    ],
  };

  return (
    <>
      <div className="rails" aria-hidden="true" />
      <SiteHeader base="/" />

      <main>
        <JsonLd data={jsonLd} />
        <section className="am-section gallery-page" aria-labelledby="gallery-heading">
          <div className="am-inner">
            <div className="am-section-head">
              <span className="am-eyebrow">/VISUAL</span>
              <h1 className="am-h2" id="gallery-heading">Gallery</h1>
              <p className="am-desc">
                Screenshots, diagrams, architecture sketches, and visual artifacts from projects and experiments.
                {images.length} images across {categories.length} categories.
              </p>
            </div>

            <GalleryGrid images={images} categories={categories} />
          </div>
        </section>
      </main>

      <SiteFooter />

    </>
  );
}
