import { Link } from 'react-router-dom';

const VARIANTS = {
  primary:
    'bg-[#0071E3] text-white hover:bg-[#0066CC] active:bg-[#0055B3] focus-visible:ring-[3px] focus-visible:ring-[#0071E3]/35',
  dark:
    'bg-[#1D1D1F] text-white hover:bg-[#333336] active:bg-black focus-visible:ring-[3px] focus-visible:ring-[#0071E3]/35',
  inverse:
    'bg-white text-[#1D1D1F] hover:bg-[#F5F5F7] active:bg-[#E5E5EA] focus-visible:ring-[3px] focus-visible:ring-white/50',
  outline:
    'border border-[#D2D2D7] bg-white text-[#1D1D1F] hover:bg-[#F5F5F7] hover:border-[#86868B] active:bg-[#EBEBED] focus-visible:ring-[3px] focus-visible:ring-[#0071E3]/35',
  ghost:
    'bg-transparent text-[#0066CC] hover:bg-[#0071E3]/[0.07] active:bg-[#0071E3]/[0.12] focus-visible:ring-[3px] focus-visible:ring-[#0071E3]/35',
  danger:
    'bg-[#FEF3F2] text-[#B42318] hover:bg-[#FEE4E2] active:bg-[#FECDCA] focus-visible:ring-[3px] focus-visible:ring-[#B42318]/25',
  dangerSolid:
    'bg-[#B42318] text-white hover:bg-[#991B1B] active:bg-[#7F1D1D] focus-visible:ring-[3px] focus-visible:ring-[#B42318]/35',
};

const SIZES = {
  sm: 'h-[30px] px-3.5 text-[13px]',
  md: 'h-[36px] px-4.5 text-[14px]',
  lg: 'h-[44px] px-6 text-[15px]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  to,
  type = 'button',
  className = '',
  disabled = false,
  children,
  ...props
}) {
  const classes = [
    'inline-flex items-center justify-center gap-1.5 rounded-full font-medium tracking-[-0.01em] whitespace-nowrap transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100',
    VARIANTS[variant] || VARIANTS.primary,
    SIZES[size] || SIZES.md,
    className,
  ].join(' ');

  if (to && !disabled) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} disabled={disabled} className={classes} {...props}>
      {children}
    </button>
  );
}
