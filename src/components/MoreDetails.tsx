import { useState, type ReactNode } from 'react'
import { Icon } from './Icon'

interface MoreDetailsProps {
  // What is inside, or what was already filled in there.
  description: string
  // An error inside opens it, and it stays open while it is being fixed.
  hasError?: boolean
  children: ReactNode
}

// The optional part of a form, closed until needed.
export function MoreDetails({ description, hasError = false, children }: MoreDetailsProps) {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <details
      className="more-details"
      open={isOpen || hasError}
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
    >
      <summary>
        <span className="row-text">
          <span className="row-title">פרטים נוספים</span>
          <span className="detail-text">{description}</span>
        </span>
        <Icon name="down" size={20} />
      </summary>
      <div className="form">{children}</div>
    </details>
  )
}
