// Both subsets: the Hebrew one has no digits, and the app is mostly times and numbers.
import '@fontsource/heebo/300.css'
import '@fontsource/heebo/400.css'
import '@fontsource/heebo/500.css'
import '@fontsource/heebo/700.css'
import '@fontsource/heebo/800.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { appRoutes, commanderRoutes } from './app/routes'
import { ToastProvider } from './components/toast/ToastProvider'
import { requestPersistentStorage } from './lib/persistentStorage'
import { readResultsTokenFromPath } from './publish/resultsLink'
import { CadetResultsPage } from './screens/cadets/CadetResultsPage'
import { connectSpace, findLogin } from './space/connectSpace'
import { LoginScreen } from './space/LoginScreen'
import { endLogin, readLogin, saveLogin, wasPasswordReplaced } from './space/login'
import { RoleContext } from './space/roleContext'
import { isFirebaseConfigured } from './sync/firebaseConfig'
import './styles/app.css'
import './styles/screens.css'
import './styles/cadets.css'

// The app started, so a later deploy may again clear the offline cache once (see index.html).
sessionStorage.removeItem('kashag.reloadedAfterUpdate')

// A file loaded on demand, like the Excel library, can be gone after a deploy while the page
// stays open. Reload to the current version instead of failing; saved tests are not affected.
window.addEventListener('vite:preloadError', (event) => {
  if (sessionStorage.getItem('kashag.reloadedAfterUpdate')) return
  event.preventDefault()
  sessionStorage.setItem('kashag.reloadedAfterUpdate', '1')
  window.location.reload()
})

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Missing root element')

// A cadet opening the results link sees only that page: no team login, no local database.
const cadetResultsToken = readResultsTokenFromPath(window.location.pathname)

if (!cadetResultsToken) void requestPersistentStorage()

const login = isFirebaseConfigured() && !cadetResultsToken ? readLogin() : null
if (login)
  connectSpace(login, () => {
    endLogin({ wasReplaced: true })
    window.location.reload()
  })
const role = login?.role ?? 'staff'

createRoot(rootElement).render(
  <StrictMode>
    {cadetResultsToken ? (
      <CadetResultsPage token={cadetResultsToken} />
    ) : isFirebaseConfigured() && !login ? (
      <LoginScreen
        findLogin={findLogin}
        wasReplaced={wasPasswordReplaced()}
        onLogin={(found) => {
          saveLogin(found)
          window.location.reload()
        }}
      />
    ) : (
      <RoleContext value={role}>
        <ToastProvider>
          <RouterProvider
            router={createBrowserRouter(role === 'commander' ? commanderRoutes : appRoutes, {
              basename: import.meta.env.BASE_URL,
            })}
          />
        </ToastProvider>
      </RoleContext>
    )}
  </StrictMode>,
)
