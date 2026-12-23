import { useId } from 'react';

export function BrandLogo({ className = 'h-6 w-6' }) {
  const id = useId();
  const bgId = `brand-bg-${id}`;
  const maskId = `brand-mask-${id}`;

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={bgId} x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2A2A2D" />
          <stop offset="1" stopColor="#141416" />
        </linearGradient>
        <mask id={maskId}>
          <rect width="100" height="100" fill="#FFFFFF" />
          <path d="M61.5 27.5H69.5V46L65.5 42.4L61.5 46V27.5Z" fill="#000000" />
        </mask>
      </defs>
      <rect width="100" height="100" rx="22.5" fill={`url(#${bgId})`} />
      <rect
        x="0.75"
        y="0.75"
        width="98.5"
        height="98.5"
        rx="21.75"
        stroke="#FFFFFF"
        strokeOpacity="0.12"
        strokeWidth="1.5"
      />
      <g mask={`url(#${maskId})`} fill="#FFFFFF">
        <path d="M47.6 31.8C40.6 27.8 31.2 27.8 24.9 30.8C23.7 31.4 23 32.5 23 33.8V67.4C23 69.1 24.7 70.2 26.3 69.5C32.1 67 40.3 67.2 47.6 71V31.8Z" />
        <path d="M52.4 31.8C59.4 27.8 68.8 27.8 75.1 30.8C76.3 31.4 77 32.5 77 33.8V67.4C77 69.1 75.3 70.2 73.7 69.5C67.9 67 59.7 67.2 52.4 71V31.8Z" />
      </g>
    </svg>
  );
}
