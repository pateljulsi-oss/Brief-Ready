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
    'bg-[#542846] text-white hover:bg-[#431F37] active:bg-[#351D35] border border-transparent shadow-xs disabled:bg-[#542846]/45 disabled:text-white/90',
  secondary:
    'bg-white text-[#292329] hover:bg-[#F7F2E9] active:bg-[#EDE6DB] border border-[#DFD5C7] disabled:bg-white/60 disabled:text-[#77716E]',
  ghost:
    'bg-transparent text-[#542846] hover:bg-[#F3E9EE] active:bg-[#EBDCE4] border border-transparent disabled:text-[#77716E]',
  danger:
    'bg-white text-[#A63D28] hover:bg-[#FBF0ED] active:bg-[#F6E1DC] border border-[#E5C6BE] disabled:text-[#A63D28]/50',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[38px] px-3.5 py-1.5 text-[13px] rounded-lg gap-1.5',
  md: 'min-h-[42px] px-4.5 py-2 text-sm rounded-xl gap-2',
  lg: 'min-h-[46px] px-6 py-2.5 text-sm rounded-xl gap-2',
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
      className={`inline-flex items-center justify-center font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
