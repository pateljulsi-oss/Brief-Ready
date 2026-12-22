import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CheckSquare,
  HelpCircle,
  Link2,
  Lock,
  ScanSearch,
  ShieldCheck,
  SquareMinus,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

type SpecimenId = 'quote-1' | 'quote-2' | 'quote-3';
type PreviewTab = 'brief' | 'clarifications' | 'traceability';

const SPECIMEN_FINDINGS: readonly {
  id: SpecimenId;
  code: string;
  title: string;
  detail: string;
  status: 'confirmed' | 'unclear' | 'missing';
  statusLabel: string;
}[] = [
  {
    id: 'quote-1',
    code: 'REQ-01',
    title: 'Stripe & Webhook Sync',
    detail: 'Explicitly stated with provider and trigger.',
    status: 'confirmed',
    statusLabel: 'Confirmed',
  },
  {
    id: 'quote-2',
    code: 'REQ-02',
    title: 'Warehouse Rate Sync',
    detail: 'Hedging language (“probably”); API unnamed.',
    status: 'unclear',
    statusLabel: 'Unclear',
  },
  {
    id: 'quote-3',
    code: 'REQ-03',
    title: 'Finance Reporting Scope',
    detail: 'No metrics, export format, or access rules.',
    status: 'missing',
    statusLabel: 'Missing',
  },
];

const WORKFLOW_STEPS = [
  {
    numeral: 'I.',
    label: 'AI extracts',
    accent: 'text-light-primary',
    description:
      'Google Gemini isolates candidate deliverables, features, constraints, and ambiguities from raw emails or chat notes—treated strictly as untrusted proposals.',
  },
  {
    numeral: 'II.',
    label: 'Python verifies',
    accent: 'text-light-secondary',
    description:
      'Deterministic Python checks match every quotation verbatim against the original text, compute character offsets, flag vague descriptors, and downgrade unsupported claims.',
  },
  {
    numeral: 'III.',
    label: 'The client decides',
    accent: 'text-light-tertiary',
    description:
      'Only verified Confirmed requirements enter your working Project Brief and deliverables checklist. Everything else stays “To be confirmed” for client sign-off.',
  },
];

