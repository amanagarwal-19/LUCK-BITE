import type { ReactNode } from 'react';
import Logo from '@/components/Logo';

// The sticky top bar used on every business-portal screen, so they all look the same.
export default function BusinessHeader({ left, right }: { left?: ReactNode; right?: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-4 sm:px-8">
        {left}
        <Logo size="sm" />
        <div className="ml-auto flex items-center gap-2">
          <span className="badge bg-forest text-white">Business</span>
          {right}
        </div>
      </div>
    </header>
  );
}
