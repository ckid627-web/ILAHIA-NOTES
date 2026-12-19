import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TopNav } from '../components/layout/TopNav';
import { Footer } from '../components/layout/Footer';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { api } from '../services/api';

export function TeacherRequestPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    department: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.fullName.trim()) nextErrors.fullName = 'Enter your name.';
    if (!form.email.trim()) nextErrors.email = 'Enter your email.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email.';
    }
    if (!form.password || form.password.length < 8) {
      nextErrors.password = 'At least 8 characters.';
    }

    setErrors(nextErrors);
    setServerError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await api.requestTeacher({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        department: form.department.trim() || undefined,
        password: form.password,
      });
      navigate('/pending-approval', { replace: true });
    } catch (err) {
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
              Teacher Request
            </h1>
            <p className="mt-1.5 text-[14px] text-[#6E6E73]">
              Requires approval before uploading.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
            <Input
              label="Full name"
              autoComplete="name"
              placeholder="Your name"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              error={errors.fullName}
            />

            <Input
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="faculty@college.edu"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              error={errors.email}
            />

            <Input
              label="Class / Department"
              optional
              placeholder="Department"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            />

            <Input
              label="Password"
              type="password"
              autoComplete="new-password"
              placeholder="Minimum 8 characters"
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
              {submitting ? 'Submitting...' : 'Request access'}
            </Button>
          </form>

          <div className="mt-7 border-t border-[#E5E5EA] pt-5 text-center text-[13px] text-[#6E6E73]">
            <Link to="/" className="text-[#0066CC] hover:underline">
              Back to Sign in
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
