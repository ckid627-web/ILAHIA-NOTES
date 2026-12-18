import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Download, FileText, SearchX } from 'lucide-react';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { FilterBar } from '../components/FilterBar';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Pagination } from '../components/ui/Pagination';
import { SkeletonCard } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const INITIAL_FILTERS = {
  query: '',
  programmeId: '',
  semesterId: '',
  subjectId: '',
  moduleId: '',
  categoryId: '',
};

function formatBytes(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function ResourcesPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);

  const [programmes, setProgrammes] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [modules, setModules] = useState([]);
  const [categories, setCategories] = useState([]);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 12, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.programmes().then((d) => setProgrammes(d.items || [])).catch(() => {});
    api.categories().then((d) => setCategories(d.items || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!filters.programmeId) {
      setSemesters([]);
      return;
    }
    api
      .semesters(filters.programmeId)
      .then((d) => setSemesters(d.items || []))
      .catch(() => setSemesters([]));
  }, [filters.programmeId]);

  useEffect(() => {
    if (!filters.semesterId) {
      setSubjects([]);
      return;
    }
    api
      .subjects(filters.semesterId)
      .then((d) => setSubjects(d.items || []))
      .catch(() => setSubjects([]));
  }, [filters.semesterId]);

  useEffect(() => {
    if (!filters.subjectId) {
      setModules([]);
      return;
    }
    api
      .modules(filters.subjectId)
      .then((d) => setModules(d.items || []))
      .catch(() => setModules([]));
  }, [filters.subjectId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    api
      .resources({
        q: filters.query,
        programmeId: filters.programmeId,
        semesterId: filters.semesterId,
        subjectId: filters.subjectId,
        moduleId: filters.moduleId,
        categoryId: filters.categoryId,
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
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters, page]);

  const handleFilterChange = (next) => {
    // Clear dependent cascading filters when a parent changes
    if (next.programmeId !== filters.programmeId) {
      next.semesterId = '';
      next.subjectId = '';
      next.moduleId = '';
    } else if (next.semesterId !== filters.semesterId) {
      next.subjectId = '';
      next.moduleId = '';
    } else if (next.subjectId !== filters.subjectId) {
      next.moduleId = '';
    }
    setFilters(next);
    setPage(1);
  };

  const clearFilters = () => {
    setFilters(INITIAL_FILTERS);
    setPage(1);
  };

  const hasActiveFilters = Object.values(filters).some((v) => String(v || '').trim() !== '');

  return (
    <WorkspaceLayout>
      <div className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">Library</h1>
          {(user?.role === 'teacher' || user?.role === 'admin') && (
            <Button to="/teacher/upload" size="sm">
              Upload PDF
            </Button>
          )}
        </div>

        <FilterBar
          filters={filters}
          onChange={handleFilterChange}
          onClear={clearFilters}
          programmes={programmes}
          semesters={semesters}
          subjects={subjects}
          modules={modules}
          categories={categories}
        />

        {error && (
          <p role="alert" className="text-[14px] text-[#B42318]">
            {error}
          </p>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : items.length === 0 ? (
          hasActiveFilters ? (
            <EmptyState
              icon={SearchX}
              title="No matching files"
              action={
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState icon={BookOpen} title="No files yet" />
          )
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
                  {item.programmeName} · {item.semesterName} · {item.subjectCode}
                  {item.moduleTitle ? ` · ${item.moduleTitle}` : ''}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-[#E5E5EA] pt-4">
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
        )}

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.total}
          pageSize={pagination.pageSize}
          onPageChange={setPage}
          itemLabel="files"
        />
      </div>
    </WorkspaceLayout>
  );
}
