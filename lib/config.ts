// Environment configuration
export const config = {
  gemini: {
    apiKey: process.env.GEMINI_API_KEY || '',
    model: 'gemini-2.5-flash-preview-04-17',
  },
  app: {
    name: 'WikiMind',
    description: 'AI-Powered Knowledge Platform',
  },
};
