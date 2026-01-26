'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Brain, Loader2, ExternalLink, RefreshCw, TrendingUp, Landmark, FlaskConical, Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface Article {
  category: string;
  title: string;
  summary: string;
  url: string;
  image?: string;
}

interface WikiSearchResult {
  title: string;
  pageid: number;
  snippet?: string;
}

const categoryConfig: Record<string, { icon: typeof Brain; color: string; bgColor: string }> = {
  economics: { icon: TrendingUp, color: 'text-green-500', bgColor: 'bg-green-500/10' },
  politics: { icon: Landmark, color: 'text-blue-500', bgColor: 'bg-blue-500/10' },
  science: { icon: FlaskConical, color: 'text-purple-500', bgColor: 'bg-purple-500/10' },
};

export default function Home() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<WikiSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingCategory, setIsLoadingCategory] = useState(false);

  useEffect(() => {
    loadArticles();
  }, []);

  // Debounced Wikipedia search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}&limit=12`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data.results || []);
        }
      } catch (error) {
        console.error('Search failed:', error);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadArticles = async (category?: string | null) => {
    if (category) {
      setIsLoadingCategory(true);
    } else {
      setIsLoading(true);
    }

    try {
      const url = category
        ? `/api/curated?category=${category}&limit=20`
        : '/api/curated?limit=12';
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setArticles(data.articles || []);
      }
    } catch (error) {
      console.error('Failed to load articles:', error);
    } finally {
      setIsLoading(false);
      setIsLoadingCategory(false);
    }
  };

  const handleCategoryClick = (category: string | null) => {
    setFilter(category);
    setSearchQuery('');
    setSearchResults([]);
    loadArticles(category);
  };

  const handleRefresh = () => {
    setFilter(null);
    loadArticles(null);
  };

  const filteredArticles = filter
    ? articles.filter((a) => a.category === filter)
    : articles;

  const categories = ['economics', 'politics', 'science'];

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="text-center py-10">
        <div className="flex items-center justify-center gap-3 mb-4">
          <Brain className="h-10 w-10 text-accent-blue" />
          <h1 className="text-4xl font-bold tracking-tight">WikiMind</h1>
        </div>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-6">
          Explore Wikipedia with <span className="text-accent-blue font-medium">Wiki-AI</span> — your partner to understand anything, easily.
        </p>

        {/* Search Bar */}
        <div className="max-w-md mx-auto relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search articles..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-10 h-11 bg-card/50 border-border/50 focus:border-primary"
          />
          {searchQuery && (
            <Button
              variant="ghost"
              size="sm"
              className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0"
              onClick={() => setSearchQuery('')}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Category Filters */}
      <div className="flex items-center justify-start sm:justify-center gap-2 mb-8 overflow-x-auto pb-2 -mx-3 px-3 sm:mx-0 sm:px-0 scrollbar-hide">
        <Button
          variant={filter === null ? 'default' : 'outline'}
          size="sm"
          onClick={() => handleCategoryClick(null)}
          disabled={isLoadingCategory}
        >
          All
        </Button>
        {categories.map((cat) => {
          const config = categoryConfig[cat];
          const Icon = config.icon;
          return (
            <Button
              key={cat}
              variant={filter === cat ? 'default' : 'outline'}
              size="sm"
              onClick={() => handleCategoryClick(cat)}
              disabled={isLoadingCategory}
              className="capitalize"
            >
              <Icon className={`h-4 w-4 mr-1 ${filter !== cat ? config.color : ''}`} />
              {cat}
              {filter === cat && isLoadingCategory && (
                <Loader2 className="h-3 w-3 ml-1 animate-spin" />
              )}
            </Button>
          );
        })}
        <Button
          variant="ghost"
          size="sm"
          onClick={handleRefresh}
          disabled={isLoading || isLoadingCategory}
          className="ml-2"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
        </Button>
      </div>

      {/* Wikipedia Search Results */}
      {searchQuery && (
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-lg font-semibold">Wikipedia Results</h2>
            {isSearching && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
            <span className="text-sm text-muted-foreground">
              for &quot;{searchQuery}&quot;
            </span>
          </div>

          {searchResults.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {searchResults.map((result) => (
                <Link key={result.pageid} href={`/read/${encodeURIComponent(result.title)}`}>
                  <Card className="border-0 bg-card/50 hover:bg-accent/30 transition-colors cursor-pointer h-full">
                    <CardHeader className="p-4">
                      <div className="flex items-start gap-2">
                        <Search className="h-4 w-4 text-accent-blue mt-0.5 shrink-0" />
                        <div>
                          <CardTitle className="text-base line-clamp-1">{result.title}</CardTitle>
                          {result.snippet && (
                            <CardDescription className="text-xs line-clamp-2 mt-1">
                              {result.snippet}
                            </CardDescription>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                </Link>
              ))}
            </div>
          ) : !isSearching ? (
            <Card className="border-0 bg-card/50 p-6 text-center">
              <p className="text-muted-foreground text-sm">No Wikipedia articles found for &quot;{searchQuery}&quot;</p>
            </Card>
          ) : null}
        </div>
      )}

      {/* Curated Articles Section */}
      {!searchQuery && (
        <h2 className="text-lg font-semibold mb-4">Curated Articles</h2>
      )}

      {/* Articles Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(10)].map((_, i) => (
            <Card key={i} className="border-0 bg-card/50 animate-pulse">
              <div className="h-32 bg-muted"></div>
              <CardHeader className="p-4">
                <div className="h-5 bg-muted w-3/4 mb-2"></div>
                <div className="h-3 bg-muted w-full"></div>
                <div className="h-3 bg-muted w-5/6"></div>
              </CardHeader>
            </Card>
          ))}
        </div>
      ) : filteredArticles.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredArticles.map((article, i) => {
            const config = categoryConfig[article.category];
            const Icon = config?.icon || Brain;
            return (
              <Card
                key={i}
                className="border-0 bg-card/50 hover:bg-accent/30 transition-colors overflow-hidden group"
              >
                {/* Image */}
                <Link href={`/read/${encodeURIComponent(article.title)}`}>
                  {article.image ? (
                    <div className="h-32 overflow-hidden bg-muted cursor-pointer">
                      <img
                        src={article.image}
                        alt={article.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                  ) : (
                    <div className={`h-32 ${config?.bgColor || 'bg-muted'} flex items-center justify-center cursor-pointer`}>
                      <Icon className={`h-12 w-12 ${config?.color || 'text-muted-foreground'} opacity-50`} />
                    </div>
                  )}
                </Link>

                <CardHeader className="p-4 pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/read/${encodeURIComponent(article.title)}`}>
                      <CardTitle className="text-base line-clamp-1 hover:text-primary cursor-pointer">{article.title}</CardTitle>
                    </Link>
                    <Badge
                      variant="outline"
                      className={`shrink-0 text-xs capitalize ${config?.color}`}
                    >
                      {article.category}
                    </Badge>
                  </div>
                  <CardDescription className="text-xs line-clamp-3">
                    {article.summary}
                  </CardDescription>
                </CardHeader>

                <CardContent className="p-4 pt-0 flex gap-2">
                  <Link href={`/read/${encodeURIComponent(article.title)}`}>
                    <Button size="sm" variant="default" className="h-7 text-xs px-3 cursor-pointer">
                      Read Article
                    </Button>
                  </Link>
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button size="sm" variant="ghost" className="h-7 text-xs px-2">
                      <ExternalLink className="h-3 w-3" />
                    </Button>
                  </a>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="border-0 bg-card/50 p-12 text-center">
          <p className="text-muted-foreground">No articles found. Click refresh to try again.</p>
        </Card>
      )}

      {/* Footer */}
      <div className="text-center py-8 mt-8 text-xs text-muted-foreground">
        <p>Content sourced from Wikipedia • Curated for learning</p>
      </div>
    </div>
  );
}
