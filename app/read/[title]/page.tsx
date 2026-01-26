'use client';

import { useState, useEffect, use, useCallback } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import { ArrowLeft, ExternalLink, Loader2, List, X, BookOpen, Brain, Sparkles, MessageCircle, Send, Lightbulb, GraduationCap, Trophy, Layers, FileText, Zap, Key, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { WikiContent } from '@/components/wiki-link-preview';
import { QuizPanel } from '@/components/quiz-panel';
import { FlashcardStack } from '@/components/flashcard-stack';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface Section {
  id: string;
  title: string;
  level: number;
  content: string;
}

interface Article {
  title: string;
  summary: string;
  image?: string;
  url: string;
  sections: Section[];
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

const funFacts = [
  "Wikipedia has over 60 million articles in 300+ languages",
  "The first Wikipedia article was posted on January 15, 2001",
  "Wikipedia is the 7th most visited website in the world",
  "Over 280,000 editors contribute to Wikipedia monthly",
  "English Wikipedia has over 6.7 million articles",
  "Wikipedia is available in over 300 languages",
  "The longest Wikipedia article is about the United States",
  "Wikipedia gets about 1.7 billion unique visitors per month",
];

export default function ReadPage({ params }: { params: Promise<{ title: string }> }) {
  const { title } = use(params);
  const [article, setArticle] = useState<Article | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showToc, setShowToc] = useState(false);
  const [activeSection, setActiveSection] = useState('introduction');
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [funFactIndex, setFunFactIndex] = useState(0);

  // Chat state
  const [showChat, setShowChat] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [selectedText, setSelectedText] = useState('');

  // Study panel state
  const [showStudy, setShowStudy] = useState(false);
  const [activeStudyTab, setActiveStudyTab] = useState<'quiz' | 'flashcards'>('quiz');

  // BYOK (Bring Your Own Key) state
  const [showByok, setShowByok] = useState(true);
  const [customApiKey, setCustomApiKey] = useState('');
  const [isKeySet, setIsKeySet] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<'deepseek' | 'gemini'>('deepseek');

  useEffect(() => {
    loadArticle();
  }, [title]);

  useEffect(() => {
    if (isLoading) {
      const interval = setInterval(() => {
        setFunFactIndex((prev) => (prev + 1) % funFacts.length);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [isLoading]);

  useEffect(() => {
    if (isLoading) {
      setLoadingProgress(0);
      const interval = setInterval(() => {
        setLoadingProgress((prev) => {
          if (prev >= 90) return prev;
          return prev + Math.random() * 15;
        });
      }, 500);
      return () => clearInterval(interval);
    } else {
      setLoadingProgress(100);
    }
  }, [isLoading]);

  useEffect(() => {
    const handleScroll = () => {
      const sections = document.querySelectorAll('[data-section]');
      let current = 'introduction';

      sections.forEach((section) => {
        const rect = section.getBoundingClientRect();
        if (rect.top <= 100) {
          current = section.getAttribute('data-section') || current;
        }
      });

      setActiveSection(current);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Handle text selection
  useEffect(() => {
    const handleSelection = () => {
      const selection = window.getSelection();
      if (selection && selection.toString().trim().length > 0) {
        setSelectedText(selection.toString().trim());
      }
    };

    document.addEventListener('mouseup', handleSelection);
    return () => document.removeEventListener('mouseup', handleSelection);
  }, []);

  const loadArticle = async () => {
    setIsLoading(true);
    try {
      const decodedTitle = decodeURIComponent(title);
      const res = await fetch(`/api/read/${encodeURIComponent(decodedTitle)}`);
      if (res.ok) {
        const data = await res.json();
        setArticle(data);
        // Add welcome message
        setMessages([{
          id: '1',
          role: 'assistant',
          content: `👋 Hi! I'm **Wiki-AI**, your Wikipedia reading companion for **${data.title}**.\n\n**Tip:** Highlight any text in the article, then click "Explain Selection" to have me explain it!\n\nYou can also ask me any questions about this topic.`
        }]);
      }
    } catch (error) {
      console.error('Failed to load article:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const scrollToSection = (sectionId: string) => {
    const element = document.querySelector(`[data-section="${sectionId}"]`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setShowToc(false);
  };

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isSending) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: content.trim(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          title: article?.title || decodeURIComponent(title),
          customApiKey: isKeySet ? customApiKey : undefined,
          provider: isKeySet ? selectedProvider : undefined,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const assistantMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: data.response || 'Sorry, I could not generate a response.',
        };
        setMessages(prev => [...prev, assistantMessage]);
      } else {
        throw new Error('Failed to get response');
      }
    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '❌ Sorry, I encountered an error. Please try again.',
      }]);
    } finally {
      setIsSending(false);
    }
  }, [isSending, article, title]);

  const explainSelection = () => {
    if (selectedText) {
      sendMessage(`Please explain this in simple terms:\n\n"${selectedText}"`);
      setSelectedText('');
    }
  };

  // Quick summarize function
  const summarizeArticle = (style: 'tldr' | 'short' | 'detailed') => {
    const prompts = {
      tldr: `Give me a TL;DR summary of this article in 2-3 sentences.`,
      short: `Summarize the key points of this article in one paragraph.`,
      detailed: `Provide a detailed summary of this article with the main points, key facts, and important takeaways formatted with bullet points.`,
    };
    sendMessage(prompts[style]);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] px-4">
        <div className="relative mb-8">
          <div className="absolute inset-0 animate-ping opacity-20">
            <Brain className="h-20 w-20 text-accent-blue" />
          </div>
          <div className="relative animate-pulse">
            <Brain className="h-20 w-20 text-accent-blue" />
          </div>
          <div className="absolute -top-2 -right-2">
            <Sparkles className="h-6 w-6 text-yellow-500 animate-bounce" />
          </div>
        </div>

        <h2 className="text-xl font-semibold mb-2 text-center">
          Loading {decodeURIComponent(title)}
        </h2>
        <p className="text-sm text-muted-foreground mb-6 flex items-center">
          <BookOpen className="h-4 w-4 mr-2" />
          Fetching knowledge from Wikipedia
          <span className="inline-flex ml-1">
            <span className="animate-bounce" style={{ animationDelay: '0ms' }}>.</span>
            <span className="animate-bounce" style={{ animationDelay: '150ms' }}>.</span>
            <span className="animate-bounce" style={{ animationDelay: '300ms' }}>.</span>
          </span>
        </p>

        <div className="w-full max-w-md mb-6">
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-500 ease-out"
              style={{ width: `${loadingProgress}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground mt-2 text-center">
            {loadingProgress < 30 && "Connecting to Wikipedia..."}
            {loadingProgress >= 30 && loadingProgress < 60 && "Fetching article sections..."}
            {loadingProgress >= 60 && loadingProgress < 90 && "Processing content..."}
            {loadingProgress >= 90 && "Almost there..."}
          </p>
        </div>

        <Card className="border-0 bg-card/50 p-4 max-w-md">
          <p className="text-xs text-muted-foreground text-center">
            <span className="text-accent-blue font-medium">Did you know?</span>
            <br />
            <span className="transition-opacity duration-500">{funFacts[funFactIndex]}</span>
          </p>
        </Card>

        <Link href="/" className="mt-6">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" /> Cancel
          </Button>
        </Link>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="text-center py-20">
        <h2 className="text-xl font-semibold mb-4">Article not found</h2>
        <Link href="/">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Home
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Mobile TOC Toggle */}
      <Button
        variant="outline"
        size="icon"
        className="fixed bottom-3 left-3 z-50 lg:hidden shadow-lg h-12 w-12 shrink-0"
        onClick={() => setShowToc(!showToc)}
      >
        {showToc ? <X className="h-5 w-5" /> : <List className="h-5 w-5" />}
      </Button>

      {/* Mobile Chat Toggle */}
      <Button
        variant="default"
        size="icon"
        className="fixed bottom-3 right-3 z-50 lg:hidden shadow-lg h-12 w-12 shrink-0"
        onClick={() => setShowChat(!showChat)}
      >
        <MessageCircle className="h-5 w-5" />
      </Button>

      {/* Selection Explain Button */}
      {selectedText && (
        <div className="fixed bottom-[4.5rem] right-3 z-50 lg:bottom-4 lg:right-[340px]">
          <Button
            size="sm"
            onClick={explainSelection}
            className="shadow-lg bg-violet-600 hover:bg-violet-700 text-xs"
          >
            <Lightbulb className="h-4 w-4 mr-1" />
            Explain
          </Button>
        </div>
      )}

      {/* Mobile TOC Overlay */}
      {showToc && (
        <div className="fixed inset-0 bg-black/80 z-40 lg:hidden" onClick={() => setShowToc(false)}>
          <Card className="absolute bottom-[4.5rem] left-2 right-2 max-h-[60vh] overflow-auto border-0 bg-card p-4">
            <h3 className="font-semibold mb-3">Contents</h3>
            <nav className="space-y-1">
              {article.sections.map((section) => (
                <button
                  key={section.id}
                  onClick={() => scrollToSection(section.id)}
                  className={`block w-full text-left text-sm py-1 transition-colors ${section.level > 1 ? 'pl-4' : ''
                    } ${activeSection === section.id
                      ? 'text-accent-blue font-medium'
                      : 'text-muted-foreground hover:text-foreground'
                    }`}
                >
                  {section.title}
                </button>
              ))}
            </nav>
          </Card>
        </div>
      )}

      {/* Mobile Chat Overlay */}
      {showChat && (
        <div className="fixed inset-0 bg-black/80 z-40 lg:hidden" onClick={() => setShowChat(false)}>
          <Card
            className="absolute bottom-[4.5rem] left-2 right-2 h-[65vh] border-0 bg-card flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-border flex items-center gap-2">
              <Brain className="h-5 w-5 text-accent-blue" />
              <span className="font-semibold">Wiki-AI</span>
            </div>
            <ScrollArea className="flex-1 p-3">
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`${msg.role === 'user' ? 'ml-8' : 'mr-8'}`}
                  >
                    <div
                      className={`p-3 text-sm rounded-lg ${msg.role === 'user'
                        ? 'bg-primary text-primary-foreground ml-auto'
                        : 'bg-muted'
                        }`}
                    >
                      {msg.role === 'assistant' ? (
                        <div className="prose dark:prose-invert prose-sm max-w-none [&_p]:mb-2 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_code]:bg-muted-foreground/20 [&_code]:px-1 [&_pre]:bg-muted [&_pre]:p-2">
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                      ) : (
                        msg.content
                      )}
                    </div>
                  </div>
                ))}
                {isSending && (
                  <div className="flex items-center gap-2 text-muted-foreground text-sm">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Thinking...
                  </div>
                )}
              </div>
            </ScrollArea>
            <div className="p-3 border-t border-border">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage(inputMessage);
                }}
                className="flex gap-2"
              >
                <Input
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Ask about the article..."
                  className="flex-1 text-sm"
                  disabled={isSending}
                />
                <Button type="submit" size="icon" disabled={isSending || !inputMessage.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </Card>
        </div>
      )}

      <div className="flex gap-8 lg:gap-12">
        {/* Desktop TOC Sidebar */}
        <aside className="hidden lg:block w-48 shrink-0">
          <div className="sticky top-20">
            <Card className="border-0 bg-card/50 p-4">
              <h3 className="font-semibold mb-3 text-sm">Contents</h3>
              <ScrollArea className="h-[calc(100vh-12rem)]">
                <nav className="space-y-1">
                  {article.sections.map((section) => (
                    <button
                      key={section.id}
                      onClick={() => scrollToSection(section.id)}
                      className={`block w-full text-left text-xs py-1.5 transition-colors ${section.level > 1 ? 'pl-3 text-xs' : ''
                        } ${activeSection === section.id
                          ? 'text-accent-blue font-medium'
                          : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                      {section.title}
                    </button>
                  ))}
                </nav>
              </ScrollArea>
            </Card>
          </div>
        </aside>

        {/* Main Content */}
        <article className="flex-1 min-w-0">
          <Link href="/">
            <Button variant="ghost" size="sm" className="mb-4">
              <ArrowLeft className="h-4 w-4 mr-2" /> Back
            </Button>
          </Link>

          <header className="mb-8">
            {article.image && (
              <div className="w-full h-48 mb-6 overflow-hidden bg-muted">
                <img
                  src={article.image}
                  alt={article.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold mb-4 break-words">{article.title}</h1>
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center text-sm text-accent-blue hover:underline"
            >
              View on Wikipedia <ExternalLink className="h-3 w-3 ml-1" />
            </a>
          </header>

          <div className="prose prose-invert max-w-none">
            {article.sections.map((section) => (
              <section
                key={section.id}
                data-section={section.id}
                className="mb-8 scroll-mt-20"
              >
                <h2
                  className={`font-semibold mb-4 ${section.level === 1 ? 'text-2xl' : section.level === 2 ? 'text-xl' : 'text-lg'
                    }`}
                >
                  {section.title}
                </h2>
                <WikiContent
                  html={section.content}
                  className="text-sm leading-relaxed text-muted-foreground [&_p]:mb-4 [&_a]:text-accent-blue [&_a]:hover:underline [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mb-1 [&_table]:w-full [&_table]:my-4 [&_th]:text-left [&_th]:p-2 [&_th]:border-b [&_td]:p-2 [&_td]:border-b"
                />
              </section>
            ))}
          </div>

          <footer className="mt-12 pt-8 border-t border-zinc-800 text-center">
            <p className="text-xs text-muted-foreground">
              Content from Wikipedia, the free encyclopedia
            </p>
            <Link href="/">
              <Button variant="outline" size="sm" className="mt-4">
                <ArrowLeft className="h-4 w-4 mr-2" /> Back to Articles
              </Button>
            </Link>
          </footer>
        </article>

        {/* Desktop Sidebar with Tabs */}
        <aside className="hidden lg:block w-[28rem] shrink-0">
          <div className="sticky top-20">
            <Card className="border-0 bg-card/50 h-[calc(100vh-6rem)] flex flex-col">
              <Tabs defaultValue="chat" className="flex flex-col h-full">
                <TabsList className="w-full grid grid-cols-2 shrink-0">
                  <TabsTrigger value="chat" className="flex items-center gap-2">
                    <Brain className="h-4 w-4" />
                    Chat
                  </TabsTrigger>
                  <TabsTrigger value="study" className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4" />
                    Study
                  </TabsTrigger>
                </TabsList>

                {/* Chat Tab */}
                <TabsContent value="chat" className="flex-1 flex flex-col mt-0 overflow-hidden">
                  <div className="p-3 border-b border-border">
                    <div className="flex items-center gap-2">
                      <Brain className="h-4 w-4 text-accent-blue" />
                      <span className="text-sm font-medium">Wiki-AI</span>
                      <div className="ml-auto flex items-center gap-2">
                        {/* Live status indicator */}
                        <div className="flex items-center gap-1.5">
                          <span className="relative flex h-2 w-2">
                            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isKeySet ? 'bg-green-400' : 'bg-accent-blue'}`}></span>
                            <span className={`relative inline-flex rounded-full h-2 w-2 ${isKeySet ? 'bg-green-500' : 'bg-accent-blue'}`}></span>
                          </span>
                          <span className="text-xs text-muted-foreground">{isKeySet ? 'BYOK' : 'Live'}</span>
                        </div>
                        {/* BYOK Button */}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() => setShowByok(!showByok)}
                        >
                          <Key className={`h-3.5 w-3.5 ${isKeySet ? 'text-green-500' : ''}`} />
                        </Button>
                      </div>
                    </div>
                    {/* BYOK Input Panel */}
                    {showByok && (
                      <div className="mt-3 p-3 bg-muted/50 rounded-lg border border-border">
                        <div className="mb-3 p-2 bg-accent-blue/10 rounded border border-accent-blue/20">
                          <p className="text-xs text-foreground font-medium mb-1">
                            🔑 If AI not responding, bring your own key!
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Your key stays in your browser only — we never store it on our servers.
                          </p>
                        </div>
                        <p className="text-xs text-muted-foreground mb-2">
                          Select provider:
                        </p>
                        {/* Provider Selector */}
                        <div className="flex gap-1 mb-3">
                          <Button
                            variant={selectedProvider === 'deepseek' ? 'default' : 'outline'}
                            size="sm"
                            className="flex-1 h-7 text-xs"
                            onClick={() => setSelectedProvider('deepseek')}
                          >
                            DeepSeek
                          </Button>
                          <Button
                            variant={selectedProvider === 'gemini' ? 'default' : 'outline'}
                            size="sm"
                            className="flex-1 h-7 text-xs"
                            onClick={() => setSelectedProvider('gemini')}
                          >
                            Gemini
                          </Button>
                        </div>
                        <div className="flex gap-2">
                          <Input
                            type="password"
                            placeholder={selectedProvider === 'deepseek' ? 'sk-...' : 'AIza...'}
                            value={customApiKey}
                            onChange={(e) => setCustomApiKey(e.target.value)}
                            className="flex-1 h-8 text-xs"
                          />
                          <Button
                            size="sm"
                            className="h-8 px-3"
                            onClick={() => {
                              setIsKeySet(customApiKey.length > 0);
                              setShowByok(false);
                            }}
                          >
                            {customApiKey ? <Check className="h-3.5 w-3.5" /> : 'Set'}
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">
                          {selectedProvider === 'deepseek'
                            ? 'Get key from platform.deepseek.com'
                            : 'Get key from aistudio.google.com'}
                        </p>
                        {isKeySet && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="mt-2 h-6 text-xs text-destructive"
                            onClick={() => {
                              setCustomApiKey('');
                              setIsKeySet(false);
                            }}
                          >
                            Clear Key
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 overflow-y-auto p-4">
                    <div className="space-y-4">
                      {messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`${msg.role === 'user' ? 'ml-8' : ''}`}
                        >
                          <div
                            className={`p-4 text-sm leading-relaxed rounded-lg ${msg.role === 'user'
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted'
                              }`}
                          >
                            {msg.role === 'assistant' ? (
                              <div className="prose dark:prose-invert prose-sm max-w-none [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-4 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-4 [&_ol]:mb-3 [&_li]:mb-1 [&_code]:bg-muted-foreground/20 [&_code]:px-1 [&_pre]:bg-muted [&_pre]:p-2 [&_strong]:text-accent-blue [&_h1]:text-lg [&_h2]:text-base [&_h3]:text-sm">
                                <ReactMarkdown>{msg.content}</ReactMarkdown>
                              </div>
                            ) : (
                              msg.content
                            )}
                          </div>
                        </div>
                      ))}
                      {isSending && (
                        <div className="flex items-center gap-2 text-muted-foreground text-sm p-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Thinking...
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="p-4 border-t border-border space-y-3">
                    {/* Quick Actions */}
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs h-7"
                        onClick={() => summarizeArticle('tldr')}
                        disabled={isSending}
                      >
                        <Zap className="h-3 w-3 mr-1" />
                        TL;DR
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs h-7"
                        onClick={() => summarizeArticle('short')}
                        disabled={isSending}
                      >
                        <FileText className="h-3 w-3 mr-1" />
                        Summary
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs h-7"
                        onClick={() => summarizeArticle('detailed')}
                        disabled={isSending}
                      >
                        <BookOpen className="h-3 w-3 mr-1" />
                        Detailed
                      </Button>
                    </div>
                    {/* Chat Input */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        sendMessage(inputMessage);
                      }}
                      className="flex gap-2"
                    >
                      <Input
                        value={inputMessage}
                        onChange={(e) => setInputMessage(e.target.value)}
                        placeholder="Ask about the article..."
                        className="flex-1"
                        disabled={isSending}
                      />
                      <Button type="submit" size="icon" disabled={isSending || !inputMessage.trim()}>
                        <Send className="h-4 w-4" />
                      </Button>
                    </form>
                  </div>
                </TabsContent>

                {/* Study Tab */}
                <TabsContent value="study" className="flex-1 flex flex-col mt-0 overflow-hidden">
                  <div className="p-3 border-b border-border flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-green-500" />
                    <span className="text-sm font-medium">Active Learning</span>
                    <span className="text-xs text-muted-foreground ml-auto">Test your knowledge</span>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4">
                    <Tabs defaultValue="quiz" className="w-full">
                      <TabsList className="w-full grid grid-cols-2 mb-4">
                        <TabsTrigger value="quiz" className="text-xs">
                          <Trophy className="h-3 w-3 mr-1" />
                          Quiz
                        </TabsTrigger>
                        <TabsTrigger value="flashcards" className="text-xs">
                          <Layers className="h-3 w-3 mr-1" />
                          Flashcards
                        </TabsTrigger>
                      </TabsList>
                      <TabsContent value="quiz">
                        <QuizPanel title={article.title} />
                      </TabsContent>
                      <TabsContent value="flashcards">
                        <FlashcardStack title={article.title} />
                      </TabsContent>
                    </Tabs>
                  </div>
                </TabsContent>
              </Tabs>
            </Card>
          </div>
        </aside>
      </div>
    </div>
  );
}
