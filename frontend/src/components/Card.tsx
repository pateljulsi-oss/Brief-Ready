import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  tone?: 'surface' | 'ivory' | 'burgundy';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const TONE_CLASSES = {
  surface: 'bg-white border border-[#E6DDD0] shadow-[var(--shadow-card)]',
  ivory: 'bg-[#F7F2E9] border border-[#E6DDD0]',
  burgundy: 'bg-[#542846] text-[#F7F2E9] border border-[#431F37]',
};

const PADDING_CLASSES = {
  none: '',
  sm: 'p-4 sm:p-5',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
};

export function Card({
  children,
  className = '',
  tone = 'surface',
  padding = 'md',
}: CardProps) {
  return (
    <div
      className={`rounded-2xl ${TONE_CLASSES[tone]} ${PADDING_CLASSES[padding]} ${className}`}
    >
      {children}
    </div>
  );
}
