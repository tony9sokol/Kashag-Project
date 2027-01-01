import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc, type Firestore } from 'firebase/firestore'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFirestoreRemote } from '../src/sync/firestoreRemote'

const SPACE = 'old-team-code'
const TOKEN = 'a'.repeat(32)
const SOLDIER = {
  id: 's1',
  testId: 't1',
  name: 'דנה',
  teamId: 'team',
  gender: 'F',
  bib: null,
  notes: 'x',
  updatedAt: 1,
}

const environment = await initializeTestEnvironment({
  projectId: 'demo-kashag',
  firestore: { rules: readFileSync('firestore.rules', 'utf8') },
})

const phone = (uid: string) => environment.authenticatedContext(uid).firestore() as unknown as Firestore
const asServer = (run: (firestore: Firestore) => Promise<unknown>) =>
  environment.withSecurityRulesDisabled(async (context) => {
    await run(context.firestore() as unknown as Firestore)
  })
const register = (firestore: Firestore, uid: string, password: string) =>
  setDoc(doc(firestore, 'spaces', SPACE, 'members', uid), { password })

async function login(uid: string, password: string): Promise<Firestore> {
  const firestore = phone(uid)
  await register(firestore, uid, password)
  return firestore
}

beforeEach(async () => {
  await environment.clearFirestore()
  await asServer(async (firestore) => {
    await setDoc(doc(firestore, 'passwords', 'staff-pass'), { space: SPACE, role: 'staff' })
    await setDoc(doc(firestore, 'passwords', 'commander-pass'), { space: SPACE, role: 'commander' })
    await setDoc(doc(firestore, 'passwords', 'other-pass'), { space: 'other', role: 'staff' })
    await setDoc(doc(firestore, 'spaces', SPACE), { name: 'team' })
    await setDoc(doc(firestore, 'spaces', SPACE, 'tests', 't1'), { id: 't1', name: 'test' })
    await setDoc(doc(firestore, 'spaces', SPACE, 'soldiers', 's1'), SOLDIER)
    await setDoc(doc(firestore, 'spaces', SPACE, 'finishes', 'f1'), { id: 'f1', bib: 1 })
    // A phone from before there were passwords.
    await setDoc(doc(firestore, 'spaces', SPACE, 'members', 'legacy'), { joinedAt: 1 })
  })
})
afterAll(() => environment.cleanup())

describe('without a valid password', () => {
  it('knowing the old team code gives nothing, also on a phone that was logged in', async () => {
    for (const uid of ['stranger', 'legacy']) {
      const firestore = phone(uid)
      await assertFails(getDocs(collection(firestore, 'spaces', SPACE, 'soldiers')))
      await assertFails(updateDoc(doc(firestore, 'spaces', SPACE, 'soldiers', 's1'), { bib: 1 }))
      await assertFails(setDoc(doc(firestore, 'spaces', SPACE, 'members', uid), { joinedAt: 2 }))
      await assertFails(register(firestore, uid, SPACE))
      await assertFails(register(firestore, uid, 'other-pass'))
    }
  })

  it('passwords cannot be listed or changed', async () => {
    const firestore = await login('staff', 'staff-pass')
    await assertSucceeds(getDoc(doc(firestore, 'passwords', 'no-such-pass')))
    await assertFails(getDocs(collection(firestore, 'passwords')))
    await assertFails(setDoc(doc(firestore, 'passwords', 'mine'), { space: SPACE, role: 'staff' }))
    const commander = await login('commander', 'commander-pass')
    await assertFails(updateDoc(doc(commander, 'passwords', 'commander-pass'), { role: 'staff' }))
    await assertFails(getDoc(doc(commander, 'spaces', SPACE, 'members', 'staff')))
  })

  it('a phone is cut off as soon as its password is deleted, and returns with the new one', async () => {
    const firestore = await login('staff', 'staff-pass')
    const update = () => updateDoc(doc(firestore, 'spaces', SPACE, 'soldiers', 's1'), { bib: 4 })
    await assertSucceeds(update())
    await asServer(async (server) => {
      await deleteDoc(doc(server, 'passwords', 'staff-pass'))
      await setDoc(doc(server, 'passwords', 'new-pass'), { space: SPACE, role: 'staff' })
    })
    await assertFails(update())
    await assertFails(register(firestore, 'staff', 'staff-pass'))
    await assertSucceeds(register(firestore, 'staff', 'new-pass'))
    await assertSucceeds(update())
  })
})

