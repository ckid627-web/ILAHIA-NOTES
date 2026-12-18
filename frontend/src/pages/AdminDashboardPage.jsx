import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderOpen, Trash2, UserCheck } from 'lucide-react';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { EmptyState } from '../components/ui/EmptyState';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { api } from '../services/api';

const TABS = [
  { key: 'teachers', label: 'Teachers' },
  { key: 'structure', label: 'Classes & Subjects' },
  { key: 'uploads', label: 'Uploads' },
];

const STATUS_TONE = {
  active: 'success',
  pending: 'warning',
  suspended: 'danger',
  rejected: 'danger',
  deactivated: 'neutral',
};

export function AdminDashboardPage() {
  const [tab, setTab] = useState('teachers');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [teachers, setTeachers] = useState([]);
  const [resources, setResources] = useState([]);
  const [colleges, setColleges] = useState([]);
  const [programmes, setProgrammes] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [categories, setCategories] = useState([]);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const [collegeForm, setCollegeForm] = useState({ name: '', code: '' });
  const [programmeForm, setProgrammeForm] = useState({ collegeId: '', name: '', regulation: '' });
  const [semesterForm, setSemesterForm] = useState({ programmeId: '', semesterNumber: '', name: '' });
  const [subjectForm, setSubjectForm] = useState({ semesterId: '', code: '', name: '' });
  const [moduleForm, setModuleForm] = useState({ subjectId: '', moduleNumber: '', title: '' });
  const [categoryName, setCategoryName] = useState('');
  const [assignForm, setAssignForm] = useState({ teacherId: '', subjectId: '' });

  const loadAll = async () => {
    setError('');
    try {
      const [t, r, col, prog, sem, sub, cat] = await Promise.all([
        api.adminTeachers(),
        api.adminResources(),
        api.colleges(),
        api.programmes(),
        api.semesters(),
        api.subjects(),
        api.categories(),
      ]);
      setTeachers(t.items || []);
      setResources(r.items || []);
      setColleges(col.items || []);
      setProgrammes(prog.items || []);
      setSemesters(sem.items || []);
      setSubjects(sub.items || []);
      setCategories(cat.items || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const runAction = async (fn, successMsg) => {
    setError('');
    setMessage('');
    try {
      await fn();
      if (successMsg) setMessage(successMsg);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const confirmDeleteResource = async () => {
    if (!deleteTarget) return;
    await runAction(() => api.adminDeleteResource(deleteTarget.id), 'Deleted.');
    setDeleteTarget(null);
  };

  return (
    <WorkspaceLayout>
      <div className="space-y-6">
        <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">Admin</h1>

        <div className="border-b border-[#E5E5EA]">
          <nav aria-label="Admin tabs" className="flex gap-6 overflow-x-auto">
            {TABS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setTab(item.key);
                  setMessage('');
                  setError('');
                }}
                className={`border-b-2 pb-3 text-[14px] font-medium whitespace-nowrap transition-colors ${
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
        {message && (
          <p role="status" className="text-[14px] text-[#166534]">
            {message}
          </p>
        )}

        {tab === 'teachers' && (
          <div className="space-y-6">
            {teachers.length === 0 ? (
              <EmptyState icon={UserCheck} title="No teacher requests" />
            ) : (
              <div className="overflow-hidden rounded-[14px] border border-[#E5E5EA] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] border-collapse text-left">
                    <thead>
                      <tr className="h-10 border-b border-[#E5E5EA] bg-[#F5F5F7] text-[12px] font-semibold text-[#6E6E73]">
                        <th className="px-4">Name</th>
                        <th className="px-4">Email</th>
                        <th className="px-4">Status</th>
                        <th className="px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {teachers.map((t) => (
                        <tr key={t.id} className="border-b border-[#E5E5EA] last:border-b-0">
                          <td className="px-4 py-3 text-[14px] font-medium text-[#1D1D1F]">
                            {t.fullName}
                          </td>
                          <td className="px-4 py-3 text-[13px] text-[#6E6E73]">{t.email}</td>
                          <td className="px-4 py-3">
                            <Badge tone={STATUS_TONE[t.accountStatus] || 'neutral'}>
                              {t.accountStatus}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex gap-2">
                              {t.accountStatus !== 'active' && (
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    runAction(
                                      () => api.updateTeacherStatus(t.id, { status: 'active' }),
                                      'Teacher approved.'
                                    )
                                  }
                                >
                                  Approve
                                </Button>
                              )}
                              {t.accountStatus === 'pending' && (
                                <Button
                                  size="sm"
                                  variant="danger"
                                  onClick={() =>
                                    runAction(
                                      () => api.updateTeacherStatus(t.id, { status: 'rejected' }),
                                      'Teacher rejected.'
                                    )
                                  }
                                >
                                  Reject
                                </Button>
                              )}
                              {t.accountStatus === 'active' && (
                                <Button
                                  size="sm"
                                  variant="danger"
                                  onClick={() =>
                                    runAction(
                                      () => api.updateTeacherStatus(t.id, { status: 'suspended' }),
                                      'Teacher suspended.'
                                    )
                                  }
                                >
                                  Suspend
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <form
              className="grid grid-cols-1 gap-3 rounded-[14px] border border-[#E5E5EA] bg-white p-5 sm:grid-cols-3 sm:items-end"
              onSubmit={(e) => {
                e.preventDefault();
                runAction(
                  () =>
                    api.assignSubject({
                      teacherId: Number(assignForm.teacherId),
                      subjectId: Number(assignForm.subjectId),
                    }),
                  'Subject assigned.'
                );
              }}
            >
              <Select
                label="Teacher"
                value={assignForm.teacherId}
                onChange={(e) => setAssignForm({ ...assignForm, teacherId: e.target.value })}
              >
                <option value="">Select teacher</option>
                {teachers
                  .filter((t) => t.accountStatus === 'active')
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName}
                    </option>
                  ))}
              </Select>
              <Select
                label="Subject"
                value={assignForm.subjectId}
                onChange={(e) => setAssignForm({ ...assignForm, subjectId: e.target.value })}
              >
                <option value="">Select subject</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </Select>
              <Button type="submit" disabled={!assignForm.teacherId || !assignForm.subjectId}>
                Assign
              </Button>
            </form>
          </div>
        )}

        {tab === 'structure' && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* College */}
            <form
              className="space-y-3 rounded-[14px] border border-[#E5E5EA] bg-white p-5"
              onSubmit={(e) => {
                e.preventDefault();
                runAction(async () => {
                  await api.createCollege(collegeForm);
                  setCollegeForm({ name: '', code: '' });
                }, 'College added.');
              }}
            >
              <h2 className="text-[16px] font-semibold text-[#1D1D1F]">College</h2>
              <Input
                compact
                placeholder="College name"
                value={collegeForm.name}
                onChange={(e) => setCollegeForm({ ...collegeForm, name: e.target.value })}
              />
              <Input
                compact
                placeholder="Code (optional)"
                value={collegeForm.code}
                onChange={(e) => setCollegeForm({ ...collegeForm, code: e.target.value })}
              />
              <Button type="submit" size="sm" disabled={!collegeForm.name.trim()}>
                Add
              </Button>
              {colleges.length > 0 && (
                <p className="text-[12px] text-[#6E6E73]">
                  {colleges.map((c) => c.name).join(' · ')}
                </p>
              )}
            </form>

            {/* Class / Programme */}
            <form
              className="space-y-3 rounded-[14px] border border-[#E5E5EA] bg-white p-5"
              onSubmit={(e) => {
                e.preventDefault();
                runAction(async () => {
                  await api.createProgramme({
                    ...programmeForm,
                    collegeId: Number(programmeForm.collegeId),
                  });
                  setProgrammeForm({ collegeId: programmeForm.collegeId, name: '', regulation: '' });
                }, 'Class added.');
              }}
            >
              <h2 className="text-[16px] font-semibold text-[#1D1D1F]">Class / Branch</h2>
              <Select
                compact
                value={programmeForm.collegeId}
                onChange={(e) => setProgrammeForm({ ...programmeForm, collegeId: e.target.value })}
              >
                <option value="">Select college</option>
                {colleges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <Input
                compact
                placeholder="Class / Branch name"
                value={programmeForm.name}
                onChange={(e) => setProgrammeForm({ ...programmeForm, name: e.target.value })}
              />
              <Input
                compact
                placeholder="Scheme / Regulation"
                value={programmeForm.regulation}
                onChange={(e) =>
                  setProgrammeForm({ ...programmeForm, regulation: e.target.value })
                }
              />
              <Button
                type="submit"
                size="sm"
                disabled={
                  !programmeForm.collegeId ||
                  !programmeForm.name.trim() ||
                  !programmeForm.regulation.trim()
                }
              >
                Add
              </Button>
              {programmes.length > 0 && (
                <p className="text-[12px] text-[#6E6E73]">
                  {programmes.map((p) => `${p.name} (${p.regulation})`).join(' · ')}
                </p>
              )}
            </form>

            {/* Semester */}
            <form
              className="space-y-3 rounded-[14px] border border-[#E5E5EA] bg-white p-5"
              onSubmit={(e) => {
                e.preventDefault();
                runAction(async () => {
                  await api.createSemester({
                    programmeId: Number(semesterForm.programmeId),
                    semesterNumber: Number(semesterForm.semesterNumber),
                    name: semesterForm.name,
                  });
                  setSemesterForm({
                    programmeId: semesterForm.programmeId,
                    semesterNumber: '',
                    name: '',
                  });
                }, 'Semester added.');
              }}
            >
              <h2 className="text-[16px] font-semibold text-[#1D1D1F]">Semester</h2>
              <Select
                compact
                value={semesterForm.programmeId}
                onChange={(e) => setSemesterForm({ ...semesterForm, programmeId: e.target.value })}
              >
                <option value="">Select class</option>
                {programmes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.regulation})
                  </option>
                ))}
              </Select>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  compact
                  type="number"
                  min={1}
                  max={10}
                  placeholder="Number"
                  value={semesterForm.semesterNumber}
                  onChange={(e) =>
                    setSemesterForm({ ...semesterForm, semesterNumber: e.target.value })
                  }
                />
                <Input
                  compact
                  placeholder="Label"
                  value={semesterForm.name}
                  onChange={(e) => setSemesterForm({ ...semesterForm, name: e.target.value })}
                />
              </div>
              <Button
                type="submit"
                size="sm"
                disabled={
                  !semesterForm.programmeId ||
                  !semesterForm.semesterNumber ||
                  !semesterForm.name.trim()
                }
              >
                Add
              </Button>
            </form>

            {/* Subject */}
            <form
              className="space-y-3 rounded-[14px] border border-[#E5E5EA] bg-white p-5"
              onSubmit={(e) => {
                e.preventDefault();
                runAction(async () => {
                  await api.createSubject({
                    semesterId: Number(subjectForm.semesterId),
                    code: subjectForm.code,
                    name: subjectForm.name,
                  });
                  setSubjectForm({ semesterId: subjectForm.semesterId, code: '', name: '' });
                }, 'Subject added.');
              }}
            >
              <h2 className="text-[16px] font-semibold text-[#1D1D1F]">Subject</h2>
              <Select
                compact
                value={subjectForm.semesterId}
                onChange={(e) => setSubjectForm({ ...subjectForm, semesterId: e.target.value })}
              >
                <option value="">Select semester</option>
                {semesters.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  compact
                  placeholder="Code"
                  value={subjectForm.code}
                  onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
                />
                <Input
                  compact
                  placeholder="Name"
                  value={subjectForm.name}
                  onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                />
              </div>
              <Button
                type="submit"
                size="sm"
                disabled={
                  !subjectForm.semesterId || !subjectForm.code.trim() || !subjectForm.name.trim()
                }
              >
                Add
              </Button>
            </form>

            {/* Module */}
            <form
              className="space-y-3 rounded-[14px] border border-[#E5E5EA] bg-white p-5"
              onSubmit={(e) => {
                e.preventDefault();
                runAction(async () => {
                  await api.createModule({
                    subjectId: Number(moduleForm.subjectId),
                    moduleNumber: Number(moduleForm.moduleNumber),
                    title: moduleForm.title,
                  });
                  setModuleForm({ subjectId: moduleForm.subjectId, moduleNumber: '', title: '' });
                }, 'Module added.');
              }}
            >
              <h2 className="text-[16px] font-semibold text-[#1D1D1F]">Module</h2>
              <Select
                compact
                value={moduleForm.subjectId}
                onChange={(e) => setModuleForm({ ...moduleForm, subjectId: e.target.value })}
              >
                <option value="">Select subject</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </Select>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  compact
                  type="number"
                  min={1}
                  placeholder="Number"
                  value={moduleForm.moduleNumber}
                  onChange={(e) => setModuleForm({ ...moduleForm, moduleNumber: e.target.value })}
                />
                <Input
                  compact
                  placeholder="Title"
                  value={moduleForm.title}
                  onChange={(e) => setModuleForm({ ...moduleForm, title: e.target.value })}
                />
              </div>
              <Button
                type="submit"
                size="sm"
                disabled={
                  !moduleForm.subjectId || !moduleForm.moduleNumber || !moduleForm.title.trim()
                }
              >
                Add
              </Button>
            </form>

            {/* Type / Category */}
            <form
              className="space-y-3 rounded-[14px] border border-[#E5E5EA] bg-white p-5"
              onSubmit={(e) => {
                e.preventDefault();
                runAction(async () => {
                  await api.createCategory({ name: categoryName });
                  setCategoryName('');
                }, 'Type added.');
              }}
            >
              <h2 className="text-[16px] font-semibold text-[#1D1D1F]">Type (Notes / PYQ)</h2>
              <Input
                compact
                placeholder="Category name"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
              />
              <Button type="submit" size="sm" disabled={!categoryName.trim()}>
                Add
              </Button>
              {categories.length > 0 && (
                <p className="text-[12px] text-[#6E6E73]">
                  {categories.map((c) => c.name).join(' · ')}
                </p>
              )}
            </form>
          </div>
        )}

        {tab === 'uploads' &&
          (resources.length === 0 ? (
            <EmptyState icon={FolderOpen} title="No uploads yet" />
          ) : (
            <div className="overflow-hidden rounded-[14px] border border-[#E5E5EA] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left">
                  <thead>
                    <tr className="h-10 border-b border-[#E5E5EA] bg-[#F5F5F7] text-[12px] font-semibold text-[#6E6E73]">
                      <th className="px-4">Title</th>
                      <th className="px-4">Subject</th>
                      <th className="px-4">Type</th>
                      <th className="px-4">Uploader</th>
                      <th className="px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resources.map((item) => (
                      <tr key={item.id} className="border-b border-[#E5E5EA] last:border-b-0">
                        <td className="px-4 py-3 text-[14px] font-medium text-[#1D1D1F]">
                          <Link to={`/resources/${item.id}`} className="hover:text-[#0066CC]">
                            {item.title}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-[13px] text-[#6E6E73]">{item.subjectCode}</td>
                        <td className="px-4 py-3">
                          <Badge tone="info">{item.categoryName}</Badge>
                        </td>
                        <td className="px-4 py-3 text-[13px] text-[#6E6E73]">
                          {item.uploaderName}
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
          ))}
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
          <Button variant="dangerSolid" onClick={confirmDeleteResource}>
            Delete
          </Button>
        </div>
      </Modal>
    </WorkspaceLayout>
  );
}
