import type { ReactNode } from 'react';

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden
      fill="none"
      height="16"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
      width="16"
    >
      {children}
    </svg>
  );
}

export const UndoIcon = () => (
  <Icon>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </Icon>
);

export const RedoIcon = () => (
  <Icon>
    <path d="m15 14 5-5-5-5" />
    <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
  </Icon>
);

export const BoldIcon = () => (
  <Icon>
    <path d="M6 12h8a4 4 0 0 0 0-8H6z" />
    <path d="M6 12h9a4 4 0 0 1 0 8H6z" />
  </Icon>
);

export const ItalicIcon = () => (
  <Icon>
    <path d="M19 4h-9" />
    <path d="M14 20H5" />
    <path d="M15 4 9 20" />
  </Icon>
);

export const UnderlineIcon = () => (
  <Icon>
    <path d="M6 4v6a6 6 0 0 0 12 0V4" />
    <path d="M4 20h16" />
  </Icon>
);

export const StrikeIcon = () => (
  <Icon>
    <path d="M16 4H9a3 3 0 0 0-2.83 4" />
    <path d="M14 12a4 4 0 0 1 0 8H6" />
    <path d="M4 12h16" />
  </Icon>
);

export const LinkIcon = () => (
  <Icon>
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
  </Icon>
);

export const QuoteIcon = () => (
  <Icon>
    <path d="M7 7h4v4c0 3-1.5 5-4 6" />
    <path d="M15 7h4v4c0 3-1.5 5-4 6" />
  </Icon>
);

export const AlignLeftIcon = () => (
  <Icon>
    <path d="M4 6h16" />
    <path d="M4 12h10" />
    <path d="M4 18h14" />
  </Icon>
);

export const AlignCenterIcon = () => (
  <Icon>
    <path d="M4 6h16" />
    <path d="M7 12h10" />
    <path d="M5 18h14" />
  </Icon>
);

export const AlignRightIcon = () => (
  <Icon>
    <path d="M4 6h16" />
    <path d="M10 12h10" />
    <path d="M6 18h14" />
  </Icon>
);

export const BulletListIcon = () => (
  <Icon>
    <path d="M9 6h11" />
    <path d="M9 12h11" />
    <path d="M9 18h11" />
    <circle cx="4.5" cy="6" fill="currentColor" r="1" stroke="none" />
    <circle cx="4.5" cy="12" fill="currentColor" r="1" stroke="none" />
    <circle cx="4.5" cy="18" fill="currentColor" r="1" stroke="none" />
  </Icon>
);

export const OrderedListIcon = () => (
  <Icon>
    <path d="M10 6h10" />
    <path d="M10 12h10" />
    <path d="M10 18h10" />
    <path d="M4 5l1.5-1v5" />
    <path d="M4 15.5c0-.8.7-1.5 1.5-1.5s1.5.6 1.5 1.3c0 1.2-3 2-3 3.7h3" />
  </Icon>
);

export const ImageIcon = () => (
  <Icon>
    <rect height="16" rx="2" width="18" x="3" y="4" />
    <circle cx="9" cy="10" r="1.5" />
    <path d="m21 16-5-5-9 9" />
  </Icon>
);

export const VideoIcon = () => (
  <Icon>
    <rect height="14" rx="2" width="14" x="2" y="5" />
    <path d="m16 10 6-3.5v11L16 14" />
  </Icon>
);

export const DividerIcon = () => (
  <Icon>
    <path d="M3 12h18" />
    <path d="M8 6h8" />
    <path d="M8 18h8" />
  </Icon>
);
