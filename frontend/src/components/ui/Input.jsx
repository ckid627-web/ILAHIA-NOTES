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

  const describedBy =
    [error ? errorId : null, helperText && !error ? helperId : null].filter(Boolean).join(' ') ||
    undefined;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-[12px] font-medium text-[#424245]">
          {label}
          {optional && <span className="ml-1 font-normal text-[#86868B]">(Optional)</span>}
        </label>
      )}
      <div className="relative">
        <input
          id={id}
          type={inputType}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={[
            'w-full rounded-[10px] border bg-white px-3.5 text-[#1D1D1F] placeholder:text-[#86868B] transition-[border-color,box-shadow] duration-150 focus:outline-none focus:ring-[3px]',
            compact ? 'h-[36px] text-[14px]' : 'h-[42px] text-[15px]',
            isPassword ? 'pr-11' : '',
            error
              ? 'border-[#B42318] focus:border-[#B42318] focus:ring-[#B42318]/15'
              : 'border-[#D2D2D7] hover:border-[#86868B] focus:border-[#0071E3] focus:ring-[#0071E3]/20',
            className,
          ].join(' ')}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute inset-y-0 right-1 my-auto flex h-8 w-8 items-center justify-center rounded-full text-[#86868B] transition-colors hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" strokeWidth={1.6} />
            ) : (
              <Eye className="h-4 w-4" strokeWidth={1.6} />
            )}
          </button>
        )}
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-[12px] text-[#B42318]">
          {error}
        </p>
      )}
      {helperText && !error && (
        <p id={helperId} className="mt-1.5 text-[12px] text-[#86868B]">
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
        <label htmlFor={id} className="mb-1.5 block text-[12px] font-medium text-[#424245]">
          {label}
          {optional && <span className="ml-1 font-normal text-[#86868B]">(Optional)</span>}
        </label>
      )}
      <select
        id={id}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : helperText ? helperId : undefined}
        className={[
          'w-full rounded-[10px] border bg-white px-3 text-[#1D1D1F] transition-[border-color,box-shadow] duration-150 focus:outline-none focus:ring-[3px] disabled:cursor-not-allowed disabled:bg-[#F5F5F7] disabled:text-[#86868B]',
          compact ? 'h-[36px] text-[14px]' : 'h-[42px] text-[15px]',
          error
            ? 'border-[#B42318] focus:border-[#B42318] focus:ring-[#B42318]/15'
            : 'border-[#D2D2D7] hover:border-[#86868B] focus:border-[#0071E3] focus:ring-[#0071E3]/20',
          className,
        ].join(' ')}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-[12px] text-[#B42318]">
          {error}
        </p>
      )}
      {helperText && !error && (
        <p id={helperId} className="mt-1.5 text-[12px] text-[#86868B]">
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
        <label htmlFor={id} className="mb-1.5 block text-[12px] font-medium text-[#424245]">
          {label}
          {optional && <span className="ml-1 font-normal text-[#86868B]">(Optional)</span>}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : helperText ? helperId : undefined}
        className={[
          'w-full rounded-[10px] border bg-white px-3.5 py-2.5 text-[15px] leading-relaxed text-[#1D1D1F] placeholder:text-[#86868B] transition-[border-color,box-shadow] duration-150 focus:outline-none focus:ring-[3px]',
          error
            ? 'border-[#B42318] focus:border-[#B42318] focus:ring-[#B42318]/15'
            : 'border-[#D2D2D7] hover:border-[#86868B] focus:border-[#0071E3] focus:ring-[#0071E3]/20',
          className,
        ].join(' ')}
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-[12px] text-[#B42318]">
          {error}
        </p>
      )}
      {helperText && !error && (
        <p id={helperId} className="mt-1.5 text-[12px] text-[#86868B]">
          {helperText}
        </p>
      )}
    </div>
  );
}
