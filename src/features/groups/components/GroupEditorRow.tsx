interface GroupEditorRowProps {
  groupName: string
  canMoveUp: boolean
  onRemove: () => void
  onMoveUp: () => void
}

export function GroupEditorRow({ groupName, canMoveUp, onRemove, onMoveUp }: GroupEditorRowProps) {
  return (
    <li className="group-editor-row">
      <bdi>{groupName}</bdi>
      <span className="group-editor-actions">
        <button type="button" disabled={!canMoveUp} onClick={onMoveUp} aria-label={`הזזת ${groupName} למעלה`}>
          ▲
        </button>
        <button type="button" className="danger" onClick={onRemove} aria-label={`מחיקת ${groupName}`}>
          מחיקה
        </button>
      </span>
    </li>
  )
}
