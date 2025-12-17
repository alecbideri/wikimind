import { NextRequest, NextResponse } from 'next/server';
import { getArticle } from '@/lib/wikipedia';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ title: string }> }
) {
  const { title } = await params;

  if (!title) {
    return NextResponse.json({ error: 'Title is required' }, { status: 400 });
  }

  try {
    const article = await getArticle(decodeURIComponent(title));
    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }
    return NextResponse.json(article);
  } catch (error) {
    console.error('Article API error:', error);
    return NextResponse.json({ error: 'Failed to fetch article' }, { status: 500 });
  }
}
