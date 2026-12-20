export function BrandMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="36" height="36" rx="9" fill="#542846" />
      <path
        d="M11 11.5C11 10.6716 11.6716 10 12.5 10H19.5C22.2614 10 24.5 12.0147 24.5 14.5C24.5 16.091 23.6227 17.4932 22.2886 18.2923C24.1387 19.0439 25.4 20.7351 25.4 22.7C25.4 25.351 23.1167 27.5 20.3 27.5H12.5C11.6716 27.5 11 26.8284 11 26V11.5Z"
        stroke="#F7F2E9"
        strokeWidth="1.9"
      />
      <path
        d="M14.5 15H19"
        stroke="#EFB49A"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M14.5 21.8H20.2"
        stroke="#D7B66D"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}
