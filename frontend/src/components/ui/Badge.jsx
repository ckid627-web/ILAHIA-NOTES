const TONES = {
  success: {
    container: 'bg-[#ECFDF3] text-[#166534] border-[#BBF7D0]',
    dot: 'bg-[#166534]',
  },
  warning: {
    container: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
    dot: 'bg-[#92400E]',
  },
  danger: {
    container: 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]',
    dot: 'bg-[#B42318]',
  },
  neutral: {
    container: 'bg-[#F5F5F7] text-[#424245] border-[#D2D2D7]',
    dot: 'bg-[#6E6E73]',
  },
  info: {
    container: 'bg-[#EBF3FC] text-[#0055B3] border-[#C2DDFB]',
    dot: 'bg-[#0055B3]',
  },
};

export function Badge({ tone = 'neutral', showDot = false, children, className = '' }) {
  const style = TONES[tone] || TONES.neutral;
  return (
    <span
      className={`inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-[12px] font-medium whitespace-nowrap ${style.container} ${className}`}
    >
      {showDot && (
        <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      )}
      {children}
    </span>
  );
}
