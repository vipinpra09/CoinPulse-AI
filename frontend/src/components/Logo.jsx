export function CoinPulseLogo({ className = 'h-8 w-8' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="14" fill="#0B111E" stroke="#2A2418" strokeWidth="1.5" />
      <path
        d="M46 18.5A18 18 0 0 0 15.2 29.5"
        stroke="#2563EB"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M15.2 34.5A18 18 0 0 0 46 45.5"
        stroke="#2563EB"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M41.5 22.5A12 12 0 0 0 21 29.5"
        stroke="#06B6D4"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <path
        d="M21 34.5A12 12 0 0 0 41.5 41.5"
        stroke="#06B6D4"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <path
        d="M15 32H26L29.5 23L34.5 41L38 32H49"
        stroke="#22D3EE"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
