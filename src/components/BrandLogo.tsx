interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = 'h-8 w-8' }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Architectural squircle container */}
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="8"
        className="fill-slate-900 dark:fill-slate-800 stroke-slate-900 dark:stroke-slate-700"
        strokeWidth="1"
      />

      {/* Precision geometric P stem */}
      <rect x="9.25" y="8.5" width="3.5" height="15" rx="1.75" fill="#FFFFFF" />

      {/* Precision geometric P arch */}
      <path
        d="M11 10.25H16.75C19.1 10.25 21 12.15 21 14.5C21 16.85 19.1 18.75 16.75 18.75H11"
        stroke="#FFFFFF"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Cobalt link accent node aligned flush to bottom-right grid */}
      <circle cx="21" cy="21.75" r="1.75" className="fill-blue-500 dark:fill-blue-400" />
    </svg>
  );
}
