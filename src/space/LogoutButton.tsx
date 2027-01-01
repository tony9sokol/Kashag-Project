import { ConfirmButton } from '../components/ConfirmButton'
import { endLogin, readLogin, type Role } from './login'

const ROLE_LABELS: Record<Role, string> = { staff: 'מדא״גיות', commander: 'מפק״צים' }

export function LogoutButton() {
  const login = readLogin()
  if (!login) return null
  return (
    <>
      <p className="hint-text">כניסה של {ROLE_LABELS[login.role]}. כדי לחזור אחרי יציאה צריך את הסיסמה ואינטרנט.</p>
      <ConfirmButton
        label="יציאה מהצוות"
        confirmationLabel="לצאת?"
        onConfirm={() => {
          endLogin()
          window.location.reload()
        }}
      />
    </>
  )
}
