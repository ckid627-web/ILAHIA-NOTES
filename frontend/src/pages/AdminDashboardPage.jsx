import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  ChevronRight,
  Download,
  FileText,
  FileUp,
  FolderOpen,
  GraduationCap,
  Layers,
  Plus,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { EmptyState } from '../components/ui/EmptyState';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { api } from '../services/api';

const TABS = [
  { key: 'structure', label: 'Classes & Subjects' },
  { key: 'teachers', label: 'Teachers' },
  { key: 'uploads', label: 'Uploads' },
];

const STATUS_TONE = {
  active: 'success',
  pending: 'warning',
  suspended: 'danger',
  rejected: 'danger',
  deactivated: 'neutral',
};

function formatBytes(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function AdminDashboardPage() {
  const [tab, setTab] = useState('structure');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Data
  const [teachers, setTeachers] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [resources, setResources] = useState([]);
  const [colleges, setColleges] = useState([]);
  const [programmes, setProgrammes] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [modules, setModules] = useState([]);
  const [categories, setCategories] = useState([]);

  // Drill-down selection for Classes & Subjects
  const [selectedCollegeId, setSelectedCollegeId] = useState('');
  const [selectedProgrammeId, setSelectedProgrammeId] = useState('');
  const [selectedSemesterId, setSelectedSemesterId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');

  // Add forms (contextual to current drill-down level)
  const [collegeForm, setCollegeForm] = useState({ name: '', code: '' });
  const [programmeForm, setProgrammeForm] = useState({ name: '', regulation: '' });
  const [semesterForm, setSemesterForm] = useState({ semesterNumber: '', name: '' });
  const [subjectForm, setSubjectForm] = useState({ code: '', name: '' });
  const [moduleForm, setModuleForm] = useState({ moduleNumber: '', title: '' });
  const [categoryName, setCategoryName] = useState('');
  const [assignForm, setAssignForm] = useState({ teacherId: '', subjectId: '' });
  const [uploadQuery, setUploadQuery] = useState('');

  // Delete confirm modal
  const [deleteTarget, setDeleteTarget] = useState(null);

  const refreshSlice = async (keys = []) => {
    const loaders = {
      teachers: () => api.adminTeachers({ force: true }).then((d) => setTeachers(d.items || [])),
      assignments: () =>
        api.adminAssignments({ force: true }).then((d) => setAssignments(d.items || [])),
      resources: () => api.adminResources({ force: true }).then((d) => setResources(d.items || [])),
      colleges: () => api.colleges({ force: true }).then((d) => setColleges(d.items || [])),
      programmes: () => api.programmes({}, { force: true }).then((d) => setProgrammes(d.items || [])),
      semesters: () =>
        api.semesters(undefined, undefined, { force: true }).then((d) => setSemesters(d.items || [])),
      subjects: () =>
        api.subjects(undefined, undefined, { force: true }).then((d) => setSubjects(d.items || [])),
      modules: () => api.modules(undefined, { force: true }).then((d) => setModules(d.items || [])),
      categories: () => api.categories({ force: true }).then((d) => setCategories(d.items || [])),
    };
    const targets = keys.length > 0 ? keys : Object.keys(loaders);
    await Promise.all(targets.map((k) => loaders[k]()));
  };

  const loadAll = async () => {
    setError('');
    try {
      await refreshSlice();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const runAction = async (fn, successMsg, refreshKeys = []) => {
    setError('');
    setMessage('');
    try {
      await fn();
      if (successMsg) setMessage(successMsg);
      await refreshSlice(refreshKeys);
    } catch (err) {
      setError(err.message);
    }
  };

  const selectedCollege = colleges.find((c) => String(c.id) === String(selectedCollegeId));
  const selectedProgramme = programmes.find((p) => String(p.id) === String(selectedProgrammeId));
  const selectedSemester = semesters.find((s) => String(s.id) === String(selectedSemesterId));
  const selectedSubject = subjects.find((s) => String(s.id) === String(selectedSubjectId));

  const visibleProgrammes = useMemo(
    () => programmes.filter((p) => String(p.collegeId) === String(selectedCollegeId)),
    [programmes, selectedCollegeId]
  );
  const visibleSemesters = useMemo(
    () => semesters.filter((s) => String(s.programmeId) === String(selectedProgrammeId)),
    [semesters, selectedProgrammeId]
  );
  const visibleSubjects = useMemo(
    () => subjects.filter((s) => String(s.semesterId) === String(selectedSemesterId)),
    [subjects, selectedSemesterId]
  );
  const visibleModules = useMemo(
    () => modules.filter((m) => String(m.subjectId) === String(selectedSubjectId)),
    [modules, selectedSubjectId]
  );

  const filteredResources = useMemo(() => {
    const q = uploadQuery.trim().toLowerCase();
    if (!q) return resources;
    return resources.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.subjectCode.toLowerCase().includes(q) ||
        r.uploaderName.toLowerCase().includes(q)
    );
  }, [resources, uploadQuery]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const { type, id, label } = deleteTarget;
    setDeleteTarget(null);
    const refreshMap = {
      college: ['colleges'],
      programme: ['programmes'],
      semester: ['semesters'],
      subject: ['subjects'],
      module: ['modules'],
      category: ['categories'],
      resource: ['resources'],
    };
    await runAction(async () => {
      if (type === 'college') {
        await api.deleteCollege(id);
        if (String(selectedCollegeId) === String(id)) {
          setSelectedCollegeId('');
          setSelectedProgrammeId('');
          setSelectedSemesterId('');
          setSelectedSubjectId('');
        }
      } else if (type === 'programme') {
        await api.deleteProgramme(id);
        if (String(selectedProgrammeId) === String(id)) {
          setSelectedProgrammeId('');
          setSelectedSemesterId('');
          setSelectedSubjectId('');
        }
      } else if (type === 'semester') {
        await api.deleteSemester(id);
        if (String(selectedSemesterId) === String(id)) {
          setSelectedSemesterId('');
          setSelectedSubjectId('');
        }
      } else if (type === 'subject') {
        await api.deleteSubject(id);
        if (String(selectedSubjectId) === String(id)) {
          setSelectedSubjectId('');
        }
      } else if (type === 'module') {
        await api.deleteModule(id);
      } else if (type === 'category') {
        await api.deleteCategory(id);
      } else if (type === 'resource') {
        await api.adminDeleteResource(id);
      }
    }, `Deleted "${label}".`, refreshMap[type] || []);
  };

  return (
    <WorkspaceLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-[#1D1D1F] sm:text-[32px]">
            Admin
          </h1>
          <Button to="/teacher/upload" size="sm">
            <FileUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Upload PDF
          </Button>
        </div>

        {/* Clean Segmented Tab Switcher */}
        <div
          role="tablist"
          aria-label="Admin sections"
          className="inline-flex flex-wrap gap-1 rounded-full bg-[#EBEBED] p-1"
        >
          {TABS.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setTab(item.key);
                  setMessage('');
                  setError('');
                }}
                className={`rounded-full px-5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-all ${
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
        ) : tab === 'structure' ? (
          <div className="space-y-6">
            {/* Resource Types Pill Bar (Notes / PYQ / etc.) */}
            <div className="rounded-[16px] border border-[#E5E5EA] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-[13px] font-semibold text-[#1D1D1F]">
                  Types (Notes, PYQ)
                </span>
                <form
                  className="flex items-center gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!categoryName.trim()) {
                      setError('Enter a type name (e.g. Notes or PYQ).');
                      return;
                    }
                    runAction(async () => {
                      await api.createCategory({ name: categoryName.trim() });
                      setCategoryName('');
                    }, 'Type added.', ['categories']);
                  }}
                >
                  <input
                    type="text"
                    aria-label="New resource type"
                    placeholder="Add type (e.g. Notes)"
                    value={categoryName}
                    onChange={(e) => setCategoryName(e.target.value)}
                    className="h-8 w-[180px] rounded-full border border-[#86868B] bg-white px-3.5 text-[13px] text-[#1D1D1F] placeholder:text-[#6E6E73] focus:border-[#0071E3] focus:outline-none focus:ring-[3px] focus:ring-[#0071E3]/20"
                  />
                  <Button type="submit" size="sm">
                    <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    Add
                  </Button>
                </form>
              </div>
              {categories.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <span
                      key={cat.id}
                      className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[#C2DDFB] bg-[#EBF3FC] pl-3 pr-1.5 text-[12px] font-medium text-[#0055B3]"
                    >
                      {cat.name}
                      <button
                        type="button"
                        aria-label={`Delete type ${cat.name}`}
                        onClick={() =>
                          setDeleteTarget({ type: 'category', id: cat.id, label: cat.name })
                        }
                        className="flex h-4 w-4 items-center justify-center rounded-full hover:bg-[#C2DDFB]"
                      >
                        <X className="h-3 w-3" strokeWidth={2} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Step-by-step Drill-Down Breadcrumb */}
            <nav aria-label="Structure path" className="flex flex-wrap items-center gap-1 text-[13px] text-[#6E6E73]">
              <button
                type="button"
                onClick={() => {
                  setSelectedCollegeId('');
                  setSelectedProgrammeId('');
                  setSelectedSemesterId('');
                  setSelectedSubjectId('');
                }}
                className={
                  !selectedCollegeId
                    ? 'font-semibold text-[#1D1D1F]'
                    : 'hover:text-[#0066CC] hover:underline'
                }
              >
                Colleges
              </button>
              {selectedCollege && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProgrammeId('');
                      setSelectedSemesterId('');
                      setSelectedSubjectId('');
                    }}
                    className={
                      !selectedProgrammeId
                        ? 'font-semibold text-[#1D1D1F]'
                        : 'hover:text-[#0066CC] hover:underline'
                    }
                  >
                    {selectedCollege.name}
                  </button>
                </>
              )}
              {selectedProgramme && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSemesterId('');
                      setSelectedSubjectId('');
                    }}
                    className={
                      !selectedSemesterId
                        ? 'font-semibold text-[#1D1D1F]'
                        : 'hover:text-[#0066CC] hover:underline'
                    }
                  >
                    {selectedProgramme.name} ({selectedProgramme.regulation})
                  </button>
                </>
              )}
              {selectedSemester && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => setSelectedSubjectId('')}
                    className={
                      !selectedSubjectId
                        ? 'font-semibold text-[#1D1D1F]'
                        : 'hover:text-[#0066CC] hover:underline'
                    }
                  >
                    {selectedSemester.name}
                  </button>
                </>
              )}
              {selectedSubject && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="font-mono text-[12px] font-semibold text-[#1D1D1F]">
                    {selectedSubject.code}
                  </span>
                </>
              )}
            </nav>

            {/* LEVEL 1: Colleges */}
            {!selectedCollegeId && (
              <div className="space-y-4">
                <form
                  className="grid grid-cols-1 gap-3 rounded-[16px] border border-[#E5E5EA] bg-white p-4 sm:grid-cols-[1fr_160px_auto] sm:items-end"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!collegeForm.name.trim()) {
                      setError('Enter a college name.');
                      return;
                    }
                    runAction(async () => {
                      await api.createCollege(collegeForm);
                      setCollegeForm({ name: '', code: '' });
                    }, 'College added.', ['colleges']);
                  }}
                >
                  <Input
                    compact
                    label="Add college"
                    placeholder="College name"
                    value={collegeForm.name}
                    onChange={(e) => setCollegeForm({ ...collegeForm, name: e.target.value })}
                  />
                  <Input
                    compact
                    label="Code"
                    optional
                    placeholder="Short code"
                    value={collegeForm.code}
                    onChange={(e) => setCollegeForm({ ...collegeForm, code: e.target.value })}
                  />
                  <Button type="submit" size="sm" className="h-[38px]">
                    <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    Add
                  </Button>
                </form>

                {colleges.length === 0 ? (
                  <EmptyState icon={Building2} title="No colleges yet" />
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {colleges.map((c) => (
                      <div
                        key={c.id}
                        className="group flex items-center justify-between gap-3 rounded-[16px] border border-[#E5E5EA] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:border-[#0071E3]/50"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedCollegeId(String(c.id))}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] bg-[#F5F5F7] text-[#1D1D1F]">
                            <Building2 className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-[16px] font-semibold text-[#1D1D1F]">
                              {c.name}
                            </p>
                            {c.code && (
                              <p className="font-mono text-[12px] text-[#6E6E73]">{c.code}</p>
                            )}
                          </div>
                        </button>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Delete ${c.name}`}
                            onClick={() =>
                              setDeleteTarget({ type: 'college', id: c.id, label: c.name })
                            }
                            className="flex h-8 w-8 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                          <ChevronRight
                            className="h-4 w-4 text-[#A1A1A6]"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* LEVEL 2: Classes / Branches */}
            {selectedCollegeId && !selectedProgrammeId && (
              <div className="space-y-4">
                <form
                  className="grid grid-cols-1 gap-3 rounded-[16px] border border-[#E5E5EA] bg-white p-4 sm:grid-cols-[1fr_180px_auto] sm:items-end"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!programmeForm.name.trim() || !programmeForm.regulation.trim()) {
                      setError('Enter both class/branch name and scheme.');
                      return;
                    }
                    runAction(async () => {
                      await api.createProgramme({
                        collegeId: Number(selectedCollegeId),
                        name: programmeForm.name.trim(),
                        regulation: programmeForm.regulation.trim(),
                      });
                      setProgrammeForm({ name: '', regulation: '' });
                    }, 'Class added.', ['programmes']);
                  }}
                >
                  <Input
                    compact
                    label="Add class / branch"
                    placeholder="Branch or class name"
                    value={programmeForm.name}
                    onChange={(e) => setProgrammeForm({ ...programmeForm, name: e.target.value })}
                  />
                  <Input
                    compact
                    label="Scheme"
                    placeholder="e.g. 2024 Scheme"
                    value={programmeForm.regulation}
                    onChange={(e) =>
                      setProgrammeForm({ ...programmeForm, regulation: e.target.value })
                    }
                  />
                  <Button type="submit" size="sm" className="h-[38px]">
                    <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    Add
                  </Button>
                </form>

                {visibleProgrammes.length === 0 ? (
                  <EmptyState icon={GraduationCap} title="No classes yet" />
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {visibleProgrammes.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-3 rounded-[16px] border border-[#E5E5EA] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:border-[#0071E3]/50"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedProgrammeId(String(p.id))}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] bg-[#EBF3FC] text-[#0055B3]">
                            <GraduationCap
                              className="h-5 w-5"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-[16px] font-semibold text-[#1D1D1F]">
                              {p.name}
                            </p>
                            <p className="text-[13px] text-[#6E6E73]">{p.regulation}</p>
                          </div>
                        </button>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Delete ${p.name}`}
                            onClick={() =>
                              setDeleteTarget({
                                type: 'programme',
                                id: p.id,
                                label: `${p.name} (${p.regulation})`,
                              })
                            }
                            className="flex h-8 w-8 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                          <ChevronRight
                            className="h-4 w-4 text-[#A1A1A6]"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* LEVEL 3: Semesters */}
            {selectedProgrammeId && !selectedSemesterId && (
              <div className="space-y-4">
                <form
                  className="grid grid-cols-1 gap-3 rounded-[16px] border border-[#E5E5EA] bg-white p-4 sm:grid-cols-[140px_1fr_auto] sm:items-end"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!semesterForm.semesterNumber || !semesterForm.name.trim()) {
                      setError('Enter semester number and label.');
                      return;
                    }
                    runAction(async () => {
                      await api.createSemester({
                        programmeId: Number(selectedProgrammeId),
                        semesterNumber: Number(semesterForm.semesterNumber),
                        name: semesterForm.name.trim(),
                      });
                      setSemesterForm({ semesterNumber: '', name: '' });
                    }, 'Semester added.', ['semesters']);
                  }}
                >
                  <Input
                    compact
                    type="number"
                    min={1}
                    max={10}
                    label="Number"
                    placeholder="1–10"
                    value={semesterForm.semesterNumber}
                    onChange={(e) =>
                      setSemesterForm({ ...semesterForm, semesterNumber: e.target.value })
                    }
                  />
                  <Input
                    compact
                    label="Label"
                    placeholder="Semester label"
                    value={semesterForm.name}
                    onChange={(e) => setSemesterForm({ ...semesterForm, name: e.target.value })}
                  />
                  <Button type="submit" size="sm" className="h-[38px]">
                    <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    Add
                  </Button>
                </form>

                {visibleSemesters.length === 0 ? (
                  <EmptyState icon={Layers} title="No semesters yet" />
                ) : (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                    {visibleSemesters.map((s) => (
                      <div
                        key={s.id}
                        className="flex flex-col rounded-[16px] border border-[#E5E5EA] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:border-[#0071E3]/50"
                      >
                        <div className="flex items-center justify-between">
                          <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-[9px] bg-[#F5F5F7] px-2 font-mono text-[13px] font-semibold text-[#1D1D1F] tabular-nums">
                            S{s.semesterNumber}
                          </span>
                          <button
                            type="button"
                            aria-label={`Delete ${s.name}`}
                            onClick={() =>
                              setDeleteTarget({ type: 'semester', id: s.id, label: s.name })
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedSemesterId(String(s.id))}
                          className="mt-4 flex items-center justify-between text-left"
                        >
                          <span className="text-[16px] font-semibold text-[#1D1D1F]">{s.name}</span>
                          <ChevronRight className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.75} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* LEVEL 4: Subjects */}
            {selectedSemesterId && !selectedSubjectId && (
              <div className="space-y-4">
                <form
                  className="grid grid-cols-1 gap-3 rounded-[16px] border border-[#E5E5EA] bg-white p-4 sm:grid-cols-[160px_1fr_auto] sm:items-end"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!subjectForm.code.trim() || !subjectForm.name.trim()) {
                      setError('Enter both subject code and name.');
                      return;
                    }
                    runAction(async () => {
                      await api.createSubject({
                        semesterId: Number(selectedSemesterId),
                        code: subjectForm.code.trim(),
                        name: subjectForm.name.trim(),
                      });
                      setSubjectForm({ code: '', name: '' });
                    }, 'Subject added.', ['subjects']);
                  }}
                >
                  <Input
                    compact
                    label="Code"
                    placeholder="Subject code"
                    value={subjectForm.code}
                    onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
                  />
                  <Input
                    compact
                    label="Subject name"
                    placeholder="Subject title"
                    value={subjectForm.name}
                    onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                  />
                  <Button type="submit" size="sm" className="h-[38px]">
                    <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    Add
                  </Button>
                </form>

                {visibleSubjects.length === 0 ? (
                  <EmptyState icon={FolderOpen} title="No subjects yet" />
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {visibleSubjects.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex flex-col rounded-[16px] border border-[#E5E5EA] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:border-[#0071E3]/50"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex rounded-[6px] bg-[#EBF3FC] px-2 py-0.5 font-mono text-[12px] font-medium text-[#0055B3]">
                            {sub.code}
                          </span>
                          <button
                            type="button"
                            aria-label={`Delete ${sub.name}`}
                            onClick={() =>
                              setDeleteTarget({
                                type: 'subject',
                                id: sub.id,
                                label: `${sub.code} ${sub.name}`,
                              })
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedSubjectId(String(sub.id))}
                          className="mt-3 flex items-start justify-between gap-2 text-left"
                        >
                          <span className="text-[16px] font-semibold leading-[1.3] text-[#1D1D1F]">
                            {sub.name}
                          </span>
                          <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-[#A1A1A6]" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* LEVEL 5: Modules */}
            {selectedSubjectId && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[18px] font-semibold text-[#1D1D1F]">
                      {selectedSubject?.code} — {selectedSubject?.name}
                    </h2>
                  </div>
                  <Button to={`/teacher/upload?subject=${selectedSubjectId}`} size="sm">
                    <FileUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    Upload PDF here
                  </Button>
                </div>

                <form
                  className="grid grid-cols-1 gap-3 rounded-[16px] border border-[#E5E5EA] bg-white p-4 sm:grid-cols-[140px_1fr_auto] sm:items-end"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!moduleForm.moduleNumber || !moduleForm.title.trim()) {
                      setError('Enter module number and title.');
                      return;
                    }
                    runAction(async () => {
                      await api.createModule({
                        subjectId: Number(selectedSubjectId),
                        moduleNumber: Number(moduleForm.moduleNumber),
                        title: moduleForm.title.trim(),
                      });
                      setModuleForm({ moduleNumber: '', title: '' });
                    }, 'Module added.', ['modules']);
                  }}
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

                {visibleModules.length === 0 ? (
                  <EmptyState icon={Layers} title="No modules yet" />
                ) : (
                  <div className="overflow-hidden rounded-[14px] border border-[#E5E5EA] bg-white">
                    {visibleModules.map((m) => (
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
                              type: 'module',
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
              </div>
            )}
          </div>
        ) : tab === 'teachers' ? (
          <div className="space-y-6">
            {teachers.length === 0 ? (
              <EmptyState icon={UserCheck} title="No teacher accounts yet" />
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
                                      'Teacher approved.',
                                      ['teachers']
                                    )
                                  }
                                >
                                  {t.accountStatus === 'pending' ? 'Approve' : 'Reactivate'}
                                </Button>
                              )}
                              {t.accountStatus === 'pending' && (
                                <Button
                                  size="sm"
                                  variant="danger"
                                  onClick={() =>
                                    runAction(
                                      () => api.updateTeacherStatus(t.id, { status: 'rejected' }),
                                      'Teacher rejected.',
                                      ['teachers', 'assignments']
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
                                      'Teacher suspended.',
                                      ['teachers', 'assignments']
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

            {/* Assign Subject to Teacher */}
            <form
              className="grid grid-cols-1 gap-3 rounded-[16px] border border-[#E5E5EA] bg-white p-5 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end"
              onSubmit={(e) => {
                e.preventDefault();
                if (!assignForm.teacherId || !assignForm.subjectId) {
                  setError('Select both an active teacher and a subject.');
                  return;
                }
                runAction(async () => {
                  await api.assignSubject({
                    teacherId: Number(assignForm.teacherId),
                    subjectId: Number(assignForm.subjectId),
                  });
                  setAssignForm({ teacherId: assignForm.teacherId, subjectId: '' });
                }, 'Subject assigned.', ['assignments']);
              }}
            >
              <Select
                compact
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
                compact
                label="Subject"
                value={assignForm.subjectId}
                onChange={(e) => setAssignForm({ ...assignForm, subjectId: e.target.value })}
              >
                <option value="">
                  {subjects.length === 0 ? 'Add subjects first' : 'Select subject'}
                </option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.programmeName} · {s.semesterName} · {s.code} — {s.name}
                  </option>
                ))}
              </Select>
              <Button type="submit" size="sm" className="h-[38px]">
                Assign
              </Button>
            </form>

            {/* Current Assignments List */}
            {assignments.length > 0 && (
              <div className="overflow-hidden rounded-[14px] border border-[#E5E5EA] bg-white">
                <div className="border-b border-[#E5E5EA] bg-[#F5F5F7] px-5 py-2.5 text-[12px] font-semibold text-[#6E6E73]">
                  Assigned Subjects
                </div>
                {assignments.map((a) => (
                  <div
                    key={`${a.teacherId}-${a.subjectId}`}
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E5EA] px-5 py-3 last:border-b-0"
                  >
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[#1D1D1F]">
                        {a.teacherName}{' '}
                        <span className="font-normal text-[#6E6E73]">→</span>{' '}
                        <span className="font-mono text-[12px] text-[#0055B3]">{a.subjectCode}</span>{' '}
                        {a.subjectName}
                      </p>
                      <p className="text-[12px] text-[#6E6E73]">
                        {a.programmeName} ({a.regulation}) · {a.semesterName}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          () => api.removeAssignment(a.teacherId, a.subjectId),
                          'Assignment removed.',
                          ['assignments']
                        )
                      }
                      className="rounded-full border border-[#FECDCA] bg-[#FEF3F2] px-3 py-1 text-[12px] font-medium text-[#B42318] hover:bg-[#FEE4E2]"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {resources.length > 0 && (
              <div className="relative max-w-[320px]">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6E6E73]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <input
                  type="search"
                  placeholder="Search uploads"
                  value={uploadQuery}
                  onChange={(e) => setUploadQuery(e.target.value)}
                  className="h-[38px] w-full rounded-full border border-[#86868B] bg-white pr-4 pl-10 text-[14px] text-[#1D1D1F] placeholder:text-[#6E6E73] focus:border-[#0071E3] focus:outline-none focus:ring-[3px] focus:ring-[#0071E3]/20"
                />
              </div>
            )}

            {filteredResources.length === 0 ? (
              <EmptyState
                icon={FolderOpen}
                title={uploadQuery ? 'No matching uploads' : 'No uploads yet'}
                action={
                  !uploadQuery ? (
                    <Button to="/teacher/upload" variant="outline">
                      Upload PDF
                    </Button>
                  ) : null
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredResources.map((item) => (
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
                      {item.subjectCode} · {item.uploaderName}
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
                        aria-label={`Delete ${item.title}`}
                        onClick={() =>
                          setDeleteTarget({ type: 'resource', id: item.id, label: item.title })
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete item?"
        description={deleteTarget ? `Remove "${deleteTarget.label}" permanently?` : ''}
      >
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="dangerSolid" onClick={handleConfirmDelete}>
            Delete
          </Button>
        </div>
      </Modal>
    </WorkspaceLayout>
  );
}
