import { expect, it, vi } from 'vitest'
import { writeStoredValue } from '../lib/storage'
import { createPasswordCheck } from './connectSpace'
import { endLogin, readLogin, saveLogin, wasPasswordReplaced } from './login'

it('keeps a phone that logged in with the team code logged in as staff', () => {
  writeStoredValue('kashag.spaceCode', 'team')
  expect(readLogin()).toEqual({ space: 'team', role: 'staff', password: null })
  endLogin({ wasReplaced: true })
  expect(readLogin()).toBeNull()
  expect(wasPasswordReplaced()).toBe(true)
})

it('forgets the password on logout', () => {
  saveLogin({ space: 'team', role: 'commander', password: 'secret-pass' })
  expect(readLogin()).toEqual({ space: 'team', role: 'commander', password: 'secret-pass' })
  endLogin()
  expect(readLogin()).toBeNull()
  expect(wasPasswordReplaced()).toBe(false)
  expect(JSON.stringify({ ...localStorage })).not.toContain('secret-pass')
})

it('ends the login only when the server refuses the password', async () => {
  const onReplaced = vi.fn()
  const settle = () => new Promise((resolve) => setTimeout(resolve))
  createPasswordCheck(() => Promise.reject(Object.assign(new Error(), { code: 'unavailable' })), onReplaced)()
  createPasswordCheck(() => Promise.resolve(), onReplaced)()
  await settle()
  expect(onReplaced).not.toHaveBeenCalled()
  createPasswordCheck(() => Promise.reject(Object.assign(new Error(), { code: 'permission-denied' })), onReplaced)()
  await settle()
  expect(onReplaced).toHaveBeenCalledOnce()
})
