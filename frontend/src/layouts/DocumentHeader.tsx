import { ChevronDown, Menu, ScanSearch, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import { DEMO_BAKERY_REQUEST } from '../data/demoFixtures';
import {
  GENERAL_NAV_ITEMS,
  NAVIGATION_SECTIONS,
  SECONDARY_NAV_ITEMS,
  STAGE_STEPPER_ITEMS,
} from '../data/navigation';
import { useWorkspace } from '../hooks/useWorkspaceContext';
import { loadClarifications, loadEditableBrief } from '../services/storageService';
import { TBC_PLACEHOLDER } from '../utils/briefBuilder';

export function DocumentHeader() {
  const { pathname } = useLocation();
  const { sessions, analysisDraft } = useWorkspace();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);

  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const toolsContainerRef = useRef<HTMLDivElement | null>(null);
  const wasDrawerOpenRef = useRef(false);

  const isLandingPage = pathname === '/';

  // Close menus on route change
  useEffect(() => {
    setDrawerOpen(false);
    setToolsOpen(false);
  }, [pathname]);

  // Accessible mobile drawer focus trap & Escape handler
  useEffect(() => {
    if (!drawerOpen) {
      if (wasDrawerOpenRef.current) {
        wasDrawerOpenRef.current = false;
        menuButtonRef.current?.focus();
      }
      return;
    }

    wasDrawerOpenRef.current = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
        return;
      }
      if (event.key === 'Tab' && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [drawerOpen]);

  // Close desktop secondary-routes menu on Escape or outside click
  useEffect(() => {
    if (!toolsOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        toolsContainerRef.current &&
        !toolsContainerRef.current.contains(event.target as Node)
      ) {
        setToolsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setToolsOpen(false);
      }
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [toolsOpen]);

  // Real workflow progress cues derived strictly from genuine workspace state
  const workflowState = useMemo(() => {
    const latestAnalysed = sessions.find((s) => Boolean(s.analysis)) ?? null;
    const activeBackend =
      analysisDraft.backendAnalysis ?? latestAnalysed?.analysis ?? null;
    const activeIsDemo =
      !activeBackend &&
      analysisDraft.demoModeActive &&
      analysisDraft.requestText === DEMO_BAKERY_REQUEST.text;

    const activeFindings = activeBackend
      ? activeBackend.findings
      : activeIsDemo
        ? analysisDraft.demoFindings
        : [];

    const hasRequestOrDraft =
      analysisDraft.requestText.trim().length > 0 || sessions.length > 0;
    const hasFindings = activeFindings.length > 0;

    const storedBrief = loadEditableBrief();
    const briefFields = storedBrief ?? activeBackend?.briefFields ?? null;
    const hasConfirmedBriefContent = briefFields
      ? Object.values(briefFields).some(
          (val) => val.trim().length > 0 && val.trim() !== TBC_PLACEHOLDER
        )
      : false;

    const clarifications =
      loadClarifications() ?? activeBackend?.clarifications ?? [];
    const openClarificationCount = clarifications.filter(
      (q) => q.resolutionStatus !== 'decision_confirmed'
    ).length;

    const contextTitle =
      analysisDraft.savedResult?.session.title ??
      latestAnalysed?.title ??
      (activeIsDemo ? DEMO_BAKERY_REQUEST.title : 'Local Workspace');

    return {
      hasRequestOrDraft,
      hasFindings,
      hasConfirmedBriefContent,
      openClarificationCount,
      contextTitle,
    };
  }, [sessions, analysisDraft]);

  const currentGeneralOrToolLabel = useMemo(() => {
    const allSecondary = [...SECONDARY_NAV_ITEMS, ...GENERAL_NAV_ITEMS];
    const match = allSecondary.find((item) => item.path === pathname);
    if (match) return match.label;
    return workflowState.contextTitle;
  }, [pathname, workflowState.contextTitle]);

  const isSecondaryActive = [...SECONDARY_NAV_ITEMS, ...GENERAL_NAV_ITEMS].some(
    (item) => item.path === pathname
  );

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-light-outline-variant bg-light-surface-container-lowest">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-gutter-md px-gutter-md py-gutter-md sm:px-gutter-xl">
          {/* Left: Mobile Drawer Toggle + Brand + Breadcrumb */}
          <div className="flex min-w-0 items-center gap-gutter-sm sm:gap-gutter-md">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open workspace navigation"
              aria-expanded={drawerOpen}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded border border-light-outline bg-light-surface-container-lowest text-light-on-surface transition-colors duration-[120ms] hover:bg-light-surface-container-low lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <Link
              to="/"
              title="BriefReady Home"
              className="flex shrink-0 items-center gap-gutter-sm rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
            >
              <BrandMark />
              <span className="font-headline text-title-md font-semibold text-light-on-surface">
                BriefReady
              </span>
            </Link>

            {!isLandingPage ? (
              <>
                <span
                  className="hidden text-light-outline-variant sm:inline"
                  aria-hidden="true"
                >
                  /
                </span>
                <span className="hidden max-w-[200px] truncate font-label text-label-lg text-light-on-surface sm:inline">
                  {currentGeneralOrToolLabel}
                </span>
              </>
            ) : null}
          </div>

          {/* Center: Landing Links OR Inline Stage Stepper */}
          {isLandingPage ? (
            <nav
              aria-label="Primary landing navigation"
              className="hidden items-center gap-gutter-xl lg:flex"
            >
              <a
                href="#workflow"
                className="font-label text-label-lg text-light-on-surface-variant transition-colors duration-[120ms] hover:text-light-on-surface"
              >
                How it works
              </a>
              <a
                href="#preview"
                className="font-label text-label-lg text-light-on-surface-variant transition-colors duration-[120ms] hover:text-light-on-surface"
              >
                Workspace preview
              </a>
              <a
                href="#trust"
                className="font-label text-label-lg text-light-on-surface-variant transition-colors duration-[120ms] hover:text-light-on-surface"
              >
                Local privacy
              </a>
              <Link
                to="/about"
                className="font-label text-label-lg text-light-on-surface-variant transition-colors duration-[120ms] hover:text-light-on-surface"
              >
                About
              </Link>
            </nav>
          ) : (
            <nav
              aria-label="Workspace stages"
              className="hidden items-center gap-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-sm py-gutter-xs lg:flex"
            >
              {STAGE_STEPPER_ITEMS.map((stage, index) => {
                const active = stage.matchPaths.includes(pathname);
                const stageCompleted =
                  (stage.key === 'analyse' && workflowState.hasRequestOrDraft) ||
                  (stage.key === 'evidence' && workflowState.hasFindings) ||
                  (stage.key === 'briefs' && workflowState.hasConfirmedBriefContent);

                return (
                  <div key={stage.key} className="flex items-center gap-gutter-xs">
                    {index > 0 ? (
                      <span
                        className="text-light-outline-variant select-none"
                        aria-hidden="true"
                      >
                        →
                      </span>
                    ) : null}
                    <NavLink
                      to={stage.path}
                      aria-current={active ? 'page' : undefined}
                      className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 font-label text-label-md whitespace-nowrap transition-colors duration-[120ms] ${
                        active
                          ? 'bg-light-surface-container-lowest text-light-primary shadow-xs'
                          : 'text-light-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      <span>{stage.label}</span>
                      {stage.key === 'clarifications' &&
                      workflowState.openClarificationCount > 0 ? (
                        <span
                          className="rounded-sm bg-warning-container px-1.5 py-0.5 font-mono text-[11px] leading-none text-on-warning-container tabular-nums"
                          title={`${workflowState.openClarificationCount} open clarifications`}
                        >
                          {workflowState.openClarificationCount}
                        </span>
                      ) : stageCompleted && !active ? (
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-light-secondary"
                          aria-hidden="true"
                        />
                      ) : null}
                    </NavLink>
                  </div>
                );
              })}
            </nav>
          )}

          {/* Right: Secondary Tools Menu + Primary Action */}
          <div className="flex items-center gap-gutter-sm">
            {isLandingPage ? (
              <Link
                to="/overview"
                className="hidden min-h-[40px] items-center justify-center rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-surface transition-colors duration-[120ms] hover:bg-light-surface-container-low sm:inline-flex"
              >
                Open Workspace
              </Link>
            ) : (
              <div ref={toolsContainerRef} className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setToolsOpen((prev) => !prev)}
                  aria-expanded={toolsOpen}
                  aria-haspopup="menu"
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded border px-gutter-md py-gutter-sm font-label text-label-md transition-colors duration-[120ms] cursor-pointer ${
                    isSecondaryActive || toolsOpen
                      ? 'border-light-primary bg-light-surface-container-low text-light-primary'
                      : 'border-light-outline bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low'
                  }`}
                >
                  <span>Tools &amp; Pages</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform duration-[120ms] ${
                      toolsOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {toolsOpen ? (
                  <div
                    role="menu"
                    aria-label="Secondary workspace pages"
                    className="absolute right-0 mt-2 w-60 rounded-md border border-light-outline-variant bg-light-surface-container-lowest py-1.5 shadow-lg z-40"
                  >
                    <p className="px-3.5 py-1.5 font-mono text-mono-sm text-light-on-surface-variant">
                      Governance &amp; History
                    </p>
                    {SECONDARY_NAV_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const active = pathname === item.path;
                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          role="menuitem"
                          onClick={() => setToolsOpen(false)}
                          className={`flex items-center gap-2.5 px-3.5 py-2 font-body text-body-sm transition-colors ${
                            active
                              ? 'bg-light-surface-container-low font-medium text-light-primary'
                              : 'text-light-on-surface hover:bg-light-surface-container-low'
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}

                    <div className="my-1.5 border-t border-light-outline-variant" />

                    <p className="px-3.5 py-1.5 font-mono text-mono-sm text-light-on-surface-variant">
                      General
                    </p>
                    {GENERAL_NAV_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const active = pathname === item.path;
                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          role="menuitem"
                          onClick={() => setToolsOpen(false)}
                          className={`flex items-center gap-2.5 px-3.5 py-2 font-body text-body-sm transition-colors ${
                            active
                              ? 'bg-light-surface-container-low font-medium text-light-primary'
                              : 'text-light-on-surface hover:bg-light-surface-container-low'
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            )}

            {pathname === '/analyse' ? (
              <Link
                to={workflowState.hasFindings ? '/evidence' : '/history'}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-gutter-xs rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-surface whitespace-nowrap transition-colors duration-[120ms] hover:bg-light-surface-container-low"
              >
                <span>
                  {workflowState.hasFindings ? 'Evidence Review' : 'Saved History'}
                </span>
              </Link>
            ) : (
              <Link
                to="/analyse"
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-gutter-sm rounded bg-light-primary px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-primary whitespace-nowrap transition-colors duration-[120ms] hover:bg-light-primary-container"
              >
                <ScanSearch className="h-4 w-4" aria-hidden="true" />
                <span>Analyse Request</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Responsive Mobile & Tablet Navigation Drawer */}
      <div
        className={`fixed inset-0 z-40 lg:hidden transition-opacity duration-200 ease-out ${
          drawerOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
        aria-hidden={!drawerOpen}
      >
        <div
          className="fixed inset-0 bg-[#191C1B]/45"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
        <aside
          ref={drawerRef}
          role="dialog"
          aria-modal={drawerOpen}
          aria-label="Workspace navigation"
          className={`fixed inset-y-0 left-0 z-50 flex w-[min(300px,85vw)] flex-col border-r border-light-outline-variant bg-light-surface-container-lowest shadow-[var(--shadow-drawer)] transition-[transform,visibility] duration-200 ease-out ${
            drawerOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'
          }`}
        >
          <div className="flex h-16 items-center justify-between border-b border-light-outline-variant px-gutter-lg">
            <Link
              to="/"
              onClick={() => setDrawerOpen(false)}
              className="flex items-center gap-gutter-sm"
            >
              <BrandMark />
              <span className="font-headline text-title-md font-semibold text-light-on-surface">
                BriefReady
              </span>
            </Link>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <nav
            aria-label="Mobile workspace navigation"
            className="flex-1 overflow-y-auto px-gutter-md py-gutter-lg space-y-6"
          >
            {NAVIGATION_SECTIONS.map((section) => (
              <div key={section.title} className="space-y-1.5">
                <p className="px-2.5 font-mono text-mono-sm uppercase tracking-[0.04em] text-light-on-surface-variant">
                  {section.title}
                </p>
                <ul className="space-y-1">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <li key={item.path}>
                        <NavLink
                          to={item.path}
                          onClick={() => setDrawerOpen(false)}
                          className={({ isActive }) =>
                            `flex min-h-[40px] items-center gap-2.5 rounded px-2.5 py-2 font-label text-label-lg transition-colors ${
                              isActive
                                ? 'bg-light-primary text-light-on-primary'
                                : 'text-light-on-surface hover:bg-light-surface-container-low'
                            }`
                          }
                        >
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <div className="border-t border-light-outline-variant px-gutter-lg py-gutter-md">
            <p className="font-mono text-mono-sm text-light-on-surface-variant">
              AI extracts. Python verifies. The client decides.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}