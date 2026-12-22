import { ArrowRight, Compass, History } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Card } from '../components/Card';

export function NotFoundPage() {
  const { pathname } = useLocation();

  return (
    <div className="mx-auto max-w-2xl py-6 sm:py-12">
      <Card padding="lg" className="space-y-gutter-lg text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded border border-light-outline-variant bg-light-surface-container-low text-light-primary">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <p className="font-mono text-mono-sm text-light-primary tabular-nums">
            404 · PAGE NOT FOUND
          </p>
          <h1 className="font-headline text-display-md-mobile font-semibold text-light-on-surface md:text-headline-lg">
            We could not find that workspace page
          </h1>
          <p className="mx-auto max-w-md font-body text-body-md text-light-on-surface-variant">
            No page is registered at{' '}
            <code className="font-mono text-mono-sm text-light-primary break-all">
              {pathname}
            </code>
            . Your saved local drafts and workspace edits remain safe.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-gutter-sm pt-1">
          <Link
            to="/overview"
            className="inline-flex min-h-[42px] items-center gap-2 rounded bg-light-primary px-gutter-lg py-gutter-sm font-label text-label-lg text-light-on-primary transition-colors hover:bg-light-primary-container"
          >
            <span>Open Workspace Overview</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-[42px] items-center rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-surface transition-colors hover:bg-light-surface-container-low"
          >
            Landing Page
          </Link>
          <Link
            to="/history"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-surface-variant transition-colors hover:text-light-on-surface"
          >
            <History className="h-4 w-4" aria-hidden="true" />
            <span>History</span>
          </Link>
        </div>
      </Card>
    </div>
  );
}