import {
  ArrowRight,
  CheckCircle2,
  FileSearch,
  FlaskConical,
  GitCompareArrows,
  History,
  Lock,
  MessageSquareWarning,
  Search,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { ScopeReadinessChart } from '../components/charts/ScopeReadinessChart';
import {
  buildDemoBakeryFindings,
  DEMO_BAKERY_REQUEST,
  DEMO_CLARIFICATION_QUESTIONS,
  DEMO_CONFIRMED_CHECKLIST,
  DEMO_ORIGINAL_BRIEF_FIELDS,
} from '../data/demoFixtures';
import { SessionListItem } from '../features/history/SessionListItem';
import { useWorkspace } from '../hooks/useWorkspaceContext';
import {
  loadChangeRequests,
  loadClarifications,
  saveChecklist,
  saveClarifications,
  saveEditableBrief,
} from '../services/storageService';
import { formatTimestamp } from '../utils/format';

type SessionTabFilter = 'all' | 'analysed' | 'draft';

export function OverviewPage() {
  const { sessions, settings, analysisDraft, updateAnalysisDraft } =
    useWorkspace();
  const navigate = useNavigate();

  const [sessionFilter, setSessionFilter] = useState<SessionTabFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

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

  const analysedSessions = useMemo(
    () => sessions.filter((s) => s.status === 'analysed_backend' || Boolean(s.analysis)),
    [sessions]
  );
  const draftSessions = useMemo(
    () => sessions.filter((s) => s.status !== 'analysed_backend' && !s.analysis),
    [sessions]
  );

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions.filter((session) => {
      const isAnalysed =
        session.status === 'analysed_backend' || Boolean(session.analysis);
      if (sessionFilter === 'analysed' && !isAnalysed) return false;
      if (sessionFilter === 'draft' && isAnalysed) return false;
      if (!q) return true;
      return (
        session.title.toLowerCase().includes(q) ||
        session.projectType.toLowerCase().includes(q) ||
        session.requestText.toLowerCase().includes(q)
      );
    });
  }, [sessions, sessionFilter, searchQuery]);

  // Real local activity derived strictly from genuine saved browser records
  const activityFeed = useMemo(() => {
    const items: {
      id: string;
      timestamp: string;
      label: string;
      kind: 'session' | 'clarification' | 'change';
    }[] = [];

    for (const s of sessions.slice(0, 3)) {
      const verifiedCount = s.analysis?.trustSummary?.verifiedCount ?? 0;
      items.push({
        id: `act-sess-${s.id}`,
        timestamp: s.updatedAt || s.createdAt,
        label: s.analysis
          ? `Analysed “${s.title}” (${verifiedCount} verified quotes)`
          : `Saved draft “${s.title}” (${s.projectType})`,
        kind: 'session',
      });
    }

    const clarifications = loadClarifications() ?? [];
    for (const q of clarifications) {
      const latestEv = q.resolutionHistory?.[0];
      if (latestEv) {
        items.push({
          id: `act-cl-${latestEv.id}`,
          timestamp: latestEv.timestamp,
          label: `Clarification “${q.topic}” → ${latestEv.status.replace(/_/g, ' ')}`,
          kind: 'clarification',
        });
      }
    }

    const changeRequests = loadChangeRequests();
    for (const cr of changeRequests.slice(0, 2)) {
      items.push({
        id: `act-cr-${cr.id}`,
        timestamp: cr.updatedAt,
        label: `Change request “${cr.title}” (${cr.status.replace(/_/g, ' ')})`,
        kind: 'change',
      });
    }

    return items
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
      .slice(0, 4);
  }, [sessions]);

  const handleLoadInteractiveDemo = () => {
    const initialDemoFindings = buildDemoBakeryFindings();
    try {
      saveEditableBrief(DEMO_ORIGINAL_BRIEF_FIELDS);
      saveChecklist(DEMO_CONFIRMED_CHECKLIST);
      saveClarifications(DEMO_CLARIFICATION_QUESTIONS);
    } catch {
      // Non-fatal
    }
    updateAnalysisDraft({
      projectType: DEMO_BAKERY_REQUEST.projectType,
      requestText: DEMO_BAKERY_REQUEST.text,
      source: 'sample',
      savedResult: null,
      backendAnalysis: null,
      demoFindings: initialDemoFindings,
      demoModeActive: true,
    });
    navigate('/evidence');
  };

  const greetingName = settings.displayName.trim();

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Workspace Title & Quick Entry Strip */}
      <section className="flex flex-col justify-between gap-gutter-lg border-b border-light-outline-variant pb-gutter-xl md:flex-row md:items-end">
        <div className="flex max-w-2xl flex-col gap-gutter-xs">
          <span className="font-mono text-mono-sm text-light-on-surface-variant">
            BROWSER-LOCAL WORKSPACE · {sessions.length} SAVED{' '}
            {sessions.length === 1 ? 'SESSION' : 'SESSIONS'}
          </span>
          <h1 className="font-headline text-display-md-mobile font-semibold text-light-on-surface md:text-display-md">
            {greetingName
              ? `Welcome back, ${greetingName}.`
              : 'Project Briefs & Analysis Sessions'}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Resume an active evidence review, open a saved brief, or paste a new
            client request to begin verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <Button variant="secondary" size="md" onClick={handleLoadInteractiveDemo}>
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
            <span>Load Sample RFP</span>
          </Button>
          <Link
            to="/history"
            className="inline-flex min-h-[40px] items-center justify-center gap-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface transition-colors duration-[120ms] hover:bg-light-surface-container-low"
          >
            <History className="h-4 w-4" aria-hidden="true" />
            <span>Analysis History</span>
          </Link>
        </div>
      </section>

      {/* Real Scope Readiness Chart (Honest empty state when 0 findings) */}
      <section aria-label="Scope readiness overview">
        <ScopeReadinessChart
          findings={activeFindings}
          savedDraftCount={sessions.length}
          isDemoFixture={activeIsDemoFixture}
          trustSummary={activeBackend?.trustSummary ?? null}
          sessionScopeLabel={
            activeBackend
              ? 'View active evidence review'
              : activeIsDemoFixture
                ? 'View active demo evidence'
                : undefined
          }
        />
      </section>

      {/* Asymmetric 12-Column Workspace Ledger */}
      <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
        {/* Left Column: Sessions, Briefs & Drafts (8 cols) */}
        <section className="flex flex-col gap-gutter-lg lg:col-span-8">
          <div className="flex flex-col justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-sm sm:flex-row sm:items-center">
            <div
              role="tablist"
              aria-label="Session filter"
              className="flex items-center gap-gutter-lg"
            >
              {(
                [
                  {
                    key: 'all',
                    label: `All Sessions (${sessions.length})`,
                  },
                  {
                    key: 'analysed',
                    label: `Analysed (${analysedSessions.length})`,
                  },
                  {
                    key: 'draft',
                    label: `Drafts (${draftSessions.length})`,
                  },
                ] as const
              ).map((tab) => {
                const active = sessionFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSessionFilter(tab.key)}
                    className={`border-b-2 pb-gutter-sm font-label text-label-lg transition-colors cursor-pointer ${
                      active
                        ? 'border-light-primary text-light-primary'
                        : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative flex w-full items-center sm:w-64">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 h-4 w-4 text-light-on-surface-variant"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Filter briefs or clients…"
                aria-label="Filter saved sessions"
                className="w-full rounded border border-light-outline bg-light-surface-container-lowest py-1.5 pr-gutter-md pl-9 font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </div>
          </div>

          {sessions.length === 0 ? (
            <EmptyState
              icon={FileSearch}
              title="No saved sessions yet"
              description="Requests you validate and save in Analyse Request appear here automatically. Nothing is fabricated or pre-populated into your storage."
              action={
                <>
                  <Link
                    to="/analyse"
                    className="inline-flex min-h-[42px] items-center gap-2 rounded bg-light-primary px-gutter-lg py-gutter-sm font-label text-label-lg text-light-on-primary transition-colors hover:bg-light-primary-container"
                  >
                    <span>Analyse First Request</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Button variant="secondary" onClick={handleLoadInteractiveDemo}>
                    <FlaskConical className="h-4 w-4" aria-hidden="true" />
                    <span>Load Sample Demo</span>
                  </Button>
                </>
              }
            />
          ) : filteredSessions.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching sessions"
              description="No local sessions match the active tab or search query."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSessionFilter('all');
                    setSearchQuery('');
                  }}
                >
                  Reset Filters
                </Button>
              }
            />
          ) : (
            <div className="flex flex-col gap-gutter-md">
              {filteredSessions.map((session) => (
                <SessionListItem key={session.id} session={session} compact />
              ))}
            </div>
          )}
        </section>

        {/* Right Column: Workspace Activity & Tools (4 cols) */}
        <aside className="flex flex-col gap-gutter-lg lg:col-span-4">
          {/* Local Activity Log */}
          <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-lg">
            <div className="flex items-center justify-between border-b border-light-outline-variant pb-gutter-sm">
              <h2 className="font-title text-title-md text-light-on-surface">
                Recent Activity
              </h2>
              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                Local Log
              </span>
            </div>

            {activityFeed.length > 0 ? (
              <ul className="flex flex-col gap-gutter-md">
                {activityFeed.map((ev) => {
                  const Icon =
                    ev.kind === 'clarification'
                      ? MessageSquareWarning
                      : ev.kind === 'change'
                        ? GitCompareArrows
                        : CheckCircle2;
                  const iconColor =
                    ev.kind === 'clarification'
                      ? 'text-warning'
                      : ev.kind === 'change'
                        ? 'text-light-tertiary'
                        : 'text-light-secondary';

                  return (
                    <li key={ev.id} className="flex items-start gap-gutter-sm">
                      <Icon
                        className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`}
                        aria-hidden="true"
                      />
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="font-body text-body-sm text-light-on-surface break-words">
                          {ev.label}
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          {formatTimestamp(ev.timestamp)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                No local activity recorded yet. Analyse a request or log a change
                request to populate your local activity log.
              </p>
            )}
          </section>

          {/* Workspace Tools */}
          <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg">
            <h2 className="font-title text-title-md text-light-on-surface">
              Workspace Tools
            </h2>
            <nav
              aria-label="Workspace utilities"
              className="flex flex-col divide-y divide-light-outline-variant"
            >
              {[
                { label: 'Project Briefs', to: '/briefs' },
                { label: 'Clarifications', to: '/clarifications' },
                {
                  label: 'Requirement Traceability',
                  to: '/insights/traceability',
                },
                { label: 'Scope Comparison', to: '/insights/comparison' },
                { label: 'Change Requests', to: '/insights/changes' },
                { label: 'Settings & Local Data', to: '/settings' },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center justify-between py-gutter-sm font-body text-body-md text-light-on-surface transition-colors duration-[120ms] hover:text-light-primary"
                >
                  <span>{item.label}</span>
                  <ArrowRight
                    className="h-4 w-4 text-light-on-surface-variant"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </nav>
          </section>

          {/* Local Persistence Notice */}
          <div className="flex items-start gap-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
            <Lock
              className="mt-0.5 h-4 w-4 shrink-0 text-light-tertiary"
              aria-hidden="true"
            />
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Up to 10 sessions, briefs, and evidence logs are saved locally in this
              browser. Export Markdown or PDF before clearing site data.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}