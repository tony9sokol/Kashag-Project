import type { ReactNode } from 'react'

// Drawn in the code rather than loaded, so they always show with no reception.
const PATHS = {
  timer: (
    <>
      <circle cx="12" cy="13.5" r="7.5" />
      <path d="M12 13.5v-4M9.5 2.5h5M18.5 6l1.2 1.2" />
    </>
  ),
  names: <path d="M9 4 7 20M17 4l-2 16M4.5 9h16M3.5 15h16" />,
  strength: <path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12" />,
  results: <path d="M5 20v-7M12 20V5M19 20V10" />,
  soldiers: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5c2 .8 3.2 2.7 3.5 5.5" />
    </>
  ),
  // Right to left: back points right, forward points left.
  back: <path d="m9 5 7 7-7 7" />,
  forward: <path d="m15 5-7 7 7 7" />,
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3" />,
  cloud: <path d="M7 18.5a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 11a3.8 3.8 0 0 1-.5 7.500z" />,
  cloudDone: <path d="M7 18.5a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 11a3.8 3.8 0 0 1-.5 7.500zM9.5 14l2 2 3.5-3.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  undo: <path d="M9 5 4.5 9.5 9 14M5 9.500h9a5 5 0 0 1 0 10h-3" />,
  check: <path d="m5 12.5 4.5 4.500L19 7.5" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  upload: <path d="M12 16V4.500M7 9l5-5 5 5M4.5 19.500h15" />,
  download: <path d="M12 4.500V16M7 11.500l5 5 5-5M4.5 20h15" />,
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 7.500V12l3 2" />
    </>
  ),
  down: <path d="m6 9 6 6 6-6" />,
  help: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.7 9.500a2.4 2.4 0 1 1 3.4 2.300c-.8.4-1.1.9-1.1 1.700M12 16.500h.01" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
      <path d="M8 10.500V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.500v5M12 16h.01" />
    </>
  ),
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof PATHS

interface IconProps {
  name: IconName
  size?: number
  strokeWidth?: number
}

export function Icon({ name, size = 22, strokeWidth = 1.8 }: IconProps) {
  return (
    <svg
      className="icon"
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[name]}
    </svg>
  )
}
