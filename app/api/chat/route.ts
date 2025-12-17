import { NextRequest, NextResponse } from 'next/server';
import { getArticleSummary } from '@/lib/wikipedia';
import { chat } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  try {
    const { message, title, history = [] } = await request.json();

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    let context = '';
    if (title) {
      context = await getArticleSummary(title);
    }

    const response = await chat(message, context, history);
    return NextResponse.json({ response });
  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json({ error: 'Chat failed' }, { status: 500 });
  }
}
