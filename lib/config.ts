// Environment configuration
export const config = {
  deepseek: {
    apiKey: process.env.DEEPSEEK_API_KEY || '',
    model: 'deepseek-chat',
  },
  app: {
    name: 'WikiMind',
    description: 'AI-Powered Knowledge Platform',
  },
};
