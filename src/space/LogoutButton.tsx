import { ConfirmButton } from '../components/ConfirmButton'
import { forgetSpaceCode, readSpaceCode } from './spaceCode'

export function LogoutButton() {
  const spaceCode = readSpaceCode()
  if (!spaceCode) return null
  return (
    <div className="logout-row">
      <span className="hint-text">קוד צוות: {spaceCode}</span>
      <ConfirmButton
        className="small-button"
        label="יציאה"
        confirmationLabel="לצאת?"
        onConfirm={() => {
          forgetSpaceCode()
          window.location.reload()
        }}
      />
    </div>
  )
}
