import { useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Select } from './ui/Input';
import { Button } from './ui/Button';

export function FilterBar({
  filters,
  onChange,
  onClear,
  programmes = [],
  semesters = [],
  subjects = [],
  modules = [],
  categories = [],
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const activeCount = Object.values(filters).filter((v) => String(v || '').trim() !== '').length;
  const update = (key, value) => onChange({ ...filters, [key]: value });

  const selects = (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <Select
        compact
        aria-label="Class"
        value={filters.programmeId}
        disabled={programmes.length === 0}
        onChange={(e) => update('programmeId', e.target.value)}
      >
        <option value="">{programmes.length === 0 ? 'Class' : 'All classes'}</option>
        {programmes.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </Select>

      <Select
        compact
        aria-label="Semester"
        value={filters.semesterId}
        disabled={semesters.length === 0}
        onChange={(e) => update('semesterId', e.target.value)}
      >
        <option value="">{semesters.length === 0 ? 'Semester' : 'All semesters'}</option>
        {semesters.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </Select>

      <Select
        compact
        aria-label="Subject"
        value={filters.subjectId}
        disabled={subjects.length === 0}
        onChange={(e) => update('subjectId', e.target.value)}
      >
        <option value="">{subjects.length === 0 ? 'Subject' : 'All subjects'}</option>
        {subjects.map((sub) => (
          <option key={sub.id} value={sub.id}>
            {sub.name}
          </option>
        ))}
      </Select>

      <Select
        compact
        aria-label="Module"
        value={filters.moduleId}
        disabled={modules.length === 0}
        onChange={(e) => update('moduleId', e.target.value)}
      >
        <option value="">{modules.length === 0 ? 'Module' : 'All modules'}</option>
        {modules.map((m) => (
          <option key={m.id} value={m.id}>
            {m.title}
          </option>
        ))}
      </Select>

      <Select
        compact
        aria-label="Type"
        value={filters.categoryId}
        disabled={categories.length === 0}
        onChange={(e) => update('categoryId', e.target.value)}
      >
        <option value="">{categories.length === 0 ? 'Type (Notes / PYQ)' : 'All types'}</option>
        {categories.map((cat) => (
          <option key={cat.id} value={cat.id}>
            {cat.name}
          </option>
        ))}
      </Select>
    </div>
  );

  return (
    <div className="space-y-3 rounded-[14px] border border-[#E5E5EA] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6E6E73]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search"
            value={filters.query}
            onChange={(e) => update('query', e.target.value)}
            placeholder="Search notes or PYQs"
            className="h-[38px] w-full rounded-[10px] border border-[#86868B] bg-white pr-9 pl-10 text-[14px] text-[#1D1D1F] placeholder:text-[#6E6E73] hover:border-[#6E6E73] focus:border-[#0071E3] focus:outline-none focus:ring-[3px] focus:ring-[#0071E3]/20"
          />
          {filters.query && (
            <button
              type="button"
              onClick={() => update('query', '')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#F5F5F7]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          className="md:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
          Filters
        </Button>

        {activeCount > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="text-[13px] font-medium text-[#0066CC] hover:underline"
          >
            Clear
          </button>
        )}
      </div>

      <div className="hidden md:block">{selects}</div>
      {mobileOpen && <div className="border-t border-[#E5E5EA] pt-3 md:hidden">{selects}</div>}
    </div>
  );
}
