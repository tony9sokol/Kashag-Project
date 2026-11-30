import { describe, expect, it } from 'vitest'
import { groupListReducer, MAXIMUM_GROUP_COUNT } from './groupListReducer'

describe('groupListReducer', () => {
  it('adds a trimmed group name', () => {
    expect(groupListReducer([], { type: 'groupAdded', groupName: '  first ' })).toEqual(['first'])
  })

  it('ignores empty and duplicate names', () => {
    const groupNames = ['first']
    expect(groupListReducer(groupNames, { type: 'groupAdded', groupName: ' ' })).toBe(groupNames)
    expect(groupListReducer(groupNames, { type: 'groupAdded', groupName: 'first' })).toBe(groupNames)
  })

  it('stops adding at the maximum group count', () => {
    const fullList = [...Array(MAXIMUM_GROUP_COUNT).keys()].map((index) => `group ${index}`)
    expect(groupListReducer(fullList, { type: 'groupAdded', groupName: 'extra' })).toBe(fullList)
  })

  it('removes a group', () => {
    expect(groupListReducer(['first', 'second'], { type: 'groupRemoved', groupName: 'first' })).toEqual(['second'])
  })

  it('moves a group up', () => {
    const reordered = groupListReducer(['first', 'second', 'third'], { type: 'groupMovedUp', groupName: 'third' })
    expect(reordered).toEqual(['first', 'third', 'second'])
  })
})
