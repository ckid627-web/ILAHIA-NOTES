import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export function Input({
  label,
  optional = false,
  error,
  helperText,
  type = 'text',
  className = '',
  compact = false,
  id: providedId,
  ...props
}) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const errorId = `${id}-error`;
  const helperId = `${id}-helper`;
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === 'password';
  const inputType = isPassword && showPassword ? 'text' : type;

  const describedBy = [error ? errorId : null, helperText && !error ? helperId : null]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-[#1D1D1F]">
          {label}
          {optional && <span className="ml-1 font-normal text-[#6E6E73]">(Optional)</span>}
        </label>
      )}
      <div className="relative">
        <input
          id={id}
          type={inputType}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={[
            'w-full rounded-[10px] border bg-white px-3.5 text-[#1D1D1F] placeholder:text-[#6E6E73] transition-[border-color,box-shadow] duration-150 focus:outline-none focus:ring-[3px]',
            compact ? 'h-[40px] text-[16px] sm:h-[38px] sm:text-[14px]' : 'h-[44px] text-[16px] sm:h-[42px] sm:text-[15px]',
            isPassword ? 'pr-11' : '',
            error
              ? 'border-[#B42318] focus:border-[#B42318] focus:ring-[#B42318]/15'
              : 'border-[#86868B] hover:border-[#6E6E73] focus:border-[#0071E3] focus:ring-[#0071E3]/20',
            className,
          ].join(' ')}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute inset-y-0 right-1 my-auto flex h-8 w-8 items-center justify-center rounded-full text-[#6E6E73] transition-colors hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <Eye className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>
        )}
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-[13px] text-[#B42318]">
          {error}
        </p>
      )}
      {helperText && !error && (
        <p id={helperId} className="mt-1.5 text-[12px] text-[#6E6E73]">
          {helperText}
        </p>
      )}
    </div>
  );
}

export function Select({
  label,
  optional = false,
  error,
  helperText,
  compact = false,
  className = '',
  id: providedId,
  children,
  ...props
}) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const errorId = `${id}-error`;
  const helperId = `${id}-helper`;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-[#1D1D1F]">
          {label}
          {optional && <span className="ml-1 font-normal text-[#6E6E73]">(Optional)</span>}
        </label>
      )}
      <select
        id={id}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : helperText ? helperId : undefined}
        className={[
          'w-full rounded-[10px] border bg-white px-3 text-[#1D1D1F] transition-[border-color,box-shadow] duration-150 focus:outline-none focus:ring-[3px] disabled:cursor-not-allowed disabled:bg-[#F5F5F7] disabled:text-[#6E6E73]',
          compact ? 'h-[40px] text-[16px] sm:h-[38px] sm:text-[14px]' : 'h-[44px] text-[16px] sm:h-[42px] sm:text-[15px]',
          error
            ? 'border-[#B42318] focus:border-[#B42318] focus:ring-[#B42318]/15'
            : 'border-[#86868B] hover:border-[#6E6E73] focus:border-[#0071E3] focus:ring-[#0071E3]/20',
          className,
        ].join(' ')}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-[13px] text-[#B42318]">
          {error}
        </p>
      )}
      {helperText && !error && (
        <p id={helperId} className="mt-1.5 text-[12px] text-[#6E6E73]">
          {helperText}
        </p>
      )}
    </div>
  );
}

export function Textarea({
  label,
  optional = false,
  error,
  helperText,
  rows = 4,
  className = '',
  id: providedId,
  ...props
}) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const errorId = `${id}-error`;
  const helperId = `${id}-helper`;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-[#1D1D1F]">
          {label}
          {optional && <span className="ml-1 font-normal text-[#6E6E73]">(Optional)</span>}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : helperText ? helperId : undefined}
        className={[
          'w-full rounded-[10px] border bg-white px-3.5 py-2.5 text-[16px] leading-relaxed text-[#1D1D1F] placeholder:text-[#6E6E73] transition-[border-color,box-shadow] duration-150 focus:outline-none focus:ring-[3px] sm:text-[15px]',
          error
            ? 'border-[#B42318] focus:border-[#B42318] focus:ring-[#B42318]/15'
            : 'border-[#86868B] hover:border-[#6E6E73] focus:border-[#0071E3] focus:ring-[#0071E3]/20',
          className,
        ].join(' ')}
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-[13px] text-[#B42318]">
          {error}
        </p>
      )}
      {helperText && !error && (
        <p id={helperId} className="mt-1.5 text-[12px] text-[#6E6E73]">
          {helperText}
        </p>
      )}
    </div>
  );
}
