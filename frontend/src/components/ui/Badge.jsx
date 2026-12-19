const TONES = {
  success: 'bg-[#ECFDF3] text-[#166534]',
  warning: 'bg-[#FFFBEB] text-[#92400E]',
  danger: 'bg-[#FEF3F2] text-[#B42318]',
  neutral: 'bg-[#F5F5F7] text-[#6E6E73]',
  info: 'bg-[#F5F5F7] text-[#424245]',
};

export function Badge({ tone = 'neutral', children, className = '' }) {
  const style = TONES[tone] || TONES.neutral;
  return (
    <span
      className={`inline-flex h-[22px] items-center rounded-full px-2.5 text-[11px] font-medium tracking-[-0.005em] whitespace-nowrap ${style} ${className}`}
    >
      {children}
    </span>
  );
}
