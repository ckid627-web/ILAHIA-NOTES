import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { Input, Select } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { PdfDropzone } from '../components/PdfDropzone';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  findCategoryForTab,
  getTabMeta,
  isNotesCategory,
  isQuestionPaperCategory,
  isSyllabusCategory,
  isTimetableCategory,
  normalizeTabKey,
} from '../utils/academicMeta';

export function TeacherUploadPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialSubjectId = searchParams.get('subject') || '';
  const initialTab = normalizeTabKey(searchParams.get('tab'));

  const [subjects, setSubjects] = useState([]);
  const [modules, setModules] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [form, setForm] = useState({
    subjectId: initialSubjectId,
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
    setLoadingInit(true);
    Promise.all([api.teacherSubjects(), api.categories()])
      .then(([sData, cData]) => {
        const catItems = cData.items || [];
        setSubjects(sData.items || []);
        setCategories(catItems);

        // Pre-select Notes / Question Papers / Syllabus / Timetable from ?tab=
        const preferred = findCategoryForTab(catItems, initialTab);
        if (preferred) {
          setForm((prev) => ({
            ...prev,
            categoryId: prev.categoryId || String(preferred.id),
          }));
        }
      })
      .catch((err) => setServerError(err.message))
      .finally(() => setLoadingInit(false));
  }, [initialTab]);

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

  const selectedCategory = useMemo(
    () => categories.find((c) => String(c.id) === String(form.categoryId)),
    [categories, form.categoryId]
  );
  const selectedCatName = selectedCategory?.name || '';
  const selectedTabKey = isQuestionPaperCategory(selectedCatName)
    ? 'qp'
    : isSyllabusCategory(selectedCatName)
    ? 'syllabus'
    : isTimetableCategory(selectedCatName)
    ? 'timetable'
    : isNotesCategory(selectedCatName)
    ? 'notes'
    : initialTab;
  const isNotes = selectedTabKey === 'notes';
  const isQp = selectedTabKey === 'qp';
  const tabMeta = getTabMeta(selectedTabKey);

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
    if (isNotes && form.moduleId) payload.append('moduleId', form.moduleId);
    payload.append('categoryId', form.categoryId);
    payload.append('title', form.title.trim());
    if (form.academicYear.trim()) payload.append('academicYear', form.academicYear.trim());
    payload.append('file', file);

    setSubmitting(true);
    try {
      await api.uploadPdf(payload);
      navigate(
        form.subjectId
          ? `/teacher?subject=${form.subjectId}&tab=${selectedTabKey}`
          : '/teacher',
        { replace: true }
      );
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <WorkspaceLayout>
      <div className="mx-auto max-w-[600px] space-y-6">
        <Link
          to={form.subjectId ? `/teacher?subject=${form.subjectId}` : '/teacher'}
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#0066CC] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          Teacher
        </Link>

        <h1 className="text-[32px] font-semibold leading-[1.12] tracking-[-0.028em] text-[#1D1D1F]">
          Upload {tabMeta.short}
        </h1>

        {!loadingInit && (subjects.length === 0 || categories.length === 0) && (
          <p className="text-[14px] text-[#6E6E73]">
            {user?.role === 'admin' ? (
              <>
                Add subjects and types in{' '}
                <Link to="/admin" className="font-medium text-[#0066CC] hover:underline">
                  Admin
                </Link>{' '}
                first.
              </>
            ) : subjects.length === 0 ? (
              'Ask an Admin to assign your subjects before uploading.'
            ) : (
              'Ask an Admin to add resource types before uploading.'
            )}
          </p>
        )}

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5 rounded-[18px] border border-[#E5E5EA] bg-white p-7 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-8"
        >
          <Select
            label="Subject"
            disabled={subjects.length === 0}
            value={form.subjectId}
            error={errors.subjectId}
            onChange={(e) => setForm({ ...form, subjectId: e.target.value, moduleId: '' })}
          >
            <option value="">{subjects.length === 0 ? 'No subjects yet' : 'Select'}</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.programmeName}
                {s.regulation ? ` (${String(s.regulation).replace(/\s*scheme\s*/i, '')})` : ''} · S
                {s.semesterNumber} · {s.code} — {s.name}
              </option>
            ))}
          </Select>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Type"
              disabled={categories.length === 0}
              value={form.categoryId}
              error={errors.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value, moduleId: '' })}
            >
              <option value="">{categories.length === 0 ? 'No types yet' : 'Select'}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>

            {!isNotes ? (
              <Input
                label={isQp ? 'Exam Year' : 'Year / Batch'}
                optional
                placeholder="Optional"
                value={form.academicYear}
                onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
              />
            ) : (
              <Select
                label="Module"
                optional
                disabled={modules.length === 0}
                value={form.moduleId}
                onChange={(e) => setForm({ ...form, moduleId: e.target.value })}
              >
                <option value="">{modules.length === 0 ? 'None' : 'All / General'}</option>
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    M{m.moduleNumber} · {m.title}
                  </option>
                ))}
              </Select>
            )}
          </div>

          <Input
            label="Title"
            placeholder={`${tabMeta.short} title`}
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
              {submitting ? 'Uploading...' : `Upload ${tabMeta.short}`}
            </Button>
          </div>
        </form>
      </div>
    </WorkspaceLayout>
  );
}
