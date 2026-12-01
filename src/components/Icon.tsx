// Understated line icons (24px grid, 1.5 stroke). Hand-drawn for this project.
const PATHS: Record<string, React.ReactNode> = {
  tent: (
    <>
      <path d="M3 20 12 5l9 15H3Z" />
      <path d="M12 5v15M9 20l3-5 3 5" />
    </>
  ),
  pad: (
    <>
      <rect x="3" y="8" width="18" height="10" rx="1" />
      <path d="M3 12h18M7 8v10M12 8v10M17 8v10" />
    </>
  ),
  bear: (
    <>
      <rect x="4" y="7" width="16" height="13" rx="1" />
      <path d="M4 11h16M10 15h4M8 7V5h8v2" />
    </>
  ),
  pot: (
    <>
      <path d="M5 10h14v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4v-6Z" />
      <path d="M3 10h18M9 6c0-1 1-1 1-2M13 6c0-1 1-1 1-2" />
    </>
  ),
  flame: (
    <path d="M12 21c-4 0-6-2.5-6-5.5C6 11 10 9.5 10 5c3 1.5 4 4 4 6 1-1 1.5-2 1.5-3 2 1.5 2.5 4 2.5 6.5 0 3-2.5 6.5-6 6.5Z" />
  ),
  toilet: (
    <>
      <path d="M6 21V7l6-4 6 4v14H6Z" />
      <path d="M12 9.5v.01M10 21v-5h4v5" />
    </>
  ),
  water: <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z" />,
  route: (
    <>
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="6" r="2" />
      <path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6" strokeDasharray="2 2.5" />
    </>
  ),
  mountain: <path d="m2 20 7-12 4 6 2-3 7 9H2Z" />,
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="1" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  table: <path d="M3 9h18M5 9l-2 9M19 9l2 9M8 9v9M16 9v9M6 14h12" />,
  camera: (
    <>
      <path d="M3 8h4l2-3h6l2 3h4v12H3V8Z" />
      <circle cx="12" cy="14" r="3.5" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  bookmark: <path d="M6 3h12v18l-6-4.5L6 21V3Z" />,
  bookmarkFilled: <path d="M6 3h12v18l-6-4.5L6 21V3Z" fill="currentColor" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.5-4.5" />
    </>
  ),
  map: (
    <>
      <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" />
      <path d="M9 4v14M15 6v14" />
    </>
  ),
  paddle: (
    <>
      <path d="M4 20 15 9" />
      <path d="M15 9c1-3 3-5 5-5 0 2-2 4-5 5Z" />
      <path d="M3 21l2-2" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5v.01" />
    </>
  ),
  check: <path d="m5 12 4.5 4.5L19 7" />,
  external: <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />,
  shelter: (
    <>
      <path d="M3 11 12 4l9 7" />
      <path d="M5 10v10h14V10M10 20v-5h4v5" />
    </>
  ),
  compare: <path d="M8 4v16M16 4v16M3 8h5M16 16h5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
};

export function Icon({ name, className = "h-5 w-5", title }: { name: keyof typeof PATHS | string; className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
    >
      {title ? <title>{title}</title> : null}
      {PATHS[name] ?? PATHS.info}
    </svg>
  );
}
