import type { ReactNode } from "react";

/* Navigation icons, drawn with the same pen as the faces. */

export type Icon = (props: { className?: string }) => JSX.Element;

const drawn = (children: ReactNode): Icon => {
  const DrawnIcon: Icon = ({ className }) => (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
  return DrawnIcon;
};

/** A house */
export const HomeIcon = drawn(
  <path d="M3 13.6C6.8 10.4 10.4 7.2 13.9 3.6 17.6 7 21.2 10.2 25.1 13.2M5.9 11.4C5.7 15.6 5.8 19.8 6.1 24 11.4 24.4 16.6 24.3 22 23.9 22.3 19.6 22.2 15.4 22 11.2M11.2 24C11 21.2 11 18.6 11.3 16 13.2 15.6 15 15.6 16.8 15.9 17.1 18.6 17 21.2 16.8 23.9" />
);

/** A magnifying glass */
export const ExploreIcon = drawn(
  <path d="M19 12.4C18.8 16.4 15.8 19.2 12 19 7.8 18.8 4.6 15.8 4.9 11.6 5.2 7.6 8.2 4.5 12.2 4.7 16.4 4.9 19.4 8.2 18.9 13M17.3 17.6C19.4 19.4 21.8 21.6 24 24" />
);

/** A pencil */
export const AddIcon = drawn(
  <path d="M4 24.2 5.9 17.8C10.4 13 14.8 8.4 19.4 4 21.2 3.4 24.6 6.6 24.2 8.6 19.8 13.2 15 17.8 10.4 22.2L4 24.2ZM16.6 6.8 21.4 11.4M6.2 18C8 18.6 9.6 20.2 10.2 22" />
);

/** A notebook with a heart on it */
export const MineIcon = drawn(
  <path d="M6.4 3.8C11.8 3.3 17.2 3.4 22.6 3.7 23 10.6 23 17.4 22.7 24.3 17.2 24.7 11.8 24.6 6.3 24.2 6 17.4 6.1 10.6 6.4 3.8ZM3.6 9 8.2 8.8M3.6 18.8 8.2 18.6M14.9 17.6C11.8 15.4 10.6 13.4 11.4 11.6 12.4 9.8 14.4 10.4 14.8 12.2 15.6 10.2 18 10 18.6 11.8 19 13.6 17.4 15.6 14.9 17.6Z" />
);
