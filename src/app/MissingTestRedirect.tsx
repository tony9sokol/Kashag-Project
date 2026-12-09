import { useEffect } from 'react'
import { Navigate } from 'react-router'
import { useToast } from '../components/toast/toastContext'

// A test that is not on this phone (deleted, another team's, or an old link) sends the user
// back to the tests list with a short note, instead of a dead-end screen.
export function MissingTestRedirect() {
  const showToast = useToast()
  useEffect(() => showToast('המבחן לא נמצא, חזרה לרשימת המבחנים'), [showToast])
  return <Navigate to="/" replace />
}
