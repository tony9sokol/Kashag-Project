import { useMemo } from 'react'
import { usePersistentReducer } from '../../shared/usePersistentReducer'
import { createEmptyGroupList, groupListReducer } from './groupListReducer'
import { GROUP_LIST_STORAGE_KEY, parseStoredGroups } from './groupStorage'

export function useGroupList() {
  const [groups, dispatch] = usePersistentReducer({
    storageKey: GROUP_LIST_STORAGE_KEY,
    reducer: groupListReducer,
    parseStoredState: parseStoredGroups,
    createInitialState: createEmptyGroupList,
  })

  const actions = useMemo(
    () => ({
      addGroup: (groupName: string) => dispatch({ type: 'groupAdded', groupName }),
      removeGroup: (groupName: string) => dispatch({ type: 'groupRemoved', groupName }),
      moveGroupUp: (groupName: string) => dispatch({ type: 'groupMovedUp', groupName }),
      renameGroup: (groupName: string, newGroupName: string) =>
        dispatch({ type: 'groupRenamed', groupName, newGroupName }),
      replaceRunnerNames: (groupName: string, runnerNames: string[]) =>
        dispatch({ type: 'runnerNamesReplaced', groupName, runnerNames }),
    }),
    [dispatch],
  )

  return { groups, ...actions }
}

export type GroupListActions = Omit<ReturnType<typeof useGroupList>, 'groups'>
