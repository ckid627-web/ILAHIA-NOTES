import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function TopNav({ minimal = false }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const navLinks = [];
  if (user) {
    navLinks.push({ to: '/resources', label: 'Library' });
    if (user.role === 'teacher' || user.role === 'admin') {
      navLinks.push({ to: '/teacher', label: 'Teacher' });
    }
    if (user.role === 'admin') {
      navLinks.push({ to: '/admin', label: 'Admin' });
    }
  }

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E5EA] bg-[#F5F5F7]/[0.9] backdrop-blur-xl">
      <div className="mx-auto flex h-12 max-w-[1120px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          to={minimal || !user ? '/' : '/resources'}
          className="inline-flex items-center gap-2 text-[14px] font-semibold tracking-[-0.01em] text-[#1D1D1F] whitespace-nowrap"
          onClick={() => setMobileOpen(false)}
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-[7px] bg-[#1D1D1F] text-white">
            <BookOpen className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <span>KTU Academic Hub</span>
        </Link>

        {!minimal && user && (
          <>
            <nav aria-label="Primary navigation" className="hidden items-center gap-7 sm:flex">
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `text-[13px] font-medium transition-colors ${
                      isActive || location.pathname.startsWith(`${item.to}/`)
                        ? 'text-[#1D1D1F]'
                        : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="hidden items-center gap-5 sm:flex">
              <Link
                to="/account"
                className="text-[13px] font-medium text-[#6E6E73] transition-colors hover:text-[#1D1D1F]"
              >
                Account
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="text-[13px] font-medium text-[#6E6E73] transition-colors hover:text-[#1D1D1F]"
              >
                Sign out
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#1D1D1F] hover:bg-[#EBEBED] sm:hidden"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <Menu className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>
          </>
        )}
      </div>

      {!minimal && user && mobileOpen && (
        <div className="border-t border-[#E5E5EA] bg-white px-4 py-3 sm:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="rounded-[10px] px-3 py-2 text-[14px] font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
              >
                {item.label}
              </NavLink>
            ))}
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
