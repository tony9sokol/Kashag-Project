import { createContext, useContext } from 'react'
import type { Role } from './login'

// Without a team login (local development) the phone's holder can do everything.
export const RoleContext = createContext<Role>('staff')

export function useRole(): Role {
  return useContext(RoleContext)
}
