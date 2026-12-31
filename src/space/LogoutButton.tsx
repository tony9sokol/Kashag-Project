import { ConfirmButton } from '../components/ConfirmButton'
import { endLogin, readLogin, type Role } from './login'

const ROLE_LABELS: Record<Role, string> = { staff: 'מדא״גיות', commander: 'מפק״צים' }

export function LogoutButton() {
  const login = readLogin()
  if (!login) return null
  return (
    <div className="logout-row">
      <span className="hint-text">כניסה של {ROLE_LABELS[login.role]}</span>
      <ConfirmButton
        className="small-button"
        label="יציאה"
        confirmationLabel="לצאת?"
        onConfirm={() => {
          endLogin()
          window.location.reload()
        }}
      />
    </div>
  )
}
