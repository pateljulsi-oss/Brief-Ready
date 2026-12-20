import { useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const previousPathnameRef = useRef(pathname);

  const handleCloseDrawer = useCallback(() => setDrawerOpen(false), []);
  const handleOpenDrawer = useCallback(() => setDrawerOpen(true), []);

  // Close mobile drawer automatically when route changes
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  // Scroll to top on new forward navigation; preserve browser scroll on Back/Forward (POP)
  useEffect(() => {
    if (previousPathnameRef.current !== pathname) {
      previousPathnameRef.current = pathname;
      if (navigationType !== 'POP') {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    }
  }, [pathname, navigationType]);

  return (
    <div className="min-h-screen bg-[#F2EDE3] text-[#292329]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-[#542846] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      <Sidebar
        open={drawerOpen}
        onClose={handleCloseDrawer}
        returnFocusRef={menuButtonRef}
      />

      <div className="flex min-h-screen flex-col lg:pl-[264px]">
        <TopBar
          onOpenMenu={handleOpenDrawer}
          menuButtonRef={menuButtonRef}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-7 sm:px-6 sm:py-9 lg:px-10 lg:py-10 focus:outline-none"
        >
          <div key={pathname} className="page-transition-enter">
            <Outlet />
          </div>
        </main>

        <footer className="mt-auto border-t border-[#E6DDD0] bg-[#F7F2E9]/70 px-4 py-5 sm:px-6 lg:px-10">
          <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-1.5 text-[12.5px] text-[#77716E] sm:flex-row sm:items-center sm:justify-between">
            <p>BriefReady · Evidence-based project scope intelligence</p>
            <p>Frontend workspace preview · No live backend connected</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
