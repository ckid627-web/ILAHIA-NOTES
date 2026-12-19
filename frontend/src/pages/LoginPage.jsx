import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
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
        <div className="apple-surface w-full max-w-[380px] p-8 sm:p-9">
          <div className="text-center">
            <h1 className="text-[28px] font-semibold leading-[1.14] tracking-[-0.025em] text-[#1D1D1F]">
              Sign in
            </h1>
            <p className="mt-1.5 text-[14px] text-[#6E6E73]">Ilahia Notes</p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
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

          <div className="mt-7 flex items-center justify-center gap-3 border-t border-[#E5E5EA] pt-5 text-[13px]">
            <Link to="/register" className="text-[#0066CC] hover:underline">
              Student Register
            </Link>
            <span className="text-[#C7C7CC]" aria-hidden="true">·</span>
            <Link to="/teacher-request" className="text-[#0066CC] hover:underline">
              Teacher Request
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
