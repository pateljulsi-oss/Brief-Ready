import { ArrowRight, BookOpen, CheckCircle2, FileSearch, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import editorialDeskImage from '../assets/images/briefready_editorial_desk.jpg';
import { Card } from '../components/Card';
import { ScopeReadinessChart } from '../components/charts/ScopeReadinessChart';
import { EmptyState } from '../components/EmptyState';
import { DEMO_BAKERY_REQUEST } from '../data/demoFixtures';
import { SessionListItem } from '../features/history/SessionListItem';
import { useWorkspace } from '../hooks/useWorkspaceContext';

const WORKFLOW_STEPS = [
  {
    number: '01',
    title: 'AI extracts',
    accent: 'text-[#C76545]',
    description:
      'Candidate requirements, unclear phrases, and missing decisions are pulled directly from the client’s message.',
  },
  {
    number: '02',
    title: 'Python verifies',
    accent: 'text-[#542846]',
    description:
      'Deterministic backend checks confirm every quotation exists verbatim in the source text—unsupported claims are rejected.',
  },
  {
    number: '03',
    title: 'The client decides',
    accent: 'text-[#5C6C4F]',
    description:
      'You review structured clarification questions with the client so nothing enters scope as a silent assumption.',
  },
];

const GETTING_STARTED_ITEMS = [
  {
    title: 'Paste a raw client inquiry',
    detail:
      'Copy an email, proposal request, or discovery summary into the Analyse Request workspace (up to 20,000 characters).',
  },
  {
    title: 'Select a project category',
    detail:
      'Tag the request as Website, Mobile App, Design / Branding, Content, or Other to keep drafts organised.',
  },
  {
    title: 'Save locally or analyse with Python verification',
    detail:
      'Sessions persist in this browser only while verified requirements, briefs, and clarification questions populate automatically.',
  },
];

export function OverviewPage() {
  const { sessions, settings, analysisDraft } = useWorkspace();
  const [imageError, setImageError] = useState(false);

  const recentSessions = sessions.slice(0, 3);
  const latestAnalysed = sessions.find((s) => Boolean(s.analysis)) ?? null;
  const activeBackend =
    analysisDraft.backendAnalysis ?? latestAnalysed?.analysis ?? null;

  const activeIsDemoFixture =
    !activeBackend &&
    analysisDraft.demoModeActive &&
    analysisDraft.requestText === DEMO_BAKERY_REQUEST.text;

  const activeFindings = activeBackend
    ? activeBackend.findings
    : activeIsDemoFixture
      ? analysisDraft.demoFindings
      : [];

  const greetingName = settings.displayName.trim();
  const welcomeHeading = greetingName
    ? `Welcome back, ${greetingName}.`
    : 'Turn ambiguous client requests into clear scope.';

  return (
    <div className="space-y-9 sm:space-y-11">
      {/* Editorial Welcome Hero */}
      <section className="grid items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-[#E6DDD0] bg-white p-6 shadow-[var(--shadow-card)] sm:p-8 lg:col-span-7 lg:p-10">
          <div className="space-y-4">
            <p className="text-[13px] font-medium text-[#8C5B4A]">
              BriefReady · Evidence-based scope workspace
            </p>
            <h1 className="font-editorial text-[clamp(2rem,3.4vw,2.85rem)] leading-[1.09] font-medium tracking-[-0.02em] text-[#292329]">
              {welcomeHeading}
            </h1>
            <p className="max-w-[54ch] text-[15.5px] leading-[1.65] text-[#5F5855]">
              BriefReady helps freelancers and small teams review client messages
              carefully before quoting or building. It surfaces what was actually
              stated, what remains unclear, and which decisions still need an answer.
            </p>
            <p className="font-editorial text-[16px] text-[#542846]">
              AI extracts. Python verifies. The client decides.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/analyse"
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#542846] px-6 py-2.5 text-[14.5px] font-medium text-white transition-colors duration-150 hover:bg-[#431F37]"
            >
              <span>Analyse Request</span>
              <ArrowRight className="h-4 w-4 text-[#EFB49A]" aria-hidden="true" />
            </Link>
            <Link
              to="/briefs"
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#DFD5C7] bg-[#F7F2E9] px-5 py-2.5 text-[14px] font-medium text-[#292329] transition-colors duration-150 hover:bg-[#EFE7DA]"
            >
              <BookOpen className="h-4 w-4 text-[#542846]" aria-hidden="true" />
              <span>View project brief</span>
            </Link>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#E6DDD0] bg-[#E8DFD2] shadow-[var(--shadow-card)] lg:col-span-5">
          {!imageError ? (
            <img
              src={editorialDeskImage}
              alt="Calm editorial desk with an open linen project brief notebook, brass fountain pen, burgundy journal, and terracotta espresso cup"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="h-64 w-full object-cover object-[center_42%] lg:h-full"
            />
          ) : (
            <div className="flex h-64 flex-col justify-between bg-[#542846] p-8 text-[#F7F2E9] lg:h-full">
              <ShieldCheck className="h-8 w-8 text-[#EFB49A]" aria-hidden="true" />
              <div className="space-y-2">
                <p className="font-editorial text-2xl font-medium">
                  Evidence over guesswork.
                </p>
                <p className="text-[14px] leading-[1.6] text-[#F3E9EE]/85">
                  Every confirmed requirement is anchored to a direct quotation from
                  the client request.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Evidence-Based Workflow */}
      <section aria-labelledby="workflow-heading" className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="workflow-heading"
              className="font-editorial text-[24px] font-medium tracking-[-0.01em] text-[#292329]"
            >
              How the evidence-based workflow operates
            </h2>
            <p className="mt-1 text-[14.5px] text-[#66605D]">
              Designed so unsupported assumptions never pass as confirmed project facts.
            </p>
          </div>
          <Link
            to="/about"
            className="text-[13.5px] font-medium text-[#542846] hover:underline whitespace-nowrap"
          >
            Read product philosophy
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {WORKFLOW_STEPS.map((step) => (
            <Card key={step.number} padding="md" className="flex flex-col gap-3">
              <span
                className={`font-mono text-[13px] font-medium tabular-nums ${step.accent}`}
              >
                {step.number}
              </span>
              <h3 className="font-editorial text-[20px] font-medium text-[#292329]">
                {step.title}
              </h3>
              <p className="text-[14px] leading-[1.6] text-[#66605D]">
                {step.description}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* Scope Readiness Overview */}
      <section aria-label="Scope readiness overview">
        <ScopeReadinessChart
          findings={activeFindings}
          savedDraftCount={sessions.length}
          isDemoFixture={activeIsDemoFixture}
          trustSummary={activeBackend?.trustSummary ?? null}
          sessionScopeLabel={
            activeBackend
              ? 'View active analysis'
              : activeIsDemoFixture
                ? 'View active demo analysis'
                : undefined
          }
        />
      </section>

      {/* Recent Local Sessions + Getting Started */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-editorial text-[24px] font-medium tracking-[-0.01em] text-[#292329]">
                Recent local sessions
              </h2>
              <p className="mt-1 text-[14px] text-[#66605D]">
                Saved drafts stored privately in this browser.
              </p>
            </div>
            {sessions.length > 0 ? (
              <Link
                to="/history"
                className="text-[13.5px] font-medium text-[#542846] hover:underline whitespace-nowrap"
              >
                View all
              </Link>
            ) : null}
          </div>

          {recentSessions.length > 0 ? (
            <div className="space-y-3">
              {recentSessions.map((session) => (
                <SessionListItem key={session.id} session={session} compact />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={FileSearch}
              title="No saved sessions yet"
              description="Requests you validate and save in the Analyse Request workspace will appear here automatically. Nothing is invented or pre-populated."
              action={
                <Link
                  to="/analyse"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#542846] px-5 py-2 text-[14px] font-medium text-white transition-colors hover:bg-[#431F37]"
                >
                  <span>Start your first request</span>
                  <ArrowRight className="h-4 w-4 text-[#EFB49A]" aria-hidden="true" />
                </Link>
              }
            />
          )}
        </div>

        <aside className="space-y-4 lg:col-span-5">
          <div>
            <h2 className="font-editorial text-[24px] font-medium tracking-[-0.01em] text-[#292329]">
              Getting started
            </h2>
            <p className="mt-1 text-[14px] text-[#66605D]">
              What works in this workspace today.
            </p>
          </div>

          <Card tone="ivory" padding="md" className="space-y-5">
            <ol className="space-y-4">
              {GETTING_STARTED_ITEMS.map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#5C6C4F]"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="text-[14px] font-semibold text-[#292329]">
                      {item.title}
                    </p>
                    <p className="text-[13.5px] leading-[1.55] text-[#66605D]">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="border-t border-[#E0D5C5] pt-4 text-[13px] leading-[1.55] text-[#66605D]">
              <p className="font-medium text-[#351D35]">Privacy &amp; verification</p>
              <p className="mt-1">
                Original client requests are never stored on the server; sessions live
                exclusively inside your browser.
              </p>
            </div>
          </Card>
        </aside>
      </section>
    </div>
  );
}