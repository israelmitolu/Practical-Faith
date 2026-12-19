/** A watering can, drawn. Water leaves it from the top left. */
export const WateringCan = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 104 84"
    className={className}
    fill="none"
    stroke="rgb(var(--foreground))"
    strokeWidth="2.3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <g fill="var(--mark)" stroke="none" transform="translate(2 1.8)">
      <path d="M44 34C54 31 72 31 83 34L86 73C74 77 52 77 41 73Z" />
      <path d="M43 62C31 56 26 42 20 26L26 22C32 34 37 43 44 47Z" />
      <path d="M9 27.6 27.4 14.4 31.6 19.6 12.6 33.4Z" />
    </g>
    <path d="M52 32C52 10 75 9 76.4 31.6M57 31.4C58 16.6 70 16.4 71.2 31.2" />
    <path d="M84 41C104 37 105 67 86 66M84.6 47.4C95 45.6 95.4 60.6 85.6 60" />
    <path d="M44 34C54 31 72 31 83 34L86 73C74 77 52 77 41 73Z" />
    <path d="M44 34C51 38.4 75 38.6 83 34" />
    <path d="M43 62C31 56 26 42 20 26L26 22C32 34 37 43 44 47" />
    <path d="M9 27.6 27.4 14.4 31.6 19.6 12.6 33.4Z" />
    <path d="M42.4 66.6C54 69.6 74 69.6 85.4 66.4" opacity=".45" />
  </svg>
);
