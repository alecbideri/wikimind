import { NextRequest, NextResponse } from 'next/server';
import { getFullArticle } from '@/lib/wikipedia';
import { chat } from '@/lib/deepseek';

export async function POST(request: NextRequest) {
  try {
    const { message, title, content: directContent, history = [] } = await request.json();

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    // Use direct content if provided, otherwise fetch full article
    let context = directContent || '';

    if (!context && title) {
      const article = await getFullArticle(title);
      if (article) {
        // Combine sections into context (limit to avoid token limits)
        context = article.sections
          .map(s => `## ${s.title}\n${s.content.replace(/<[^>]*>/g, '')}`)
          .join('\n\n')
          .slice(0, 10000);
      }
    }

    const response = await chat(message, context, history);
    return NextResponse.json({ response });
  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json({ error: 'Chat failed' }, { status: 500 });
  }
}
