import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  Download,
  FileText,
  FileUp,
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
  RESOURCE_TABS,
  SEM_BADGE_COLORS,
  SEM_SUBTITLES,
  SUBJECT_BADGE_COLORS,
  fileCountLabel,
  formatBytes,
  getBranchMeta,
  getTabMeta,
  isNotesCategory,
  matchesTabCategory,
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

  // Drill-down state (mirrors Student Library directly)
  const [selectedCollegeId, setSelectedCollegeId] = useState('');
  const [selectedScheme, setSelectedScheme] = useState('');
  const [selectedProgrammeId, setSelectedProgrammeId] = useState('');
  const [selectedSemesterId, setSelectedSemesterId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [subjectFileTab, setSubjectFileTab] = useState('notes');
  const [uploadsFilter, setUploadsFilter] = useState('all');

  // Toggleable forms (hidden by default so every screen stays clean & direct)
  const [showAddCollege, setShowAddCollege] = useState(false);
  const [showManageTypes, setShowManageTypes] = useState(false);
  const [showAddBranch, setShowAddBranch] = useState(false);
  const [showAddSemester, setShowAddSemester] = useState(false);
  const [showAddSubject, setShowAddSubject] = useState(false);
  const [showAddModule, setShowAddModule] = useState(false);
  const [showAssignForm, setShowAssignForm] = useState(false);

  // Forms
  const [collegeForm, setCollegeForm] = useState({ name: '', code: '' });
  const [programmeForm, setProgrammeForm] = useState({ name: '', regulation: '2024 Scheme' });
  const [semesterForm, setSemesterForm] = useState({ semesterNumber: '', name: '' });
  const [subjectForm, setSubjectForm] = useState({ code: '', name: '' });
  const [moduleForm, setModuleForm] = useState({ moduleNumber: '', title: '' });
  const [categoryName, setCategoryName] = useState('');
  const [assignForm, setAssignForm] = useState({ teacherId: '', subjectId: '' });
  const [uploadQuery, setUploadQuery] = useState('');

  // Modals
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
        if (colItems.length >= 1) {
          setSelectedCollegeId(String(colItems[0].id));
        }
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

  const collegeProgrammes = useMemo(
    () =>
      selectedCollegeId
        ? programmes.filter((p) => String(p.collegeId) === String(selectedCollegeId))
        : programmes,
    [programmes, selectedCollegeId]
  );

  const schemes = useMemo(() => {
    const unique = [...new Set(collegeProgrammes.map((p) => p.regulation).filter(Boolean))];
    return unique.sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  }, [collegeProgrammes]);

  const activeScheme =
    selectedScheme && schemes.includes(selectedScheme) ? selectedScheme : schemes[0] || '';

  const visibleProgrammes = useMemo(
    () =>
      activeScheme
        ? collegeProgrammes.filter((p) => p.regulation === activeScheme)
        : collegeProgrammes,
    [collegeProgrammes, activeScheme]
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
    () => resources.filter((r) => String(r.subjectCode) === String(selectedSubject?.code || '')),
    [resources, selectedSubject]
  );

  const subjectCounts = useMemo(() => {
    const counts = {};
    for (const t of RESOURCE_TABS) {
      counts[t.key] = subjectResources.filter((r) => matchesTabCategory(t.key, r.categoryName)).length;
    }
    return counts;
  }, [subjectResources]);

  const subjectTabMeta = getTabMeta(subjectFileTab);

  const displayedSubjectFiles = useMemo(
    () => subjectResources.filter((r) => matchesTabCategory(subjectFileTab, r.categoryName)),
    [subjectResources, subjectFileTab]
  );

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
      if (uploadsFilter !== 'all' && !matchesTabCategory(uploadsFilter, r.categoryName)) {
        return false;
      }
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.subjectCode.toLowerCase().includes(q) ||
        r.uploaderName.toLowerCase().includes(q)
      );
    });
  }, [resources, uploadQuery, uploadsFilter]);

  const editCategoryName = useMemo(
    () => categories.find((c) => String(c.id) === String(editForm.categoryId))?.name || '',
    [categories, editForm.categoryId]
  );

  const openEdit = (item) => {
    const matchedSub = subjects.find((s) => s.code === item.subjectCode);
    const matchedCat = categories.find((c) => c.name === item.categoryName);
    setEditTarget({
      ...item,
      resolvedSubjectId: matchedSub?.id || null,
    });
    setEditForm({
      title: item.title || '',
      moduleId: item.moduleId ? String(item.moduleId) : '',
      categoryId: matchedCat ? String(matchedCat.id) : '',
      academicYear: item.academicYear || '',
    });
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
        moduleId:
          isNotesCategory(editCategoryName) && editForm.moduleId ? Number(editForm.moduleId) : null,
        categoryId: Number(editForm.categoryId),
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
      programme: ['programmes', 'semesters', 'subjects', 'modules'],
      semester: ['semesters', 'subjects', 'modules'],
      subject: ['subjects', 'semesters', 'modules', 'assignments'],
      module: ['modules'],
      category: ['categories'],
      resource: ['resources', 'programmes', 'subjects'],
    };
    await runAction(async () => {
      if (type === 'programme') {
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

  const editModules = useMemo(
    () =>
      editTarget?.resolvedSubjectId
        ? modules.filter((m) => String(m.subjectId) === String(editTarget.resolvedSubjectId))
        : [],
    [modules, editTarget]
  );

  const headingTitle =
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

  return (
    <WorkspaceLayout>
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[32px] font-semibold leading-[1.12] tracking-[-0.028em] text-[#1D1D1F] sm:text-[38px]">
            {headingTitle}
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

        {/* Clean Segmented Tab Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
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
                  className={`rounded-full px-5 py-1.5 text-[13px] font-semibold tracking-[-0.012em] whitespace-nowrap transition-all ${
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

          {tab === 'structure' && !selectedProgrammeId && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowManageTypes((p) => !p)}
                className="h-8 rounded-full border border-[#D2D2D7] bg-white px-3.5 text-[12px] font-medium text-[#424245] hover:border-[#86868B] hover:text-[#1D1D1F]"
              >
                Types ({categories.length})
              </button>
              <button
                type="button"
                onClick={() => setShowAddCollege((p) => !p)}
                className="h-8 rounded-full border border-[#D2D2D7] bg-white px-3.5 text-[12px] font-medium text-[#424245] hover:border-[#86868B] hover:text-[#1D1D1F]"
              >
                + College
              </button>
            </div>
          )}

          {tab === 'teachers' && (
            <Button size="sm" variant="outline" onClick={() => setShowAssignForm((p) => !p)}>
              {showAssignForm ? (
                <>
                  <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  Close
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  Assign subject
                </>
              )}
            </Button>
          )}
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
            {/* Optional compact Types panel */}
            {showManageTypes && !selectedProgrammeId && (
              <div className="rounded-[16px] border border-[#E5E5EA] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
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
                      className="h-8 w-[150px] rounded-full border border-[#86868B] bg-white px-3.5 text-[13px] text-[#1D1D1F] placeholder:text-[#6E6E73] focus:border-[#0071E3] focus:outline-none focus:ring-[3px] focus:ring-[#0071E3]/20"
                    />
                    <Button type="submit" size="sm">
                      Add
                    </Button>
                  </form>
                </div>
              </div>
            )}

            {/* Optional Add College panel */}
            {(showAddCollege || colleges.length === 0) && !selectedProgrammeId && (
              <form
                className="grid grid-cols-1 gap-3 rounded-[16px] border border-[#E5E5EA] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:grid-cols-[1fr_140px_auto] sm:items-end"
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
                  label="College"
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
                  Add
                </Button>
              </form>
            )}

            {/* College switcher pills only if more than 1 college exists */}
            {colleges.length > 1 && !selectedProgrammeId && (
              <div className="flex flex-wrap gap-2">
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
                    className={`h-8 rounded-full px-4 text-[13px] font-medium transition-colors ${
                      String(selectedCollegeId) === String(c.id)
                        ? 'bg-[#1D1D1F] text-white'
                        : 'border border-[#D2D2D7] bg-white text-[#424245] hover:border-[#86868B]'
                    }`}
                  >
                    {c.code || c.name}
                  </button>
                ))}
              </div>
            )}

            {/* Back & Context Pills (exact match with Student Library) */}
            {(selectedProgrammeId || selectedSemesterId || selectedSubjectId) && (
              <div className="flex flex-wrap items-center gap-2">
                {selectedSubjectId ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubjectId('');
                      setShowAddModule(false);
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#D2D2D7] bg-white px-3.5 text-[13px] font-medium text-[#0066CC] hover:border-[#86868B] hover:bg-[#F5F5F7]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    Back to Subjects
                  </button>
                ) : selectedSemesterId ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSemesterId('');
                      setShowAddSubject(false);
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#D2D2D7] bg-white px-3.5 text-[13px] font-medium text-[#0066CC] hover:border-[#86868B] hover:bg-[#F5F5F7]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    Back to Semesters
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProgrammeId('');
                      setShowAddSemester(false);
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#D2D2D7] bg-white px-3.5 text-[13px] font-medium text-[#0066CC] hover:border-[#86868B] hover:bg-[#F5F5F7]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    Back to Branches
                  </button>
                )}

                {selectedProgramme && (
                  <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#C2DDFB] bg-[#EBF3FC] px-3.5 text-[13px] font-medium text-[#0055B3]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0071E3]" aria-hidden="true" />
                    {selectedProgramme.name} · {selectedProgramme.regulation}
                    {selectedSemester ? ` · S${selectedSemester.semesterNumber}` : ''}
                    {selectedSubject ? ` · ${selectedSubject.code}` : ''}
                  </span>
                )}
              </div>
            )}

            {/* STEP 1: Branches */}
            {selectedCollegeId && !selectedProgrammeId && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {schemes.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-3">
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
                              onClick={() => {
                                setSelectedScheme(scheme);
                                setProgrammeForm((prev) => ({ ...prev, regulation: scheme }));
                              }}
                              className={`rounded-full px-5 py-1.5 text-[13px] font-semibold tracking-[-0.012em] whitespace-nowrap transition-all ${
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
                  ) : (
                    <div />
                  )}

                  <Button size="sm" variant="outline" onClick={() => setShowAddBranch((p) => !p)}>
                    {showAddBranch ? (
                      <>
                        <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        Close
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        Add branch
                      </>
                    )}
                  </Button>
                </div>

                {showAddBranch && (
                  <form
                    className="grid grid-cols-1 gap-3 rounded-[16px] border border-[#E5E5EA] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:grid-cols-[1fr_180px_auto] sm:items-end"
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
                        setShowAddBranch(false);
                      }, 'Branch added.', ['programmes']);
                    }}
                  >
                    <Input
                      compact
                      label={`Branch${selectedCollege?.code ? ` (${selectedCollege.code})` : ''}`}
                      placeholder="e.g. IT"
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
                    <Button type="submit" size="sm" className="h-[38px]">
                      Add
                    </Button>
                  </form>
                )}

                {visibleProgrammes.length === 0 ? (
                  <EmptyState icon={GraduationCap} title="No branches yet" />
                ) : (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {visibleProgrammes.map((p) => {
                      const meta = getBranchMeta(p.name, p.regulation);
                      const Icon = meta.icon;
                      return (
                        <div
                          key={p.id}
                          className="group flex items-center justify-between gap-3 rounded-[16px] border border-[#E5E5EA] bg-white px-6 py-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:border-[#0071E3] hover:shadow-[0_4px_14px_rgba(0,0,0,0.06)]"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedProgrammeId(String(p.id))}
                            className="flex min-w-0 flex-1 items-center gap-4 text-left"
                          >
                            <div
                              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] text-white ${meta.bg}`}
                            >
                              <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-[17px] font-semibold leading-[1.28] tracking-[-0.016em] text-[#1D1D1F]">
                                {p.name}
                              </p>
                              <p className="mt-0.5 truncate text-[13px] leading-[1.35] text-[#6E6E73]">
                                {meta.full}
                              </p>
                              <span className="mt-2 inline-flex h-5 items-center rounded-full bg-[#EBF3FC] px-2.5 text-[11px] font-medium text-[#0055B3] tabular-nums">
                                {fileCountLabel(p.fileCount)}
                              </span>
                            </div>
                          </button>
                          <div className="flex shrink-0 items-center gap-1">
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
                              className="h-5 w-5 text-[#A1A1A6]"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* STEP 2: Semesters */}
            {selectedProgrammeId && !selectedSemesterId && (
              <div className="space-y-6">
                <div className="flex justify-end">
                  <Button size="sm" variant="outline" onClick={() => setShowAddSemester((p) => !p)}>
                    {showAddSemester ? (
                      <>
                        <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        Close
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        Add semester
                      </>
                    )}
                  </Button>
                </div>

                {showAddSemester && (
                  <form
                    className="grid grid-cols-1 gap-3 rounded-[16px] border border-[#E5E5EA] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:grid-cols-[130px_1fr_auto] sm:items-end"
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
                        setShowAddSemester(false);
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
                      Add
                    </Button>
                  </form>
                )}

                {visibleSemesters.length === 0 ? (
                  <EmptyState icon={Layers} title="No semesters yet" />
                ) : (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {visibleSemesters.map((s, idx) => {
                      const badgeBg = SEM_BADGE_COLORS[idx % SEM_BADGE_COLORS.length];
                      return (
                        <div
                          key={s.id}
                          className="flex items-center justify-between gap-3 rounded-[16px] border border-[#E5E5EA] bg-white px-6 py-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:border-[#0071E3] hover:shadow-[0_4px_14px_rgba(0,0,0,0.06)]"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedSemesterId(String(s.id))}
                            className="flex min-w-0 flex-1 items-center gap-4 text-left"
                          >
                            <div
                              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] font-mono text-[14px] font-semibold text-white tabular-nums ${badgeBg}`}
                            >
                              S{s.semesterNumber}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-[17px] font-semibold leading-[1.28] tracking-[-0.016em] text-[#1D1D1F]">
                                {s.name}
                              </p>
                              <p className="mt-0.5 text-[13px] leading-[1.35] text-[#6E6E73]">
                                {SEM_SUBTITLES[s.semesterNumber] || ''} · {s.subjectCount || 0}{' '}
                                subjects
                              </p>
                            </div>
                          </button>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Delete ${s.name}`}
                              onClick={() =>
                                setDeleteTarget({ type: 'semester', id: s.id, label: s.name })
                              }
                              className="flex h-8 w-8 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                            </button>
                            <ChevronRight
                              className="h-5 w-5 text-[#A1A1A6]"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* STEP 3: Subjects */}
            {selectedSemesterId && !selectedSubjectId && (
              <div className="space-y-6">
                <div className="security-band-bg grid grid-cols-3 divide-x divide-white/15 rounded-[16px] px-3 py-5 text-center text-[#F5F5F7] sm:px-6 sm:py-7">
                  <div>
                    <p className="text-[30px] font-semibold leading-[1.08] tracking-[-0.03em] tabular-nums sm:text-[34px]">
                      {visibleSubjects.length}
                    </p>
                    <p className="mt-1.5 text-[11px] font-medium tracking-[0.08em] text-[#A1A1A6] uppercase">
                      Subjects
                    </p>
                  </div>
                  <div>
                    <p className="text-[30px] font-semibold leading-[1.08] tracking-[-0.03em] tabular-nums sm:text-[34px]">
                      S{selectedSemester?.semesterNumber}
                    </p>
                    <p className="mt-1.5 text-[11px] font-medium tracking-[0.08em] text-[#A1A1A6] uppercase">
                      Semester
                    </p>
                  </div>
                  <div>
                    <p className="text-[30px] font-semibold leading-[1.08] tracking-[-0.03em] tabular-nums sm:text-[34px]">
                      {String(selectedProgramme?.regulation || '').replace(/\s*scheme\s*/i, '') ||
                        '—'}
                    </p>
                    <p className="mt-1.5 text-[11px] font-medium tracking-[0.08em] text-[#A1A1A6] uppercase">
                      Scheme
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[18px] font-semibold tracking-[-0.018em] text-[#1D1D1F]">
                    Subjects ({visibleSubjects.length})
                  </h2>
                  <Button size="sm" variant="outline" onClick={() => setShowAddSubject((p) => !p)}>
                    {showAddSubject ? (
                      <>
                        <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        Close
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        Add subject
                      </>
                    )}
                  </Button>
                </div>

                {showAddSubject && (
                  <form
                    className="grid grid-cols-1 gap-3 rounded-[16px] border border-[#E5E5EA] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:grid-cols-[160px_1fr_auto] sm:items-end"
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
                        setShowAddSubject(false);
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
                    <Button type="submit" size="sm" className="h-[38px]">
                      Add
                    </Button>
                  </form>
                )}

                {visibleSubjects.length === 0 ? (
                  <EmptyState icon={FolderOpen} title="No subjects yet" />
                ) : (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {visibleSubjects.map((sub, idx) => {
                      const badgeBg = SUBJECT_BADGE_COLORS[idx % SUBJECT_BADGE_COLORS.length];
                      const letter = String(sub.name || sub.code || '?')
                        .trim()
                        .charAt(0)
                        .toUpperCase();
                      return (
                        <div
                          key={sub.id}
                          className="flex items-center justify-between gap-3 rounded-[16px] border border-[#E5E5EA] bg-white px-6 py-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:border-[#0071E3] hover:shadow-[0_4px_14px_rgba(0,0,0,0.06)]"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedSubjectId(String(sub.id))}
                            className="flex min-w-0 flex-1 items-center gap-4 text-left"
                          >
                            <div
                              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] text-[15px] font-semibold text-white ${badgeBg}`}
                            >
                              {letter}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-[17px] font-semibold leading-[1.28] tracking-[-0.016em] text-[#1D1D1F]">
                                {sub.name}
                              </p>
                              <div className="mt-0.5 flex items-center gap-2">
                                <span className="font-mono text-[12px] text-[#6E6E73]">
                                  {sub.code}
                                </span>
                                <span className="text-[12px] text-[#0066CC] tabular-nums">
                                  {fileCountLabel(sub.fileCount)}
                                </span>
                              </div>
                            </div>
                          </button>
                          <div className="flex shrink-0 items-center gap-1">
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
                              className="flex h-8 w-8 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                            </button>
                            <ChevronRight
                              className="h-5 w-5 text-[#A1A1A6]"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* STEP 4: Inside Subject — Exact mirror of Teacher Panel */}
            {selectedSubjectId && (
              <div className="space-y-8">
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

                {/* Files: Notes / Question Papers / Syllabus / Timetable */}
                <section className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="no-scrollbar inline-flex max-w-full flex-nowrap gap-1 overflow-x-auto rounded-full bg-[#EBEBED] p-1 sm:flex-wrap">
                      {RESOURCE_TABS.map((t) => (
                        <button
                          key={t.key}
                          type="button"
                          onClick={() => setSubjectFileTab(t.key)}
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
                  </div>

                  {displayedSubjectFiles.length === 0 ? (
                    <EmptyState
                      icon={FileText}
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
                      {displayedSubjectFiles.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-col gap-3 rounded-[16px] border border-[#E5E5EA] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6 sm:py-5"
                        >
                          <div className="min-w-0 flex-1">
                            <Link
                              to={`/resources/${item.id}`}
                              className="block truncate text-[16px] font-semibold leading-[1.28] tracking-[-0.014em] text-[#1D1D1F] hover:text-[#0066CC]"
                            >
                              {item.title}
                            </Link>
                            <p className="mt-1 text-[13px] text-[#6E6E73] tabular-nums">
                              {item.moduleTitle ? `M${item.moduleNumber} ${item.moduleTitle} · ` : ''}
                              {item.uploaderName} · {formatBytes(item.fileSizeBytes)}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center justify-end gap-1">
                            <a
                              href={api.downloadUrl(item.id)}
                              aria-label={`Download ${item.title}`}
                              className="flex h-9 w-9 items-center justify-center rounded-full text-[#0066CC] hover:bg-[#EBF3FC] sm:h-8 sm:w-8"
                            >
                              <Download className="h-4 w-4" strokeWidth={1.75} />
                            </a>
                            <button
                              type="button"
                              aria-label={`Edit ${item.title}`}
                              onClick={() => openEdit(item)}
                              className="flex h-9 w-9 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F] sm:h-8 sm:w-8"
                            >
                              <Pencil className="h-4 w-4" strokeWidth={1.75} />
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
                              className="flex h-9 w-9 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#FEF3F2] hover:text-[#B42318] sm:h-8 sm:w-8"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Modules shown only on Notes tab */}
                {subjectFileTab === 'notes' && (
                  <section className="space-y-4 border-t border-[#E5E5EA] pt-7">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="text-[18px] font-semibold tracking-[-0.018em] text-[#1D1D1F]">
                        Modules ({visibleModules.length})
                      </h2>
                      <Button size="sm" variant="outline" onClick={() => setShowAddModule((p) => !p)}>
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
                        className="grid grid-cols-1 gap-3 rounded-[16px] border border-[#E5E5EA] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:grid-cols-[120px_1fr_auto] sm:items-end"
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
                            setShowAddModule(false);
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
                          Add
                        </Button>
                      </form>
                    )}

                    {visibleModules.length === 0 ? (
                      <EmptyState icon={Layers} title="No modules yet" />
                    ) : (
                      <div className="overflow-hidden rounded-[16px] border border-[#E5E5EA] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                        {visibleModules.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-center justify-between gap-4 border-b border-[#E5E5EA] px-6 py-4 last:border-b-0"
                          >
                            <div className="flex items-center gap-3.5">
                              <span className="inline-flex h-7 min-w-8 items-center justify-center rounded-[8px] bg-[#F5F5F7] px-2 font-mono text-[12px] font-semibold text-[#1D1D1F] tabular-nums">
                                M{m.moduleNumber}
                              </span>
                              <span className="text-[15px] font-medium text-[#1D1D1F]">
                                {m.title}
                              </span>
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
                  </section>
                )}
              </div>
            )}
          </div>
        ) : tab === 'teachers' ? (
          <div className="space-y-6">
            {showAssignForm && (
              <form
                className="grid grid-cols-1 gap-3 rounded-[16px] border border-[#E5E5EA] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:grid-cols-[1fr_1.4fr_auto] sm:items-end"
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
                    setShowAssignForm(false);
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
                      {s.programmeName}
                      {s.regulation ? ` (${String(s.regulation).replace(/\s*scheme\s*/i, '')})` : ''}{' '}
                      · S{s.semesterNumber} · {s.code} — {s.name}
                    </option>
                  ))}
                </Select>
                <Button type="submit" size="sm" className="h-[38px]">
                  Assign
                </Button>
              </form>
            )}

            {teachers.length === 0 ? (
              <EmptyState icon={UserCheck} title="No teacher accounts yet" />
            ) : (
              <div className="space-y-4">
                {teachers.map((t) => {
                  const assigned = assignmentsByTeacher.get(String(t.id)) || [];
                  return (
                    <div
                      key={t.id}
                      className="rounded-[16px] border border-[#E5E5EA] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[17px] font-semibold leading-[1.28] tracking-[-0.016em] text-[#1D1D1F]">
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
                        <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E5E5EA] pt-4">
                          {assigned.map((a) => (
                            <span
                              key={`${a.teacherId}-${a.subjectId}`}
                              className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[#C2DDFB] bg-[#EBF3FC] pl-3 pr-1.5 text-[12px] font-medium text-[#0055B3]"
                            >
                              {a.programmeName}
                              {a.regulation
                                ? ` (${String(a.regulation).replace(/\s*scheme\s*/i, '')})`
                                : ''}{' '}
                              · {a.subjectCode}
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
                                className="flex h-4 w-4 items-center justify-center rounded-full hover:bg-[#C2DDFB]"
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
          /* Uploads Tab */
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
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

              <div className="relative w-full sm:w-[260px]">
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
                  className="h-[42px] w-full rounded-full border border-[#86868B] bg-white pr-4 pl-10 text-[16px] text-[#1D1D1F] placeholder:text-[#6E6E73] focus:border-[#0071E3] focus:outline-none focus:ring-[3px] focus:ring-[#0071E3]/20 sm:h-[38px] sm:text-[14px]"
                />
              </div>
            </div>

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
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {filteredResources.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-[16px] border border-[#E5E5EA] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6 sm:py-5"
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
                        {item.subjectCode} · {item.uploaderName}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center justify-end gap-1">
                      <a
                        href={api.downloadUrl(item.id)}
                        aria-label={`Download ${item.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-[#0066CC] hover:bg-[#EBF3FC] sm:h-8 sm:w-8"
                      >
                        <Download className="h-4 w-4" strokeWidth={1.75} />
                      </a>
                      <button
                        type="button"
                        aria-label={`Edit ${item.title}`}
                        onClick={() => openEdit(item)}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F] sm:h-8 sm:w-8"
                      >
                        <Pencil className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${item.title}`}
                        onClick={() =>
                          setDeleteTarget({ type: 'resource', id: item.id, label: item.title })
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#FEF3F2] hover:text-[#B42318] sm:h-8 sm:w-8"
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
