import OpenAI from 'openai';

const openai = new OpenAI({
  baseURL: 'https://api.deepseek.com',
  apiKey: process.env.DEEPSEEK_API_KEY || '',
});

const MODEL = 'deepseek-chat';

// Generate text response
export async function generateText(prompt: string): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [{ role: 'user', content: prompt }],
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
export async function generateFlashcards(content: string, count = 5): Promise<{ question: string; answer: string; hint?: string }[]> {
  const prompt = `You are an expert educator creating study flashcards. Analyze the following content and create ${count} high-quality flashcards that test understanding of key concepts.

CONTENT:
${content}

INSTRUCTIONS:
- Create questions that test understanding, not just recall
- Answers should be concise but complete
- Include a helpful hint for difficult concepts
- Focus on the most important information

Return ONLY a JSON array with no markdown formatting. Each object must have:
- "question": The question to ask
- "answer": The complete answer
- "hint": A subtle clue to help remember (optional)

Example format:
[{"question": "What is...?", "answer": "It is...", "hint": "Think about..."}]`;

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
  explanation: string;
}[]> {
  const prompt = `You are an expert educator creating a multiple-choice quiz. Analyze the following content and create ${count} challenging but fair quiz questions.

CONTENT:
${content}

INSTRUCTIONS:
- Questions should test understanding, not just memorization
- All 4 options should be plausible (no obviously wrong answers)
- Include a clear explanation for why the correct answer is right
- Focus on the most important concepts

Return ONLY a JSON array with no markdown formatting. Each object must have:
- "question": The quiz question
- "options": Array of exactly 4 answer choices
- "correctIndex": Index (0-3) of the correct answer
- "explanation": Brief explanation of why this answer is correct

Example format:
[{"question": "What...?", "options": ["A", "B", "C", "D"], "correctIndex": 0, "explanation": "A is correct because..."}]`;

  try {
    const response = await generateText(prompt);
    const cleaned = response.replace(/```json\n?|\n?```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (error) {
    console.error('Quiz generation error:', error);
    return [];
  }
}

// Chat with context
export async function chat(
  message: string,
  context: string,
  history: { role: 'user' | 'assistant'; content: string }[] = []
): Promise<string> {
  const systemContext = `You are WikiMind, an AI assistant that helps users understand Wikipedia content. Use the following article context to answer questions accurately. Be helpful, accurate, and cite information from the context when possible.

ARTICLE CONTEXT:
${context}`;

  // Build messages array for OpenAI-compatible API
  const messages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [
    { role: 'system', content: systemContext },
  ];

  // Add history
  for (const msg of history) {
    messages.push({ role: msg.role, content: msg.content });
  }

  // Add current message
  messages.push({ role: 'user', content: message });

  try {
    const response = await openai.chat.completions.create({
      model: MODEL,
      messages,
    });
    return response.choices[0]?.message?.content || '';
  } catch (error) {
    console.error('Chat error:', error);
    throw error;
  }
}

// Chat with custom API key (BYOK)
export async function chatWithCustomKey(
  message: string,
  context: string,
  history: { role: 'user' | 'assistant'; content: string }[] = [],
  customApiKey: string
): Promise<string> {
  const customClient = new OpenAI({
    baseURL: 'https://api.deepseek.com',
    apiKey: customApiKey,
  });

  const systemContext = `You are WikiMind, an AI assistant that helps users understand Wikipedia content. Use the following article context to answer questions accurately. Be helpful, accurate, and cite information from the context when possible.

ARTICLE CONTEXT:
${context}`;

  const messages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [
    { role: 'system', content: systemContext },
  ];

  for (const msg of history) {
    messages.push({ role: msg.role, content: msg.content });
  }

  messages.push({ role: 'user', content: message });

  try {
    const response = await customClient.chat.completions.create({
      model: MODEL,
      messages,
    });
    return response.choices[0]?.message?.content || '';
  } catch (error) {
    console.error('Chat with custom key error:', error);
    throw error;
  }
}
