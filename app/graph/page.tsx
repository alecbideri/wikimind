'use client';

import { useState } from 'react';
import { Network, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';

interface Entity {
  name: string;
  type: string;
}

interface Relationship {
  from: string;
  to: string;
  relation: string;
}

interface KnowledgeGraph {
  entities: Entity[];
  relationships: Relationship[];
}

export default function GraphPage() {
  const [topic, setTopic] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [graph, setGraph] = useState<KnowledgeGraph | null>(null);

  const buildGraph = async () => {
    if (!topic.trim()) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/graph', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: topic }),
      });
      const data = await res.json();
      setGraph(data.graph || null);
    } catch (error) {
      console.error('Graph error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      person: 'bg-blue-500/20 text-blue-400',
      place: 'bg-green-500/20 text-green-400',
      organization: 'bg-purple-500/20 text-purple-400',
      event: 'bg-orange-500/20 text-orange-400',
      concept: 'bg-pink-500/20 text-pink-400',
    };
    return colors[type.toLowerCase()] || 'bg-zinc-500/20 text-zinc-400';
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Network className="h-6 w-6 text-purple-500" />
        <h1 className="text-2xl font-bold">Knowledge Graph</h1>
      </div>

      <div className="flex gap-2 mb-6">
        <Input
          placeholder="Enter a topic to build a knowledge graph..."
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && buildGraph()}
          className="flex-1"
        />
        <Button onClick={buildGraph} disabled={isLoading || !topic.trim()}>
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Building...
            </>
          ) : (
            'Build Graph'
          )}
        </Button>
      </div>

      {graph && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Entities */}
          <Card className="border-0 bg-card/50">
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                Entities
                <Badge variant="outline">{graph.entities.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-2">
                  {graph.entities.map((entity, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 p-2 bg-accent/30"
                    >
                      <Badge className={getTypeColor(entity.type)}>{entity.type}</Badge>
                      <span className="text-sm">{entity.name}</span>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Relationships */}
          <Card className="border-0 bg-card/50">
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                Relationships
                <Badge variant="outline">{graph.relationships.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-2">
                  {graph.relationships.map((rel, i) => (
                    <div
                      key={i}
                      className="p-2 bg-accent/30 text-sm"
                    >
                      <span className="font-medium">{rel.from}</span>
                      <span className="text-muted-foreground mx-2">→</span>
                      <span className="text-primary">{rel.relation}</span>
                      <span className="text-muted-foreground mx-2">→</span>
                      <span className="font-medium">{rel.to}</span>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      )}

      {!graph && !isLoading && (
        <Card className="border-0 bg-card/50 text-center p-12">
          <Network className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">
            Enter a topic to extract entities and relationships
          </p>
        </Card>
      )}
    </div>
  );
}
