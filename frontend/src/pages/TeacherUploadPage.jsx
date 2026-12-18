import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { Input, Select } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { PdfDropzone } from '../components/PdfDropzone';
import { api } from '../services/api';

export function TeacherUploadPage() {
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState([]);
  const [modules, setModules] = useState([]);
  const [categories, setCategories] = useState([]);

  const [form, setForm] = useState({
    subjectId: '',
    moduleId: '',
    categoryId: '',
    title: '',
    academicYear: '',
  });
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.teacherSubjects().then((d) => setSubjects(d.items || [])).catch(() => {});
    api.categories().then((d) => setCategories(d.items || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!form.subjectId) {
      setModules([]);
      return;
    }
    api
      .modules(form.subjectId)
      .then((d) => setModules(d.items || []))
      .catch(() => setModules([]));
  }, [form.subjectId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.subjectId) nextErrors.subjectId = 'Select a subject.';
    if (!form.categoryId) nextErrors.categoryId = 'Select a type.';
    if (!form.title.trim()) nextErrors.title = 'Enter a title.';
    if (!file) setFileError('Select a PDF file.');

    setErrors(nextErrors);
    setServerError('');
    if (Object.keys(nextErrors).length > 0 || !file) return;

    const payload = new FormData();
    payload.append('subjectId', form.subjectId);
    if (form.moduleId) payload.append('moduleId', form.moduleId);
    payload.append('categoryId', form.categoryId);
    payload.append('title', form.title.trim());
    if (form.academicYear.trim()) payload.append('academicYear', form.academicYear.trim());
    payload.append('file', file);

    setSubmitting(true);
    try {
      await api.uploadPdf(payload);
      navigate('/teacher', { replace: true });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <WorkspaceLayout>
      <div className="mx-auto max-w-[600px] space-y-5">
        <Link
          to="/teacher"
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#0066CC] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          Teacher
        </Link>

        <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">Upload PDF</h1>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 rounded-[18px] border border-[#E5E5EA] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-7"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Subject"
              disabled={subjects.length === 0}
              value={form.subjectId}
              error={errors.subjectId}
              onChange={(e) => setForm({ ...form, subjectId: e.target.value, moduleId: '' })}
            >
              <option value="">{subjects.length === 0 ? 'No subjects assigned' : 'Select'}</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name}
                </option>
              ))}
            </Select>

            <Select
              label="Module"
              optional
              disabled={modules.length === 0}
              value={form.moduleId}
              onChange={(e) => setForm({ ...form, moduleId: e.target.value })}
            >
              <option value="">{modules.length === 0 ? 'None' : 'Not linked'}</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Type"
              disabled={categories.length === 0}
              value={form.categoryId}
              error={errors.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            >
              <option value="">{categories.length === 0 ? 'Notes / PYQ' : 'Select'}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>

            <Input
              label="Year"
              optional
              placeholder="Optional"
              value={form.academicYear}
              onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
            />
          </div>

          <Input
            label="Title"
            placeholder="File title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            error={errors.title}
          />

          <PdfDropzone
            file={file}
            onFileChange={setFile}
            error={fileError}
            onError={setFileError}
          />

          {serverError && (
            <p role="alert" className="text-[13px] text-[#B42318]">
              {serverError}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button to="/teacher" variant="outline">
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Uploading...' : 'Upload PDF'}
            </Button>
          </div>
        </form>
      </div>
    </WorkspaceLayout>
  );
}
