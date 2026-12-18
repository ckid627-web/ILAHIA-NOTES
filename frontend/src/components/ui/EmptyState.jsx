export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = '',
  bordered = true,
}) {
  return (
    <div
      className={[
        'flex flex-col items-center justify-center rounded-[14px] px-6 py-16 text-center',
        bordered ? 'border border-[#E5E5EA] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]' : '',
        className,
      ].join(' ')}
    >
      {Icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E5E5EA] bg-[#F5F5F7] text-[#6E6E73]">
          <Icon className="h-7 w-7" strokeWidth={1.6} aria-hidden="true" />
        </div>
      )}
      <h3 className="text-[18px] font-semibold tracking-[-0.01em] text-[#1D1D1F]">{title}</h3>
      {description && (
        <p className="mt-2 max-w-[46ch] text-[15px] leading-[1.5] text-[#6E6E73]">{description}</p>
      )}
      {action && <div className="mt-6 flex flex-wrap items-center justify-center gap-3">{action}</div>}
    </div>
  );
}
