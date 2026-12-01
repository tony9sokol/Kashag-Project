import '@fontsource/heebo/hebrew-400.css'
import '@fontsource/heebo/hebrew-500.css'
import '@fontsource/heebo/hebrew-700.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { appRoutes } from './app/routes'
import { ToastProvider } from './components/toast/ToastProvider'
import { requestPersistentStorage } from './lib/persistentStorage'
import './styles/app.css'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Missing root element')

void requestPersistentStorage()

createRoot(rootElement).render(
  <StrictMode>
    <ToastProvider>
      <RouterProvider router={createBrowserRouter(appRoutes, { basename: import.meta.env.BASE_URL })} />
    </ToastProvider>
  </StrictMode>,
)
