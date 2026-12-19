import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  FolderOpen,
  GraduationCap,
  Layers,
  Pencil,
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
import {
  SEM_SUBTITLES,
  fileCountLabel,
  formatBytes,
  getBranchMeta,
  isNotesCategory,
  isQuestionPaperCategory,
} from '../utils/academicMeta';

const TABS = [
  { key: 'structure', label: 'Branches' },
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

export function AdminDashboardPage() {
  const [tab, setTab] = useState('structure');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [teachers, setTeachers] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [resources, setResources] = useState([]);
  const [colleges, setColleges] = useState([]);
  const [programmes, setProgrammes] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [modules, setModules] = useState([]);
  const [categories, setCategories] = useState([]);

  const [selectedCollegeId, setSelectedCollegeId] = useState('');
  const [selectedProgrammeId, setSelectedProgrammeId] = useState('');
  const [selectedSemesterId, setSelectedSemesterId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [subjectFileTab, setSubjectFileTab] = useState('notes');
  const [uploadsFilter, setUploadsFilter] = useState('all');

  const [showAddCollege, setShowAddCollege] = useState(false);
  const [showManageTypes, setShowManageTypes] = useState(false);

  const [collegeForm, setCollegeForm] = useState({ name: '', code: '' });
  const [programmeForm, setProgrammeForm] = useState({ name: '', regulation: '2024 Scheme' });
  const [semesterForm, setSemesterForm] = useState({ semesterNumber: '', name: '' });
  const [subjectForm, setSubjectForm] = useState({ code: '', name: '' });
  const [moduleForm, setModuleForm] = useState({ moduleNumber: '', title: '' });
  const [categoryName, setCategoryName] = useState('');
  const [assignForm, setAssignForm] = useState({ teacherId: '', subjectId: '' });
  const [uploadQuery, setUploadQuery] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    title: '',
    moduleId: '',
    categoryId: '',
    academicYear: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);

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

  useEffect(() => {
    let active = true;
    setError('');
    Promise.all([
      api.adminTeachers(),
      api.adminAssignments(),
      api.adminResources(),
      api.colleges(),
      api.programmes(),
      api.semesters(),
      api.subjects(),
      api.modules(),
      api.categories(),
    ])
      .then(([t, a, r, col, prog, sem, sub, mod, cat]) => {
        if (!active) return;
        const colItems = col.items || [];
        setTeachers(t.items || []);
        setAssignments(a.items || []);
        setResources(r.items || []);
        setColleges(colItems);
        setProgrammes(prog.items || []);
        setSemesters(sem.items || []);
        setSubjects(sub.items || []);
        setModules(mod.items || []);
        setCategories(cat.items || []);
        if (colItems.length >= 1) setSelectedCollegeId(String(colItems[0].id));
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedCollegeId && colleges.length >= 1) {
      setSelectedCollegeId(String(colleges[0].id));
    }
  }, [colleges, selectedCollegeId]);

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
    () =>
      selectedCollegeId
        ? programmes.filter((p) => String(p.collegeId) === String(selectedCollegeId))
        : programmes,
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

  const subjectResources = useMemo(
    () => resources.filter((r) => String(r.subjectId) === String(selectedSubjectId)),
    [resources, selectedSubjectId]
  );
  const subjectNotes = useMemo(
    () => subjectResources.filter((r) => isNotesCategory(r.categoryName)),
    [subjectResources]
  );
  const subjectQps = useMemo(
    () => subjectResources.filter((r) => isQuestionPaperCategory(r.categoryName)),
    [subjectResources]
  );
  const displayedSubjectFiles = subjectFileTab === 'qp' ? subjectQps : subjectNotes;

  const assignmentsByTeacher = useMemo(() => {
    const map = new Map();
    for (const a of assignments) {
      const key = String(a.teacherId);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(a);
    }
    return map;
  }, [assignments]);

  const filteredResources = useMemo(() => {
    const q = uploadQuery.trim().toLowerCase();
    return resources.filter((r) => {
      if (uploadsFilter === 'notes' && !isNotesCategory(r.categoryName)) return false;
      if (uploadsFilter === 'qp' && !isQuestionPaperCategory(r.categoryName)) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.subjectCode.toLowerCase().includes(q) ||
        r.uploaderName.toLowerCase().includes(q)
      );
    });
  }, [resources, uploadQuery, uploadsFilter]);

  const openEdit = (item) => {
    const matchedSub = subjects.find((s) => s.code === item.subjectCode);
    const matchedCat = categories.find((c) => c.name === item.categoryName);
    setEditTarget({ ...item, resolvedSubjectId: item.subjectId || matchedSub?.id });
    setEditForm({
      title: item.title || '',
      moduleId: item.moduleId ? String(item.moduleId) : '',
      categoryId: item.categoryId
        ? String(item.categoryId)
        : matchedCat
        ? String(matchedCat.id)
        : '',
      academicYear: item.academicYear || '',
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editTarget || !editForm.title.trim() || !editForm.categoryId) {
      setError('Enter a title and select a type.');
      return;
    }
    setSavingEdit(true);
    setError('');
    setMessage('');
    try {
      await api.updateUpload(editTarget.id, {
        title: editForm.title.trim(),
        categoryId: Number(editForm.categoryId),
        moduleId: editForm.moduleId ? Number(editForm.moduleId) : null,
        academicYear: editForm.academicYear.trim() || null,
      });
      setEditTarget(null);
      setMessage('Updated.');
      await refreshSlice(['resources']);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingEdit(false);
    }
  };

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
      resource: ['resources', 'programmes', 'semesters', 'subjects'],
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
        if (String(selectedSubjectId) === String(id)) setSelectedSubjectId('');
      } else if (type === 'module') {
        await api.deleteModule(id);
      } else if (type === 'category') {
        await api.deleteCategory(id);
      } else if (type === 'resource') {
        await api.adminDeleteResource(id);
      }
    }, `Deleted "${label}".`, refreshMap[type] || []);
  };

  const editModules = useMemo(
    () =>
      editTarget?.resolvedSubjectId
        ? modules.filter((m) => String(m.subjectId) === String(editTarget.resolvedSubjectId))
        : [],
    [modules, editTarget]
  );

  const heading =
    tab === 'teachers'
      ? 'Teachers'
      : tab === 'uploads'
      ? 'Uploads'
      : selectedSubject
      ? selectedSubject.name
      : selectedSemester
      ? selectedSemester.name
      : selectedProgramme
      ? selectedProgramme.name
      : 'Admin';

  const subtitle =
    tab === 'teachers'
      ? `${teachers.length} ${teachers.length === 1 ? 'account' : 'accounts'}`
      : tab === 'uploads'
      ? fileCountLabel(filteredResources.length)
      : selectedSubject
      ? `${selectedSubject.code} · ${visibleModules.length} modules · ${subjectNotes.length} notes · ${subjectQps.length} QPs`
      : selectedSemester
      ? `${visibleSubjects.length} ${visibleSubjects.length === 1 ? 'subject' : 'subjects'} · ${selectedProgramme?.name || ''}`
      : selectedProgramme
      ? `${selectedProgramme.regulation}`
      : selectedCollege?.name || '';

  return (
    <WorkspaceLayout>
      <div className="space-y-6">
        {tab === 'structure' && (selectedProgrammeId || selectedSemesterId || selectedSubjectId) && (
          <button
            type="button"
            onClick={() => {
              if (selectedSubjectId) setSelectedSubjectId('');
              else if (selectedSemesterId) setSelectedSemesterId('');
              else setSelectedProgrammeId('');
            }}
            className="-mb-3 inline-flex items-center gap-0.5 text-[15px] text-[#0066CC] hover:opacity-75"
          >
            <ChevronLeft className="-ml-1 h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            {selectedSubjectId
              ? selectedSemester?.name || 'Subjects'
              : selectedSemesterId
              ? selectedProgramme?.name || 'Semesters'
              : 'Branches'}
          </button>
        )}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] text-[#1D1D1F] sm:text-[36px]">
              {heading}
            </h1>
            {subtitle && <p className="mt-1.5 text-[14px] text-[#6E6E73] tabular-nums">{subtitle}</p>}
          </div>
          <Button
            to={
              selectedSubjectId
                ? `/teacher/upload?subject=${selectedSubjectId}&tab=${subjectFileTab}`
                : '/teacher/upload'
            }
            size="sm"
          >
            Upload PDF
          </Button>
        </div>

        {/* Clean macOS segmented tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Admin sections" className="apple-segment-track inline-flex">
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
                  className={`rounded-full px-4 py-1 text-[13px] font-medium whitespace-nowrap transition-all ${
                    active ? 'apple-segment-active' : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {tab === 'structure' && (
            <div className="flex items-center gap-4 text-[13px]">
              <button
                type="button"
                onClick={() => setShowManageTypes((p) => !p)}
                className="font-medium text-[#0066CC] hover:underline"
              >
                Types ({categories.length})
              </button>
              <button
                type="button"
                onClick={() => setShowAddCollege((p) => !p)}
                className="font-medium text-[#0066CC] hover:underline"
              >
                + College
              </button>
            </div>
          )}
        </div>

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
        ) : tab === 'structure' ? (
          <div className="space-y-5">
            {showManageTypes && (
              <div className="apple-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => (
                      <span
                        key={cat.id}
                        className="inline-flex h-7 items-center gap-1.5 rounded-full bg-[#F5F5F7] pl-3 pr-1.5 text-[12px] font-medium text-[#1D1D1F]"
                      >
                        {cat.name}
                        <button
                          type="button"
                          aria-label={`Delete type ${cat.name}`}
                          onClick={() =>
                            setDeleteTarget({ type: 'category', id: cat.id, label: cat.name })
                          }
                          className="flex h-4 w-4 items-center justify-center rounded-full text-[#86868B] hover:text-[#1D1D1F]"
                        >
                          <X className="h-3 w-3" strokeWidth={2} />
                        </button>
                      </span>
                    ))}
                  </div>
                  <form
                    className="flex items-center gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!categoryName.trim()) {
                        setError('Enter a type name.');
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
                      placeholder="Add type"
                      value={categoryName}
                      onChange={(e) => setCategoryName(e.target.value)}
                      className="h-[30px] w-[140px] rounded-full border border-[#D2D2D7] bg-white px-3 text-[13px] text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#0071E3] focus:outline-none focus:ring-[3px] focus:ring-[#0071E3]/20"
                    />
                    <Button type="submit" size="sm">
                      Add
                    </Button>
                  </form>
                </div>
              </div>
            )}

            {(showAddCollege || colleges.length === 0) && (
              <form
                className="apple-surface grid grid-cols-1 gap-3 p-4 sm:grid-cols-[1fr_140px_auto] sm:items-end"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!collegeForm.name.trim()) {
                    setError('Enter a college name.');
                    return;
                  }
                  runAction(async () => {
                    await api.createCollege(collegeForm);
                    setCollegeForm({ name: '', code: '' });
                    setShowAddCollege(false);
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
                <Button type="submit" size="sm" className="h-[36px]">
                  <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  Add
                </Button>
              </form>
            )}

            {colleges.length > 1 && (
              <div className="apple-segment-track inline-flex flex-wrap">
                {colleges.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedCollegeId(String(c.id));
                      setSelectedProgrammeId('');
                      setSelectedSemesterId('');
                      setSelectedSubjectId('');
                    }}
                    className={`rounded-full px-4 py-1 text-[13px] font-medium transition-all ${
                      String(selectedCollegeId) === String(c.id)
                        ? 'apple-segment-active'
                        : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                    }`}
                  >
                    {c.code || c.name}
                  </button>
                ))}
              </div>
            )}

            {/* Branches */}
            {selectedCollegeId && !selectedProgrammeId && (
              <div className="space-y-4">
                <form
                  className="apple-surface grid grid-cols-1 gap-3 p-4 sm:grid-cols-[1fr_170px_auto] sm:items-end"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!programmeForm.name.trim() || !programmeForm.regulation.trim()) {
                      setError('Enter both branch name and scheme.');
                      return;
                    }
                    runAction(async () => {
                      await api.createProgramme({
                        collegeId: Number(selectedCollegeId),
                        name: programmeForm.name.trim(),
                        regulation: programmeForm.regulation.trim(),
                      });
                      setProgrammeForm({ name: '', regulation: programmeForm.regulation });
                    }, 'Branch added.', ['programmes']);
                  }}
                >
                  <Input
                    compact
                    label="Add branch"
                    placeholder="Branch name"
                    value={programmeForm.name}
                    onChange={(e) => setProgrammeForm({ ...programmeForm, name: e.target.value })}
                  />
                  <Input
                    compact
                    label="Scheme"
                    placeholder="2024 Scheme"
                    value={programmeForm.regulation}
                    onChange={(e) =>
                      setProgrammeForm({ ...programmeForm, regulation: e.target.value })
                    }
                  />
                  <Button type="submit" size="sm" className="h-[36px]">
                    Add
                  </Button>
                </form>

                {visibleProgrammes.length === 0 ? (
                  <EmptyState icon={GraduationCap} title="No branches yet" />
                ) : (
                  <div className="apple-surface overflow-hidden divide-y divide-[#E5E5EA]">
                    {visibleProgrammes.map((p) => {
                      const meta = getBranchMeta(p.name, p.regulation);
                      const Icon = meta.icon;
                      return (
                        <div
                          key={p.id}
                          className="group flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#F5F5F7]/70"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedProgrammeId(String(p.id))}
                            className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                          >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-[#F5F5F7] text-[#424245]">
                              <Icon className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-[15px] font-semibold text-[#1D1D1F]">
                                {p.name}
                              </p>
                              <p className="truncate text-[13px] text-[#6E6E73]">{meta.full}</p>
                            </div>
                          </button>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="text-[13px] text-[#86868B] tabular-nums">
                              {fileCountLabel(p.fileCount)}
                            </span>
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
                              className="flex h-7 w-7 items-center justify-center rounded-full text-[#86868B] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                            </button>
                            <ChevronRight className="h-4 w-4 text-[#C7C7CC]" strokeWidth={2} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Semesters */}
            {selectedProgrammeId && !selectedSemesterId && (
              <div className="space-y-4">
                <form
                  className="apple-surface grid grid-cols-1 gap-3 p-4 sm:grid-cols-[120px_1fr_auto] sm:items-end"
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
                  <Button type="submit" size="sm" className="h-[36px]">
                    Add
                  </Button>
                </form>

                {visibleSemesters.length === 0 ? (
                  <EmptyState icon={Layers} title="No semesters yet" />
                ) : (
                  <div className="apple-surface overflow-hidden divide-y divide-[#E5E5EA]">
                    {visibleSemesters.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#F5F5F7]/70"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedSemesterId(String(s.id))}
                          className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-[#F5F5F7] font-mono text-[13px] font-medium text-[#1D1D1F] tabular-nums">
                            S{s.semesterNumber}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[15px] font-semibold text-[#1D1D1F]">
                              {s.name}
                            </p>
                            <p className="text-[13px] text-[#6E6E73]">
                              {SEM_SUBTITLES[s.semesterNumber] || ''}
                            </p>
                          </div>
                        </button>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-[13px] text-[#86868B] tabular-nums">
                            {s.subjectCount || 0} subjects
                          </span>
                          <button
                            type="button"
                            aria-label={`Delete ${s.name}`}
                            onClick={() =>
                              setDeleteTarget({ type: 'semester', id: s.id, label: s.name })
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-full text-[#86868B] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                          </button>
                          <ChevronRight className="h-4 w-4 text-[#C7C7CC]" strokeWidth={2} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Subjects */}
            {selectedSemesterId && !selectedSubjectId && (
              <div className="space-y-4">
                <form
                  className="apple-surface grid grid-cols-1 gap-3 p-4 sm:grid-cols-[150px_1fr_auto] sm:items-end"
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
                    }, 'Subject added.', ['subjects', 'semesters']);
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
                  <Button type="submit" size="sm" className="h-[36px]">
                    Add
                  </Button>
                </form>

                {visibleSubjects.length === 0 ? (
                  <EmptyState icon={FolderOpen} title="No subjects yet" />
                ) : (
                  <div className="apple-surface overflow-hidden divide-y divide-[#E5E5EA]">
                    {visibleSubjects.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#F5F5F7]/70"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedSubjectId(String(sub.id))}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="truncate text-[15px] font-semibold text-[#1D1D1F]">
                            {sub.name}
                          </p>
                          <p className="mt-0.5 font-mono text-[12px] text-[#6E6E73]">{sub.code}</p>
                        </button>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-[13px] text-[#86868B] tabular-nums">
                            {fileCountLabel(sub.fileCount)}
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
                            className="flex h-7 w-7 items-center justify-center rounded-full text-[#86868B] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                          </button>
                          <ChevronRight className="h-4 w-4 text-[#C7C7CC]" strokeWidth={2} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Inside Subject: Files + Modules */}
            {selectedSubjectId && (
              <div className="space-y-8">
                <section className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="apple-segment-track inline-flex">
                      <button
                        type="button"
                        onClick={() => setSubjectFileTab('notes')}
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
                        onClick={() => setSubjectFileTab('qp')}
                        className={`rounded-full px-4 py-1 text-[13px] font-medium transition-all ${
                          subjectFileTab === 'qp'
                            ? 'apple-segment-active'
                            : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                        }`}
                      >
                        Question Papers ({subjectQps.length})
                      </button>
                    </div>
                    <Link
                      to={`/teacher/upload?subject=${selectedSubjectId}&tab=${subjectFileTab}`}
                      className="text-[13px] font-medium text-[#0066CC] hover:underline"
                    >
                      + Upload {subjectFileTab === 'qp' ? 'QP' : 'Note'}
                    </Link>
                  </div>

                  {displayedSubjectFiles.length === 0 ? (
                    <EmptyState
                      icon={FileText}
                      title={subjectFileTab === 'qp' ? 'No question papers yet' : 'No notes yet'}
                    />
                  ) : (
                    <div className="apple-surface overflow-hidden divide-y divide-[#E5E5EA]">
                      {displayedSubjectFiles.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-[#F5F5F7]/60"
                        >
                          <Link
                            to={`/resources/${item.id}`}
                            className="flex min-w-0 flex-1 items-center gap-3.5"
                          >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-[#F5F5F7] text-[#424245]">
                              <FileText className="h-[18px] w-[18px]" strokeWidth={1.5} />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-[15px] font-medium text-[#1D1D1F]">
                                {item.title}
                              </p>
                              <p className="mt-0.5 text-[12px] text-[#6E6E73] tabular-nums">
                                {item.moduleTitle ? `Module ${item.moduleNumber} · ` : ''}
                                {item.uploaderName}
                                {item.fileSizeBytes ? ` · ${formatBytes(item.fileSizeBytes)}` : ''}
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
                              aria-label={`Edit ${item.title}`}
                              onClick={() => openEdit(item)}
                              className="flex h-8 w-8 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
                            >
                              <Pencil className="h-4 w-4" strokeWidth={1.6} />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${item.title}`}
                              onClick={() =>
                                setDeleteTarget({
                                  type: 'resource',
                                  id: item.id,
                                  label: item.title,
                                })
                              }
                              className="flex h-8 w-8 items-center justify-center rounded-full text-[#86868B] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="space-y-3">
                  <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-[#1D1D1F]">
                    Modules
                  </h2>
                  <form
                    className="apple-surface grid grid-cols-1 gap-3 p-4 sm:grid-cols-[120px_1fr_auto] sm:items-end"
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

                  {visibleModules.length === 0 ? (
                    <EmptyState icon={Layers} title="No modules yet" />
                  ) : (
                    <div className="apple-surface overflow-hidden divide-y divide-[#E5E5EA]">
                      {visibleModules.map((m) => (
                        <div
                          key={m.id}
                          className="flex items-center justify-between gap-4 px-5 py-3"
                        >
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
                                type: 'module',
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
            )}
          </div>
        ) : tab === 'teachers' ? (
          <div className="space-y-5">
            <form
              className="apple-surface grid grid-cols-1 gap-3 p-4 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end"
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
                label="Assign teacher"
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
                    {s.programmeName} · S{s.semesterNumber} · {s.code} — {s.name}
                  </option>
                ))}
              </Select>
              <Button type="submit" size="sm" className="h-[36px]">
                Assign
              </Button>
            </form>

            {teachers.length === 0 ? (
              <EmptyState icon={UserCheck} title="No teacher accounts yet" />
            ) : (
              <div className="apple-surface overflow-hidden divide-y divide-[#E5E5EA]">
                {teachers.map((t) => {
                  const assigned = assignmentsByTeacher.get(String(t.id)) || [];
                  return (
                    <div key={t.id} className="px-5 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[15px] font-semibold text-[#1D1D1F]">
                              {t.fullName}
                            </p>
                            <Badge tone={STATUS_TONE[t.accountStatus] || 'neutral'}>
                              {t.accountStatus}
                            </Badge>
                          </div>
                          <p className="mt-0.5 text-[13px] text-[#6E6E73]">{t.email}</p>
                        </div>

                        <div className="flex shrink-0 gap-2">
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
                      </div>

                      {assigned.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {assigned.map((a) => (
                            <span
                              key={`${a.teacherId}-${a.subjectId}`}
                              className="inline-flex h-6 items-center gap-1 rounded-full bg-[#F5F5F7] pl-2.5 pr-1.5 text-[12px] text-[#424245]"
                            >
                              {a.programmeName} · {a.subjectCode}
                              <button
                                type="button"
                                aria-label={`Remove ${a.subjectCode} from ${t.fullName}`}
                                onClick={() =>
                                  runAction(
                                    () => api.removeAssignment(a.teacherId, a.subjectId),
                                    'Assignment removed.',
                                    ['assignments']
                                  )
                                }
                                className="flex h-4 w-4 items-center justify-center rounded-full text-[#86868B] hover:text-[#1D1D1F]"
                              >
                                <X className="h-3 w-3" strokeWidth={2} />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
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

              <div className="relative w-full sm:w-[220px]">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#86868B]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <input
                  type="search"
                  placeholder="Search"
                  value={uploadQuery}
                  onChange={(e) => setUploadQuery(e.target.value)}
                  className="h-[34px] w-full rounded-full border border-transparent bg-black/[0.06] pr-4 pl-8.5 text-[14px] text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-[3px] focus:ring-[#0071E3]/20"
                />
              </div>
            </div>

            {filteredResources.length === 0 ? (
              <EmptyState icon={FolderOpen} title={uploadQuery ? 'No matching uploads' : 'No uploads yet'} />
            ) : (
              <div className="apple-surface overflow-hidden divide-y divide-[#E5E5EA]">
                {filteredResources.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-[#F5F5F7]/60"
                  >
                    <Link
                      to={`/resources/${item.id}`}
                      className="flex min-w-0 flex-1 items-center gap-3.5"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-[#F5F5F7] text-[#424245]">
                        <FileText className="h-[18px] w-[18px]" strokeWidth={1.5} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-medium text-[#1D1D1F]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 truncate text-[12px] text-[#6E6E73] tabular-nums">
                          {item.subjectCode}
                          {item.moduleTitle ? ` · M${item.moduleNumber}` : ''} · {item.categoryName} ·{' '}
                          {item.uploaderName}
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
                        aria-label={`Edit ${item.title}`}
                        onClick={() => openEdit(item)}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
                      >
                        <Pencil className="h-4 w-4" strokeWidth={1.6} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${item.title}`}
                        onClick={() =>
                          setDeleteTarget({ type: 'resource', id: item.id, label: item.title })
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-full text-[#86868B] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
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
