import { NavLink } from 'react-router'

const TEST_SECTIONS = [
  { path: 'timer', label: 'טיימר' },
  { path: 'roster', label: 'רישום' },
  { path: 'station', label: 'תחנה' },
  { path: 'results', label: 'תוצאות' },
  { path: 'settings', label: 'הגדרות' },
]

export function TestNavigation() {
  return (
    <nav className="bottom-navigation" aria-label="מסכי המבחן">
      {TEST_SECTIONS.map((section) => (
        <NavLink key={section.path} to={section.path} className="navigation-link">
          {section.label}
        </NavLink>
      ))}
    </nav>
  )
}
