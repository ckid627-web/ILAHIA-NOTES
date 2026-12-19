import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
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
} from 'lucide-react';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Badge } from '../components/ui/Badge';
import { Input, Select } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

function formatBytes(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function TeacherDashboardPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedSubjectId = searchParams.get('subject') || '';
  const tab = searchParams.get('tab') === 'uploads' && !selectedSubjectId ? 'uploads' : 'subjects';

  const [uploads, setUploads] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [categories, setCategories] = useState([]);

  // Selected subject detail state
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

  const loadBase = async () => {
    setLoading(true);
    setError('');
    try {
      const [u, s, c] = await Promise.all([
        api.teacherUploads(),
        api.teacherSubjects(),
        api.categories(),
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

  const loadSubjectDetail = async (subjectId) => {
    if (!subjectId) return;
    setLoadingDetail(true);
    setError('');
    try {
      const [m, f] = await Promise.all([
        api.modules(subjectId),
        api.teacherSubjectResources(subjectId),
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
    } else {
      setSubjectModules([]);
      setSubjectFiles([]);
    }
  }, [selectedSubjectId]);

  const selectedSubject = subjects.find((s) => String(s.id) === String(selectedSubjectId));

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
    if (!editTarget) return;
    if (!editForm.title.trim()) {
      setError('Enter a valid title.');
      return;
    }
    if (!editForm.categoryId) {
      setError('Select a type.');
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
      await loadBase();
      if (selectedSubjectId) await loadSubjectDetail(selectedSubjectId);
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
      await loadSubjectDetail(selectedSubjectId);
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
        await loadSubjectDetail(selectedSubjectId);
      } else {
        await api.deleteOwnUpload(target.id);
        setMessage(`Deleted "${target.label}".`);
        setUploads((prev) => prev.filter((item) => item.id !== target.id));
        if (selectedSubjectId) {
          setSubjectFiles((prev) => prev.filter((item) => item.id !== target.id));
        }
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const renderFileCard = (item, showUploader = false) => (
    <div
      key={item.id}
      className="flex flex-col rounded-[16px] border border-[#E5E5EA] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
    >
      <div className="flex items-center justify-between gap-2">
        <Badge tone="info">{item.categoryName}</Badge>
        <span className="text-[12px] text-[#6E6E73] tabular-nums">
          {formatBytes(item.fileSizeBytes)}
        </span>
      </div>
      <Link
        to={`/resources/${item.id}`}
        className="mt-3 line-clamp-2 text-[16px] font-semibold text-[#1D1D1F] hover:text-[#0066CC]"
      >
        {item.title}
      </Link>
      <p className="mt-1 text-[13px] text-[#6E6E73]">
        {item.subjectCode}
        {item.moduleTitle ? ` · M${item.moduleNumber} ${item.moduleTitle}` : ''}
        {showUploader && item.uploaderName ? ` · ${item.uploaderName}` : ''}
      </p>
      <div className="mt-4 flex items-center justify-between border-t border-[#E5E5EA] pt-3.5">
        <div className="flex items-center gap-4">
          <Link
            to={`/resources/${item.id}`}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[#0066CC] hover:underline"
          >
            <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
            Preview
          </Link>
          <a
            href={api.downloadUrl(item.id)}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[#424245] hover:text-[#1D1D1F]"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
            PDF
          </a>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => openEdit(item)}
            aria-label={`Edit ${item.title}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
          >
            <Pencil className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget({ kind: 'file', id: item.id, label: item.title })}
            aria-label={`Delete ${item.title}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#FEF3F2] hover:text-[#B42318]"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <WorkspaceLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            {selectedSubjectId && (
              <nav aria-label="Breadcrumb" className="mb-1.5 flex items-center gap-1 text-[13px] text-[#6E6E73]">
                <button
                  type="button"
                  onClick={() => setSearchParams({})}
                  className="hover:text-[#0066CC] hover:underline"
                >
                  Subjects
                </button>
                <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="font-mono text-[12px] text-[#1D1D1F]">
                  {selectedSubject?.code || 'Subject'}
                </span>
              </nav>
            )}
            <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-[#1D1D1F] sm:text-[32px]">
              {selectedSubject ? selectedSubject.name : 'Teacher'}
            </h1>
          </div>

          <Button
            to={selectedSubjectId ? `/teacher/upload?subject=${selectedSubjectId}` : '/teacher/upload'}
            size="sm"
          >
            <FileUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Upload PDF
          </Button>
        </div>

        {!selectedSubjectId && (
          <div
            role="tablist"
            aria-label="Teacher sections"
            className="inline-flex gap-1 rounded-full bg-[#EBEBED] p-1"
          >
            {[
              { key: 'subjects', label: 'Subjects' },
              { key: 'uploads', label: 'My Uploads' },
            ].map((item) => {
              const active = tab === item.key;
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
                  className={`rounded-full px-5 py-1.5 text-[13px] font-medium transition-all ${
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
          /* Shared Subject Control View: Modules + All Subject PDFs */
          loadingDetail ? (
            <div className="py-12 text-center text-[14px] text-[#6E6E73]">Loading...</div>
          ) : (
            <div className="space-y-8">
              {/* Modules section */}
              <section className="space-y-4">
                <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-[#1D1D1F]">
                  Modules
                </h2>

                <form
                  onSubmit={handleAddModule}
                  className="grid grid-cols-1 gap-3 rounded-[16px] border border-[#E5E5EA] bg-white p-4 sm:grid-cols-[120px_1fr_auto] sm:items-end"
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
                    <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    Add
                  </Button>
                </form>

                {subjectModules.length === 0 ? (
                  <EmptyState icon={Layers} title="No modules yet" />
                ) : (
                  <div className="overflow-hidden rounded-[14px] border border-[#E5E5EA] bg-white">
                    {subjectModules.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-4 border-b border-[#E5E5EA] px-5 py-3.5 last:border-b-0"
                      >
                        <div className="flex items-center gap-3">
                          <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-[8px] bg-[#F5F5F7] px-2 font-mono text-[12px] font-semibold text-[#1D1D1F] tabular-nums">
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

              {/* Files section */}
              <section className="space-y-4">
                <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-[#1D1D1F]">
                  Files
                </h2>

                {subjectFiles.length === 0 ? (
                  <EmptyState
                    icon={FolderOpen}
                    title="No files in this subject yet"
                    action={
                      <Button to={`/teacher/upload?subject=${selectedSubjectId}`} variant="outline">
                        Upload PDF
                      </Button>
                    }
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {subjectFiles.map((item) => renderFileCard(item, true))}
                  </div>
                )}
              </section>
            </div>
          )
        ) : tab === 'subjects' ? (
          subjects.length === 0 ? (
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
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {subjects.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setError('');
                    setMessage('');
                    setSearchParams({ subject: s.id });
                  }}
                  className="group flex items-start justify-between gap-4 rounded-[16px] border border-[#E5E5EA] bg-white p-5 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:border-[#0071E3]/50 hover:shadow-[0_4px_14px_rgba(0,0,0,0.06)]"
                >
                  <div className="min-w-0">
                    <span className="inline-flex rounded-[6px] bg-[#EBF3FC] px-2 py-0.5 font-mono text-[12px] font-medium text-[#0055B3]">
                      {s.code}
                    </span>
                    <p className="mt-2.5 text-[16px] font-semibold leading-[1.3] text-[#1D1D1F]">
                      {s.name}
                    </p>
                    <p className="mt-1 text-[13px] text-[#6E6E73]">
                      {s.programmeName} · {s.semesterName}
                    </p>
                  </div>
                  <ChevronRight
                    className="mt-1 h-5 w-5 shrink-0 text-[#A1A1A6] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0066CC]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          )
        ) : uploads.length === 0 ? (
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {uploads.map((item) => renderFileCard(item, false))}
          </div>
        )}
      </div>

      {/* Edit PDF Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit file"
      >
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

      {/* Delete Confirm Modal */}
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
