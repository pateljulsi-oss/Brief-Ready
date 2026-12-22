import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';

const PRINCIPLES = [
  {
    numeral: 'I.',
    title: 'AI extracts',
    description:
      'Google Gemini reads messy client requests and proposes candidate requirements, ambiguities, and missing decisions. BriefReady treats model output strictly as untrusted proposals—never as final truth.',
  },
  {
    numeral: 'II.',
    title: 'Python verifies',
    description:
      'Deterministic Python verification checks that every quoted piece of evidence appears verbatim in the source text, resolves UTF-16 character offsets, flags vague descriptors, and downgrades unverified claims.',
  },
  {
    numeral: 'III.',
    title: 'The client decides',
    description:
      'Freelancers and small teams review open ambiguities with the client, verify replies separately against reply text, and distinguish internal reviews from actual client confirmation.',
  },
];

export function AboutPage() {
  return (
    <div className="mx-auto max-w-[880px] space-y-gutter-xl py-gutter-sm">
      <PageHeader
        eyebrow="Product Principles"
        title="About BriefReady"
        description="AI extracts. Python verifies. The client decides."
        actions={
          <Link
            to="/overview"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface transition-colors hover:bg-light-surface-container-low"
          >
            <span>Return to Workspace</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      <section className="space-y-gutter-md font-body text-body-lg leading-relaxed text-light-on-surface">
        <p>
          BriefReady is built for freelancers, studios, and small development teams
          who lose time—and margin—to ambiguous client requests. Instead of
          generating a smooth summary that hides missing requirements, BriefReady
          anchors every confirmed claim to an exact source quotation.
        </p>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Deterministic Python rules inspect each extracted requirement for hedging
          language, relative dates, flexible budgets, and missing project-type
          decisions. Anything unverified stays marked{' '}
          <strong className="font-medium text-light-on-surface">
            To be confirmed
          </strong>{' '}
          and moves into structured Clarifications.
        </p>
      </section>

      <section className="grid grid-cols-1 divide-y divide-light-outline-variant border-y border-light-outline-variant md:grid-cols-3 md:divide-x md:divide-y-0">
        {PRINCIPLES.map((item) => (
          <div
            key={item.title}
            className="flex flex-col gap-gutter-sm py-gutter-lg md:px-gutter-lg md:first:pl-0 md:last:pr-0"
          >
            <span className="font-mono text-mono-md text-light-primary">
              {item.numeral}
            </span>
            <h2 className="font-headline text-headline-md font-semibold text-light-on-surface">
              {item.title}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {item.description}
            </p>
          </div>
        ))}
      </section>

      <Card padding="lg" className="space-y-gutter-md">
        <h2 className="font-headline text-headline-md font-semibold text-light-on-surface">
          System Architecture
        </h2>
        <div className="grid gap-gutter-lg border-t border-light-outline-variant pt-gutter-md sm:grid-cols-2">
          <div className="space-y-1.5">
            <p className="font-title text-title-md text-light-secondary">
              React + TypeScript Workspace
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Validated request editor, split-pane source evidence highlighting,
              synchronised confirmed-only brief and deliverables checklist, 4-state
              clarification resolution loop, requirement traceability, scope
              comparison, change requests, local history (up to 10 sessions), and
              Markdown/plain-text/PDF exports.
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="font-title text-title-md text-light-primary">
              FastAPI + Python Verification Service
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Stateless FastAPI service providing Gemini candidate extraction,
              deterministic quotation and UTF-16 offset verification, rules-only
              fallback, NDJSON streaming progress, client-reply evaluation, scope
              comparison, and downloadable PDF generation via fpdf2.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}