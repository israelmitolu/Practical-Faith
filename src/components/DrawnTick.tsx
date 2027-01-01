/** A tick that draws itself as it appears. */
export const DrawnTick = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <path
      className="tick"
      pathLength="1"
      d="M4.5 12.5 9.5 17.5 19.5 7"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