describe('staff', () => {
  it('can do everything in their team, in the batches the app sends', async () => {
    const firestore = await login('staff', 'staff-pass')
    const remote = createFirestoreRemote(firestore, SPACE)
    await remote.write([
      ...Array.from({ length: 300 }, (_, i) => ({
        table: 'soldiers' as const,
        id: `n${i}`,
        value: { ...SOLDIER, id: `n${i}` },
      })),
      { table: 'finishes', id: 'f1', value: null },
      { table: 'tests', id: 't1', value: { id: 't1', name: 'renamed' } },
    ])
    expect((await getDocs(collection(firestore, 'spaces', SPACE, 'soldiers'))).size).toBe(301)
    await assertSucceeds(setDoc(doc(firestore, 'results', TOKEN), { spaceCode: SPACE }))
    await assertSucceeds(setDoc(doc(firestore, 'results', TOKEN, 'tests', 't1'), { id: 't1' }))
    await assertSucceeds(
      getDoc(
        doc(environment.unauthenticatedContext().firestore() as unknown as Firestore, 'results', TOKEN, 'tests', 't1'),
      ),
    )
  })
})

describe('commanders', () => {
  it('read the test and enter names and strength results', async () => {
    const firestore = await login('commander', 'commander-pass')
    for (const table of ['tests', 'teams', 'soldiers', 'startWaves', 'finishes'])
      await assertSucceeds(getDocs(collection(firestore, 'spaces', SPACE, table)))
    const soldier = doc(firestore, 'spaces', SPACE, 'soldiers', 's1')
    await assertSucceeds(
      updateDoc(soldier, { bib: 1, gender: 'M', testLevel: null, isPraying: true, startWaveId: 'w' }),
    )
    await assertSucceeds(updateDoc(soldier, { pushUps: 30, isPushUpsExempt: false, updatedAt: 2 }))
    await assertSucceeds(updateDoc(soldier, { sprintSeconds: 50, pullUps: 9, pressReps: 8, trapBarReps: 7 }))
  })

  it('cannot change or delete anything else, or show results to cadets', async () => {
    const firestore = await login('commander', 'commander-pass')
    const at = (table: string, id: string) => doc(firestore, 'spaces', SPACE, table, id)
    await assertFails(updateDoc(at('soldiers', 's1'), { name: 'אחר' }))
    await assertFails(updateDoc(at('soldiers', 's1'), { bib: 1, limitedFitnessLevel: 2 }))
    await assertFails(deleteDoc(at('soldiers', 's1')))
    await assertFails(updateDoc(at('tests', 't1'), { status: 'closed' }))
    await assertFails(deleteDoc(at('tests', 't1')))
    await assertFails(setDoc(at('finishes', 'f2'), { bib: 2 }))
    await assertFails(updateDoc(at('finishes', 'f1'), { finishedAt: 1 }))
    await assertFails(setDoc(at('startWaves', 'w1'), { startedAt: 1 }))
    await assertFails(setDoc(doc(firestore, 'results', TOKEN), { spaceCode: SPACE }))
    await assertFails(register(firestore, 'someone-else', 'commander-pass'))
  })

  it('send only their own fields, so an old copy does not undo the staff, and skip a removed soldier', async () => {
    const onDenied = vi.fn()
    const firestore = await login('commander', 'commander-pass')
    await asServer((server) => updateDoc(doc(server, 'spaces', SPACE, 'soldiers', 's1'), { name: 'שם מתוקן' }))
    const remote = createFirestoreRemote(firestore, SPACE, 'commander', onDenied)
    await remote.write([
      { table: 'soldiers', id: 'removed', value: { ...SOLDIER, id: 'removed', bib: 9 } },
      { table: 'soldiers', id: 's1', value: { ...SOLDIER, bib: 7 } },
      { table: 'teams', id: 'new-team', value: { id: 'new-team', name: 'ללא צוות' }, isNew: true },
      { table: 'soldiers', id: 'added', value: { ...SOLDIER, id: 'added' }, isNew: true },
    ])
    expect((await getDoc(doc(firestore, 'spaces', SPACE, 'soldiers', 's1'))).data()).toMatchObject({
      bib: 7,
      name: 'שם מתוקן',
    })
    expect((await getDocs(collection(firestore, 'spaces', SPACE, 'soldiers'))).size).toBe(2)
    expect(onDenied).not.toHaveBeenCalled()
    // Still marked new after the server already has it and the staff changed it.
    await asServer((server) => updateDoc(doc(server, 'spaces', SPACE, 'soldiers', 'added'), { name: 'תוקן' }))
    await remote.write([{ table: 'soldiers', id: 'added', value: { ...SOLDIER, id: 'added', bib: 3 }, isNew: true }])
    expect((await getDoc(doc(firestore, 'spaces', SPACE, 'soldiers', 'added'))).data()).toMatchObject({
      bib: 3,
      name: 'תוקן',
    })
  })

  it('report a refusal once their password is deleted', async () => {
    const onDenied = vi.fn()
    const firestore = await login('commander', 'commander-pass')
    await asServer((server) => deleteDoc(doc(server, 'passwords', 'commander-pass')))
    const remote = createFirestoreRemote(firestore, SPACE, 'commander', onDenied)
    await expect(remote.write([{ table: 'soldiers', id: 's1', value: { ...SOLDIER, bib: 7 } }])).rejects.toThrow()
    expect(onDenied).toHaveBeenCalled()
  })
})
