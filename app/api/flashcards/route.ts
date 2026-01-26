import { NextRequest, NextResponse } from 'next/server';
import { getFullArticle } from '@/lib/wikipedia';
import { generateFlashcards } from '@/lib/deepseek';

export async function POST(request: NextRequest) {
  try {
    const { title, content: directContent, count = 5 } = await request.json();

    // Use direct content if provided (for section-specific flashcards)
    // Otherwise fetch full article content
    let content = directContent;

    if (!content) {
      if (!title) {
        return NextResponse.json({ error: 'Title or content is required' }, { status: 400 });
      }

      const article = await getFullArticle(title);
      if (!article) {
        return NextResponse.json({ error: 'Article not found' }, { status: 404 });
      }

      // Combine all sections into full content (limit to avoid token limits)
      content = article.sections
        .map(s => `${s.title}\n${s.content.replace(/<[^>]*>/g, '')}`)
        .join('\n\n')
        .slice(0, 8000); // Limit content length
    }

    const flashcards = await generateFlashcards(content, count);
    return NextResponse.json({ title, flashcards });
  } catch (error) {
    console.error('Flashcards API error:', error);
    return NextResponse.json({ error: 'Failed to generate flashcards' }, { status: 500 });
  }
}
