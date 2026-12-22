export function BrandMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-sm bg-light-primary font-headline text-title-md font-semibold text-light-on-primary select-none ${className}`}
    >
      B
    </span>
  );
}