// Decorative: the page already says what the service is, so screen readers skip it.
export function Compass({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false" className={className}>
      <circle cx="50" cy="50" r="46" fill="#fff" stroke="#111" strokeWidth="4" />
      <circle cx="50" cy="50" r="38" fill="none" stroke="#ffc82e" strokeWidth="3" />
      <g stroke="#111" strokeWidth="2.5" strokeLinecap="round">
        <path d="M50 8v6M50 86v6M8 50h6M86 50h6" />
      </g>
      <g className="compass-needle">
        <path d="M50 16 61 50H39Z" fill="#c8102e" />
        <path d="M50 84 39 50h22Z" fill="#111" />
      </g>
      <circle cx="50" cy="50" r="4.5" fill="#ffc82e" stroke="#111" strokeWidth="2" />
    </svg>
  );
}
