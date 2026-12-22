import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  tone?: 'surface' | 'ivory' | 'stone' | 'burgundy';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const TONE_CLASSES = {
  surface:
    'bg-light-surface-container-lowest border border-light-outline-variant shadow-[var(--shadow-card)]',
  ivory: 'bg-light-surface-container-low border border-light-outline-variant',
  stone: 'bg-light-surface-container-low border border-light-outline-variant',
  burgundy:
    'bg-light-primary text-light-on-primary border border-light-primary-container',
};

const PADDING_CLASSES = {
  none: '',
  sm: 'p-gutter-md sm:p-5',
  md: 'p-5 sm:p-gutter-lg',
  lg: 'p-gutter-lg sm:p-gutter-xl',
};

export function Card({
  children,
  className = '',
  tone = 'surface',
  padding = 'md',
}: CardProps) {
  return (
    <div
      className={`rounded-md ${TONE_CLASSES[tone]} ${PADDING_CLASSES[padding]} ${className}`}
    >
      {children}
    </div>
  );
}