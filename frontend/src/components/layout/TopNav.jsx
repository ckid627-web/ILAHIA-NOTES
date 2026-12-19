import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function TopNav({ minimal = false }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const params = new URLSearchParams(location.search);
  const activeTab = params.get('tab') === 'qp' ? 'qp' : 'notes';
  const onLibrary = location.pathname === '/resources';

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
    <header className="sticky top-0 z-40 border-b border-black/[0.08] bg-[#FBFBFD]/80 backdrop-blur-2xl">
      <div className="mx-auto flex h-11 max-w-[920px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          to={minimal || !user ? '/' : '/resources?tab=notes'}
          className="text-[14px] font-semibold tracking-[-0.02em] text-[#1D1D1F] whitespace-nowrap"
          onClick={() => setMobileOpen(false)}
        >
          Ilahia Notes
        </Link>

        {!minimal && user && (
          <>
            <nav aria-label="Primary navigation" className="hidden items-center gap-6 sm:flex">
              <Link
                to={buildModeUrl('notes')}
                className={`text-[12px] tracking-[-0.01em] whitespace-nowrap transition-colors ${
                  onLibrary && activeTab === 'notes'
                    ? 'font-semibold text-[#1D1D1F]'
                    : 'font-normal text-[#6E6E73] hover:text-[#1D1D1F]'
                }`}
              >
                Notes
              </Link>
              <Link
                to={buildModeUrl('qp')}
                className={`text-[12px] tracking-[-0.01em] whitespace-nowrap transition-colors ${
                  onLibrary && activeTab === 'qp'
                    ? 'font-semibold text-[#1D1D1F]'
                    : 'font-normal text-[#6E6E73] hover:text-[#1D1D1F]'
                }`}
              >
                Question Papers
              </Link>

              {(user.role === 'teacher' || user.role === 'admin') && (
                <NavLink
                  to="/teacher"
                  className={({ isActive }) =>
                    `text-[12px] tracking-[-0.01em] whitespace-nowrap transition-colors ${
                      isActive || location.pathname.startsWith('/teacher/')
                        ? 'font-semibold text-[#1D1D1F]'
                        : 'font-normal text-[#6E6E73] hover:text-[#1D1D1F]'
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
                    `text-[12px] tracking-[-0.01em] whitespace-nowrap transition-colors ${
                      isActive
                        ? 'font-semibold text-[#1D1D1F]'
                        : 'font-normal text-[#6E6E73] hover:text-[#1D1D1F]'
                    }`
                  }
                >
                  Admin
                </NavLink>
              )}
            </nav>

            <div className="hidden items-center gap-5 sm:flex">
              <Link
                to="/account"
                className="text-[12px] text-[#6E6E73] transition-colors hover:text-[#1D1D1F]"
              >
                Account
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="text-[12px] text-[#6E6E73] transition-colors hover:text-[#1D1D1F]"
              >
                Sign out
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#1D1D1F] hover:bg-black/[0.05] sm:hidden"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" strokeWidth={1.6} />
              ) : (
                <Menu className="h-4 w-4" strokeWidth={1.6} />
              )}
            </button>
          </>
        )}
      </div>

      {!minimal && user && mobileOpen && (
        <div className="border-t border-black/[0.06] bg-white px-4 py-2 sm:hidden">
          <nav aria-label="Mobile navigation" className="divide-y divide-[#E5E5EA]">
            <Link
              to={buildModeUrl('notes')}
              onClick={() => setMobileOpen(false)}
              className={`block py-3 text-[15px] ${
                onLibrary && activeTab === 'notes'
                  ? 'font-semibold text-[#0066CC]'
                  : 'text-[#1D1D1F]'
              }`}
            >
              Notes
            </Link>
            <Link
              to={buildModeUrl('qp')}
              onClick={() => setMobileOpen(false)}
              className={`block py-3 text-[15px] ${
                onLibrary && activeTab === 'qp'
                  ? 'font-semibold text-[#0066CC]'
                  : 'text-[#1D1D1F]'
              }`}
            >
              Question Papers
            </Link>
            {(user.role === 'teacher' || user.role === 'admin') && (
              <NavLink
                to="/teacher"
                onClick={() => setMobileOpen(false)}
                className="block py-3 text-[15px] text-[#1D1D1F]"
              >
                Teacher
              </NavLink>
            )}
            {user.role === 'admin' && (
              <NavLink
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="block py-3 text-[15px] text-[#1D1D1F]"
              >
                Admin
              </NavLink>
            )}
            <NavLink
              to="/account"
              onClick={() => setMobileOpen(false)}
              className="block py-3 text-[15px] text-[#1D1D1F]"
            >
              Account
            </NavLink>
            <button
              type="button"
              onClick={handleLogout}
              className="block w-full py-3 text-left text-[15px] text-[#6E6E73]"
            >
              Sign out
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
