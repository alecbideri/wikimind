import { NextRequest, NextResponse } from 'next/server';
import { searchWikipedia, getArticle } from '@/lib/wikipedia';

// Category search terms to find random interesting articles
const CATEGORY_SEARCH_TERMS: Record<string, string[]> = {
  economics: [
    'economic policy',
    'financial markets',
    'monetary policy',
    'international trade',
    'economic growth',
    'inflation rate',
    'central banking',
    'stock exchange',
    'cryptocurrency market',
    'fiscal policy',
  ],
  politics: [
    'democracy',
    'political system',
    'international relations',
    'government policy',
    'political party',
    'elections',
    'diplomacy',
    'geopolitics',
    'legislature',
    'constitutional law',
  ],
  science: [
    'scientific discovery',
    'artificial intelligence',
    'space exploration',
    'quantum physics',
    'biotechnology',
    'climate research',
    'medical research',
    'astrophysics',
    'neuroscience',
    'renewable energy technology',
  ],
};

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const category = searchParams.get('category');
  const limit = parseInt(searchParams.get('limit') || '4');

  try {
    const articles: {
      category: string;
      title: string;
      summary: string;
      url: string;
      image?: string;
    }[] = [];

    // If a specific category is requested, fetch more articles from that category
    if (category && CATEGORY_SEARCH_TERMS[category]) {
      const searchTerms = shuffleArray(CATEGORY_SEARCH_TERMS[category]);
      const articlesPerTerm = Math.ceil(limit / 3);
      const seenTitles = new Set<string>();

      // Use multiple search terms to get variety
      for (const term of searchTerms.slice(0, 3)) {
        try {
          const searchResults = await searchWikipedia(term, articlesPerTerm + 2);

          for (const result of searchResults) {
            if (articles.length >= limit) break;
            if (seenTitles.has(result.title)) continue;
            seenTitles.add(result.title);

            try {
              const article = await getArticle(result.title);
              if (article && article.summary && article.summary.length > 50) {
                articles.push({
                  category,
                  title: article.title,
                  summary: article.summary.slice(0, 250) + (article.summary.length > 250 ? '...' : ''),
                  url: article.url,
                  image: article.image,
                });
              }
            } catch (e) {
              console.error(`Failed to fetch article ${result.title}:`, e);
            }
          }
        } catch (e) {
          console.error(`Search failed for ${term}:`, e);
        }

        if (articles.length >= limit) break;
      }
    } else {
      // Fetch random articles from each category for the homepage
      for (const [cat, searchTerms] of Object.entries(CATEGORY_SEARCH_TERMS)) {
        // Pick a random search term
        const randomTerm = searchTerms[Math.floor(Math.random() * searchTerms.length)];

        try {
          const searchResults = await searchWikipedia(randomTerm, 6);
          // Shuffle and pick a few
          const shuffledResults = shuffleArray(searchResults).slice(0, Math.ceil(limit / 3));

          for (const result of shuffledResults) {
            try {
              const article = await getArticle(result.title);
              if (article && article.summary && article.summary.length > 50) {
                articles.push({
                  category: cat,
                  title: article.title,
                  summary: article.summary.slice(0, 250) + (article.summary.length > 250 ? '...' : ''),
                  url: article.url,
                  image: article.image,
                });
              }
            } catch (e) {
              console.error(`Failed to fetch ${result.title}:`, e);
            }
          }
        } catch (e) {
          console.error(`Search failed for ${randomTerm}:`, e);
        }
      }

      // Shuffle the final array for variety on homepage
      articles.sort(() => Math.random() - 0.5);
    }

    return NextResponse.json({ articles });
  } catch (error) {
    console.error('Curated API error:', error);
    return NextResponse.json({ articles: [] }, { status: 500 });
  }
}
