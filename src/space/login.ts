import { spaceDatabaseName } from '../db/database'
import { readStoredValue, writeStoredValue } from '../lib/storage'
import { browserStorage, createOutbox, outboxKeyFor } from '../sync/outbox'

// 'staff' (מדא״גיות) use the whole app. 'commander' (מפק״צים) enter names and strength
// results and look up scores. firestore.rules enforces the same on the server.
export type Role = 'staff' | 'commander'

export interface Login {
  // Where the team's data is. The same for every password of the team, so replacing a
  // password keeps the tests and what is saved on the phones.
  space: string
  role: Role
  // Null on a phone that logged in with the team code, before there were passwords.
  password: string | null
}

interface StoredLogin extends Login {
  isActive: boolean
  wasReplaced?: boolean
}

const LOGIN_STORAGE_KEY = 'kashag.login'
// The only thing saved before there were passwords: the team code, which is the space id.
const SPACE_CODE_STORAGE_KEY = 'kashag.spaceCode'
const MINIMUM_PASSWORD_LENGTH = 4

export function readLogin(): Login | null {
  const stored = readStoredLogin()
  return stored?.isActive ? { space: stored.space, role: stored.role, password: stored.password } : null
}

export function saveLogin(login: Login): void {
  writeStoredValue(LOGIN_STORAGE_KEY, { ...login, isActive: true } satisfies StoredLogin)
  writeStoredValue(SPACE_CODE_STORAGE_KEY, login.space)
}

// The space and role stay on the phone, to know who entered changes that were not sent yet.
export function endLogin({ wasReplaced = false } = {}): void {
  const stored = readStoredLogin()
  if (stored)
    writeStoredValue(LOGIN_STORAGE_KEY, {
      ...stored,
      password: null,
      isActive: false,
      wasReplaced,
    } satisfies StoredLogin)
  writeStoredValue(SPACE_CODE_STORAGE_KEY, null)
}

export function wasPasswordReplaced(): boolean {
  const stored = readStoredLogin()
  return stored !== null && !stored.isActive && stored.wasReplaced === true
}

// Staff changes still waiting on this phone can only be sent by a staff login, and would be
// lost or stuck under a commander's.
export function hasUnsentStaffChanges(space: string): boolean {
  const stored = readStoredLogin()
  if (stored?.space === space && stored.role === 'commander') return false
  return createOutbox(browserStorage(), outboxKeyFor(spaceDatabaseName(space))).list().length > 0
}

// Passwords are typed on phones, so letter case and surrounding spaces do not matter.
export function normalizePassword(text: string): string {
  return text.trim().toLowerCase()
}

export function describePasswordProblem(password: string): string | null {
  if (password.length < MINIMUM_PASSWORD_LENGTH) return `הסיסמה צריכה להיות לפחות ${MINIMUM_PASSWORD_LENGTH} תווים`
  if (password.includes('/')) return 'הסיסמה לא יכולה להכיל /'
  return null
}

function readStoredLogin(): StoredLogin | null {
  const stored = readStoredValue(LOGIN_STORAGE_KEY) as StoredLogin | null
  if (stored && typeof stored.space === 'string') return stored
  const spaceCode = readStoredValue(SPACE_CODE_STORAGE_KEY)
  return typeof spaceCode === 'string' && spaceCode !== ''
    ? { space: spaceCode, role: 'staff', password: null, isActive: true }
    : null
}
