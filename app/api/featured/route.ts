import { NextResponse } from 'next/server';
import { getFeaturedArticle, getRandomArticles } from '@/lib/wikipedia';

// API route to get featured content for the homepage
export async function GET() {
  try {
    // Try to get today's featured article
    const featured = await getFeaturedArticle();

    // Get some random articles as well
    const random = await getRandomArticles(3);

    const articles = featured ? [featured, ...random] : random;

    return NextResponse.json({
      articles: articles.map((a) => ({
        title: a.title,
        summary: a.summary?.slice(0, 200) + (a.summary?.length > 200 ? '...' : ''),
        url: a.url,
        image: a.image,
      })),
    });
  } catch (error) {
    console.error('Featured API error:', error);
    return NextResponse.json({ articles: [] }, { status: 500 });
  }
}
