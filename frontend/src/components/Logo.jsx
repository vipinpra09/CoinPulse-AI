export function CoinPulseLogo({ className = 'h-8 w-8' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="14" fill="#121216" stroke="#2A2418" strokeWidth="2" />
      <path
        d="M44 19.5A16.5 16.5 0 1 0 44 44.5"
        stroke="#D4AF37"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M22 32H28L31.5 23L36.5 41L40 32H48"
        stroke="#FBBF24"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
