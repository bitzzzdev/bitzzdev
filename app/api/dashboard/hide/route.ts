import { NextRequest, NextResponse } from 'next/server';
import { getSession, requireAuth } from '@/lib/auth';
import { hideGalleryImage, hideWritingPost } from '@/lib/content';

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { type, identifier, hidden } = await request.json();

    if (!type || !identifier || hidden === undefined) {
      return NextResponse.json({ error: 'type, identifier, and hidden are required' }, { status: 400 });
    }

    if (type === 'gallery') {
      hideGalleryImage(identifier, hidden);
    } else if (type === 'writing') {
      hideWritingPost(identifier, hidden);
    } else {
      return NextResponse.json({ error: 'Invalid type. Use "gallery" or "writing".' }, { status: 400 });
    }

    return NextResponse.json({ success: true, type, identifier, hidden });
  } catch (error) {
    console.error('Hide error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
