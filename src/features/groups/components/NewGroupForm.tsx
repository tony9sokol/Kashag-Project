import { useState, type FormEvent } from 'react'
import { canAddGroup, MAXIMUM_GROUP_COUNT, type Group } from '../group'

interface NewGroupFormProps {
  groups: Group[]
  addGroup: (groupName: string) => void
}

export function NewGroupForm({ groups, addGroup }: NewGroupFormProps) {
  const [newGroupName, setNewGroupName] = useState('')
  const isAddAllowed = canAddGroup(groups, newGroupName)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!isAddAllowed) return
    addGroup(newGroupName)
    setNewGroupName('')
  }

  return (
    <form className="inline-form" onSubmit={handleSubmit}>
      <input
        aria-label="שם קבוצה חדשה"
        placeholder={`שם קבוצה (עד ${MAXIMUM_GROUP_COUNT} קבוצות)`}
        value={newGroupName}
        onChange={(event) => setNewGroupName(event.target.value)}
      />
      <button type="submit" disabled={!isAddAllowed}>
        הוספה
      </button>
    </form>
  )
}
