# WikiMind 🧠

**Explore Wikipedia with Wiki-AI — your partner to understand anything, easily.**

![WikiMind Preview](public/preview.png)

WikiMind is an AI-powered Wikipedia reader that transforms how you explore and understand knowledge. Browse curated articles across Economics, Politics, and Science, with an intelligent AI assistant ready to explain complex topics in simple terms.

## ✨ Features

### 🔍 Smart Wikipedia Search
- Search any Wikipedia article directly from the homepage
- Real-time search results as you type
- Browse curated articles across three domains: Economics, Politics, and Science

### 📖 Enhanced Reading Experience
- Clean, distraction-free article layout
- Interactive table of contents for easy navigation
- Hover previews on Wikipedia links — see article summaries before clicking
- All internal links stay within WikiMind for seamless browsing

### 🤖 Wiki-AI Assistant
- Built-in AI chatbot on every article page
- Highlight any text and click "Explain Selection" for instant explanations
- Ask questions about the article and get helpful answers
- Powered by Google's Gemini AI

### 🎲 Discover New Knowledge
- Random curated articles on each page refresh
- Click any category to explore 20+ articles in that domain
- Fresh content every time you visit

## 🛠️ Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **AI**: Google Gemini API
- **Data Source**: Wikipedia REST API

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Google Gemini API key

### Installation

1. Clone the repository:
```bash
git clone https://github.com/alecbideri/wikimind.git
cd wikimind
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env.local` file with your Gemini API key:
```env
GEMINI_API_KEY=your_api_key_here
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📁 Project Structure

```
wikimind/
├── app/
│   ├── api/           # API routes (curated, search, chat, etc.)
│   ├── read/[title]/  # Article reading page
│   └── page.tsx       # Homepage
├── components/
│   ├── ui/            # shadcn/ui components
│   └── wiki-link-preview.tsx  # Hover preview component
├── lib/
│   ├── gemini.ts      # Gemini AI integration
│   └── wikipedia.ts   # Wikipedia API helpers
└── public/
```

## 🤝 Contributing

Contributions are welcome! Feel free to open issues or submit pull requests.

## 📄 License

MIT License — feel free to use this project for learning or building your own applications.

---

Built with ❤️ using Next.js and Google Gemini AI
