import { NavLink } from 'react-router'

const TEST_SECTIONS = [
  { path: 'timer', label: 'טיימר' },
  { path: 'names', label: 'שמות' },
  { path: 'roster', label: 'רישום' },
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
