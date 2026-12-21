/** A tick made with a pen, drawn as it appears. */
export const DrawnTick = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <path
      className="tick"
      pathLength="1"
      d="M3.6 13.4C6 15 7.8 17.2 9.2 20 12 13.6 15.6 8.4 21 4.2"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
