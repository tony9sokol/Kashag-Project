import { describe, expect, it } from 'vitest'
import { createGroup, getGroupNames, MAXIMUM_GROUP_COUNT, type Group } from './group'
import { groupListReducer } from './groupListReducer'

function createGroups(groupNames: string[]): Group[] {
  return groupNames.map(createGroup)
}

describe('groupListReducer', () => {
  it('adds a trimmed group with no runners', () => {
    expect(groupListReducer([], { type: 'groupAdded', groupName: '  first ' })).toEqual([
      { name: 'first', runnerNames: [] },
    ])
  })

  it('ignores empty and duplicate names', () => {
    const groups = createGroups(['first'])
    expect(groupListReducer(groups, { type: 'groupAdded', groupName: ' ' })).toBe(groups)
    expect(groupListReducer(groups, { type: 'groupAdded', groupName: 'first' })).toBe(groups)
  })

  it('stops adding at the maximum group count', () => {
    const fullList = createGroups([...Array(MAXIMUM_GROUP_COUNT).keys()].map((index) => `group ${index}`))
    expect(groupListReducer(fullList, { type: 'groupAdded', groupName: 'extra' })).toBe(fullList)
  })

  it('removes a group', () => {
    const groups = groupListReducer(createGroups(['first', 'second']), { type: 'groupRemoved', groupName: 'first' })
    expect(getGroupNames(groups)).toEqual(['second'])
  })

  it('moves a group up', () => {
    const groups = groupListReducer(createGroups(['first', 'second', 'third']), {
      type: 'groupMovedUp',
      groupName: 'third',
    })
    expect(getGroupNames(groups)).toEqual(['first', 'third', 'second'])
  })

  it('renames a group and keeps its runners', () => {
    const groups: Group[] = [{ name: 'first', runnerNames: ['Dana'] }]
    const renamed = groupListReducer(groups, { type: 'groupRenamed', groupName: 'first', newGroupName: ' alpha ' })
    expect(renamed).toEqual([{ name: 'alpha', runnerNames: ['Dana'] }])
  })

  it('refuses a rename to an empty or taken name', () => {
    const groups = createGroups(['first', 'second'])
    expect(groupListReducer(groups, { type: 'groupRenamed', groupName: 'first', newGroupName: '' })).toBe(groups)
    expect(groupListReducer(groups, { type: 'groupRenamed', groupName: 'first', newGroupName: 'second' })).toBe(
      groups,
    )
  })

  it('replaces the runners of one group', () => {
    const groups = groupListReducer(createGroups(['first', 'second']), {
      type: 'runnerNamesReplaced',
      groupName: 'second',
      runnerNames: ['Dana', 'Noam'],
    })
    expect(groups).toEqual([
      { name: 'first', runnerNames: [] },
      { name: 'second', runnerNames: ['Dana', 'Noam'] },
    ])
  })
})
