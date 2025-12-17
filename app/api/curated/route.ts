import { NextResponse } from 'next/server';
import { getArticle } from '@/lib/wikipedia';

// Curated list of articles by category
const CURATED_ARTICLES = {
  economics: [
    'Inflation',
    'Stock market',
    'Cryptocurrency',
    'Federal Reserve',
  ],
  politics: [
    'Democracy',
    'United Nations',
    'European Union',
  ],
  science: [
    'Artificial intelligence',
    'Climate change',
    'Quantum computing',
  ],
};

export async function GET() {
  try {
    const articles = [];

    // Fetch all curated articles
    for (const [category, titles] of Object.entries(CURATED_ARTICLES)) {
      for (const title of titles) {
        try {
          const article = await getArticle(title);
          if (article) {
            articles.push({
              category,
              title: article.title,
              summary: article.summary?.slice(0, 250) + (article.summary?.length > 250 ? '...' : ''),
              url: article.url,
              image: article.image,
            });
          }
        } catch (error) {
          console.error(`Failed to fetch ${title}:`, error);
        }
      }
    }

    return NextResponse.json({ articles });
  } catch (error) {
    console.error('Curated API error:', error);
    return NextResponse.json({ articles: [] }, { status: 500 });
  }
}
