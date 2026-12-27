import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

interface EmptyStateProps {
  message: string
  icon?: IconName
  children?: ReactNode
}

export function EmptyState({ message, icon, children }: EmptyStateProps) {
  return (
    <div className="empty-state">
      {icon && <Icon name={icon} size={32} strokeWidth={1.5} />}
      <p>{message}</p>
      {children}
    </div>
  )
}
