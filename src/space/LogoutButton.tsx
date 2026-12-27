import { ConfirmButton } from '../components/ConfirmButton'
import { forgetSpaceCode, readSpaceCode } from './spaceCode'

export function LogoutButton() {
  const spaceCode = readSpaceCode()
  if (!spaceCode) return null
  return (
    <>
      <p className="hint-text">קוד צוות: {spaceCode}. כדי לחזור אחרי יציאה צריך את הקוד ואינטרנט.</p>
      <ConfirmButton
        label="יציאה מהצוות"
        confirmationLabel="לצאת?"
        onConfirm={() => {
          forgetSpaceCode()
          window.location.reload()
        }}
      />
    </>
  )
}
