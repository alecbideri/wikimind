'use client';

import { useState } from 'react';
import { ArrowRight, ArrowLeft, RotateCcw, Loader2, Lightbulb, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface Flashcard {
  question: string;
  answer: string;
  hint?: string;
}

interface FlashcardStackProps {
  title: string;
  content?: string;
  onClose?: () => void;
}

export function FlashcardStack({ title, content, onClose }: FlashcardStackProps) {
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [knownCards, setKnownCards] = useState<Set<number>>(new Set());

  const generateFlashcards = async () => {
    setIsLoading(true);
    setHasStarted(true);
    try {
      const res = await fetch('/api/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          content,
          count: 5
        }),
      });
      const data = await res.json();
      if (data.flashcards && data.flashcards.length > 0) {
        setFlashcards(data.flashcards);
        setCurrentIndex(0);
        setIsFlipped(false);
        setShowHint(false);
        setKnownCards(new Set());
      }
    } catch (error) {
      console.error('Flashcard generation error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const flipCard = () => {
    setIsFlipped(!isFlipped);
    setShowHint(false);
  };

  const nextCard = () => {
    if (currentIndex < flashcards.length - 1) {
      setCurrentIndex(i => i + 1);
      setIsFlipped(false);
      setShowHint(false);
    }
  };

  const prevCard = () => {
    if (currentIndex > 0) {
      setCurrentIndex(i => i - 1);
      setIsFlipped(false);
      setShowHint(false);
    }
  };

  const markAsKnown = () => {
    setKnownCards(prev => new Set([...prev, currentIndex]));
    nextCard();
  };

  const resetStack = () => {
    setFlashcards([]);
    setCurrentIndex(0);
    setIsFlipped(false);
    setShowHint(false);
    setHasStarted(false);
    setKnownCards(new Set());
  };

  // Loading state
  if (isLoading) {
    return (
      <Card className="border-0 bg-card/50">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
          <p className="text-sm text-muted-foreground">Creating flashcards...</p>
          <p className="text-xs text-muted-foreground mt-1">Analyzing article content</p>
        </CardContent>
      </Card>
    );
  }

  // Start screen
  if (!hasStarted || flashcards.length === 0) {
    return (
      <Card className="border-0 bg-card/50">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-500" />
            Study Flashcards
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Create flashcards to reinforce your learning about <strong>{title}</strong>.
          </p>
          <Button onClick={generateFlashcards} className="w-full">
            Generate Flashcards
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Completion check
  const allKnown = knownCards.size === flashcards.length;

  if (allKnown) {
    return (
      <Card className="border-0 bg-card/50">
        <CardContent className="text-center py-8">
          <Sparkles className="h-12 w-12 mx-auto mb-4 text-purple-500" />
          <h2 className="text-xl font-bold mb-2">All Cards Reviewed!</h2>
          <p className="text-sm text-muted-foreground mb-4">
            You&apos;ve gone through all {flashcards.length} flashcards. Great work!
          </p>
          <div className="flex gap-2 justify-center">
            <Button variant="outline" onClick={resetStack}>
              <RotateCcw className="h-4 w-4 mr-2" />
              Start Over
            </Button>
            {onClose && (
              <Button variant="ghost" onClick={onClose}>
                Close
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  const card = flashcards[currentIndex];

  return (
    <Card className="border-0 bg-card/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <Badge variant="outline">
            Card {currentIndex + 1} / {flashcards.length}
          </Badge>
          <Badge variant="secondary">
            {knownCards.size} learned
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {/* Flashcard with flip animation */}
        <div
          className="relative cursor-pointer perspective-1000"
          onClick={flipCard}
          style={{ perspective: '1000px' }}
        >
          <div
            className={`relative transition-transform duration-500 transform-style-preserve-3d ${isFlipped ? 'rotate-y-180' : ''}`}
            style={{
              transformStyle: 'preserve-3d',
              transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
              transition: 'transform 0.5s'
            }}
          >
            {/* Front - Question */}
            <div
              className={`min-h-[160px] p-6 bg-gradient-to-br from-primary/10 to-primary/5 rounded-lg border border-primary/20 flex flex-col justify-center ${isFlipped ? 'invisible' : ''}`}
              style={{ backfaceVisibility: 'hidden' }}
            >
              <p className="text-sm text-muted-foreground mb-2">Question</p>
              <p className="text-base font-medium leading-relaxed">{card.question}</p>
              <p className="text-xs text-muted-foreground mt-4 text-center">
                Click to reveal answer
              </p>
            </div>

            {/* Back - Answer */}
            <div
              className={`absolute inset-0 min-h-[160px] p-6 bg-gradient-to-br from-green-500/10 to-green-500/5 rounded-lg border border-green-500/20 flex flex-col justify-center ${!isFlipped ? 'invisible' : ''}`}
              style={{
                backfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)'
              }}
            >
              <p className="text-sm text-green-600 dark:text-green-400 mb-2">Answer</p>
              <p className="text-base font-medium leading-relaxed">{card.answer}</p>
            </div>
          </div>
        </div>

        {/* Hint button */}
        {!isFlipped && card.hint && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full mt-3 text-yellow-600 dark:text-yellow-400"
            onClick={(e) => {
              e.stopPropagation();
              setShowHint(!showHint);
            }}
          >
            <Lightbulb className="h-4 w-4 mr-2" />
            {showHint ? 'Hide Hint' : 'Show Hint'}
          </Button>
        )}

        {/* Hint display */}
        {showHint && card.hint && !isFlipped && (
          <div className="mt-2 p-3 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
            <p className="text-sm text-yellow-700 dark:text-yellow-300">
              💡 {card.hint}
            </p>
          </div>
        )}

        {/* Navigation */}
        <div className="flex gap-2 mt-4">
          <Button
            variant="outline"
            onClick={prevCard}
            disabled={currentIndex === 0}
            className="flex-1"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Previous
          </Button>
          {isFlipped && (
            <Button
              onClick={markAsKnown}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              I Know This ✓
            </Button>
          )}
          <Button
            variant="outline"
            onClick={nextCard}
            disabled={currentIndex === flashcards.length - 1}
            className="flex-1"
          >
            Next
            <ArrowRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
