export function Logo({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <rect x="3" y="2" width="26" height="28" rx="6" fill={onDark ? "#3F95F0" : "#1261C9"} />
      <path d="M9 2v28" stroke="#FFC83D" strokeWidth="2.5" />
      <path
        d="M14 16.5l4 4 7-9"
        fill="none"
        stroke="#fff"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