export function LandingPage() {
  const [activeSpecimen, setActiveSpecimen] = useState<SpecimenId>('quote-1');
  const [activePreview, setActivePreview] = useState<PreviewTab>('brief');

  return (
    <div className="flex flex-col">
      {/* Editorial Hero: Asymmetric 12-Column Split with Interactive Evidence Specimen */}
      <section className="border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-start gap-gutter-xl px-gutter-md py-section sm:px-gutter-xl lg:grid-cols-12">
          {/* Left Editorial Thesis (5 cols) */}
          <div className="flex flex-col gap-gutter-lg pt-gutter-sm lg:col-span-5">
            <div className="inline-flex items-center gap-gutter-sm self-start border-b border-light-outline-variant pb-gutter-sm">
              <ShieldCheck
                className="h-4 w-4 text-light-primary"
                aria-hidden="true"
              />
              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                AI extracts. Python verifies. The client decides.
              </span>
            </div>

            <h1 className="font-headline text-display-lg-mobile font-semibold text-light-on-surface md:text-display-lg">
              Turn uncertain client requests into evidence-backed scope.
            </h1>

            <p className="max-w-prose font-body text-body-lg text-light-on-surface-variant">
              BriefReady separates what your client actually wrote from what remains
              ambiguous—linking every requirement to its exact source quote before
              development begins.
            </p>

            <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-sm">
              <Link
                to="/analyse"
                className="inline-flex min-h-[44px] items-center justify-center gap-gutter-sm rounded bg-light-primary px-gutter-lg py-gutter-sm font-label text-label-lg text-light-on-primary transition-colors duration-[120ms] hover:bg-light-primary-container"
              >
                <ScanSearch className="h-[18px] w-[18px]" aria-hidden="true" />
                <span>Analyse a Request</span>
              </Link>

              <a
                href="#workflow"
                className="inline-flex min-h-[44px] items-center justify-center gap-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest px-gutter-lg py-gutter-sm font-label text-label-lg text-light-on-surface transition-colors duration-[120ms] hover:bg-light-surface-container-low"
              >
                <span>Explore the workflow</span>
              </a>
            </div>

            <p className="font-body text-body-sm text-light-on-surface-variant">
              Runs locally in your browser. No account or cloud setup required.
            </p>
          </div>

          {/* Right Interactive Evidence Specimen (7 cols) */}
          <div className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-[var(--shadow-card)] lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant bg-light-surface-container-low px-gutter-lg py-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <Link2
                  className="h-[18px] w-[18px] text-light-tertiary"
                  aria-hidden="true"
                />
                <span className="font-label text-label-md text-light-on-surface">
                  Illustrative Specimen · Meridian Retail RFP
                </span>
              </div>
              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                Click a finding to trace source
              </span>
            </div>

            <div className="grid grid-cols-1 divide-y divide-light-outline-variant md:grid-cols-12 md:divide-x md:divide-y-0">
              {/* Source Email Excerpt */}
              <div className="flex flex-col gap-gutter-md p-gutter-lg md:col-span-6">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Original Client Request
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">
                    email_01.txt
                  </span>
                </div>
                <div className="flex flex-col gap-gutter-sm font-body text-body-sm leading-relaxed text-light-on-surface">
                  <p>
                    “We need to rebuild our checkout flow before Q3.{' '}
                    <mark
                      className={`rounded-sm bg-success-container px-1 text-on-success-container transition-all duration-[120ms] ${
                        activeSpecimen === 'quote-1'
                          ? 'ring-2 ring-light-primary'
                          : ''
                      }`}
                    >
                      All card payments must route through Stripe with instant
                      webhook confirmation.
                    </mark>
                    ”
                  </p>
                  <p>
                    “
                    <mark
                      className={`rounded-sm bg-warning-container px-1 text-on-warning-container transition-all duration-[120ms] ${
                        activeSpecimen === 'quote-2'
                          ? 'ring-2 ring-light-primary'
                          : ''
                      }`}
                    >
                      Shipping rates should probably sync with our warehouse tool
                    </mark>
                    , and{' '}
                    <mark
                      className={`rounded-sm bg-light-error-container px-1 text-light-on-error-container transition-all duration-[120ms] ${
                        activeSpecimen === 'quote-3'
                          ? 'ring-2 ring-light-primary'
                          : ''
                      }`}
                    >
                      let&apos;s include some kind of admin reporting
                    </mark>{' '}
                    for finance.”
                  </p>
                </div>
              </div>

              {/* Verified Extraction Specimen */}
              <div className="flex flex-col gap-gutter-sm bg-light-surface p-gutter-lg md:col-span-6">
                <div className="flex items-center justify-between pb-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Specimen Extraction
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">
                    Demo Preview
                  </span>
                </div>

                {SPECIMEN_FINDINGS.map((item) => {
                  const selected = activeSpecimen === item.id;
                  const badgeStyle =
                    item.status === 'confirmed'
                      ? 'bg-success-container text-on-success-container'
                      : item.status === 'unclear'
                        ? 'bg-warning-container text-on-warning-container'
                        : 'bg-light-error-container text-light-on-error-container';
                  const StatusIcon =
                    item.status === 'confirmed'
                      ? CheckCircle2
                      : item.status === 'unclear'
                        ? HelpCircle
                        : AlertCircle;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveSpecimen(item.id)}
                      aria-pressed={selected}
                      className={`flex flex-col gap-gutter-xs rounded border bg-light-surface-container-lowest p-gutter-md text-left transition-colors duration-[120ms] cursor-pointer ${
                        selected
                          ? 'border-light-primary ring-1 ring-light-primary/30'
                          : 'border-light-outline-variant hover:border-light-outline'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-gutter-sm">
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">
                          {item.code}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 font-label text-label-sm ${badgeStyle}`}
                        >
                          <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{item.statusLabel}</span>
                        </span>
                      </div>
                      <span className="font-title text-title-md text-light-on-surface">
                        {item.title}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {item.detail}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three-Step Discipline: AI Extracts. Python Verifies. The Client Decides. */}
      <section
        id="workflow"
        className="scroll-mt-20 border-b border-light-outline-variant bg-light-surface-container-low"
      >
        <div className="mx-auto max-w-[1200px] px-gutter-md py-section sm:px-gutter-xl space-y-gutter-xl">
          <div className="flex flex-col justify-between gap-gutter-md md:flex-row md:items-end">
            <div className="max-w-2xl space-y-gutter-xs">
              <p className="font-mono text-mono-sm uppercase tracking-[0.04em] text-light-on-surface-variant">
                Evidence-Based Method
              </p>
              <h2 className="font-headline text-headline-lg text-light-on-surface">
                AI extracts. Python verifies. The client decides.
              </h2>
            </div>
            <Link
              to="/about"
              className="font-label text-label-lg text-light-primary hover:underline whitespace-nowrap"
            >
              Read architecture details →
            </Link>
          </div>

          <div className="grid grid-cols-1 divide-y divide-light-outline-variant border-y border-light-outline-variant md:grid-cols-3 md:divide-x md:divide-y-0">
            {WORKFLOW_STEPS.map((step) => (
              <div
                key={step.label}
                className="flex flex-col gap-gutter-sm py-gutter-lg md:px-gutter-lg md:first:pl-0 md:last:pr-0"
              >
                <span className={`font-mono text-mono-md ${step.accent}`}>
                  {step.numeral}
                </span>
                <h3 className="font-headline text-headline-md text-light-on-surface">
                  {step.label}
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Genuine Product Interface Preview */}
      <section
        id="preview"
        className="scroll-mt-20 border-b border-light-outline-variant bg-light-surface"
      >
        <div className="mx-auto flex max-w-[1200px] flex-col gap-gutter-xl px-gutter-md py-section sm:px-gutter-xl">
          <div className="flex flex-col justify-between gap-gutter-lg md:flex-row md:items-end">
            <div className="flex max-w-xl flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-lg text-light-on-surface">
                Built like a working document, not an admin panel.
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Move smoothly from raw request to evidence review, editable brief,
                and formal clarification tracking.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Product preview stages"
              className="flex items-center gap-gutter-md border-b border-light-outline-variant"
            >
              {(
                [
                  { id: 'brief', label: 'Project Brief' },
                  { id: 'clarifications', label: 'Clarifications' },
                  { id: 'traceability', label: 'Traceability' },
                ] as const
              ).map((tab) => {
                const selected = activePreview === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActivePreview(tab.id)}
                    className={`border-b-2 pb-gutter-sm font-label text-label-lg transition-colors duration-[120ms] cursor-pointer ${
                      selected
                        ? 'border-light-primary text-light-primary'
                        : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-[var(--shadow-card)] sm:p-gutter-xl">
            {activePreview === 'brief' ? (
              <div className="grid grid-cols-1 gap-gutter-xl lg:grid-cols-12">
                <div className="flex flex-col gap-gutter-md lg:col-span-8">
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-md">
                    <div>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant">
                        ILLUSTRATIVE PREVIEW · WORKING BRIEF
                      </span>
                      <h3 className="font-headline text-headline-md text-light-on-surface">
                        Meridian Retail — Q3 Checkout Rebuild
                      </h3>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-sm bg-success-container px-2 py-1 font-label text-label-sm text-on-success-container">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Confirmed-Only Scope</span>
                    </span>
                  </div>
                  <div className="flex flex-col gap-gutter-sm">
                    <h4 className="font-title text-title-md text-light-on-surface">
                      Deliverables &amp; Features
                    </h4>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      Client-verified: All card payments must route through Stripe with
                      instant webhook confirmation so the order table stays in sync.{' '}
                      <span className="font-mono text-mono-sm text-light-tertiary">
                        [Source: email_01.txt §2]
                      </span>
                    </p>
                    <p className="rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-sm py-gutter-xs font-body text-body-sm text-light-on-surface-variant">
                      Timeline &amp; Reporting: <strong>To be confirmed</strong> — held
                      out of confirmed scope until client answers arrive.
                    </p>
                  </div>
                </div>
                <div className="flex flex-col justify-between gap-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-lg lg:col-span-4">
                  <div className="space-y-gutter-sm">
                    <span className="font-label text-label-md text-light-on-surface">
                      Deliverables Checklist
                    </span>
                    <ul className="flex flex-col gap-gutter-sm font-body text-body-sm text-light-on-surface">
                      <li className="flex items-center gap-gutter-sm">
                        <CheckSquare
                          className="h-4 w-4 shrink-0 text-light-secondary"
                          aria-hidden="true"
                        />
                        <span>Stripe card checkout &amp; webhook sync</span>
                      </li>
                      <li className="flex items-center gap-gutter-sm">
                        <CheckSquare
                          className="h-4 w-4 shrink-0 text-light-secondary"
                          aria-hidden="true"
                        />
                        <span>GDPR consent checkboxes</span>
                      </li>
                      <li className="flex items-center gap-gutter-sm text-light-on-surface-variant">
                        <SquareMinus
                          className="h-4 w-4 shrink-0 text-warning"
                          aria-hidden="true"
                        />
                        <span>Warehouse shipping sync (To be confirmed)</span>
                      </li>
                    </ul>
                  </div>
                  <Link
                    to="/briefs"
                    className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:underline"
                  >
                    <span>Open Project Briefs</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ) : null}

            {activePreview === 'clarifications' ? (
              <div className="flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-md">
                  <div>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant">
                      ILLUSTRATIVE CLARIFICATION QUEUE
                    </span>
                    <h3 className="font-headline text-headline-md text-light-on-surface">
                      Client Decisions Required Before Baseline
                    </h3>
                  </div>
                  <Link
                    to="/clarifications"
                    className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:underline"
                  >
                    <span>Open Clarifications</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2">
                  <div className="flex flex-col gap-gutter-sm rounded border border-light-outline-variant bg-light-surface p-gutter-lg">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-mono-sm text-light-on-surface-variant">
                        CLR-04
                      </span>
                      <span className="rounded-sm bg-warning-container px-2 py-0.5 font-mono text-mono-sm text-on-warning-container">
                        awaiting_answer
                      </span>
                    </div>
                    <p className="font-title text-title-md text-light-on-surface">
                      Which warehouse system provides live shipping rates?
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Client wrote “probably sync with our warehouse tool” without
                      naming the provider.
                    </p>
                  </div>
                  <div className="flex flex-col gap-gutter-sm rounded border border-light-outline-variant bg-light-surface p-gutter-lg">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-mono-sm text-light-on-surface-variant">
                        CLR-05
                      </span>
                      <span className="rounded-sm bg-success-container px-2 py-0.5 font-mono text-mono-sm text-on-success-container">
                        decision_confirmed
                      </span>
                    </div>
                    <p className="font-title text-title-md text-light-on-surface">
                      Finance export format confirmed via verified client reply
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Reply evidence is verified separately from the original
                      request and never auto-approved by AI.
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {activePreview === 'traceability' ? (
              <div className="flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-md">
                  <div>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant">
                      ILLUSTRATIVE TRACEABILITY MATRIX
                    </span>
                    <h3 className="font-headline text-headline-md text-light-on-surface">
                      Source → Brief → Deliverable → Clarification
                    </h3>
                  </div>
                  <Link
                    to="/insights/traceability"
                    className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:underline"
                  >
                    <span>Open Requirement Traceability</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-gutter-md rounded border border-light-outline-variant bg-light-surface p-gutter-md md:grid-cols-4">
                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      1. Source Quote
                    </span>
                    <p className="mt-1 font-body text-body-sm text-light-on-surface">
                      “All card payments must route through Stripe”
                    </p>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      2. Brief Section
                    </span>
                    <p className="mt-1 font-body text-body-sm text-light-on-surface">
                      Deliverables &amp; Features (verified content)
                    </p>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      3. Deliverable
                    </span>
                    <p className="mt-1 font-body text-body-sm text-light-on-surface">
                      Stripe Card Checkout + Webhook Sync
                    </p>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      4. Clarification
                    </span>
                    <p className="mt-1 font-body text-body-sm text-light-secondary">
                      Not required (Confirmed in original request)
                    </p>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Trust & Local Persistence Section */}
      <section id="trust" className="scroll-mt-20 bg-light-surface-container-low">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-gutter-xl px-gutter-md py-section sm:px-gutter-xl md:grid-cols-12">
          <div className="flex flex-col gap-gutter-md md:col-span-7">
            <div className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm text-light-tertiary">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>LOCAL PERSISTENCE · EXPLICIT AI BOUNDARIES</span>
            </div>
            <h2 className="font-headline text-headline-lg text-light-on-surface">
              Local storage by default. Transparent about AI processing.
            </h2>
            <p className="max-w-prose font-body text-body-md text-light-on-surface-variant">
              BriefReady stores your project sessions, briefs, and clarification logs
              locally in your browser—while AI extraction sends submitted request text
              to the configured backend and Gemini service. There is no server database
              or account wall, and no unverified AI claim is elevated to confirmed
              client scope.
            </p>
          </div>
          <div className="flex flex-col items-start gap-gutter-sm md:col-span-5 md:items-end">
            <Link
              to="/overview"
              className="inline-flex min-h-[44px] items-center justify-center gap-gutter-sm rounded bg-light-primary px-gutter-xl py-gutter-sm font-label text-label-lg text-light-on-primary transition-colors duration-[120ms] hover:bg-light-primary-container"
            >
              <span>Open Local Workspace</span>
              <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
            </Link>
            <Link
              to="/privacy"
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface hover:underline"
            >
              Read full privacy &amp; data notice
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}