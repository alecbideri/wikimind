'use client';

import { useState } from 'react';
import { CheckCircle, XCircle, ArrowRight, RotateCcw, Loader2, Trophy, Lightbulb } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface QuizPanelProps {
  title: string;
  content?: string; // Optional content for section-specific quizzes
  onClose?: () => void;
}

export function QuizPanel({ title, content, onClose }: QuizPanelProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  const generateQuiz = async () => {
    setIsLoading(true);
    setHasStarted(true);
    try {
      const res = await fetch('/api/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          content,
          count: 5
        }),
      });
      const data = await res.json();
      if (data.questions && data.questions.length > 0) {
        setQuestions(data.questions);
        setCurrentQuestion(0);
        setSelectedAnswer(null);
        setScore(0);
        setIsComplete(false);
        setShowExplanation(false);
      }
    } catch (error) {
      console.error('Quiz generation error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnswer = (index: number) => {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(index);
    setShowExplanation(true);
    if (index === questions[currentQuestion].correctIndex) {
      setScore(s => s + 1);
    }
  };

  const nextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(q => q + 1);
      setSelectedAnswer(null);
      setShowExplanation(false);
    } else {
      setIsComplete(true);
    }
  };

  const resetQuiz = () => {
    setQuestions([]);
    setCurrentQuestion(0);
    setSelectedAnswer(null);
    setScore(0);
    setIsComplete(false);
    setShowExplanation(false);
    setHasStarted(false);
  };

  // Loading state
  if (isLoading) {
    return (
      <Card className="border-0 bg-card/50">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
          <p className="text-sm text-muted-foreground">Generating quiz from article...</p>
          <p className="text-xs text-muted-foreground mt-1">This may take a moment</p>
        </CardContent>
      </Card>
    );
  }

  // Start screen
  if (!hasStarted || questions.length === 0) {
    return (
      <Card className="border-0 bg-card/50">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Trophy className="h-5 w-5 text-yellow-500" />
            Test Your Knowledge
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Ready to test what you&apos;ve learned about <strong>{title}</strong>?
          </p>
          <Button onClick={generateQuiz} className="w-full">
            Start Quiz
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Completion screen
  if (isComplete) {
    const percentage = Math.round((score / questions.length) * 100);
    const message =
      percentage >= 80 ? "Excellent! You've mastered this topic! 🎉" :
        percentage >= 60 ? "Good job! Keep studying to improve! 📚" :
          "Keep practicing! Review the article and try again. 💪";

    return (
      <Card className="border-0 bg-card/50">
        <CardContent className="text-center py-8">
          <Trophy className={`h-12 w-12 mx-auto mb-4 ${percentage >= 80 ? 'text-yellow-500' : percentage >= 60 ? 'text-blue-500' : 'text-muted-foreground'}`} />
          <h2 className="text-xl font-bold mb-2">Quiz Complete!</h2>
          <p className="text-3xl font-bold text-primary mb-2">
            {score} / {questions.length}
          </p>
          <p className="text-sm text-muted-foreground mb-4">{message}</p>
          <div className="flex gap-2 justify-center">
            <Button variant="outline" onClick={resetQuiz}>
              <RotateCcw className="h-4 w-4 mr-2" />
              Try Again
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

  // Quiz question
  const question = questions[currentQuestion];

  return (
    <Card className="border-0 bg-card/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <Badge variant="outline">
            Question {currentQuestion + 1} / {questions.length}
          </Badge>
          <Badge variant="secondary">
            Score: {score}
          </Badge>
        </div>
        <CardTitle className="text-base mt-3 leading-relaxed">
          {question.question}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {question.options.map((option, i) => {
          const isCorrect = i === question.correctIndex;
          const isSelected = i === selectedAnswer;
          const showResult = selectedAnswer !== null;

          return (
            <Button
              key={i}
              variant="outline"
              className={`w-full justify-start text-left h-auto py-3 px-4 whitespace-normal ${showResult
                  ? isCorrect
                    ? 'border-green-500 bg-green-500/10 text-green-700 dark:text-green-400'
                    : isSelected
                      ? 'border-red-500 bg-red-500/10 text-red-700 dark:text-red-400'
                      : 'opacity-50'
                  : 'hover:border-primary'
                }`}
              onClick={() => handleAnswer(i)}
              disabled={selectedAnswer !== null}
            >
              <span className="flex-1">{option}</span>
              {showResult && isCorrect && (
                <CheckCircle className="h-5 w-5 ml-2 text-green-500 shrink-0" />
              )}
              {showResult && isSelected && !isCorrect && (
                <XCircle className="h-5 w-5 ml-2 text-red-500 shrink-0" />
              )}
            </Button>
          );
        })}

        {/* Explanation */}
        {showExplanation && question.explanation && (
          <div className="mt-4 p-3 bg-muted/50 rounded-lg border border-border">
            <div className="flex items-start gap-2">
              <Lightbulb className="h-4 w-4 text-yellow-500 mt-0.5 shrink-0" />
              <p className="text-sm text-muted-foreground">
                {question.explanation}
              </p>
            </div>
          </div>
        )}

        {/* Next button */}
        {selectedAnswer !== null && (
          <Button onClick={nextQuestion} className="w-full mt-4">
            {currentQuestion < questions.length - 1 ? (
              <>
                Next Question
                <ArrowRight className="h-4 w-4 ml-2" />
              </>
            ) : (
              'See Results'
            )}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
