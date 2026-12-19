import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { RESOURCE_TABS, normalizeTabKey } from '../../utils/academicMeta';

export function TopNav({ minimal = false }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const params = new URLSearchParams(location.search);
  const activeTab = normalizeTabKey(params.get('tab'));
  const onLibrary = location.pathname === '/resources';

  // Preserve current branch / sem / subject when switching resource tabs
  const buildModeUrl = (mode) => {
    const next = new URLSearchParams(onLibrary ? location.search : '');
    next.set('tab', mode);
    next.delete('page');
    next.delete('type');
    return `/resources?${next.toString()}`;
  };

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E5EA] bg-[#F5F5F7]/[0.9] backdrop-blur-xl">
      <div className="mx-auto flex h-12 max-w-[1080px] items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          to={minimal || !user ? '/' : '/resources?tab=notes'}
          className="inline-flex items-center gap-2 text-[14px] font-semibold tracking-[-0.018em] text-[#1D1D1F] whitespace-nowrap"
          onClick={() => setMobileOpen(false)}
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-[7px] bg-[#1D1D1F] text-white">
            <BookOpen className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <span>Ilahia Notes</span>
        </Link>

        {!minimal && user && (
          <>
            <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
              {RESOURCE_TABS.map((t) => {
                const isActive = onLibrary && activeTab === t.key;
                return (
                  <Link
                    key={t.key}
                    to={buildModeUrl(t.key)}
                    className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold tracking-[-0.012em] whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-[#EBF3FC] text-[#0055B3]'
                        : 'text-[#424245] hover:bg-[#EBEBED] hover:text-[#1D1D1F]'
                    }`}
                  >
                    {t.label}
                  </Link>
                );
              })}

              {(user.role === 'teacher' || user.role === 'admin') && (
                <span className="mx-1.5 h-4 w-px bg-[#D2D2D7]" aria-hidden="true" />
              )}

              {(user.role === 'teacher' || user.role === 'admin') && (
                <NavLink
                  to="/teacher"
                  className={({ isActive }) =>
                    `rounded-full px-3.5 py-1.5 text-[13px] font-medium tracking-[-0.01em] whitespace-nowrap transition-colors ${
                      isActive || location.pathname.startsWith('/teacher/')
                        ? 'bg-[#EBEBED] text-[#1D1D1F]'
                        : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                    }`
                  }
                >
                  Teacher
                </NavLink>
              )}

              {user.role === 'admin' && (
                <NavLink
                  to="/admin"
                  className={({ isActive }) =>
                    `rounded-full px-3.5 py-1.5 text-[13px] font-medium tracking-[-0.01em] whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-[#EBEBED] text-[#1D1D1F]'
                        : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                    }`
                  }
                >
                  Admin
                </NavLink>
              )}
            </nav>

            <div className="hidden items-center gap-5 lg:flex">
              <Link
                to="/account"
                className="text-[13px] font-medium tracking-[-0.01em] text-[#6E6E73] transition-colors hover:text-[#1D1D1F]"
              >
                Account
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="text-[13px] font-medium tracking-[-0.01em] text-[#6E6E73] transition-colors hover:text-[#1D1D1F]"
              >
                Sign out
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#1D1D1F] hover:bg-[#EBEBED] lg:hidden"
            >
              {mobileOpen ? (
                <X className="h-[18px] w-[18px]" strokeWidth={1.75} />
              ) : (
                <Menu className="h-[18px] w-[18px]" strokeWidth={1.75} />
              )}
            </button>
          </>
        )}
      </div>

      {/* Mobile one-tap swipeable tab bar (Notes · Question Papers · Syllabus · Timetable) */}
      {!minimal && user && !mobileOpen && (
        <nav
          aria-label="Mobile quick tabs"
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-black/[0.06] px-4 py-2 lg:hidden"
        >
          {RESOURCE_TABS.map((t) => {
            const isActive = onLibrary && activeTab === t.key;
            return (
              <Link
                key={t.key}
                to={buildModeUrl(t.key)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold tracking-[-0.012em] whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-[#EBF3FC] text-[#0055B3]'
                    : 'bg-white/70 text-[#424245] active:bg-[#EBEBED]'
                }`}
              >
                {t.label}
              </Link>
            );
          })}
        </nav>
      )}

      {!minimal && user && mobileOpen && (
        <div className="border-t border-[#E5E5EA] bg-white px-5 py-3.5 lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {RESOURCE_TABS.map((t) => {
              const isActive = onLibrary && activeTab === t.key;
              return (
                <Link
                  key={t.key}
                  to={buildModeUrl(t.key)}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-[10px] px-3.5 py-2.5 text-[15px] font-medium tracking-[-0.012em] ${
                    isActive
                      ? 'bg-[#EBF3FC] text-[#0055B3]'
                      : 'text-[#1D1D1F] hover:bg-[#F5F5F7]'
                  }`}
                >
                  {t.label}
                </Link>
              );
            })}
            {(user.role === 'teacher' || user.role === 'admin') && (
              <NavLink
                to="/teacher"
                onClick={() => setMobileOpen(false)}
                className="rounded-[10px] px-3 py-2 text-[14px] font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
              >
                Teacher
              </NavLink>
            )}
            {user.role === 'admin' && (
              <NavLink
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="rounded-[10px] px-3 py-2 text-[14px] font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
              >
                Admin
              </NavLink>
            )}
            <NavLink
              to="/account"
              onClick={() => setMobileOpen(false)}
              className="rounded-[10px] px-3 py-2 text-[14px] font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
            >
              Account
            </NavLink>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-[10px] px-3 py-2 text-left text-[14px] font-medium text-[#6E6E73] hover:bg-[#F5F5F7]"
            >
              Sign out
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
