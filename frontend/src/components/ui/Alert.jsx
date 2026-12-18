import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';

const STYLES = {
  info: {
    box: 'border-[#C2DDFB] bg-[#EBF3FC] text-[#0055B3]',
    Icon: Info,
  },
  success: {
    box: 'border-[#BBF7D0] bg-[#ECFDF3] text-[#166534]',
    Icon: CheckCircle2,
  },
  warning: {
    box: 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]',
    Icon: AlertTriangle,
  },
  danger: {
    box: 'border-[#FECDCA] bg-[#FEF3F2] text-[#B42318]',
    Icon: AlertCircle,
  },
};

export function Alert({ tone = 'info', title, children, action, className = '' }) {
  const { box, Icon } = STYLES[tone] || STYLES.info;
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-[12px] border px-4 py-3 text-[14px] leading-[1.45] ${box} ${className}`}
    >
      <Icon className="mt-0.5 h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? 'mt-0.5' : ''}>{children}</div>
        {action && <div className="mt-2.5">{action}</div>}
      </div>
    </div>
  );
}
