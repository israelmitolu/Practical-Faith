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

/** An open Bible with a ribbon */
export const BibleIcon = drawn(
  <path d="M14 7.2C10.8 5 7 4.5 3.2 5.2 2.9 11 2.9 16.6 3.1 22.2 7 21.6 10.8 22.1 14.1 24.2 17.3 22 21.1 21.5 24.9 22.1 25.2 16.4 25.1 10.8 24.8 5.1 21 4.5 17.2 5 14 7.2ZM14 7.2C14.2 12.8 14.2 18.4 14.1 24.2M18.6 5.4C18.7 8 18.7 10.4 18.6 13L20.2 11.7 21.7 12.9C21.8 10.2 21.8 7.6 21.7 5" />
);

/** Someone, head and shoulders */
export const ProfileIcon = drawn(
  <path d="M18.9 9.1C18.8 12 16.7 14 13.9 13.9 11.1 13.8 9 11.7 9.2 8.8 9.4 6 11.5 4 14.2 4.1 17 4.2 19.1 6.4 18.8 9.5M4.3 24.1C4.6 19.6 8.4 17.1 13.8 17.2 19.4 17.2 23.3 19.5 23.8 23.9 17.4 24.5 10.8 24.5 4.3 24.1Z" />
);
