import { NextRequest, NextResponse } from 'next/server';
import { getSession, requireAuth } from '@/lib/auth';
import { getGalleryImages, getGalleryImageSync } from '@/lib/content';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const images = await getGalleryImages();
    // Attach hidden status by reading local metadata
    const imagesWithHidden = images.map((img) => {
      const local = getGalleryImageSync(img.filename);
      return {
        ...img,
        hidden: local?.hidden ?? false,
      };
    });

    return NextResponse.json({ images: imagesWithHidden });
  } catch (error) {
    console.error('Dashboard gallery GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
