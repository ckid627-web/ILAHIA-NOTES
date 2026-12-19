import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { TopNav } from '../components/layout/TopNav';
import { Footer } from '../components/layout/Footer';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';

function homeForRole(role) {
  if (role === 'admin') return '/admin';
  if (role === 'teacher') return '/teacher';
  return '/resources';
}

export function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) {
    return <Navigate to={homeForRole(user.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.email.trim()) nextErrors.email = 'Enter your email.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email.';
    }
    if (!form.password) nextErrors.password = 'Enter your password.';

    setErrors(nextErrors);
    setServerError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const signedInUser = await login({
        email: form.email.trim(),
        password: form.password,
      });
      navigate(homeForRole(signedInUser.role), { replace: true });
    } catch (err) {
      if (err.code === 'PENDING_APPROVAL') {
        navigate('/pending-approval', { replace: true });
        return;
      }
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F5F7]">
      <TopNav minimal />
      <main id="main-content" className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-[400px] rounded-[18px] border border-[#E5E5EA] bg-white p-8 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-9">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-[11px] bg-[#1D1D1F] text-white">
              <BookOpen className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <h1 className="mt-5 text-[28px] font-semibold leading-[1.14] tracking-[-0.026em] text-[#1D1D1F]">
              Sign in
            </h1>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="name@college.edu"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              error={errors.email}
            />

            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              placeholder="Password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              error={errors.password}
            />

            {serverError && (
              <p role="alert" className="text-[13px] text-[#B42318]">
                {serverError}
              </p>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <div className="mt-6 flex items-center justify-center gap-3 border-t border-[#E5E5EA] pt-5 text-[13px]">
            <Link to="/register" className="font-medium text-[#0066CC] hover:underline">
              Student Register
            </Link>
            <span className="text-[#D2D2D7]" aria-hidden="true">·</span>
            <Link to="/teacher-request" className="font-medium text-[#0066CC] hover:underline">
              Teacher Request
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
