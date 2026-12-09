import { afterEach, describe, expect, it, vi } from 'vitest'
import { RunTimerDatabase } from '../db/database'
import type { Soldier, Test } from '../db/schema'
import type { Remote, RemoteChange, RemoteSnapshot, SyncedRecord, SyncedTable } from './remote'
import { applyRemoteSnapshot, startSync } from './syncDatabase'

class FakeServer {
  readonly tables = new Map<SyncedTable, Map<string, SyncedRecord>>()
  readonly writes: RemoteChange[] = []
  private readonly listeners: Array<{ device: number; table: SyncedTable; notify: (s: RemoteSnapshot) => void }> = []

  remoteFor(device: number): Remote {
    return {
      write: (changes) => {
        this.writes.push(...changes)
        for (const change of changes) {
          const table = this.tableOf(change.table)
          if (change.value) table.set(change.id, structuredClone(change.value))
          else table.delete(change.id)
        }
        // Firestore does not echo a device's own writes back to it as data changes.
        for (const listener of this.listeners)
          if (listener.device !== device) {
            const forTable = changes.filter((change) => change.table === listener.table)
            if (forTable.length > 0) listener.notify({ changes: forTable, confirmedIds: null })
          }
      },
      subscribe: (table, notify) => {
        const listener = { device, table, notify }
        this.listeners.push(listener)
        const existing = [...this.tableOf(table).values()].map((value) => ({ table, id: value.id, value }))
        notify({ changes: existing, confirmedIds: new Set(this.tableOf(table).keys()) })
        return () => this.listeners.splice(this.listeners.indexOf(listener), 1)
      },
    }
  }

  private tableOf(table: SyncedTable): Map<string, SyncedRecord> {
    if (!this.tables.has(table)) this.tables.set(table, new Map())
    return this.tables.get(table)!
  }
}

const test: Test = {
  id: 'test-1',
  name: 'כש"ג אמצע',
  kind: 'alon',
  status: 'open',
  createdAt: 1,
  timerDeviceId: null,
  timerEndedAt: null,
}

const soldier: Soldier = {
  id: 'soldier-1',
  testId: test.id,
  bib: null,
  name: 'עומר חממי',
  teamId: 'team-3',
  gender: 'M',
  isPraying: true,
  limitedFitnessLevel: null,
  updatedAt: 1,
}

let openDatabases: RunTimerDatabase[] = []
let stops: Array<() => void> = []

function openDevice(server: FakeServer, device: number): RunTimerDatabase {
  const database = new RunTimerDatabase(`sync-test-${device}-${crypto.randomUUID()}`)
  openDatabases.push(database)
  stops.push(startSync(database, server.remoteFor(device)))
  return database
}

afterEach(async () => {
  stops.forEach((stop) => stop())
  await Promise.all(openDatabases.map((database) => database.delete()))
  openDatabases = []
  stops = []
})

describe('startSync', () => {
  it('shows a test created on one phone on the other phone', async () => {
    const server = new FakeServer()
    const measuring = openDevice(server, 1)
    const naming = openDevice(server, 2)
    await measuring.tests.add(test)
    await measuring.finishes.add({ id: 'f1', testId: test.id, bib: 1, finishedAt: 5, deviceId: 'd1', deletedAt: null })
    await vi.waitFor(async () => {
      expect(await naming.tests.get(test.id)).toEqual(test)
      expect(await naming.finishes.count()).toBe(1)
    })
  })

  it('sends a name assigned on the second phone back to the measuring phone', async () => {
    const server = new FakeServer()
    const measuring = openDevice(server, 1)
    const naming = openDevice(server, 2)
    await measuring.soldiers.add(soldier)
    await vi.waitFor(async () => expect(await naming.soldiers.get(soldier.id)).toBeDefined())
    await naming.soldiers.update(soldier.id, { bib: 7 })
    await vi.waitFor(async () => expect((await measuring.soldiers.get(soldier.id))?.bib).toBe(7))
  })

  it('removes a soldier deleted on another phone', async () => {
    const server = new FakeServer()
    const first = openDevice(server, 1)
    const second = openDevice(server, 2)
    await first.soldiers.add(soldier)
    await vi.waitFor(async () => expect(await second.soldiers.count()).toBe(1))
    await first.soldiers.where('testId').equals(test.id).delete()
    await vi.waitFor(async () => expect(await second.soldiers.count()).toBe(0))
  })

  it('does not send changes that came from the other phone back to the server', async () => {
    const server = new FakeServer()
    const first = openDevice(server, 1)
    const second = openDevice(server, 2)
    await first.soldiers.add(soldier)
    await vi.waitFor(async () => expect(await second.soldiers.count()).toBe(1))
    expect(server.writes).toHaveLength(1)
  })

  it('downloads what is already on the server when a phone logs in', async () => {
    const server = new FakeServer()
    const first = openDevice(server, 1)
    await first.tests.add(test)
    await first.soldiers.add(soldier)
    await vi.waitFor(() => expect(server.writes).toHaveLength(2))
    const late = openDevice(server, 2)
    await vi.waitFor(async () => {
      expect(await late.tests.count()).toBe(1)
      expect(await late.soldiers.count()).toBe(1)
    })
  })
})

describe('applyRemoteSnapshot', () => {
  it('keeps a record this phone just created even if the server list was taken before it', async () => {
    const server = new FakeServer()
    const database = openDevice(server, 1)
    await database.soldiers.add(soldier)
    await applyRemoteSnapshot(database, 'soldiers', { changes: [], confirmedIds: new Set() })
    expect(await database.soldiers.count()).toBe(1)
  })

  it('drops local records the server no longer has once the server confirms its full list', async () => {
    const database = new RunTimerDatabase(`snapshot-${crypto.randomUUID()}`)
    openDatabases.push(database)
    await database.soldiers.bulkAdd([soldier, { ...soldier, id: 'soldier-2' }])
    await applyRemoteSnapshot(database, 'soldiers', { changes: [], confirmedIds: new Set(['soldier-1']) })
    expect(await database.soldiers.toCollection().primaryKeys()).toEqual(['soldier-1'])
  })

  it('reports ready once every table was downloaded', async () => {
    const server = new FakeServer()
    const first = openDevice(server, 1)
    await first.tests.add(test)
    await vi.waitFor(() => expect(server.writes).toHaveLength(1))
    const database = new RunTimerDatabase(`ready-${crypto.randomUUID()}`)
    openDatabases.push(database)
    const onReady = vi.fn()
    stops.push(startSync(database, server.remoteFor(9), onReady))
    await vi.waitFor(() => expect(onReady).toHaveBeenCalledOnce())
    expect(await database.tests.count()).toBe(1)
  })
})
