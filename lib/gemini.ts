import { GoogleGenAI } from '@google/genai';

const MODEL = 'gemini-2.0-flash';

// Chat with custom API key (BYOK)
export async function chatWithGeminiKey(
  message: string,
  context: string,
  history: { role: 'user' | 'assistant'; content: string }[] = [],
  customApiKey: string
): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: customApiKey });

  const systemContext = `You are WikiMind, an AI assistant that helps users understand Wikipedia content. Use the following article context to answer questions accurately. Be helpful, accurate, and cite information from the context when possible.

ARTICLE CONTEXT:
${context}`;

  // Build the conversation prompt
  let conversationPrompt = systemContext + '\n\n';

  // Add history
  for (const msg of history) {
    conversationPrompt += `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}\n\n`;
  }

  // Add current message
  conversationPrompt += `User: ${message}\n\nAssistant:`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: conversationPrompt,
    });
    return response.text || '';
  } catch (error) {
    console.error('Gemini chat error:', error);
    throw error;
  }
}
