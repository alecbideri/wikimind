import { NextRequest, NextResponse } from 'next/server';
import { getArticleSummary } from '@/lib/wikipedia';
import { generateFlashcards } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  try {
    const { title, count = 5 } = await request.json();

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const content = await getArticleSummary(title);
    if (!content) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }

    const flashcards = await generateFlashcards(content, count);
    return NextResponse.json({ title, flashcards });
  } catch (error) {
    console.error('Flashcards API error:', error);
    return NextResponse.json({ error: 'Failed to generate flashcards' }, { status: 500 });
  }
}
