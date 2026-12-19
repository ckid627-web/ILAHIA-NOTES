export function SkeletonCard() {
  return (
    <div aria-hidden="true" className="apple-surface overflow-hidden divide-y divide-[#E5E5EA]">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center justify-between gap-4 px-5 py-4">
          <div className="flex flex-1 items-center gap-3.5">
            <div className="h-9 w-9 animate-pulse rounded-[10px] bg-[#EBEBED]" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/3 animate-pulse rounded bg-[#EBEBED]" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-[#F5F5F7]" />
            </div>
          </div>
          <div className="h-3.5 w-12 animate-pulse rounded bg-[#F5F5F7]" />
        </div>
      ))}
    </div>
  );
}
