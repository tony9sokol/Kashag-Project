import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { clearDatabase } from './db/database'

afterEach(async () => {
  cleanup()
  window.localStorage.clear()
  await clearDatabase()
})
