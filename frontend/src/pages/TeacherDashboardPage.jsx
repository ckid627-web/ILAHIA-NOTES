import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, FileUp, FolderOpen, Trash2 } from 'lucide-react';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { api } from '../services/api';

export function TeacherDashboardPage() {
  const [tab, setTab] = useState('uploads');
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
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">Teacher</h1>
          <Button to="/teacher/upload" size="sm">
            <FileUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Upload PDF
          </Button>
        </div>

        <div className="border-b border-[#E5E5EA]">
          <nav aria-label="Teacher tabs" className="flex gap-6">
            {[
              { key: 'uploads', label: 'My Uploads' },
              { key: 'subjects', label: 'Subjects' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`border-b-2 pb-3 text-[14px] font-medium transition-colors ${
                  tab === item.key
                    ? 'border-[#0071E3] text-[#1D1D1F]'
                    : 'border-transparent text-[#6E6E73] hover:text-[#1D1D1F]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        {error && (
          <p role="alert" className="text-[14px] text-[#B42318]">
            {error}
          </p>
        )}

        {loading ? (
          <div className="py-12 text-center text-[14px] text-[#6E6E73]">Loading...</div>
        ) : tab === 'uploads' ? (
          uploads.length === 0 ? (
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
            <div className="overflow-hidden rounded-[14px] border border-[#E5E5EA] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left">
                  <thead>
                    <tr className="h-10 border-b border-[#E5E5EA] bg-[#F5F5F7] text-[12px] font-semibold text-[#6E6E73]">
                      <th className="px-4">Title</th>
                      <th className="px-4">Subject</th>
                      <th className="px-4">Type</th>
                      <th className="px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {uploads.map((item) => (
                      <tr key={item.id} className="border-b border-[#E5E5EA] last:border-b-0">
                        <td className="px-4 py-3 text-[14px] font-medium text-[#1D1D1F]">
                          <Link to={`/resources/${item.id}`} className="hover:text-[#0066CC]">
                            {item.title}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-[13px] text-[#6E6E73]">
                          {item.subjectCode}
                          {item.moduleTitle ? ` · ${item.moduleTitle}` : ''}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone="info">{item.categoryName}</Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            aria-label={`Delete ${item.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        ) : subjects.length === 0 ? (
          <EmptyState icon={BookOpen} title="No subjects assigned" />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map((s) => (
              <div
                key={s.id}
                className="rounded-[14px] border border-[#E5E5EA] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
              >
                <p className="font-mono text-[12px] font-medium text-[#0066CC]">{s.code}</p>
                <p className="mt-1 text-[16px] font-semibold text-[#1D1D1F]">{s.name}</p>
                <p className="mt-1 text-[13px] text-[#6E6E73]">
                  {s.programmeName} · {s.semesterName}
                </p>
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
