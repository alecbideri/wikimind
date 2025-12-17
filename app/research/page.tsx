'use client';

import { useState } from 'react';
import { Search, Plus, X, FileText, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';

interface Article {
  title: string;
  summary: string;
}

export default function ResearchPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ title: string; pageid: number }[]>([]);
  const [selectedArticles, setSelectedArticles] = useState<Article[]>([]);
  const [analysis, setAnalysis] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}&limit=10`);
      const data = await res.json();
      setSearchResults(data.results || []);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const addArticle = async (title: string) => {
    if (selectedArticles.find((a) => a.title === title)) return;
    try {
      const res = await fetch(`/api/article/${encodeURIComponent(title)}`);
      const data = await res.json();
      if (data.summary) {
        setSelectedArticles((prev) => [...prev, { title: data.title, summary: data.summary }]);
      }
    } catch (error) {
      console.error('Article fetch error:', error);
    }
  };

  const removeArticle = (title: string) => {
    setSelectedArticles((prev) => prev.filter((a) => a.title !== title));
  };

  const analyzeArticles = async () => {
    if (selectedArticles.length < 2) return;
    setIsAnalyzing(true);
    try {
      const res = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: selectedArticles.map((a) => a.title).join(', '),
          style: 'detailed',
        }),
      });
      const data = await res.json();
      setAnalysis(data.summary || 'No analysis available.');
    } catch (error) {
      console.error('Analysis error:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Search className="h-6 w-6 text-orange-500" />
        <h1 className="text-2xl font-bold">Research Tools</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Search Panel */}
        <div>
          <div className="flex gap-2 mb-4">
            <Input
              placeholder="Search Wikipedia..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
            <Button onClick={handleSearch} disabled={isSearching}>
              {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            </Button>
          </div>

          <Card className="border-0 bg-card/50">
            <CardHeader>
              <CardTitle className="text-sm">Search Results</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[300px]">
                {searchResults.length === 0 ? (
                  <p className="text-muted-foreground text-sm">Search for articles to compare</p>
                ) : (
                  <div className="space-y-2">
                    {searchResults.map((result) => (
                      <div
                        key={result.pageid}
                        className="flex items-center justify-between p-2 hover:bg-accent"
                      >
                        <span className="text-sm truncate flex-1">{result.title}</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => addArticle(result.title)}
                          disabled={selectedArticles.some((a) => a.title === result.title)}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Selected Articles */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Selected Articles ({selectedArticles.length})</h2>
            <Button
              onClick={analyzeArticles}
              disabled={selectedArticles.length < 2 || isAnalyzing}
              size="sm"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Analyzing...
                </>
              ) : (
                'Cross-Reference'
              )}
            </Button>
          </div>

          <div className="space-y-2 mb-4">
            {selectedArticles.map((article) => (
              <Card key={article.title} className="border-0 bg-card/50">
                <CardContent className="p-3 flex items-start gap-2">
                  <FileText className="h-4 w-4 mt-1 text-muted-foreground" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{article.title}</p>
                    <p className="text-xs text-muted-foreground line-clamp-2">{article.summary}</p>
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => removeArticle(article.title)}>
                    <X className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
            {selectedArticles.length === 0 && (
              <p className="text-muted-foreground text-sm">Add at least 2 articles to compare</p>
            )}
          </div>

          {analysis && (
            <Card className="border-0 bg-card/50">
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Badge>Analysis</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[200px]">
                  <p className="text-sm whitespace-pre-wrap">{analysis}</p>
                </ScrollArea>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
