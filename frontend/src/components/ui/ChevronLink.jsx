import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export function ChevronLink({ to, children, className = '', onClick, inverse = false }) {
  const base = [
    'group inline-flex items-center gap-1 text-[14px] font-medium transition-colors duration-150 hover:underline',
    inverse ? 'text-white hover:text-[#F5F5F7]' : 'text-[#0066CC] hover:text-[#0055B3]',
    className,
  ].join(' ');

  const content = (
    <>
      <span>{children}</span>
      <ChevronRight
        className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    </>
  );

  if (to) {
    return (
      <Link to={to} className={base} onClick={onClick}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={base}>
      {content}
    </button>
  );
}
