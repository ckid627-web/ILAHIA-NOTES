import { Button } from './Button';

export function Pagination({
  page = 1,
  totalPages = 1,
  totalItems = 0,
  pageSize = 12,
  onPageChange,
  itemLabel = 'resources',
}) {
  if (totalItems === 0) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col items-center justify-between gap-4 border-t border-black/[0.08] pt-5 sm:flex-row"
    >
      <p className="text-[13px] text-[#6E6E73] tabular-nums">
        Showing <span className="font-medium text-[#1D1D1F]">{start}–{end}</span> of{' '}
        <span className="font-medium text-[#1D1D1F]">{totalItems}</span> {itemLabel}
      </p>
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          aria-disabled={page <= 1}
          onClick={() => onPageChange?.(page - 1)}
        >
          Previous
        </Button>
        <span className="text-[13px] font-medium text-[#424245] tabular-nums" aria-current="page">
          Page {page} of {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          aria-disabled={page >= totalPages}
          onClick={() => onPageChange?.(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
