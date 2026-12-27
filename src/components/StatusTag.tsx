import { Icon, type IconName } from './Icon'

export type StatusTone = 'pass' | 'fail' | 'wait' | 'none'

const TONE_ICONS: Record<StatusTone, IconName> = { pass: 'check', fail: 'close', wait: 'clock', none: 'clock' }

// A status is never colour alone: always an icon and a word too.
export function StatusTag({ tone, label }: { tone: StatusTone; label: string }) {
  return (
    <span className={`status-tag is-${tone}`}>
      <Icon name={TONE_ICONS[tone]} size={15} strokeWidth={2.4} />
      <span>{label}</span>
    </span>
  )
}
