const shapes = {
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  calendar:
    'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-12 4h1m3 0h1m3 0h1m-9 3h1m3 0h1',
  check: 'm4 12 5 5L20 6',
  chevron: 'm9 5 7 7-7 7',
  close: 'm6 6 12 12M18 6 6 18',
  document: 'M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6',
  folder: 'M3 19V6h7l2 2h8v4M3 19l3-8h16l-3 8H3z',
  history: 'M8 5H5v16h14V5h-3m-8 9h8m-8 3h6M8 9V4h2a2 2 0 0 1 4 0h2v5H8z',
  lab: 'm9 3 6 3-4 7-4-2zm1 9a4.5 4.5 0 0 1 1 8m-6 0h13M5 17h5m2-13 1-2m-8 20h14',
  phone:
    'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm-2 3h14M5 18h14m-8 2h2',
  pill: 'M4 12 12 4a5 5 0 0 1 7 7l-8 8a5 5 0 0 1-7-7zm4-4 7 7',
  upload: 'M4 15v5h16v-5m-8 2V4m-5 5 5-5 5 5',
} as const;

export function LandingIcon({ name }: { name: keyof typeof shapes }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="landing-icon"
    >
      <path d={shapes[name]} />
    </svg>
  );
}
