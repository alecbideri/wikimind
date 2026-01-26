'use client';

import Link from 'next/link';
import { Brain } from 'lucide-react';
import { ThemeToggle } from './theme-toggle';

export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/80 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex h-14 items-center">
        <Link href="/" className="flex items-center gap-2">
          <Brain className="h-6 w-6 text-accent-blue" />
          <span className="font-bold text-lg">WikiMind</span>
        </Link>

        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
