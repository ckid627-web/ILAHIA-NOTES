export function SkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="rounded-[14px] border border-[#E5E5EA] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="h-5 w-20 animate-pulse rounded-full bg-[#EBEBED]" />
        <div className="h-4 w-8 animate-pulse rounded bg-[#EBEBED]" />
      </div>
      <div className="mt-4 h-5 w-4/5 animate-pulse rounded bg-[#EBEBED]" />
      <div className="mt-2 h-4 w-3/5 animate-pulse rounded bg-[#F5F5F7]" />
      <div className="mt-5 flex items-center justify-between border-t border-[#E5E5EA] pt-4">
        <div className="h-3.5 w-24 animate-pulse rounded bg-[#F5F5F7]" />
        <div className="h-3.5 w-16 animate-pulse rounded bg-[#EBEBED]" />
      </div>
    </div>
  );
}
