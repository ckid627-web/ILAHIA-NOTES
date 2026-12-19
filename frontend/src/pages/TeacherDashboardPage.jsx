import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Download,
  FileText,
  FileUp,
  FolderOpen,
  Layers,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Badge } from '../components/ui/Badge';
import { Input, Select } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  RESOURCE_TABS,
  SUBJECT_BADGE_COLORS,
  formatBytes,
  getTabMeta,
  isNotesCategory,
  matchesTabCategory,
  normalizeTabKey,
} from '../utils/academicMeta';

export function TeacherDashboardPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedSubjectId = searchParams.get('subject') || '';
  const subjectFileTab = normalizeTabKey(searchParams.get('tab'));
  const subjectTabMeta = getTabMeta(subjectFileTab);
  const mainTab =
    searchParams.get('tab') === 'uploads' && !selectedSubjectId ? 'uploads' : 'subjects';

  const [uploads, setUploads] = useState([]);
  const [uploadsFilter, setUploadsFilter] = useState('all');
  const [subjects, setSubjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedScheme, setSelectedScheme] = useState('');

  const [subjectModules, setSubjectModules] = useState([]);
  const [subjectFiles, setSubjectFiles] = useState([]);
  const [showAddModule, setShowAddModule] = useState(false);
  const [moduleForm, setModuleForm] = useState({ moduleNumber: '', title: '' });

  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editModules, setEditModules] = useState([]);
  const [editForm, setEditForm] = useState({
    title: '',
    moduleId: '',
    categoryId: '',
    academicYear: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const loadBase = async (force = false) => {
    setError('');
    try {
      const [u, s, c] = await Promise.all([
        api.teacherUploads({ force }),
        api.teacherSubjects({ force }),
        api.categories({ force }),
      ]);
      setUploads(u.items || []);
      setSubjects(s.items || []);
      setCategories(c.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadSubjectDetail = async (subjectId, force = false) => {
    if (!subjectId) return;
    setLoadingDetail(true);
    setError('');
    try {
      const [m, f] = await Promise.all([
        api.modules(subjectId, { force }),
        api.teacherSubjectResources(subjectId, { force }),
      ]);
      setSubjectModules(m.items || []);
      setSubjectFiles(f.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    loadBase();
  }, []);

  useEffect(() => {
    if (selectedSubjectId) {
      loadSubjectDetail(selectedSubjectId);
      setShowAddModule(false);
    } else {
      setSubjectModules([]);
      setSubjectFiles([]);
    }
  }, [selectedSubjectId]);

  const schemes = useMemo(() => {
    const unique = [...new Set(subjects.map((s) => s.regulation).filter(Boolean))];
    return unique.sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  }, [subjects]);

  const activeScheme =
    selectedScheme && schemes.includes(selectedScheme) ? selectedScheme : schemes[0] || '';

  const visibleSubjects = useMemo(
    () =>
      activeScheme && schemes.length > 1
        ? subjects.filter((s) => s.regulation === activeScheme)
        : subjects,
    [subjects, activeScheme, schemes.length]
  );

  const selectedSubject = subjects.find((s) => String(s.id) === String(selectedSubjectId));

  const subjectCounts = useMemo(() => {
    const counts = {};
    for (const t of RESOURCE_TABS) {
      counts[t.key] = subjectFiles.filter((r) => matchesTabCategory(t.key, r.categoryName)).length;
    }
    return counts;
  }, [subjectFiles]);

  const displayedSubjectFiles = useMemo(
    () => subjectFiles.filter((r) => matchesTabCategory(subjectFileTab, r.categoryName)),
    [subjectFiles, subjectFileTab]
  );

  const filteredUploads = useMemo(() => {
    if (uploadsFilter === 'all') return uploads;
    return uploads.filter((r) => matchesTabCategory(uploadsFilter, r.categoryName));
  }, [uploads, uploadsFilter]);

  const editCategoryName = useMemo(
    () => categories.find((c) => String(c.id) === String(editForm.categoryId))?.name || '',
    [categories, editForm.categoryId]
  );

  const openEdit = async (item) => {
    setError('');
    setMessage('');
    setEditTarget(item);
    setEditForm({
      title: item.title || '',
      moduleId: item.moduleId ? String(item.moduleId) : '',
      categoryId: item.categoryId ? String(item.categoryId) : '',
      academicYear: item.academicYear || '',
    });
    try {
      const m = await api.modules(item.subjectId);
      setEditModules(m.items || []);
    } catch {
      setEditModules([]);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editTarget || !editForm.title.trim() || !editForm.categoryId) {
      setError('Enter a valid title and type.');
      return;
    }
    setSavingEdit(true);
    setError('');
    setMessage('');
    try {
      await api.updateUpload(editTarget.id, {
        title: editForm.title.trim(),
        moduleId: isNotesCategory(editCategoryName) && editForm.moduleId ? Number(editForm.moduleId) : null,
        categoryId: Number(editForm.categoryId),
        academicYear: editForm.academicYear.trim() || null,
      });
      setEditTarget(null);
      setMessage('Updated.');
      await loadBase(true);
      if (selectedSubjectId) await loadSubjectDetail(selectedSubjectId, true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAddModule = async (e) => {
    e.preventDefault();
    if (!moduleForm.moduleNumber || !moduleForm.title.trim()) {
      setError('Enter module number and title.');
      return;
    }
    setError('');
    setMessage('');
    try {
      await api.teacherCreateModule(selectedSubjectId, {
        moduleNumber: Number(moduleForm.moduleNumber),
        title: moduleForm.title.trim(),
      });
      setModuleForm({ moduleNumber: '', title: '' });
      setShowAddModule(false);
      setMessage('Module added.');
      await loadSubjectDetail(selectedSubjectId, true);
    } catch (err) {
      setError(err.message);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    setError('');
    setMessage('');
    try {
      if (target.kind === 'module') {
        await api.teacherDeleteModule(selectedSubjectId, target.id);
        setMessage(`Deleted "${target.label}".`);
        await loadSubjectDetail(selectedSubjectId, true);
      } else {
        await api.deleteOwnUpload(target.id);
        setMessage(`Deleted "${target.label}".`);
        setUploads((prev) => prev.filter((item) => item.id !== target.id));
        setSubjectFiles((prev) => prev.filter((item) => item.id !== target.id));
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const renderFileCard = (item, showUploader = false) => (
    <div
      key={item.id}
      className="flex flex-col gap-3 rounded-[16px] border border-[#E5E5EA] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:border-[#D2D2D7] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6 sm:py-5"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="info">{item.categoryName}</Badge>
          <span className="text-[12px] text-[#6E6E73] tabular-nums">
            {formatBytes(item.fileSizeBytes)}
          </span>
        </div>
        <Link
          to={`/resources/${item.id}`}
          className="mt-2.5 block truncate text-[16px] font-semibold leading-[1.28] tracking-[-0.014em] text-[#1D1D1F] hover:text-[#0066CC]"
        >
          {item.title}
        </Link>
        <p className="mt-1 text-[13px] text-[#6E6E73]">
          {item.subjectCode}
          {item.moduleTitle ? ` · M${item.moduleNumber} ${item.moduleTitle}` : ''}
          {item.academicYear ? ` · ${item.academicYear}` : ''}
          {showUploader && item.uploaderName ? ` · ${item.uploaderName}` : ''}
        </p>
      </div>
      <div className="flex shrink-0 items-center justify-end gap-1">
        <Link
          to={`/resources/${item.id}`}
          aria-label={`Preview ${item.title}`}
          className="flex h-9 w-9 items-center justify-center rounded-full text-[#0066CC] hover:bg-[#EBF3FC] sm:h-8 sm:w-8"
        >
          <FileText className="h-4 w-4" strokeWidth={1.75} />
        </Link>
        <a
          href={api.downloadUrl(item.id)}
          aria-label={`Download ${item.title}`}
          className="flex h-9 w-9 items-center justify-center rounded-full text-[#424245] hover:bg-[#F5F5F7] sm:h-8 sm:w-8"
        >
          <Download className="h-4 w-4" strokeWidth={1.75} />
        </a>
        <button
          type="button"
          onClick={() => openEdit(item)}
          aria-label={`Edit ${item.title}`}
          className="flex h-9 w-9 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F] sm:h-8 sm:w-8"
        >
          <Pencil className="h-4 w-4" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={() => setDeleteTarget({ kind: 'file', id: item.id, label: item.title })}
          aria-label={`Delete ${item.title}`}
          className="flex h-9 w-9 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#FEF3F2] hover:text-[#B42318] sm:h-8 sm:w-8"
        >
          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );

  return (
    <WorkspaceLayout>
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[32px] font-semibold leading-[1.12] tracking-[-0.028em] text-[#1D1D1F] sm:text-[38px]">
            {selectedSubject ? selectedSubject.name : 'Teacher'}
          </h1>
          <Button
            to={
              selectedSubjectId
                ? `/teacher/upload?subject=${selectedSubjectId}&tab=${subjectFileTab}`
                : '/teacher/upload'
            }
            size="sm"
          >
            <FileUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Upload {selectedSubjectId ? subjectTabMeta.short : 'PDF'}
          </Button>
        </div>

        {/* Back & Context Pills inside Subject */}
        {selectedSubjectId ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#D2D2D7] bg-white px-3.5 text-[13px] font-medium text-[#0066CC] hover:border-[#86868B] hover:bg-[#F5F5F7]"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              Back to Subjects
            </button>
            {selectedSubject && (
              <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#C2DDFB] bg-[#EBF3FC] px-3.5 text-[13px] font-medium text-[#0055B3]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0071E3]" aria-hidden="true" />
                {selectedSubject.programmeName}
                {selectedSubject.regulation ? ` · ${selectedSubject.regulation}` : ''} · S
                {selectedSubject.semesterNumber} · {selectedSubject.code}
              </span>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Teacher sections"
              className="inline-flex gap-1 rounded-full bg-[#EBEBED] p-1"
            >
              {[
                { key: 'subjects', label: 'Subjects' },
                { key: 'uploads', label: 'My Uploads' },
              ].map((item) => {
                const active = mainTab === item.key;
                return (
                  <button
                    key={item.key}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => {
                      setError('');
                      setMessage('');
                      setSearchParams(item.key === 'uploads' ? { tab: 'uploads' } : {});
                    }}
                    className={`rounded-full px-5 py-1.5 text-[13px] font-semibold tracking-[-0.012em] transition-all ${
                      active
                        ? 'bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
                        : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {mainTab === 'subjects' && schemes.length > 1 && (
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[12px] font-semibold tracking-[0.05em] text-[#6E6E73] uppercase">
                  Scheme
                </span>
                <div
                  role="tablist"
                  aria-label="Select scheme"
                  className="inline-flex flex-wrap gap-1 rounded-full bg-[#EBEBED] p-1"
                >
                  {schemes.map((scheme) => {
                    const active = scheme === activeScheme;
                    return (
                      <button
                        key={scheme}
                        role="tab"
                        type="button"
                        aria-selected={active}
                        onClick={() => setSelectedScheme(scheme)}
                        className={`rounded-full px-4 py-1.5 text-[13px] font-semibold tracking-[-0.012em] whitespace-nowrap transition-all ${
                          active
                            ? 'bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
                            : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                        }`}
                      >
                        {scheme}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="text-[14px] font-medium text-[#B42318]">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="text-[14px] font-medium text-[#166534]">
            {message}
          </p>
        )}

        {loading ? (
          <div className="py-12 text-center text-[14px] text-[#6E6E73]">Loading...</div>
        ) : selectedSubjectId ? (
          loadingDetail ? (
            <div className="py-12 text-center text-[14px] text-[#6E6E73]">Loading...</div>
          ) : (
            <div className="space-y-8">
              {/* Calm 4-stat summary strip matching the 4 tabs */}
              <div className="security-band-bg grid grid-cols-2 gap-y-5 divide-white/15 rounded-[16px] px-4 py-5 text-center text-[#F5F5F7] sm:grid-cols-4 sm:gap-y-0 sm:divide-x sm:px-6 sm:py-7">
                {RESOURCE_TABS.map((t) => (
                  <div key={t.key}>
                    <p className="text-[30px] font-semibold leading-[1.08] tracking-[-0.03em] tabular-nums sm:text-[34px]">
                      {subjectCounts[t.key] || 0}
                    </p>
                    <p className="mt-1.5 text-[11px] font-medium tracking-[0.08em] text-[#A1A1A6] uppercase">
                      {t.key === 'qp' ? 'QPs' : t.label}
                    </p>
                  </div>
                ))}
              </div>

              {/* Files section: Notes / Question Papers / Syllabus / Timetable */}
              <section className="space-y-5">
                <div className="no-scrollbar inline-flex max-w-full flex-nowrap gap-1 overflow-x-auto rounded-full bg-[#EBEBED] p-1 sm:flex-wrap">
                  {RESOURCE_TABS.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setSearchParams({ subject: selectedSubjectId, tab: t.key })}
                      className={`shrink-0 rounded-full px-4 py-1.5 text-[13px] font-medium tracking-[-0.01em] whitespace-nowrap transition-all ${
                        subjectFileTab === t.key
                          ? 'bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
                          : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                      }`}
                    >
                      {t.label} ({subjectCounts[t.key] || 0})
                    </button>
                  ))}
                </div>

                {displayedSubjectFiles.length === 0 ? (
                  <EmptyState
                    icon={FolderOpen}
                    title={subjectTabMeta.empty}
                    action={
                      <Button
                        to={`/teacher/upload?subject=${selectedSubjectId}&tab=${subjectFileTab}`}
                        variant="outline"
                      >
                        Upload {subjectTabMeta.short}
                      </Button>
                    }
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {displayedSubjectFiles.map((item) => renderFileCard(item, true))}
                  </div>
                )}
              </section>

              {/* Modules section — shown only on Notes tab, with clean toggle form */}
              {subjectFileTab === 'notes' && (
                <section className="space-y-4 border-t border-[#E5E5EA] pt-7">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-[18px] font-semibold tracking-[-0.018em] text-[#1D1D1F]">
                      Modules ({subjectModules.length})
                    </h2>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setShowAddModule((prev) => !prev)}
                    >
                      {showAddModule ? (
                        <>
                          <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                          Close
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                          Add module
                        </>
                      )}
                    </Button>
                  </div>

                  {showAddModule && (
                    <form
                      onSubmit={handleAddModule}
                      className="grid grid-cols-1 gap-3 rounded-[16px] border border-[#E5E5EA] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:grid-cols-[120px_1fr_auto] sm:items-end"
                    >
                      <Input
                        compact
                        type="number"
                        min={1}
                        label="Module #"
                        placeholder="1"
                        value={moduleForm.moduleNumber}
                        onChange={(e) =>
                          setModuleForm({ ...moduleForm, moduleNumber: e.target.value })
                        }
                      />
                      <Input
                        compact
                        label="Module title"
                        placeholder="Title"
                        value={moduleForm.title}
                        onChange={(e) => setModuleForm({ ...moduleForm, title: e.target.value })}
                      />
                      <Button type="submit" size="sm" className="h-[38px]">
                        Add
                      </Button>
                    </form>
                  )}

                  {subjectModules.length === 0 ? (
                    <EmptyState icon={Layers} title="No modules yet" />
                  ) : (
                    <div className="overflow-hidden rounded-[16px] border border-[#E5E5EA] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                      {subjectModules.map((m) => (
                        <div
                          key={m.id}
                          className="flex items-center justify-between gap-4 border-b border-[#E5E5EA] px-6 py-4 last:border-b-0"
                        >
                          <div className="flex items-center gap-3.5">
                            <span className="inline-flex h-7 min-w-8 items-center justify-center rounded-[8px] bg-[#F5F5F7] px-2 font-mono text-[12px] font-semibold text-[#1D1D1F] tabular-nums">
                              M{m.moduleNumber}
                            </span>
                            <span className="text-[15px] font-medium text-[#1D1D1F]">{m.title}</span>
                          </div>
                          <button
                            type="button"
                            aria-label={`Delete module ${m.title}`}
                            onClick={() =>
                              setDeleteTarget({
                                kind: 'module',
                                id: m.id,
                                label: `M${m.moduleNumber} ${m.title}`,
                              })
                            }
                            className="flex h-8 w-8 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>
          )
        ) : mainTab === 'subjects' ? (
          visibleSubjects.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title={user?.role === 'admin' ? 'No subjects added yet' : 'No subjects assigned'}
              action={
                user?.role === 'admin' ? (
                  <Button to="/admin" variant="outline">
                    Add subjects in Admin
                  </Button>
                ) : null
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {visibleSubjects.map((s, idx) => {
                const badgeBg = SUBJECT_BADGE_COLORS[idx % SUBJECT_BADGE_COLORS.length];
                const letter = String(s.name || s.code || '?').trim().charAt(0).toUpperCase();
                return (
                  <button
                    key={s.id}
                    type="button"
                    onMouseEnter={() => {
                      api.modules(s.id).catch(() => {});
                      api.teacherSubjectResources(s.id).catch(() => {});
                    }}
                    onTouchStart={() => {
                      api.modules(s.id).catch(() => {});
                      api.teacherSubjectResources(s.id).catch(() => {});
                    }}
                    onClick={() => {
                      setError('');
                      setMessage('');
                      setSearchParams({ subject: s.id, tab: 'notes' });
                    }}
                    className="group flex items-center justify-between gap-4 rounded-[16px] border border-[#E5E5EA] bg-white px-6 py-5 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:border-[#0071E3] hover:shadow-[0_4px_14px_rgba(0,0,0,0.06)]"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] text-[15px] font-semibold text-white ${badgeBg}`}
                      >
                        {letter}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[17px] font-semibold leading-[1.28] tracking-[-0.016em] text-[#1D1D1F]">
                          {s.name}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[13px] leading-[1.35] text-[#6E6E73]">
                          <span className="font-mono text-[12px]">{s.code}</span>
                          <span>·</span>
                          <span>
                            {s.programmeName}
                            {s.regulation
                              ? ` · ${String(s.regulation).replace(/\s*scheme\s*/i, '')}`
                              : ''}{' '}
                            · S{s.semesterNumber}
                          </span>
                        </div>
                      </div>
                    </div>
                    <ChevronRight
                      className="h-5 w-5 shrink-0 text-[#A1A1A6] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0066CC]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          )
        ) : (
          <div className="space-y-5">
            <div className="no-scrollbar inline-flex max-w-full flex-nowrap gap-1 overflow-x-auto rounded-full bg-[#EBEBED] p-1 sm:flex-wrap">
              {[{ key: 'all', label: 'All' }, ...RESOURCE_TABS].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setUploadsFilter(f.key)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-[13px] font-medium tracking-[-0.01em] whitespace-nowrap transition-all ${
                    uploadsFilter === f.key
                      ? 'bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filteredUploads.length === 0 ? (
              <EmptyState
                icon={FolderOpen}
                title="No uploads yet"
                action={
                  <Button to="/teacher/upload" variant="outline">
                    Upload PDF
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {filteredUploads.map((item) => renderFileCard(item, false))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Edit PDF Modal */}
      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit file">
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <Input
            label="Title"
            value={editForm.title}
            onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Type"
              value={editForm.categoryId}
              onChange={(e) => setEditForm({ ...editForm, categoryId: e.target.value })}
            >
              <option value="">Select</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            {isNotesCategory(editCategoryName) && editModules.length > 0 && (
              <Select
                label="Module"
                optional
                value={editForm.moduleId}
                onChange={(e) => setEditForm({ ...editForm, moduleId: e.target.value })}
              >
                <option value="">All / General</option>
                {editModules.map((m) => (
                  <option key={m.id} value={m.id}>
                    M{m.moduleNumber} · {m.title}
                  </option>
                ))}
              </Select>
            )}
          </div>
          <Input
            label="Year"
            optional
            value={editForm.academicYear}
            onChange={(e) => setEditForm({ ...editForm, academicYear: e.target.value })}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingEdit}>
              {savingEdit ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={deleteTarget?.kind === 'module' ? 'Delete module?' : 'Delete file?'}
        description={deleteTarget ? `Remove "${deleteTarget.label}" permanently?` : ''}
      >
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="dangerSolid" onClick={confirmDelete}>
            Delete
          </Button>
        </div>
      </Modal>
    </WorkspaceLayout>
  );
}
