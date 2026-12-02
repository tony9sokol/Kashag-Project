import '@fontsource/heebo/hebrew-400.css'
import '@fontsource/heebo/hebrew-500.css'
import '@fontsource/heebo/hebrew-700.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { appRoutes } from './app/routes'
import { ToastProvider } from './components/toast/ToastProvider'
import { requestPersistentStorage } from './lib/persistentStorage'
import { checkSpaceExists, connectSpace } from './space/connectSpace'
import { LoginScreen } from './space/LoginScreen'
import { readSpaceCode, saveSpaceCode } from './space/spaceCode'
import { isFirebaseConfigured } from './sync/firebaseConfig'
import './styles/app.css'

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

void requestPersistentStorage()

const spaceCode = isFirebaseConfigured() ? readSpaceCode() : null
if (spaceCode) connectSpace(spaceCode)

createRoot(rootElement).render(
  <StrictMode>
    {isFirebaseConfigured() && !spaceCode ? (
      <LoginScreen
        checkSpace={checkSpaceExists}
        onLogin={(code) => {
          saveSpaceCode(code)
          window.location.reload()
        }}
      />
    ) : (
      <ToastProvider>
        <RouterProvider router={createBrowserRouter(appRoutes, { basename: import.meta.env.BASE_URL })} />
      </ToastProvider>
    )}
  </StrictMode>,
)
