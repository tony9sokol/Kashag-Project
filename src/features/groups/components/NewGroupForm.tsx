import { useState, type FormEvent } from 'react'
import { canAddGroup, MAXIMUM_GROUP_COUNT } from '../groupListReducer'

interface NewGroupFormProps {
  groupNames: string[]
  addGroup: (groupName: string) => void
}

export function NewGroupForm({ groupNames, addGroup }: NewGroupFormProps) {
  const [newGroupName, setNewGroupName] = useState('')
  const isAddAllowed = canAddGroup(groupNames, newGroupName)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!isAddAllowed) return
    addGroup(newGroupName)
    setNewGroupName('')
  }

  return (
    <form className="new-group-form" onSubmit={handleSubmit}>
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
