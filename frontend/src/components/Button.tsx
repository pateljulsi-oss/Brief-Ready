import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-light-primary text-light-on-primary hover:bg-light-primary-container active:bg-[#5D180B] border border-transparent disabled:bg-light-primary/45 disabled:text-white/90',
  secondary:
    'bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low active:bg-light-surface-container border border-light-outline disabled:bg-light-surface-container-lowest/60 disabled:text-light-on-surface-variant',
  ghost:
    'bg-transparent text-light-primary hover:bg-light-surface-container-low active:bg-light-surface-container border border-transparent disabled:text-light-on-surface-variant',
  danger:
    'bg-light-surface-container-lowest text-light-error hover:bg-light-error-container active:bg-[#F9C6C0] border border-light-error disabled:text-light-error/50',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] px-gutter-md py-gutter-xs text-label-md rounded gap-gutter-xs',
  md: 'min-h-[40px] px-gutter-md py-gutter-sm text-label-lg rounded gap-gutter-sm',
  lg: 'min-h-[44px] px-gutter-lg py-gutter-sm text-label-lg rounded gap-gutter-sm',
};

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center font-label font-medium whitespace-nowrap shrink-0 transition-colors duration-[120ms] ease-out cursor-pointer disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}