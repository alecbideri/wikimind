import OpenAI from 'openai';

// DeepSeek uses OpenAI-compatible API
const openai = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY || '',
  baseURL: 'https://api.deepseek.com',
});

const MODEL = 'deepseek-chat';

// Generate text response
export async function generateText(prompt: string): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 2000,
    });
    return response.choices[0]?.message?.content || '';
  } catch (error) {
    console.error('DeepSeek generateText error:', error);
    throw error;
  }
}

// Summarize content
export async function summarize(content: string, style: 'tldr' | 'short' | 'detailed' = 'short'): Promise<string> {
  const prompts = {
    tldr: `Provide a TL;DR summary in 1-2 sentences:\n\n${content}`,
    short: `Summarize this in one paragraph:\n\n${content}`,
    detailed: `Provide a detailed summary with key points:\n\n${content}`,
  };

  return generateText(prompts[style]);
}

// Generate flashcards from content
export async function generateFlashcards(content: string, count = 5): Promise<{ question: string; answer: string }[]> {
  const prompt = `Generate ${count} flashcards from this content. Return as JSON array with "question" and "answer" fields only, no markdown code blocks:

${content}`;

  try {
    const response = await generateText(prompt);
    const cleaned = response.replace(/```json\n?|\n?```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (error) {
    console.error('Flashcard generation error:', error);
    return [];
  }
}

// Generate quiz questions
export async function generateQuiz(content: string, count = 5): Promise<{
  question: string;
  options: string[];
  correctIndex: number;
}[]> {
  const prompt = `Generate ${count} multiple choice quiz questions from this content. Return as JSON array with "question", "options" (array of 4 choices), and "correctIndex" (0-3) fields only, no markdown code blocks:

${content}`;

  try {
    const response = await generateText(prompt);
    const cleaned = response.replace(/```json\n?|\n?```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (error) {
    console.error('Quiz generation error:', error);
    return [];
  }
}

// Extract entities for knowledge graph
export async function extractEntities(content: string): Promise<{
  entities: { name: string; type: string }[];
  relationships: { from: string; to: string; relation: string }[];
}> {
  const prompt = `Extract entities and relationships from this content for a knowledge graph. Return as JSON with "entities" (array of {name, type}) and "relationships" (array of {from, to, relation}), no markdown code blocks:

${content}`;

  try {
    const response = await generateText(prompt);
    const cleaned = response.replace(/```json\n?|\n?```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (error) {
    console.error('Entity extraction error:', error);
    return { entities: [], relationships: [] };
  }
}

// Chat with context
export async function chat(
  message: string,
  context: string,
  history: { role: 'user' | 'assistant'; content: string }[] = []
): Promise<string> {
  const systemPrompt = `You are WikiMind, an AI assistant that helps users understand Wikipedia content. Use the following context to answer questions accurately:

CONTEXT:
${context}

Be helpful, accurate, and cite information from the context when possible.`;

  const messages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [
    { role: 'system', content: systemPrompt },
    ...history.map((h) => ({
      role: h.role as 'user' | 'assistant',
      content: h.content,
    })),
    { role: 'user', content: message },
  ];

  try {
    const response = await openai.chat.completions.create({
      model: MODEL,
      messages,
      max_tokens: 2000,
    });
    return response.choices[0]?.message?.content || '';
  } catch (error) {
    console.error('Chat error:', error);
    throw error;
  }
}

// Cross-reference multiple articles
export async function crossReference(articles: { title: string; content: string }[]): Promise<string> {
  const articleTexts = articles.map((a) => `## ${a.title}\n${a.content}`).join('\n\n---\n\n');

  const prompt = `Analyze these Wikipedia articles and find:
1. Common themes and connections
2. Contradictions or differences
3. Key relationships between topics

Articles:
${articleTexts}

Provide a structured analysis.`;

  return generateText(prompt);
}
