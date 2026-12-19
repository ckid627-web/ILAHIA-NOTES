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
        'flex flex-col items-center justify-center rounded-[16px] px-6 py-16 text-center',
        bordered ? 'apple-surface' : '',
        className,
      ].join(' ')}
    >
      {Icon && <Icon className="mb-3 h-7 w-7 text-[#86868B]" strokeWidth={1.35} aria-hidden="true" />}
      <h3 className="text-[17px] font-semibold tracking-[-0.015em] text-[#1D1D1F]">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-[44ch] text-[14px] leading-[1.5] text-[#6E6E73]">
          {description}
        </p>
      )}
      {action && <div className="mt-5 flex flex-wrap items-center justify-center gap-3">{action}</div>}
    </div>
  );
}
