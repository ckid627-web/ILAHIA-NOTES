import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronRight,
  Download,
  FileText,
  FolderOpen,
  GraduationCap,
  Layers,
  Search,
  SearchX,
  X,
} from 'lucide-react';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Pagination } from '../components/ui/Pagination';
import { SkeletonCard } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

function formatBytes(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function ResourcesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const selectedScheme = searchParams.get('scheme') || '';
  const selectedProgrammeId = searchParams.get('class') || '';
  const selectedSemesterId = searchParams.get('sem') || '';
  const selectedSubjectId = searchParams.get('subject') || '';
  const selectedCategoryId = searchParams.get('type') || '';
  const selectedModuleId = searchParams.get('module') || '';
  const searchQuery = searchParams.get('q') || '';
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  const [programmes, setProgrammes] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [modules, setModules] = useState([]);
  const [categories, setCategories] = useState([]);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 12, total: 0, totalPages: 1 });
  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingStep, setLoadingStep] = useState(false);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [error, setError] = useState('');

  const [draftQuery, setDraftQuery] = useState(searchQuery);

  useEffect(() => {
    setDraftQuery(searchQuery);
  }, [searchQuery]);

  // Initial load: all classes/programmes + resource categories
  useEffect(() => {
    let active = true;
    setLoadingInit(true);
    Promise.all([api.programmes(), api.categories()])
      .then(([progData, catData]) => {
        if (!active) return;
        setProgrammes(progData.items || []);
        setCategories(catData.items || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
      })
      .finally(() => {
        if (active) setLoadingInit(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Derive unique regulation/scheme tabs from DB programmes (newest first)
  const schemes = useMemo(() => {
    const unique = [...new Set(programmes.map((p) => p.regulation).filter(Boolean))];
    return unique.sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  }, [programmes]);

  const activeScheme = selectedScheme && schemes.includes(selectedScheme) ? selectedScheme : schemes[0] || '';

  const visibleProgrammes = useMemo(() => {
    if (!activeScheme) return programmes;
    return programmes.filter((p) => p.regulation === activeScheme);
  }, [programmes, activeScheme]);

  const selectedProgramme = programmes.find((p) => String(p.id) === selectedProgrammeId);
  const selectedSemester = semesters.find((s) => String(s.id) === selectedSemesterId);
  const selectedSubject = subjects.find((s) => String(s.id) === selectedSubjectId);

  // Load semesters when a class/programme is selected
  useEffect(() => {
    if (!selectedProgrammeId) {
      setSemesters([]);
      return;
    }
    let active = true;
    setLoadingStep(true);
    api
      .semesters(selectedProgrammeId)
      .then((d) => {
        if (active) setSemesters(d.items || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoadingStep(false);
      });
    return () => {
      active = false;
    };
  }, [selectedProgrammeId]);

  // Load subjects when a semester is selected
  useEffect(() => {
    if (!selectedSemesterId) {
      setSubjects([]);
      return;
    }
    let active = true;
    setLoadingStep(true);
    api
      .subjects(selectedSemesterId)
      .then((d) => {
        if (active) setSubjects(d.items || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoadingStep(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSemesterId]);

  // Load modules + files when a subject is selected (or searching globally)
  useEffect(() => {
    if (!selectedSubjectId) {
      setModules([]);
      return;
    }
    let active = true;
    api
      .modules(selectedSubjectId)
      .then((d) => {
        if (active) setModules(d.items || []);
      })
      .catch(() => {
        if (active) setModules([]);
      });
    return () => {
      active = false;
    };
  }, [selectedSubjectId]);

  const showFiles = Boolean(searchQuery.trim() || selectedSubjectId);

  useEffect(() => {
    if (!showFiles) {
      setItems([]);
      return;
    }
    let active = true;
    setLoadingFiles(true);
    setError('');

    api
      .resources({
        q: searchQuery.trim(),
        subjectId: selectedSubjectId || '',
        moduleId: selectedModuleId || '',
        categoryId: selectedCategoryId || '',
        page,
      })
      .then((data) => {
        if (!active) return;
        setItems(data.items || []);
        setPagination(data.pagination || { page: 1, pageSize: 12, total: 0, totalPages: 1 });
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
      })
      .finally(() => {
        if (active) setLoadingFiles(false);
      });

    return () => {
      active = false;
    };
  }, [showFiles, searchQuery, selectedSubjectId, selectedModuleId, selectedCategoryId, page]);

  const updateParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (v === '' || v === null || v === undefined) next.delete(k);
      else next.set(k, String(v));
    });
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParams({ q: draftQuery.trim(), page: '' });
  };

  const clearSearch = () => {
    setDraftQuery('');
    updateParams({ q: '', page: '' });
  };

  const headingTitle = searchQuery.trim()
    ? 'Search Results'
    : selectedSubject
    ? selectedSubject.name
    : selectedSemester
    ? `${selectedSemester.name} Subjects`
    : selectedProgramme
    ? `${selectedProgramme.name} Semesters`
    : 'Study Materials';

  return (
    <WorkspaceLayout>
      <div className="space-y-6">
        {/* Top Row: Clean Title + Search + Teacher Upload */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {/* Breadcrumb navigation */}
            {(selectedProgrammeId || selectedSemesterId || selectedSubjectId || searchQuery) && (
              <nav aria-label="Breadcrumb" className="mb-1.5 flex flex-wrap items-center gap-1 text-[13px] text-[#6E6E73]">
                <button
                  type="button"
                  onClick={() =>
                    setSearchParams(activeScheme ? { scheme: activeScheme } : {})
                  }
                  className="hover:text-[#0066CC] hover:underline"
                >
                  Library
                </button>
                {selectedProgramme && (
                  <>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() =>
                        updateParams({
                          scheme: selectedProgramme.regulation,
                          class: selectedProgramme.id,
                          sem: '',
                          subject: '',
                          module: '',
                          type: '',
                          q: '',
                          page: '',
                        })
                      }
                      className="hover:text-[#0066CC] hover:underline"
                    >
                      {selectedProgramme.name}
                    </button>
                  </>
                )}
                {selectedSemester && (
                  <>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() =>
                        updateParams({
                          subject: '',
                          module: '',
                          type: '',
                          q: '',
                          page: '',
                        })
                      }
                      className="hover:text-[#0066CC] hover:underline"
                    >
                      {selectedSemester.name}
                    </button>
                  </>
                )}
                {selectedSubject && (
                  <>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="font-mono text-[12px] text-[#1D1D1F]">
                      {selectedSubject.code}
                    </span>
                  </>
                )}
              </nav>
            )}

            <h1 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.02em] text-[#1D1D1F] sm:text-[32px]">
              {headingTitle}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-[260px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6E6E73]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search notes or question papers"
                value={draftQuery}
                onChange={(e) => setDraftQuery(e.target.value)}
                placeholder="Search notes or PYQs"
                className="h-[38px] w-full rounded-full border border-[#86868B] bg-white pr-9 pl-10 text-[14px] text-[#1D1D1F] placeholder:text-[#6E6E73] transition-colors hover:border-[#6E6E73] focus:border-[#0071E3] focus:outline-none focus:ring-[3px] focus:ring-[#0071E3]/20"
              />
              {(draftQuery || searchQuery) && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}
            </form>

            {(user?.role === 'teacher' || user?.role === 'admin') && (
              <Button to="/teacher/upload" size="sm">
                Upload PDF
              </Button>
            )}
          </div>
        </div>

        {error && (
          <p role="alert" className="text-[14px] text-[#B42318]">
            {error}
          </p>
        )}

        {/* Search Results OR Subject Files View */}
        {showFiles ? (
          <div className="space-y-5">
            {/* Clean Type Pills (Notes / PYQ / etc.) */}
            {categories.length > 0 && (
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by type">
                <button
                  type="button"
                  onClick={() => updateParams({ type: '', page: '' })}
                  className={`h-8 rounded-full px-4 text-[13px] font-medium transition-colors ${
                    !selectedCategoryId
                      ? 'bg-[#1D1D1F] text-white'
                      : 'border border-[#D2D2D7] bg-white text-[#424245] hover:border-[#86868B] hover:text-[#1D1D1F]'
                  }`}
                >
                  All
                </button>
                {categories.map((cat) => {
                  const active = selectedCategoryId === String(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        updateParams({ type: active ? '' : cat.id, page: '' })
                      }
                      className={`h-8 rounded-full px-4 text-[13px] font-medium transition-colors ${
                        active
                          ? 'bg-[#0071E3] text-white'
                          : 'border border-[#D2D2D7] bg-white text-[#424245] hover:border-[#86868B] hover:text-[#1D1D1F]'
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Optional Module Filter Pills */}
            {selectedSubjectId && modules.length > 0 && (
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by module">
                <button
                  type="button"
                  onClick={() => updateParams({ module: '', page: '' })}
                  className={`h-7 rounded-full px-3 text-[12px] font-medium transition-colors ${
                    !selectedModuleId
                      ? 'bg-[#EBF3FC] text-[#0055B3]'
                      : 'bg-[#EBEBED] text-[#424245] hover:text-[#1D1D1F]'
                  }`}
                >
                  All modules
                </button>
                {modules.map((m) => {
                  const active = selectedModuleId === String(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        updateParams({ module: active ? '' : m.id, page: '' })
                      }
                      className={`h-7 rounded-full px-3 text-[12px] font-medium transition-colors ${
                        active
                          ? 'bg-[#EBF3FC] text-[#0055B3] ring-1 ring-[#0071E3]/40'
                          : 'bg-[#EBEBED] text-[#424245] hover:text-[#1D1D1F]'
                      }`}
                    >
                      M{m.moduleNumber} · {m.title}
                    </button>
                  );
                })}
              </div>
            )}

            {loadingFiles ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
              </div>
            ) : items.length === 0 ? (
              <EmptyState
                icon={searchQuery ? SearchX : FileText}
                title={searchQuery ? 'No matching files' : 'No files uploaded yet'}
                action={
                  searchQuery ? (
                    <Button variant="outline" onClick={clearSearch}>
                      Clear search
                    </Button>
                  ) : selectedCategoryId || selectedModuleId ? (
                    <Button
                      variant="outline"
                      onClick={() => updateParams({ type: '', module: '', page: '' })}
                    >
                      Show all
                    </Button>
                  ) : null
                }
              />
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col rounded-[14px] border border-[#E5E5EA] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:border-[#D2D2D7]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone="info">{item.categoryName}</Badge>
                        <span className="text-[12px] text-[#6E6E73] tabular-nums">
                          {formatBytes(item.fileSizeBytes)}
                        </span>
                      </div>

                      <Link
                        to={`/resources/${item.id}`}
                        className="mt-3 line-clamp-2 text-[16px] font-semibold leading-[1.3] text-[#1D1D1F] hover:text-[#0066CC]"
                      >
                        {item.title}
                      </Link>

                      <p className="mt-1.5 text-[13px] text-[#6E6E73]">
                        {item.subjectCode}
                        {item.moduleTitle ? ` · M${item.moduleNumber} ${item.moduleTitle}` : ''}
                        {item.academicYear ? ` · ${item.academicYear}` : ''}
                      </p>

                      <div className="mt-4 flex items-center justify-between border-t border-[#E5E5EA] pt-3.5">
                        <Link
                          to={`/resources/${item.id}`}
                          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0066CC] hover:underline"
                        >
                          <FileText className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                          Preview
                        </Link>
                        <a
                          href={api.downloadUrl(item.id)}
                          className="inline-flex items-center gap-1 text-[13px] font-medium text-[#424245] hover:text-[#1D1D1F]"
                        >
                          <Download className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                          PDF
                        </a>
                      </div>
                    </div>
                  ))}
                </div>

                <Pagination
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  totalItems={pagination.total}
                  pageSize={pagination.pageSize}
                  onPageChange={(p) => updateParams({ page: p })}
                  itemLabel="files"
                />
              </>
            )}
          </div>
        ) : loadingInit || loadingStep ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : !selectedProgrammeId ? (
          /* Step 1: Scheme Switcher Tabs + Class / Branch Card Grid */
          programmes.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="No classes added yet"
              action={
                user?.role === 'admin' ? (
                  <Button to="/admin" variant="outline">
                    Add classes in Admin
                  </Button>
                ) : null
              }
            />
          ) : (
            <div className="space-y-6">
              {schemes.length > 0 && (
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
                        onClick={() => updateParams({ scheme, class: '', sem: '', subject: '' })}
                        className={`rounded-full px-5 py-1.5 text-[13px] font-medium transition-all ${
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
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visibleProgrammes.map((prog) => (
                  <button
                    key={prog.id}
                    type="button"
                    onClick={() =>
                      updateParams({
                        scheme: prog.regulation,
                        class: prog.id,
                        sem: '',
                        subject: '',
                        module: '',
                        type: '',
                      })
                    }
                    className="group flex items-center justify-between gap-4 rounded-[16px] border border-[#E5E5EA] bg-white p-5 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:border-[#0071E3]/50 hover:shadow-[0_4px_14px_rgba(0,0,0,0.06)]"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#EBF3FC] text-[#0055B3]">
                        <GraduationCap className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[16px] font-semibold text-[#1D1D1F]">
                          {prog.name}
                        </p>
                        <p className="mt-0.5 text-[13px] text-[#6E6E73]">{prog.regulation}</p>
                      </div>
                    </div>
                    <ChevronRight
                      className="h-5 w-5 shrink-0 text-[#A1A1A6] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0066CC]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </div>
          )
        ) : !selectedSemesterId ? (
          /* Step 2: Semester Card Grid */
          semesters.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No semesters added yet"
              action={
                <Button variant="outline" onClick={() => updateParams({ class: '' })}>
                  Back to classes
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {semesters.map((sem) => (
                <button
                  key={sem.id}
                  type="button"
                  onClick={() =>
                    updateParams({ sem: sem.id, subject: '', module: '', type: '' })
                  }
                  className="group flex flex-col items-start rounded-[16px] border border-[#E5E5EA] bg-white p-5 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:border-[#0071E3]/50 hover:shadow-[0_4px_14px_rgba(0,0,0,0.06)]"
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-[9px] bg-[#F5F5F7] px-2 font-mono text-[13px] font-semibold text-[#1D1D1F] tabular-nums">
                      S{sem.semesterNumber}
                    </span>
                    <ChevronRight
                      className="h-4 w-4 text-[#A1A1A6] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0066CC]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-4 text-[16px] font-semibold text-[#1D1D1F]">{sem.name}</p>
                </button>
              ))}
            </div>
          )
        ) : (
          /* Step 3: Subject Card Grid */
          subjects.length === 0 ? (
            <EmptyState
              icon={FolderOpen}
              title="No subjects added yet"
              action={
                <Button variant="outline" onClick={() => updateParams({ sem: '' })}>
                  Back to semesters
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {subjects.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() =>
                    updateParams({ subject: sub.id, module: '', type: '', page: '' })
                  }
                  className="group flex items-start justify-between gap-4 rounded-[16px] border border-[#E5E5EA] bg-white p-5 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:border-[#0071E3]/50 hover:shadow-[0_4px_14px_rgba(0,0,0,0.06)]"
                >
                  <div className="min-w-0">
                    <span className="inline-flex rounded-[6px] bg-[#EBF3FC] px-2 py-0.5 font-mono text-[12px] font-medium text-[#0055B3]">
                      {sub.code}
                    </span>
                    <p className="mt-2.5 text-[16px] font-semibold leading-[1.3] text-[#1D1D1F]">
                      {sub.name}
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
        )}

      </div>
    </WorkspaceLayout>
  );
}
