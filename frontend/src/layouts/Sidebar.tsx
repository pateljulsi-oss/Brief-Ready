import { useEffect, useRef, type RefObject } from 'react';
import { X } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { NAVIGATION_SECTIONS } from '../data/navigation';
import { BrandMark } from '../components/BrandMark';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
}

export function Sidebar({ open, onClose, returnFocusRef }: SidebarProps) {
  const { pathname } = useLocation();
  const drawerRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  // Lock background scrolling and manage focus while mobile drawer is open
  useEffect(() => {
    if (!open) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        returnFocusRef?.current?.focus();
      }
      return;
    }

    wasOpenRef.current = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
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
  }, [open, onClose, returnFocusRef]);

  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    targetPath: string
  ) => {
    // Prevent redundant history pushes when already on the target route
    if (pathname === targetPath) {
      event.preventDefault();
    }
    onClose();
  };

  const renderSidebarContent = (isMobileDrawer: boolean) => (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-[#EDE6DB] px-5">
        <NavLink
          to="/"
          onClick={(event) => handleLinkClick(event, '/')}
          className="flex items-center gap-2.5 text-[#292329] whitespace-nowrap shrink-0 transition-opacity duration-150 hover:opacity-85"
        >
          <BrandMark className="h-8 w-8 shrink-0" />
          <span className="font-editorial text-[19px] font-semibold tracking-[-0.01em] text-[#351D35]">
            BriefReady
          </span>
        </NavLink>
        {isMobileDrawer ? (
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#66605D] transition-colors duration-150 hover:bg-[#F7F2E9] hover:text-[#292329] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <nav
        aria-label={isMobileDrawer ? 'Mobile navigation' : 'Primary navigation'}
        className="flex-1 overflow-y-auto px-3.5 py-5 space-y-6"
      >
        {NAVIGATION_SECTIONS.map((section) => (
          <div key={section.title} className="space-y-1">
            <p className="px-3 pb-1.5 text-[11.5px] font-semibold tracking-[0.04em] text-[#847C77]">
              {section.title}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      end={item.path === '/'}
                      onClick={(event) => handleLinkClick(event, item.path)}
                      className={({ isActive }) =>
                        `group flex min-h-[40px] items-center justify-between gap-2 rounded-xl px-3 py-2 text-[14px] transition-all duration-150 ease-out active:scale-[0.99] ${
                          isActive
                            ? 'bg-[#542846] font-medium text-white shadow-xs'
                            : 'text-[#4B4543] hover:bg-[#F7F2E9] hover:text-[#292329]'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Icon
                              className={`h-[17px] w-[17px] shrink-0 transition-colors duration-150 ${
                                isActive
                                  ? 'text-[#EFB49A]'
                                  : 'text-[#77716E] group-hover:text-[#542846]'
                              }`}
                              aria-hidden="true"
                            />
                            <span className="truncate whitespace-nowrap">
                              {item.label}
                            </span>
                          </span>
                          {item.planned ? (
                            <span
                              className={`text-[11px] shrink-0 transition-colors duration-150 ${
                                isActive ? 'text-[#F3E9EE]/80' : 'text-[#8C847E]'
                              }`}
                            >
                              Planned
                            </span>
                          ) : null}
                        </>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-[#EDE6DB] px-5 py-4">
        <p className="font-editorial text-[13px] leading-[1.45] text-[#351D35]">
          AI extracts. Python verifies. The client decides.
        </p>
        <p className="mt-1 text-[12px] text-[#77716E]">
          Frontend preview · Local browser storage
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[264px] lg:border-r lg:border-[#E6DDD0]">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer with smooth opacity & slide transition */}
      <div
        className={`fixed inset-0 z-40 lg:hidden transition-opacity duration-200 ease-out ${
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        aria-hidden={!open}
      >
        <div
          className="fixed inset-0 bg-[#351D35]/40"
          onClick={onClose}
          aria-hidden="true"
        />
        <aside
          ref={drawerRef}
          role="dialog"
          aria-modal={open}
          aria-label="Workspace navigation"
          className={`fixed inset-y-0 left-0 z-50 w-[min(288px,85vw)] border-r border-[#E6DDD0] shadow-[var(--shadow-drawer)] transition-[transform,visibility] duration-200 ease-out ${
            open ? 'visible translate-x-0' : 'invisible -translate-x-full'
          }`}
        >
          {renderSidebarContent(true)}
        </aside>
      </div>
    </>
  );
}
