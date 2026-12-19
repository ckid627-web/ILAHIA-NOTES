import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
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
import {
  SEM_BADGE_COLORS,
  SEM_SUBTITLES,
  SUBJECT_BADGE_COLORS,
  fileCountLabel,
  findCategoryForTab,
  formatBytes,
  getBranchMeta,
  getTabMeta,
  normalizeTabKey,
} from '../utils/academicMeta';

export function ResourcesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const tab = normalizeTabKey(searchParams.get('tab'));
  const selectedScheme = searchParams.get('scheme') || '';
  const selectedProgrammeId = searchParams.get('class') || '';
  const selectedSemesterId = searchParams.get('sem') || '';
  const selectedSubjectId = searchParams.get('subject') || '';
  const selectedModuleId = searchParams.get('module') || '';
  const searchQuery = searchParams.get('q') || '';
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  // Instant cache hydration eliminates skeleton flashes on tab/back navigation
  const [categories, setCategories] = useState(() => api.peekCategories()?.items || []);
  const [programmes, setProgrammes] = useState(() => api.peekProgrammes()?.items || []);
  const [semesters, setSemesters] = useState(
    () => (selectedProgrammeId ? api.peekSemesters(selectedProgrammeId)?.items || [] : [])
  );
  const [subjects, setSubjects] = useState(
    () => (selectedSemesterId ? api.peekSubjects(selectedSemesterId)?.items || [] : [])
  );
  const [modules, setModules] = useState(
    () => (selectedSubjectId ? api.peekModules(selectedSubjectId)?.items || [] : [])
  );

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 12, total: 0, totalPages: 1 });
  const [loadingInit, setLoadingInit] = useState(() => !api.peekProgrammes()?.items);
  const [loadingStep, setLoadingStep] = useState(false);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [error, setError] = useState('');

  const [draftQuery, setDraftQuery] = useState(searchQuery);
  useEffect(() => {
    setDraftQuery(searchQuery);
  }, [searchQuery]);

  // Parallel initial fetch (eliminates sequential categories -> programmes waterfall)
  useEffect(() => {
    let active = true;
    const cachedCats = api.peekCategories()?.items;
    const cachedProgs = api.peekProgrammes()?.items;
    if (cachedCats && cachedProgs) {
      setCategories(cachedCats);
      setProgrammes(cachedProgs);
      setLoadingInit(false);
    }
    Promise.all([api.categories(), api.programmes()])
      .then(([catData, progData]) => {
        if (!active) return;
        setCategories(catData.items || []);
        setProgrammes(progData.items || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoadingInit(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeCategory = useMemo(
    () => findCategoryForTab(categories, tab),
    [categories, tab]
  );

  const activeCategoryId = activeCategory ? String(activeCategory.id) : '';
  const activeTabLabel = getTabMeta(tab).label;

  // Refresh category-scoped real file counts silently in background when tab changes
  useEffect(() => {
    if (!activeCategoryId) return;
    let active = true;
    const cached = api.peekProgrammes({ categoryId: activeCategoryId })?.items;
    if (cached) setProgrammes(cached);
    api
      .programmes({ categoryId: activeCategoryId })
      .then((d) => {
        if (active) setProgrammes(d.items || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeCategoryId]);

  const schemes = useMemo(() => {
    const unique = [...new Set(programmes.map((p) => p.regulation).filter(Boolean))];
    return unique.sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  }, [programmes]);

  const activeScheme =
    selectedScheme && schemes.includes(selectedScheme) ? selectedScheme : schemes[0] || '';

  const visibleProgrammes = useMemo(() => {
    if (!activeScheme) return programmes;
    return programmes.filter((p) => p.regulation === activeScheme);
  }, [programmes, activeScheme]);

  const selectedProgramme = programmes.find((p) => String(p.id) === selectedProgrammeId);
  const selectedSemester = semesters.find((s) => String(s.id) === selectedSemesterId);
  const selectedSubject = subjects.find((s) => String(s.id) === selectedSubjectId);

  // Load semesters for selected branch (instant from cache + silent refresh)
  useEffect(() => {
    if (!selectedProgrammeId) {
      setSemesters([]);
      return;
    }
    let active = true;
    const cached = api.peekSemesters(selectedProgrammeId, activeCategoryId || undefined)?.items;
    if (cached) {
      setSemesters(cached);
      setLoadingStep(false);
    } else {
      setLoadingStep(true);
    }
    api
      .semesters(selectedProgrammeId, activeCategoryId || undefined)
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
  }, [selectedProgrammeId, activeCategoryId]);

  // Load subjects for selected semester (instant from cache + silent refresh)
  useEffect(() => {
    if (!selectedSemesterId) {
      setSubjects([]);
      return;
    }
    let active = true;
    const cached = api.peekSubjects(selectedSemesterId, activeCategoryId || undefined)?.items;
    if (cached) {
      setSubjects(cached);
      setLoadingStep(false);
    } else {
      setLoadingStep(true);
    }
    api
      .subjects(selectedSemesterId, activeCategoryId || undefined)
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
  }, [selectedSemesterId, activeCategoryId]);

  // Load modules for selected subject (instant from cache)
  useEffect(() => {
    if (!selectedSubjectId) {
      setModules([]);
      return;
    }
    let active = true;
    const cached = api.peekModules(selectedSubjectId)?.items;
    if (cached) setModules(cached);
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
    const reqParams = {
      q: searchQuery.trim(),
      subjectId: selectedSubjectId || '',
      moduleId: selectedModuleId || '',
      categoryId: activeCategoryId || '',
      page,
    };
    const cached = api.peekResources(reqParams);
    if (cached) {
      setItems(cached.items || []);
      setPagination(cached.pagination || { page: 1, pageSize: 12, total: 0, totalPages: 1 });
      setLoadingFiles(false);
    } else {
      setLoadingFiles(true);
    }
    setError('');

    api
      .resources(reqParams)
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
  }, [showFiles, searchQuery, selectedSubjectId, selectedModuleId, activeCategoryId, page]);

  const updateParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    if (!next.get('tab')) next.set('tab', tab);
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
    ? `Search ${activeTabLabel}`
    : selectedSubject
    ? selectedSubject.name
    : selectedSemester
    ? `${selectedSemester.name} · ${activeTabLabel}`
    : selectedProgramme
    ? `${selectedProgramme.name} · ${activeTabLabel}`
    : activeTabLabel;

  return (
    <WorkspaceLayout>
      <div className="space-y-8">
        {/* Header Row */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {!selectedProgrammeId && !searchQuery && (
              <p className="text-[12px] font-semibold tracking-[0.06em] text-[#0066CC] uppercase">
                Select branch
              </p>
            )}
            <h1 className="mt-1 text-[32px] font-semibold leading-[1.12] tracking-[-0.028em] text-[#1D1D1F] sm:text-[38px]">
              {headingTitle}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-[250px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6E6E73]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label={`Search ${activeTabLabel}`}
                value={draftQuery}
                onChange={(e) => setDraftQuery(e.target.value)}
                placeholder={`Search ${activeTabLabel.toLowerCase()}`}
                className="h-[42px] w-full rounded-full border border-[#86868B] bg-white pr-9 pl-10 text-[16px] text-[#1D1D1F] placeholder:text-[#6E6E73] transition-colors hover:border-[#6E6E73] focus:border-[#0071E3] focus:outline-none focus:ring-[3px] focus:ring-[#0071E3]/20 sm:h-[38px] sm:text-[14px]"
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

        {/* Back & Context Pills (Screenshot 3 style, DESIGN.MD tokens) */}
        {(selectedProgrammeId || selectedSemesterId || selectedSubjectId || searchQuery) && (
          <div className="flex flex-wrap items-center gap-2">
            {searchQuery ? (
              <button
                type="button"
                onClick={clearSearch}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#D2D2D7] bg-white px-3.5 text-[13px] font-medium text-[#0066CC] hover:border-[#86868B] hover:bg-[#F5F5F7]"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                Back
              </button>
            ) : selectedSubjectId ? (
              <button
                type="button"
                onClick={() => updateParams({ subject: '', module: '', page: '' })}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#D2D2D7] bg-white px-3.5 text-[13px] font-medium text-[#0066CC] hover:border-[#86868B] hover:bg-[#F5F5F7]"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                Back to Subjects
              </button>
            ) : selectedSemesterId ? (
              <button
                type="button"
                onClick={() => updateParams({ sem: '', subject: '', module: '', page: '' })}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#D2D2D7] bg-white px-3.5 text-[13px] font-medium text-[#0066CC] hover:border-[#86868B] hover:bg-[#F5F5F7]"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                Back to Semesters
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setSearchParams({
                    tab,
                    ...(activeScheme ? { scheme: activeScheme } : {}),
                  })
                }
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#D2D2D7] bg-white px-3.5 text-[13px] font-medium text-[#0066CC] hover:border-[#86868B] hover:bg-[#F5F5F7]"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                Back to Branches
              </button>
            )}

            {selectedProgramme && !searchQuery && (
              <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#C2DDFB] bg-[#EBF3FC] px-3.5 text-[13px] font-medium text-[#0055B3]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0071E3]" aria-hidden="true" />
                {selectedProgramme.name} · {selectedProgramme.regulation}
                {selectedSemester ? ` · S${selectedSemester.semesterNumber}` : ''}
                {selectedSubject ? ` · ${selectedSubject.code}` : ''}
              </span>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="text-[14px] text-[#B42318]">
            {error}
          </p>
        )}

        {/* STEP 4: Subject Modules & PDF Files (or Global Search Results) */}
        {showFiles ? (
          <div className="space-y-5">
            {selectedSubjectId && tab === 'notes' && modules.length > 0 && (
              <div
                className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
                role="group"
                aria-label="Filter by module"
              >
                <button
                  type="button"
                  onClick={() => updateParams({ module: '', page: '' })}
                  className={`h-9 shrink-0 rounded-full px-4 text-[13px] font-medium whitespace-nowrap transition-colors sm:h-8 ${
                    !selectedModuleId
                      ? 'bg-[#1D1D1F] text-white'
                      : 'border border-[#D2D2D7] bg-white text-[#424245] hover:border-[#86868B] hover:text-[#1D1D1F]'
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
                      onClick={() => updateParams({ module: active ? '' : m.id, page: '' })}
                      className={`h-9 shrink-0 rounded-full px-4 text-[13px] font-medium whitespace-nowrap transition-colors sm:h-8 ${
                        active
                          ? 'bg-[#0071E3] text-white'
                          : 'border border-[#D2D2D7] bg-white text-[#424245] hover:border-[#86868B] hover:text-[#1D1D1F]'
                      }`}
                    >
                      M{m.moduleNumber} · {m.title}
                    </button>
                  );
                })}
              </div>
            )}

            {loadingFiles ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <SkeletonCard />
                <SkeletonCard />
              </div>
            ) : items.length === 0 ? (
              <EmptyState
                icon={searchQuery ? SearchX : FileText}
                title={
                  searchQuery
                    ? `No matching ${activeTabLabel.toLowerCase()}`
                    : `No ${activeTabLabel.toLowerCase()} yet`
                }
                action={
                  searchQuery ? (
                    <Button variant="outline" onClick={clearSearch}>
                      Clear search
                    </Button>
                  ) : selectedModuleId ? (
                    <Button variant="outline" onClick={() => updateParams({ module: '', page: '' })}>
                      Show all modules
                    </Button>
                  ) : null
                }
              />
            ) : (
              <>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-3 rounded-[16px] border border-[#E5E5EA] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:border-[#D2D2D7] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-6"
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
                          className="mt-2.5 block truncate text-[16px] font-semibold leading-[1.28] tracking-[-0.016em] text-[#1D1D1F] hover:text-[#0066CC] sm:mt-3 sm:text-[17px]"
                        >
                          {item.title}
                        </Link>
                        <p className="mt-1 text-[13px] leading-[1.35] text-[#6E6E73]">
                          {item.subjectCode}
                          {item.moduleTitle ? ` · M${item.moduleNumber} ${item.moduleTitle}` : ''}
                          {item.academicYear ? ` · ${item.academicYear}` : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center justify-end gap-2">
                        <Button to={`/resources/${item.id}`} variant="outline" size="sm" className="h-9 flex-1 sm:h-8 sm:flex-none">
                          Preview
                        </Button>
                        <a
                          href={api.downloadUrl(item.id)}
                          aria-label={`Download ${item.title}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#0071E3] text-white transition-colors hover:bg-[#0066CC] sm:h-8 sm:w-8"
                        >
                          <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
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
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : !selectedProgrammeId ? (
          /* STEP 1: Branches / Classes (2-column cards, Image 2 layout + DESIGN.MD tokens) */
          programmes.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="No branches added yet"
              action={
                user?.role === 'admin' ? (
                  <Button to="/admin" variant="outline">
                    Manage in Admin
                  </Button>
                ) : null
              }
            />
          ) : (
            <div className="space-y-6">
              {schemes.length > 0 && (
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
                          onClick={() => updateParams({ scheme, class: '', sem: '', subject: '' })}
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
              )}

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {visibleProgrammes.map((prog) => {
                  const meta = getBranchMeta(prog.name, prog.regulation);
                  const Icon = meta.icon;
                  return (
                    <button
                      key={prog.id}
                      type="button"
                      onMouseEnter={() => {
                        api.semesters(prog.id, activeCategoryId || undefined).catch(() => {});
                      }}
                      onTouchStart={() => {
                        api.semesters(prog.id, activeCategoryId || undefined).catch(() => {});
                      }}
                      onClick={() =>
                        updateParams({
                          scheme: prog.regulation,
                          class: prog.id,
                          sem: '',
                          subject: '',
                          module: '',
                          page: '',
                        })
                      }
                      className="group flex items-center justify-between gap-4 rounded-[16px] border border-[#E5E5EA] bg-white px-6 py-5 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:border-[#0071E3] hover:shadow-[0_4px_14px_rgba(0,0,0,0.06)]"
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] text-white ${meta.bg}`}
                        >
                          <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[17px] font-semibold leading-[1.28] tracking-[-0.016em] text-[#1D1D1F]">
                            {prog.name}
                          </p>
                          <p className="mt-0.5 truncate text-[13px] leading-[1.35] text-[#6E6E73]">{meta.full}</p>
                          <span className="mt-2 inline-flex h-5 items-center rounded-full bg-[#EBF3FC] px-2.5 text-[11px] font-medium text-[#0055B3] tabular-nums">
                            {fileCountLabel(prog.fileCount)}
                          </span>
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
            </div>
          )
        ) : !selectedSemesterId ? (
          /* STEP 2: Semesters (2-column cards, Image 3 layout + DESIGN.MD tokens) */
          semesters.length === 0 ? (
            <EmptyState icon={Layers} title="No semesters added yet" />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {semesters.map((sem, idx) => {
                const badgeBg = SEM_BADGE_COLORS[idx % SEM_BADGE_COLORS.length];
                return (
                  <button
                    key={sem.id}
                    type="button"
                    onMouseEnter={() => {
                      api.subjects(sem.id, activeCategoryId || undefined).catch(() => {});
                    }}
                    onTouchStart={() => {
                      api.subjects(sem.id, activeCategoryId || undefined).catch(() => {});
                    }}
                    onClick={() => updateParams({ sem: sem.id, subject: '', module: '', page: '' })}
                    className="group flex items-center justify-between gap-4 rounded-[16px] border border-[#E5E5EA] bg-white px-6 py-5 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:border-[#0071E3] hover:shadow-[0_4px_14px_rgba(0,0,0,0.06)]"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] font-mono text-[14px] font-semibold text-white tabular-nums ${badgeBg}`}
                      >
                        S{sem.semesterNumber}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[17px] font-semibold leading-[1.28] tracking-[-0.016em] text-[#1D1D1F]">
                          {sem.name}
                        </p>
                        <p className="mt-0.5 text-[13px] leading-[1.35] text-[#6E6E73]">
                          {SEM_SUBTITLES[sem.semesterNumber] || `${sem.subjectCount || 0} subjects`}
                        </p>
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
          /* STEP 3: Subjects (Calm dark summary strip + 2-col cards, Image 4 layout + DESIGN.MD) */
          <div className="space-y-6">
            <div className="security-band-bg grid grid-cols-3 divide-x divide-white/15 rounded-[16px] px-3 py-5 text-center text-[#F5F5F7] sm:px-6 sm:py-7">
              <div>
                <p className="text-[30px] font-semibold leading-[1.08] tracking-[-0.03em] tabular-nums sm:text-[34px]">
                  {subjects.length}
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
                  {String(selectedProgramme?.regulation || '').replace(/\s*scheme\s*/i, '') || '—'}
                </p>
                <p className="mt-1.5 text-[11px] font-medium tracking-[0.08em] text-[#A1A1A6] uppercase">
                  Scheme
                </p>
              </div>
            </div>

            {subjects.length === 0 ? (
              <EmptyState
                icon={FolderOpen}
                title="No subjects added yet"
                action={
                  user?.role === 'admin' ? (
                    <Button to="/admin" variant="outline">
                      Add subjects in Admin
                    </Button>
                  ) : null
                }
              />
            ) : (
              <div className="rounded-[18px] border border-[#E5E5EA] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                <div className="mb-5 flex items-center gap-2.5">
                  <h2 className="text-[17px] font-semibold tracking-[-0.018em] text-[#1D1D1F]">Subjects</h2>
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F5F5F7] px-2 text-[12px] font-medium text-[#6E6E73] tabular-nums">
                    {subjects.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {subjects.map((sub, idx) => {
                    const badgeBg = SUBJECT_BADGE_COLORS[idx % SUBJECT_BADGE_COLORS.length];
                    const letter = String(sub.name || sub.code || '?').trim().charAt(0).toUpperCase();
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onMouseEnter={() => {
                          api.modules(sub.id).catch(() => {});
                          api
                            .resources({
                              subjectId: sub.id,
                              categoryId: activeCategoryId || '',
                              page: 1,
                            })
                            .catch(() => {});
                        }}
                        onTouchStart={() => {
                          api.modules(sub.id).catch(() => {});
                          api
                            .resources({
                              subjectId: sub.id,
                              categoryId: activeCategoryId || '',
                              page: 1,
                            })
                            .catch(() => {});
                        }}
                        onClick={() => updateParams({ subject: sub.id, module: '', page: '' })}
                        className="group flex items-center justify-between gap-4 rounded-[14px] border border-[#E5E5EA] bg-white px-4 py-3.5 text-left transition-all hover:border-[#0071E3] hover:bg-[#FAFAFC]"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] text-[14px] font-semibold text-white ${badgeBg}`}
                          >
                            {letter}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-[15px] font-semibold text-[#1D1D1F]">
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
                        </div>
                        <ChevronRight
                          className="h-4 w-4 shrink-0 text-[#A1A1A6] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0066CC]"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </WorkspaceLayout>
  );
}
