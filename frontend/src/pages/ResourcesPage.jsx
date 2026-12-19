import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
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
import { Pagination } from '../components/ui/Pagination';
import { SkeletonCard } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  SEM_SUBTITLES,
  fileCountLabel,
  formatBytes,
  getBranchMeta,
  isNotesCategory,
  isQuestionPaperCategory,
} from '../utils/academicMeta';

export function ResourcesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const tab = searchParams.get('tab') === 'qp' ? 'qp' : 'notes';
  const selectedScheme = searchParams.get('scheme') || '';
  const selectedProgrammeId = searchParams.get('class') || '';
  const selectedSemesterId = searchParams.get('sem') || '';
  const selectedSubjectId = searchParams.get('subject') || '';
  const selectedModuleId = searchParams.get('module') || '';
  const searchQuery = searchParams.get('q') || '';
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  const [categories, setCategories] = useState(() => api.peekCategories()?.items || []);
  const [programmes, setProgrammes] = useState(() => api.peekProgrammes()?.items || []);
  const [semesters, setSemesters] = useState(() =>
    selectedProgrammeId ? api.peekSemesters(selectedProgrammeId)?.items || [] : []
  );
  const [subjects, setSubjects] = useState(() =>
    selectedSemesterId ? api.peekSubjects(selectedSemesterId)?.items || [] : []
  );
  const [modules, setModules] = useState(() =>
    selectedSubjectId ? api.peekModules(selectedSubjectId)?.items || [] : []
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

  const activeCategory = useMemo(() => {
    if (categories.length === 0) return null;
    if (tab === 'qp') return categories.find((c) => isQuestionPaperCategory(c.name)) || null;
    return categories.find((c) => isNotesCategory(c.name)) || null;
  }, [categories, tab]);

  const activeCategoryId = activeCategory ? String(activeCategory.id) : '';
  const activeTabLabel = tab === 'qp' ? 'Question Papers' : 'Notes';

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
    ? 'Results'
    : selectedSubject
    ? selectedSubject.name
    : selectedSemester
    ? selectedSemester.name
    : selectedProgramme
    ? selectedProgramme.name
    : activeTabLabel;

  const subtitle = searchQuery.trim()
    ? `${fileCountLabel(pagination.total)} matching “${searchQuery.trim()}”`
    : selectedSubject
    ? `${selectedSubject.code} · ${fileCountLabel(pagination.total)}`
    : selectedSemester
    ? `${subjects.length} ${subjects.length === 1 ? 'subject' : 'subjects'} · ${selectedProgramme?.name || ''} · ${selectedProgramme?.regulation || ''}`
    : selectedProgramme
    ? `${selectedProgramme.regulation} · ${activeTabLabel}`
    : `${visibleProgrammes.length} ${visibleProgrammes.length === 1 ? 'branch' : 'branches'}${activeScheme ? ` · ${activeScheme}` : ''}`;

  const backAction = searchQuery
    ? { label: 'Back', onClick: clearSearch }
    : selectedSubjectId
    ? {
        label: selectedSemester?.name || 'Subjects',
        onClick: () => updateParams({ subject: '', module: '', page: '' }),
      }
    : selectedSemesterId
    ? {
        label: selectedProgramme?.name || 'Semesters',
        onClick: () => updateParams({ sem: '', subject: '', module: '', page: '' }),
      }
    : selectedProgrammeId
    ? {
        label: activeTabLabel,
        onClick: () => setSearchParams({ tab, ...(activeScheme ? { scheme: activeScheme } : {}) }),
      }
    : null;

  return (
    <WorkspaceLayout>
      <div className="space-y-6">
        {/* Back link (native iOS/macOS style) */}
        {backAction && (
          <button
            type="button"
            onClick={backAction.onClick}
            className="-mb-3 inline-flex items-center gap-0.5 text-[15px] text-[#0066CC] transition-opacity hover:opacity-75"
          >
            <ChevronLeft className="h-[18px] w-[18px] -ml-1" strokeWidth={1.75} aria-hidden="true" />
            {backAction.label}
          </button>
        )}

        {/* Header: SF Pro Large Title + quiet metadata + subtle search */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] text-[#1D1D1F] sm:text-[36px]">
              {headingTitle}
            </h1>
            <p className="mt-1.5 text-[14px] text-[#6E6E73] tabular-nums">{subtitle}</p>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-[220px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#86868B]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label={`Search ${activeTabLabel}`}
                value={draftQuery}
                onChange={(e) => setDraftQuery(e.target.value)}
                placeholder="Search"
                className="h-[34px] w-full rounded-full border border-transparent bg-black/[0.06] pr-8 pl-8.5 text-[14px] text-[#1D1D1F] placeholder:text-[#86868B] transition-colors focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-[3px] focus:ring-[#0071E3]/20"
              />
              {(draftQuery || searchQuery) && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-[#86868B] hover:text-[#1D1D1F]"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}
            </form>

            {(user?.role === 'teacher' || user?.role === 'admin') && (
              <Button
                to={
                  selectedSubjectId
                    ? `/teacher/upload?subject=${selectedSubjectId}&tab=${tab}`
                    : `/teacher/upload?tab=${tab}`
                }
                size="sm"
              >
                Upload
              </Button>
            )}
          </div>
        </div>

        {error && (
          <p role="alert" className="text-[14px] text-[#B42318]">
            {error}
          </p>
        )}

        {/* STEP 4: Subject Modules & PDFs (or Search Results) */}
        {showFiles ? (
          <div className="space-y-5">
            {selectedSubjectId && modules.length > 0 && (
              <div
                className="apple-segment-track inline-flex max-w-full flex-wrap gap-0.5"
                role="group"
                aria-label="Filter by module"
              >
                <button
                  type="button"
                  onClick={() => updateParams({ module: '', page: '' })}
                  className={`rounded-full px-3.5 py-1 text-[13px] font-medium transition-all ${
                    !selectedModuleId
                      ? 'apple-segment-active'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  All
                </button>
                {modules.map((m) => {
                  const active = selectedModuleId === String(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => updateParams({ module: active ? '' : m.id, page: '' })}
                      className={`rounded-full px-3.5 py-1 text-[13px] font-medium transition-all ${
                        active ? 'apple-segment-active' : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                      }`}
                    >
                      M{m.moduleNumber}
                    </button>
                  );
                })}
              </div>
            )}

            {loadingFiles ? (
              <SkeletonCard />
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
                    <Button variant="outline" size="sm" onClick={clearSearch}>
                      Clear search
                    </Button>
                  ) : selectedModuleId ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => updateParams({ module: '', page: '' })}
                    >
                      Show all modules
                    </Button>
                  ) : null
                }
              />
            ) : (
              <>
                <div className="apple-surface overflow-hidden divide-y divide-[#E5E5EA]">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[#F5F5F7]/60"
                    >
                      <Link
                        to={`/resources/${item.id}`}
                        className="flex min-w-0 flex-1 items-center gap-3.5"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-[#F5F5F7] text-[#424245]">
                          <FileText className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[15px] font-medium text-[#1D1D1F]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 truncate text-[13px] text-[#6E6E73] tabular-nums">
                            {item.moduleTitle
                              ? `Module ${item.moduleNumber}`
                              : item.subjectCode}
                            {item.academicYear ? ` · ${item.academicYear}` : ''}
                            {item.fileSizeBytes ? ` · ${formatBytes(item.fileSizeBytes)}` : ''}
                          </p>
                        </div>
                      </Link>
                      <div className="flex shrink-0 items-center gap-3">
                        <Link
                          to={`/resources/${item.id}`}
                          className="text-[13px] font-medium text-[#0066CC] hover:underline"
                        >
                          Open
                        </Link>
                        <a
                          href={api.downloadUrl(item.id)}
                          aria-label={`Download ${item.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-[#6E6E73] transition-colors hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
                        >
                          <Download className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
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
          <SkeletonCard />
        ) : !selectedProgrammeId ? (
          /* STEP 1: Branches — Single Clean Apple Grouped List (monochrome icons, hairline dividers) */
          programmes.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="No branches yet"
              action={
                user?.role === 'admin' ? (
                  <Button to="/admin" variant="outline" size="sm">
                    Open Admin
                  </Button>
                ) : null
              }
            />
          ) : (
            <div className="space-y-5">
              {schemes.length > 1 && (
                <div role="tablist" aria-label="Select scheme" className="apple-segment-track inline-flex">
                  {schemes.map((scheme) => {
                    const active = scheme === activeScheme;
                    return (
                      <button
                        key={scheme}
                        role="tab"
                        type="button"
                        aria-selected={active}
                        onClick={() => updateParams({ scheme, class: '', sem: '', subject: '' })}
                        className={`rounded-full px-4 py-1 text-[13px] font-medium transition-all ${
                          active ? 'apple-segment-active' : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                        }`}
                      >
                        {scheme}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="apple-surface overflow-hidden divide-y divide-[#E5E5EA]">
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
                      className="group flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-[#F5F5F7]/70"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-[#F5F5F7] text-[#424245]">
                          <Icon className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[15px] font-semibold tracking-[-0.01em] text-[#1D1D1F]">
                            {prog.name}
                          </p>
                          <p className="truncate text-[13px] text-[#6E6E73]">{meta.full}</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <span className="text-[13px] text-[#86868B] tabular-nums">
                          {fileCountLabel(prog.fileCount)}
                        </span>
                        <ChevronRight
                          className="h-4 w-4 text-[#C7C7CC] transition-transform group-hover:translate-x-0.5 group-hover:text-[#86868B]"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )
        ) : !selectedSemesterId ? (
          /* STEP 2: Semesters — Single Clean Apple Grouped List */
          semesters.length === 0 ? (
            <EmptyState icon={Layers} title="No semesters yet" />
          ) : (
            <div className="apple-surface overflow-hidden divide-y divide-[#E5E5EA]">
              {semesters.map((sem) => (
                <button
                  key={sem.id}
                  type="button"
                  onMouseEnter={() => {
                    api.subjects(sem.id, activeCategoryId || undefined).catch(() => {});
                  }}
                  onClick={() => updateParams({ sem: sem.id, subject: '', module: '', page: '' })}
                  className="group flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-[#F5F5F7]/70"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-[#F5F5F7] font-mono text-[13px] font-medium text-[#1D1D1F] tabular-nums">
                      S{sem.semesterNumber}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-semibold tracking-[-0.01em] text-[#1D1D1F]">
                        {sem.name}
                      </p>
                      <p className="text-[13px] text-[#6E6E73]">
                        {SEM_SUBTITLES[sem.semesterNumber] || ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="text-[13px] text-[#86868B] tabular-nums">
                      {fileCountLabel(sem.fileCount)}
                    </span>
                    <ChevronRight
                      className="h-4 w-4 text-[#C7C7CC] transition-transform group-hover:translate-x-0.5 group-hover:text-[#86868B]"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </div>
                </button>
              ))}
            </div>
          )
        ) : (
          /* STEP 3: Subjects — Single Clean Apple Grouped List (zero dark banner!) */
          subjects.length === 0 ? (
            <EmptyState
              icon={FolderOpen}
              title="No subjects yet"
              action={
                user?.role === 'admin' ? (
                  <Button to="/admin" variant="outline" size="sm">
                    Add subjects in Admin
                  </Button>
                ) : null
              }
            />
          ) : (
            <div className="apple-surface overflow-hidden divide-y divide-[#E5E5EA]">
              {subjects.map((sub) => (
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
                  onClick={() => updateParams({ subject: sub.id, module: '', page: '' })}
                  className="group flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-[#F5F5F7]/70"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold tracking-[-0.01em] text-[#1D1D1F]">
                      {sub.name}
                    </p>
                    <p className="mt-0.5 font-mono text-[12px] text-[#6E6E73]">{sub.code}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="text-[13px] text-[#86868B] tabular-nums">
                      {fileCountLabel(sub.fileCount)}
                    </span>
                    <ChevronRight
                      className="h-4 w-4 text-[#C7C7CC] transition-transform group-hover:translate-x-0.5 group-hover:text-[#86868B]"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </div>
                </button>
              ))}
            </div>
          )
        )}
      </div>
    </WorkspaceLayout>
  );
}
