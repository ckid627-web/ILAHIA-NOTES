import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  ChevronRight,
  Download,
  FileText,
  FileUp,
  FolderOpen,
  Trash2,
} from 'lucide-react';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Badge } from '../components/ui/Badge';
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
  const [tab, setTab] = useState('subjects');
  const [uploads, setUploads] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [u, s] = await Promise.all([api.teacherUploads(), api.teacherSubjects()]);
      setUploads(u.items || []);
      setSubjects(s.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteOwnUpload(deleteTarget.id);
      setUploads((prev) => prev.filter((item) => item.id !== deleteTarget.id));
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <WorkspaceLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-[#1D1D1F] sm:text-[32px]">
            Teacher
          </h1>
          <Button to="/teacher/upload" size="sm">
            <FileUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Upload PDF
          </Button>
        </div>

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
                onClick={() => setTab(item.key)}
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

        {error && (
          <p role="alert" className="text-[14px] text-[#B42318]">
            {error}
          </p>
        )}

        {loading ? (
          <div className="py-12 text-center text-[14px] text-[#6E6E73]">Loading...</div>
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
                <Link
                  key={s.id}
                  to={`/teacher/upload?subject=${s.id}`}
                  className="group flex items-start justify-between gap-4 rounded-[16px] border border-[#E5E5EA] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:border-[#0071E3]/50 hover:shadow-[0_4px_14px_rgba(0,0,0,0.06)]"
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
                </Link>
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
            {uploads.map((item) => (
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
                  {item.moduleTitle ? ` · ${item.moduleTitle}` : ''}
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
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete ${item.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete file?"
        description={deleteTarget ? `Remove "${deleteTarget.title}" permanently?` : ''}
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
