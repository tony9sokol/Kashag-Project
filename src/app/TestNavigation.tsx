import { NavLink } from 'react-router'
import { Icon, type IconName } from '../components/Icon'
import type { Role } from '../space/login'
import { useRole } from '../space/roleContext'

type Section = { path: string; label: string; icon: IconName }

const STAFF_SECTIONS: Section[] = [
  { path: 'timer', label: 'טיימר', icon: 'timer' },
  { path: 'names', label: 'שמות', icon: 'names' },
  { path: 'strength', label: 'כוח', icon: 'strength' },
  { path: 'results', label: 'תוצאות', icon: 'results' },
  { path: 'settings', label: 'חיילים', icon: 'soldiers' },
]

const COMMANDER_SECTIONS: Section[] = [
  { path: 'names', label: 'שמות', icon: 'names' },
  { path: 'strength', label: 'כוח', icon: 'strength' },
  { path: 'scores', label: 'ציונים', icon: 'search' },
]

const SECTIONS_BY_ROLE: Record<Role, Section[]> = { staff: STAFF_SECTIONS, commander: COMMANDER_SECTIONS }

export function TestNavigation({ unnamedCount }: { unnamedCount: number }) {
  const sections = SECTIONS_BY_ROLE[useRole()]
  return (
    <nav className="bottom-navigation" aria-label="מסכי המבחן">
      {sections.map((section) => (
        <NavLink key={section.path} to={section.path} className="navigation-link">
          <span className="navigation-icon">
            <Icon name={section.icon} size={24} />
            {/* Finish numbers still waiting for a name; the names screen says it in words. */}
            {section.path === 'names' && unnamedCount > 0 && (
              <span className="count-badge" aria-hidden="true">
                {unnamedCount}
              </span>
            )}
          </span>
          {section.label}
        </NavLink>
      ))}
    </nav>
  )
}
