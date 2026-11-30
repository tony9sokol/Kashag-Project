import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { canRenameGroup, type Group } from '../group'

interface GroupRenameFormProps {
  groups: Group[]
  groupName: string
  onRename: (newGroupName: string) => void
  onCancel: () => void
}

export function GroupRenameForm({ groups, groupName, onRename, onCancel }: GroupRenameFormProps) {
  const [newGroupName, setNewGroupName] = useState(groupName)
  const isRenameAllowed = canRenameGroup(groups, groupName, newGroupName)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isRenameAllowed) onRename(newGroupName)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') onCancel()
  }

  return (
    <form className="inline-form" onSubmit={handleSubmit}>
      <input
        aria-label={`שם חדש לקבוצה ${groupName}`}
        value={newGroupName}
        autoFocus
        onChange={(event) => setNewGroupName(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      <button type="submit" disabled={!isRenameAllowed}>
        שמירה
      </button>
      <button type="button" className="secondary" onClick={onCancel}>
        ביטול
      </button>
    </form>
  )
}
