import type { RefObject } from 'react';
import { Menu, ArrowRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { NAVIGATION_SECTIONS } from '../data/navigation';

interface TopBarProps {
  onOpenMenu: () => void;
  menuButtonRef?: RefObject<HTMLButtonElement | null>;
}

function getCurrentRouteMeta(pathname: string): { section: string; label: string } {
  for (const section of NAVIGATION_SECTIONS) {
    for (const item of section.items) {
      if (item.path === pathname) {
        return { section: section.title, label: item.label };
      }
    }
  }
  return { section: 'Workspace', label: 'Page not found' };
}

export function TopBar({ onOpenMenu, menuButtonRef }: TopBarProps) {
  const { pathname } = useLocation();
  const routeMeta = getCurrentRouteMeta(pathname);
  const isAnalysePage = pathname === '/analyse';

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#E6DDD0] bg-[#FAF7F2]/95 px-4 backdrop-blur-xs sm:px-6 lg:px-10">
      <div className="flex min-w-0 items-center gap-3">
        <button
          ref={menuButtonRef}
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E6DDD0] bg-white text-[#292329] transition-colors duration-150 hover:bg-[#F7F2E9] lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="flex min-w-0 items-center gap-2 text-[14px]">
          <span className="hidden text-[#77716E] sm:inline whitespace-nowrap">
            {routeMeta.section}
          </span>
          <span className="hidden text-[#C5BBB0] sm:inline" aria-hidden="true">
            /
          </span>
          <span className="truncate font-medium text-[#292329] whitespace-nowrap">
            {routeMeta.label}
          </span>
        </div>
      </div>

      {!isAnalysePage ? (
        <Link
          to="/analyse"
          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-[#542846] px-4 py-1.5 text-[13.5px] font-medium text-white whitespace-nowrap transition-colors duration-150 hover:bg-[#431F37]"
        >
          <span>Analyse Request</span>
          <ArrowRight className="h-3.5 w-3.5 text-[#EFB49A]" aria-hidden="true" />
        </Link>
      ) : (
        <Link
          to="/history"
          className="inline-flex min-h-[38px] shrink-0 items-center rounded-xl border border-[#DFD5C7] bg-white px-3.5 py-1.5 text-[13.5px] font-medium text-[#292329] whitespace-nowrap transition-colors duration-150 hover:bg-[#F7F2E9]"
        >
          Saved History
        </Link>
      )}
    </header>
  );
}
