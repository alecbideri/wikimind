'use client';

import { useState } from 'react';
import { BookOpen, ArrowRight, RotateCcw, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';

interface Flashcard {
  question: string;
  answer: string;
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
}

export default function StudyPage() {
  const [topic, setTopic] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [currentCard, setCurrentCard] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [quizComplete, setQuizComplete] = useState(false);

  const generateFlashcards = async () => {
    if (!topic.trim()) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: topic, count: 5 }),
      });
      const data = await res.json();
      setFlashcards(data.flashcards || []);
      setCurrentCard(0);
      setShowAnswer(false);
    } catch (error) {
      console.error('Flashcard error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const generateQuiz = async () => {
    if (!topic.trim()) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: topic, count: 5 }),
      });
      const data = await res.json();
      setQuizQuestions(data.questions || []);
      setCurrentQuestion(0);
      setSelectedAnswer(null);
      setScore(0);
      setQuizComplete(false);
    } catch (error) {
      console.error('Quiz error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnswer = (index: number) => {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(index);
    if (index === quizQuestions[currentQuestion].correctIndex) {
      setScore((s) => s + 1);
    }
  };

  const nextQuestion = () => {
    if (currentQuestion < quizQuestions.length - 1) {
      setCurrentQuestion((q) => q + 1);
      setSelectedAnswer(null);
    } else {
      setQuizComplete(true);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <BookOpen className="h-6 w-6 text-green-500" />
        <h1 className="text-2xl font-bold">Study Aids</h1>
      </div>

      <div className="flex gap-2 mb-6">
        <Input
          placeholder="Enter a Wikipedia topic..."
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="flex-1"
        />
      </div>

      <Tabs defaultValue="flashcards" className="w-full">
        <TabsList className="w-full">
          <TabsTrigger value="flashcards" className="flex-1">Flashcards</TabsTrigger>
          <TabsTrigger value="quiz" className="flex-1">Quiz</TabsTrigger>
        </TabsList>

        <TabsContent value="flashcards" className="mt-4">
          <Button onClick={generateFlashcards} disabled={isLoading || !topic.trim()} className="mb-4">
            {isLoading ? 'Generating...' : 'Generate Flashcards'}
          </Button>

          {flashcards.length > 0 && (
            <div>
              <Card
                className="min-h-[200px] cursor-pointer border-0 bg-card/50"
                onClick={() => setShowAnswer(!showAnswer)}
              >
                <CardHeader>
                  <Badge variant="outline" className="w-fit">
                    {currentCard + 1} / {flashcards.length}
                  </Badge>
                </CardHeader>
                <CardContent>
                  <p className="text-lg">
                    {showAnswer
                      ? flashcards[currentCard].answer
                      : flashcards[currentCard].question}
                  </p>
                  <p className="text-xs text-muted-foreground mt-4">
                    {showAnswer ? 'Answer' : 'Click to reveal answer'}
                  </p>
                </CardContent>
              </Card>
              <div className="flex gap-2 mt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setCurrentCard((c) => (c > 0 ? c - 1 : flashcards.length - 1));
                    setShowAnswer(false);
                  }}
                >
                  Previous
                </Button>
                <Button
                  onClick={() => {
                    setCurrentCard((c) => (c < flashcards.length - 1 ? c + 1 : 0));
                    setShowAnswer(false);
                  }}
                >
                  Next <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="quiz" className="mt-4">
          <Button onClick={generateQuiz} disabled={isLoading || !topic.trim()} className="mb-4">
            {isLoading ? 'Generating...' : 'Generate Quiz'}
          </Button>

          {quizQuestions.length > 0 && !quizComplete && (
            <Card className="border-0 bg-card/50">
              <CardHeader>
                <Badge variant="outline" className="w-fit">
                  Question {currentQuestion + 1} / {quizQuestions.length}
                </Badge>
                <CardTitle className="text-lg mt-2">
                  {quizQuestions[currentQuestion].question}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {quizQuestions[currentQuestion].options.map((option, i) => (
                  <Button
                    key={i}
                    variant="outline"
                    className={`w-full justify-start text-left ${selectedAnswer !== null
                        ? i === quizQuestions[currentQuestion].correctIndex
                          ? 'border-green-500 bg-green-500/10'
                          : i === selectedAnswer
                            ? 'border-red-500 bg-red-500/10'
                            : ''
                        : ''
                      }`}
                    onClick={() => handleAnswer(i)}
                    disabled={selectedAnswer !== null}
                  >
                    {option}
                    {selectedAnswer !== null && i === quizQuestions[currentQuestion].correctIndex && (
                      <CheckCircle className="h-4 w-4 ml-auto text-green-500" />
                    )}
                    {selectedAnswer === i && i !== quizQuestions[currentQuestion].correctIndex && (
                      <XCircle className="h-4 w-4 ml-auto text-red-500" />
                    )}
                  </Button>
                ))}
                {selectedAnswer !== null && (
                  <Button onClick={nextQuestion} className="mt-4">
                    {currentQuestion < quizQuestions.length - 1 ? 'Next Question' : 'See Results'}
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {quizComplete && (
            <Card className="border-0 bg-card/50 text-center p-8">
              <h2 className="text-2xl font-bold mb-2">Quiz Complete!</h2>
              <p className="text-4xl font-bold text-primary mb-4">
                {score} / {quizQuestions.length}
              </p>
              <Button onClick={() => setQuizComplete(false)}>
                <RotateCcw className="h-4 w-4 mr-2" /> Try Again
              </Button>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
