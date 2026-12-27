import { NavLink } from 'react-router'
import { Icon, type IconName } from '../components/Icon'

const TEST_SECTIONS: Array<{ path: string; label: string; icon: IconName }> = [
  { path: 'timer', label: 'טיימר', icon: 'timer' },
  { path: 'names', label: 'שמות', icon: 'names' },
  { path: 'strength', label: 'כוח', icon: 'strength' },
  { path: 'results', label: 'תוצאות', icon: 'results' },
  { path: 'settings', label: 'חיילים', icon: 'soldiers' },
]

export function TestNavigation({ unnamedCount }: { unnamedCount: number }) {
  return (
    <nav className="bottom-navigation" aria-label="מסכי המבחן">
      {TEST_SECTIONS.map((section) => (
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
