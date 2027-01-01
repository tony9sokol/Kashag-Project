import { afterEach, describe, expect, it, vi } from 'vitest'
import { RunTimerDatabase } from '../db/database'
import type { Soldier, Test } from '../db/schema'
import type { Remote, RemoteChange, RemoteSnapshot, SyncedRecord, SyncedTable } from './remote'
import { createOutbox } from './outbox'
import { applyRemoteSnapshot, startSync, stopTrackingLocalChanges, trackLocalChanges } from './syncDatabase'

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
        return Promise.resolve()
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
  openDatabases.forEach((database) => stopTrackingLocalChanges(database))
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

  it('never copies a clock measurement to the phone', async () => {
    const database = new RunTimerDatabase(`snapshot-${crypto.randomUUID()}`)
    openDatabases.push(database)
    const probe = { id: 'clock-probe-device', testId: 'clock-probe-' }
    await applyRemoteSnapshot(database, 'startWaves', {
      changes: [{ table: 'startWaves', id: probe.id, value: probe }],
      confirmedIds: null,
    })
    expect(await database.startWaves.count()).toBe(0)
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

class MemoryStorage {
  readonly items = new Map<string, string>()
  getItem = (key: string) => this.items.get(key) ?? null
  setItem = (key: string, value: string) => void this.items.set(key, value)
  removeItem = (key: string) => void this.items.delete(key)
}

const finish = { id: 'f1', testId: test.id, bib: 1, finishedAt: 5, deviceId: 'd1', deletedAt: null }

function closedDevice(name: string = crypto.randomUUID()): RunTimerDatabase {
  const database = new RunTimerDatabase(`offline-${name}`)
  openDatabases.push(database)
  return database
}

describe('a phone with no reception', () => {
  it('keeps and sends what it recorded before it could connect', async () => {
    const server = new FakeServer()
    await server.remoteFor(1).write([{ table: 'tests', id: test.id, value: { ...test } }])
    const database = closedDevice()
    trackLocalChanges(database, createOutbox(new MemoryStorage(), 'outbox'))
    await database.finishes.add(finish)
    await database.soldiers.add({ ...soldier, bib: 1 })

    stops.push(startSync(database, server.remoteFor(2)))
    await vi.waitFor(() => expect(server.writes.map((change) => change.id)).toEqual([test.id, 'f1', soldier.id]))
    expect(await database.finishes.count()).toBe(1)
    expect((await database.soldiers.get(soldier.id))?.bib).toBe(1)
    expect(await database.tests.count()).toBe(1)
  })

  it('keeps unsent changes after the app is closed and opened again', async () => {
    const storage = new MemoryStorage()
    const first = closedDevice('same')
    trackLocalChanges(first, createOutbox(storage, 'outbox'))
    await first.finishes.add(finish)
    stopTrackingLocalChanges(first)

    const server = new FakeServer()
    const reopened = first
    trackLocalChanges(reopened, createOutbox(storage, 'outbox'))
    stops.push(startSync(reopened, server.remoteFor(1)))
    await vi.waitFor(() => expect(server.writes.map((change) => change.id)).toEqual(['f1']))
    expect(await reopened.finishes.count()).toBe(1)
    await vi.waitFor(() => expect(storage.items.size).toBe(0))
  })

  it('does not bring back what it deleted before it could connect', async () => {
    const server = new FakeServer()
    const other = openDevice(server, 1)
    await other.finishes.add(finish)
    await vi.waitFor(() => expect(server.writes).toHaveLength(1))

    const database = closedDevice()
    await database.finishes.add(finish)
    trackLocalChanges(database, createOutbox(new MemoryStorage(), 'outbox'))
    await database.finishes.delete(finish.id)
    stops.push(startSync(database, server.remoteFor(2)))
    await vi.waitFor(() => expect(server.writes.at(-1)).toEqual({ table: 'finishes', id: 'f1', value: null }))
    expect(await database.finishes.count()).toBe(0)
    await vi.waitFor(async () => expect(await other.finishes.count()).toBe(0))
  })

  it('still removes what another phone deleted while this one was away', async () => {
    const server = new FakeServer()
    const database = closedDevice()
    await database.finishes.add(finish)
    trackLocalChanges(database, createOutbox(new MemoryStorage(), 'outbox'))
    stops.push(startSync(database, server.remoteFor(1)))
    await vi.waitFor(async () => expect(await database.finishes.count()).toBe(0))
  })

  it('keeps a change saved at the same moment an older copy arrives from the server', async () => {
    const database = new RunTimerDatabase(`sync-test-${crypto.randomUUID()}`)
    openDatabases.push(database)
    const outbox = trackLocalChanges(database, createOutbox(null, 'x'))
    await database.tests.add({ ...test, timerEndedAt: 5 })
    for (const change of outbox.list()) outbox.acknowledge(change)
    // "New measurement" is being saved while the server's answer to "end" is on its way in.
    const saving = database.tests.update(test.id, { timerEndedAt: null })
    const older: RemoteChange = { table: 'tests', id: test.id, value: { ...test, timerEndedAt: 5, name: 'x' } }
    await applyRemoteSnapshot(database, 'tests', { changes: [older], confirmedIds: null }, outbox)
    await saving
    expect((await database.tests.get(test.id))?.timerEndedAt).toBeNull()
    expect(outbox.list().map((change) => change.value?.timerEndedAt)).toEqual([null])
    stopTrackingLocalChanges(database)
  })

  it('sends again what failed to send', async () => {
    const server = new FakeServer()
    const remote = server.remoteFor(1)
    let failures = 1
    const flaky = {
      ...remote,
      write: (changes: Parameters<typeof remote.write>[0]) =>
        failures-- > 0 ? Promise.reject(new Error('offline')) : remote.write(changes),
    }
    const database = closedDevice()
    trackLocalChanges(database, createOutbox(new MemoryStorage(), 'outbox'))
    stops.push(startSync(database, flaky))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await database.finishes.add(finish)
    await new Promise((resolve) => setTimeout(resolve, 20))
    window.dispatchEvent(new Event('online'))
    await vi.waitFor(() => expect(server.writes.map((change) => change.id)).toEqual(['f1']))
  })
})
