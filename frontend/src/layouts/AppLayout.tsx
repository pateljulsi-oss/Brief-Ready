import { useEffect, useRef } from 'react';
import { Link, Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { briefReadyApi } from '../services/apiService';
import { DocumentHeader } from './DocumentHeader';

export function AppLayout() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const previousPathnameRef = useRef(pathname);
  const backendConfigured = briefReadyApi.isConfigured();
  const isLandingPage = pathname === '/';

  useEffect(() => {
    if (previousPathnameRef.current !== pathname) {
      previousPathnameRef.current = pathname;
      if (navigationType !== 'POP') {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    }
  }, [pathname, navigationType]);

  return (
    <div className="flex min-h-screen flex-col bg-light-surface text-light-on-surface">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded focus:bg-light-primary focus:px-4 focus:py-2 focus:text-label-lg focus:text-light-on-primary focus:shadow-lg"
      >
        Skip to main content
      </a>

      <DocumentHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className={
          isLandingPage
            ? 'w-full flex-1 focus:outline-none'
            : 'mx-auto w-full max-w-[1320px] flex-1 px-gutter-md py-gutter-lg sm:px-gutter-xl sm:py-gutter-xl focus:outline-none'
        }
      >
        <div key={pathname} className="page-transition-enter">
          <Outlet />
        </div>
      </main>

      <footer className="mt-auto border-t border-light-outline-variant bg-light-surface-container-lowest">
        <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-gutter-md px-gutter-md py-gutter-lg sm:px-gutter-xl lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-gutter-md gap-y-1">
            <span className="font-headline text-title-md text-light-on-surface">
              BriefReady
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              AI extracts. Python verifies. The client decides.
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              · {backendConfigured ? 'Backend API connected' : 'Local browser mode'}
            </span>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-gutter-lg gap-y-2 font-body text-body-sm text-light-on-surface-variant"
          >
            <Link to="/overview" className="hover:text-light-on-surface">
              Workspace
            </Link>
            <Link to="/history" className="hover:text-light-on-surface">
              History
            </Link>
            <Link to="/insights/traceability" className="hover:text-light-on-surface">
              Traceability
            </Link>
            <Link to="/insights/changes" className="hover:text-light-on-surface">
              Change Requests
            </Link>
            <Link to="/about" className="hover:text-light-on-surface">
              About
            </Link>
            <Link to="/privacy" className="hover:text-light-on-surface">
              Privacy &amp; Data
            </Link>
            <Link to="/settings" className="hover:text-light-on-surface">
              Settings
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}