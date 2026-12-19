import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  FolderOpen,
  Layers,
  Pencil,
  Trash2,
} from 'lucide-react';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Input, Select } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  formatBytes,
  isNotesCategory,
  isQuestionPaperCategory,
} from '../utils/academicMeta';

export function TeacherDashboardPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedSubjectId = searchParams.get('subject') || '';
  const subjectFileTab = searchParams.get('tab') === 'qp' ? 'qp' : 'notes';
  const mainTab =
    searchParams.get('tab') === 'uploads' && !selectedSubjectId ? 'uploads' : 'subjects';

  const [uploads, setUploads] = useState([]);
  const [uploadsFilter, setUploadsFilter] = useState('all');
  const [subjects, setSubjects] = useState([]);
  const [categories, setCategories] = useState([]);

  const [subjectModules, setSubjectModules] = useState([]);
  const [subjectFiles, setSubjectFiles] = useState([]);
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
    if (selectedSubjectId) loadSubjectDetail(selectedSubjectId);
    else {
      setSubjectModules([]);
      setSubjectFiles([]);
    }
  }, [selectedSubjectId]);

  const selectedSubject = subjects.find((s) => String(s.id) === String(selectedSubjectId));

  const subjectNotes = useMemo(
    () => subjectFiles.filter((r) => isNotesCategory(r.categoryName)),
    [subjectFiles]
  );
  const subjectQps = useMemo(
    () => subjectFiles.filter((r) => isQuestionPaperCategory(r.categoryName)),
    [subjectFiles]
  );
  const displayedSubjectFiles = subjectFileTab === 'qp' ? subjectQps : subjectNotes;

  const filteredUploads = useMemo(() => {
    return uploads.filter((r) => {
      if (uploadsFilter === 'notes') return isNotesCategory(r.categoryName);
      if (uploadsFilter === 'qp') return isQuestionPaperCategory(r.categoryName);
      return true;
    });
  }, [uploads, uploadsFilter]);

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
        moduleId: editForm.moduleId ? Number(editForm.moduleId) : null,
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

  const renderFileRows = (list, showUploader = false) => (
    <div className="apple-surface overflow-hidden divide-y divide-[#E5E5EA]">
      {list.map((item) => (
        <div
          key={item.id}
          className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-[#F5F5F7]/60"
        >
          <Link to={`/resources/${item.id}`} className="flex min-w-0 flex-1 items-center gap-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-[#F5F5F7] text-[#424245]">
              <FileText className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-medium text-[#1D1D1F]">{item.title}</p>
              <p className="mt-0.5 truncate text-[12px] text-[#6E6E73] tabular-nums">
                {item.moduleTitle ? `Module ${item.moduleNumber}` : item.subjectCode}
                {item.academicYear ? ` · ${item.academicYear}` : ''}
                {item.fileSizeBytes ? ` · ${formatBytes(item.fileSizeBytes)}` : ''}
                {showUploader && item.uploaderName ? ` · ${item.uploaderName}` : ''}
              </p>
            </div>
          </Link>
          <div className="flex shrink-0 items-center gap-1">
            <a
              href={api.downloadUrl(item.id)}
              aria-label={`Download ${item.title}`}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
            >
              <Download className="h-4 w-4" strokeWidth={1.6} />
            </a>
            <button
              type="button"
              onClick={() => openEdit(item)}
              aria-label={`Edit ${item.title}`}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
            >
              <Pencil className="h-4 w-4" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget({ kind: 'file', id: item.id, label: item.title })}
              aria-label={`Delete ${item.title}`}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#86868B] hover:bg-[#FEF3F2] hover:text-[#B42318]"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.6} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <WorkspaceLayout>
      <div className="space-y-6">
        {selectedSubjectId && (
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className="-mb-3 inline-flex items-center gap-0.5 text-[15px] text-[#0066CC] hover:opacity-75"
          >
            <ChevronLeft className="-ml-1 h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            Subjects
          </button>
        )}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] text-[#1D1D1F] sm:text-[36px]">
              {selectedSubject ? selectedSubject.name : 'Teacher'}
            </h1>
            {selectedSubject ? (
              <p className="mt-1.5 text-[14px] text-[#6E6E73] tabular-nums">
                {selectedSubject.code} · {subjectModules.length} modules · {subjectNotes.length} notes ·{' '}
                {subjectQps.length} QPs
              </p>
            ) : (
              <p className="mt-1.5 text-[14px] text-[#6E6E73] tabular-nums">
                {subjects.length} {subjects.length === 1 ? 'subject' : 'subjects'}
              </p>
            )}
          </div>
          <Button
            to={
              selectedSubjectId
                ? `/teacher/upload?subject=${selectedSubjectId}&tab=${subjectFileTab}`
                : '/teacher/upload'
            }
            size="sm"
          >
            Upload {selectedSubjectId ? (subjectFileTab === 'qp' ? 'QP' : 'Note') : 'PDF'}
          </Button>
        </div>

        {!selectedSubjectId && (
          <div role="tablist" aria-label="Teacher sections" className="apple-segment-track inline-flex">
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
                  className={`rounded-full px-4 py-1 text-[13px] font-medium transition-all ${
                    active ? 'apple-segment-active' : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}

        {error && (
          <p role="alert" className="text-[13px] text-[#B42318]">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="text-[13px] text-[#166534]">
            {message}
          </p>
        )}

        {loading ? (
          <div className="py-12 text-center text-[14px] text-[#86868B]">Loading...</div>
        ) : selectedSubjectId ? (
          loadingDetail ? (
            <div className="py-12 text-center text-[14px] text-[#86868B]">Loading...</div>
          ) : (
            <div className="space-y-8">
              <section className="space-y-3">
                <div className="apple-segment-track inline-flex">
                  <button
                    type="button"
                    onClick={() => setSearchParams({ subject: selectedSubjectId, tab: 'notes' })}
                    className={`rounded-full px-4 py-1 text-[13px] font-medium transition-all ${
                      subjectFileTab === 'notes'
                        ? 'apple-segment-active'
                        : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                    }`}
                  >
                    Notes ({subjectNotes.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSearchParams({ subject: selectedSubjectId, tab: 'qp' })}
                    className={`rounded-full px-4 py-1 text-[13px] font-medium transition-all ${
                      subjectFileTab === 'qp'
                        ? 'apple-segment-active'
                        : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                    }`}
                  >
                    Question Papers ({subjectQps.length})
                  </button>
                </div>

                {displayedSubjectFiles.length === 0 ? (
                  <EmptyState
                    icon={FolderOpen}
                    title={subjectFileTab === 'qp' ? 'No question papers yet' : 'No notes yet'}
                    action={
                      <Button
                        to={`/teacher/upload?subject=${selectedSubjectId}&tab=${subjectFileTab}`}
                        variant="outline"
                        size="sm"
                      >
                        Upload {subjectFileTab === 'qp' ? 'QP' : 'Note'}
                      </Button>
                    }
                  />
                ) : (
                  renderFileRows(displayedSubjectFiles, true)
                )}
              </section>

              <section className="space-y-3">
                <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-[#1D1D1F]">
                  Modules
                </h2>
                <form
                  onSubmit={handleAddModule}
                  className="apple-surface grid grid-cols-1 gap-3 p-4 sm:grid-cols-[120px_1fr_auto] sm:items-end"
                >
                  <Input
                    compact
                    type="number"
                    min={1}
                    label="Number"
                    placeholder="1"
                    value={moduleForm.moduleNumber}
                    onChange={(e) =>
                      setModuleForm({ ...moduleForm, moduleNumber: e.target.value })
                    }
                  />
                  <Input
                    compact
                    label="Title"
                    placeholder="Module title"
                    value={moduleForm.title}
                    onChange={(e) => setModuleForm({ ...moduleForm, title: e.target.value })}
                  />
                  <Button type="submit" size="sm" className="h-[36px]">
                    Add
                  </Button>
                </form>

                {subjectModules.length === 0 ? (
                  <EmptyState icon={Layers} title="No modules yet" />
                ) : (
                  <div className="apple-surface overflow-hidden divide-y divide-[#E5E5EA]">
                    {subjectModules.map((m) => (
                      <div key={m.id} className="flex items-center justify-between gap-4 px-5 py-3">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-[12px] font-medium text-[#86868B] tabular-nums">
                            M{m.moduleNumber}
                          </span>
                          <span className="text-[15px] text-[#1D1D1F]">{m.title}</span>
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
                          className="flex h-7 w-7 items-center justify-center rounded-full text-[#86868B] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )
        ) : mainTab === 'subjects' ? (
          subjects.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title={user?.role === 'admin' ? 'No subjects yet' : 'No subjects assigned'}
              action={
                user?.role === 'admin' ? (
                  <Button to="/admin" variant="outline" size="sm">
                    Open Admin
                  </Button>
                ) : null
              }
            />
          ) : (
            <div className="apple-surface overflow-hidden divide-y divide-[#E5E5EA]">
              {subjects.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onMouseEnter={() => {
                    api.modules(s.id).catch(() => {});
                    api.teacherSubjectResources(s.id).catch(() => {});
                  }}
                  onClick={() => {
                    setError('');
                    setMessage('');
                    setSearchParams({ subject: s.id, tab: 'notes' });
                  }}
                  className="group flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-[#F5F5F7]/70"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold tracking-[-0.01em] text-[#1D1D1F]">
                      {s.name}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#6E6E73]">
                      <span className="font-mono">{s.code}</span> · {s.programmeName} · S
                      {s.semesterNumber}
                    </p>
                  </div>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-[#C7C7CC] transition-transform group-hover:translate-x-0.5 group-hover:text-[#86868B]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          )
        ) : (
          <div className="space-y-4">
            <div className="apple-segment-track inline-flex">
              {[
                { key: 'all', label: 'All' },
                { key: 'notes', label: 'Notes' },
                { key: 'qp', label: 'Question Papers' },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setUploadsFilter(f.key)}
                  className={`rounded-full px-4 py-1 text-[13px] font-medium transition-all ${
                    uploadsFilter === f.key
                      ? 'apple-segment-active'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filteredUploads.length === 0 ? (
              <EmptyState icon={FolderOpen} title="No uploads yet" />
            ) : (
              renderFileRows(filteredUploads, false)
            )}
          </div>
        )}
      </div>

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
            {editModules.length > 0 && (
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
