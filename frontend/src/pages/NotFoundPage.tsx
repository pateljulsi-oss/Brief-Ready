import { ArrowRight, Compass, History } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Card } from '../components/Card';

export function NotFoundPage() {
  const { pathname } = useLocation();

  return (
    <div className="mx-auto max-w-2xl py-6 sm:py-12">
      <Card padding="lg" className="space-y-6 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F7F2E9] text-[#542846]">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <p className="font-mono text-[13px] font-medium text-[#8C5B4A] tabular-nums">
            404 · Page not found
          </p>
          <h1 className="font-editorial text-[clamp(1.75rem,3vw,2.25rem)] font-medium leading-[1.15] text-[#292329]">
            We could not find that workspace page
          </h1>
          <p className="mx-auto max-w-md text-[14.5px] leading-[1.6] text-[#66605D]">
            No page is registered at{' '}
            <code className="font-mono text-[13px] text-[#542846] break-all">
              {pathname}
            </code>
            . Your saved local drafts and workspace edits remain safe.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Link
            to="/"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#542846] px-5 py-2 text-[14px] font-medium text-white transition-colors hover:bg-[#431F37]"
          >
            <span>Go to Overview</span>
            <ArrowRight className="h-4 w-4 text-[#EFB49A]" aria-hidden="true" />
          </Link>
          <Link
            to="/analyse"
            className="inline-flex min-h-[42px] items-center rounded-xl border border-[#DFD5C7] bg-[#F7F2E9] px-4 py-2 text-[14px] font-medium text-[#292329] transition-colors hover:bg-[#EFE7DA]"
          >
            Analyse Request
          </Link>
          <Link
            to="/history"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E6DDD0] bg-white px-4 py-2 text-[14px] font-medium text-[#4B4543] transition-colors hover:bg-[#FAF7F2]"
          >
            <History className="h-4 w-4 text-[#77716E]" aria-hidden="true" />
            <span>History</span>
          </Link>
        </div>
      </Card>
    </div>
  );
}
