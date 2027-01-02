/** A copper watering can. Water leaves it from the top left. Left alone, it gets a cobweb. */
export const WateringCan = ({ className, web = false }: { className?: string; web?: boolean }) => (
  <svg viewBox="0 0 104 84" className={className} fill="none" strokeLinecap="round" aria-hidden="true">
    <path d="M54.5 33C54.5 11 73 10 74 32" stroke="#7d4f33" strokeWidth="4.6" />
    <path d="M84 44C101 39 101 64.5 86 63.5" stroke="#7d4f33" strokeWidth="4.6" />
    <path d="M44 63C31 56 26 42 20 26L26 22C32 34 37 43 45 47Z" fill="#a26c48" />
    <path d="M9 27.6 27.4 14.4 31.6 19.6 12.6 33.400Z" fill="#7d4f33" />
    <path d="M9 27.6 27.4 14.4 28.8 16.2 10.2 29.600Z" fill="#d9ab88" />
    <path d="M44 34C54 31 72 31 83 34L86 73C74 77 52 77 41 73Z" fill="#b57d57" />
    <path d="M70 32.200C75 32.5 79.5 33 83 34L86 73C81.5 74.6 76.5 75.5 71.5 75.900Z" fill="#966140" />
    <path d="M48.5 38.5 46.5 69.5" stroke="#dcb497" strokeWidth="3.2" />
    <ellipse cx="63.5" cy="33.8" rx="19.5" ry="3.4" fill="#63402b" />
    <path d="M42 64.500C54 67.8 74 67.8 85.3 64.3" stroke="#7d4f33" strokeWidth="2" />
    {web && (
      <g stroke="#9ba8a3" strokeWidth="0.9">
        <path d="M44.500 35 25 24M44.500 35 30.500 34M44.500 35 36 44" />
        <path d="M38.500 31.600Q37.500 33.800 40.300 34.700 39.800 37 41.800 37.900M33.500 28.800Q32 32.500 36 34.400 36 38.500 39.400 40.500M28.800 26.100Q27 31.500 31.500 34.100 32.500 40 36.600 43.400" />
      </g>
    )}
  </svg>
);
