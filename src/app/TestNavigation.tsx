import { NavLink } from 'react-router'
import type { Role } from '../space/login'
import { useRole } from '../space/roleContext'

const STAFF_SECTIONS = [
  { path: 'timer', label: 'טיימר' },
  { path: 'names', label: 'שמות' },
  { path: 'strength', label: 'כוח' },
  { path: 'results', label: 'תוצאות' },
  { path: 'settings', label: 'הגדרות' },
]

const COMMANDER_SECTIONS = [
  { path: 'names', label: 'שמות' },
  { path: 'strength', label: 'כוח' },
  { path: 'scores', label: 'ציונים' },
]

const SECTIONS_BY_ROLE: Record<Role, typeof STAFF_SECTIONS> = { staff: STAFF_SECTIONS, commander: COMMANDER_SECTIONS }

export function TestNavigation() {
  const sections = SECTIONS_BY_ROLE[useRole()]
  return (
    <nav className="bottom-navigation" aria-label="מסכי המבחן">
      {sections.map((section) => (
        <NavLink key={section.path} to={section.path} className="navigation-link">
          {section.label}
        </NavLink>
      ))}
    </nav>
  )
}
