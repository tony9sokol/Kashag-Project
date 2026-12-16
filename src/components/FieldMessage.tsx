// The reason a form field cannot be saved, shown right under it.
export function FieldMessage({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <span id={id} className="field-message" role="alert">
      {message}
    </span>
  )
}
