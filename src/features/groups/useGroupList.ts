import { useMemo } from 'react'
import { usePersistentReducer } from '../../shared/usePersistentReducer'
import { createEmptyGroupList, groupListReducer, parseStoredGroupNames } from './groupListReducer'

const GROUP_LIST_STORAGE_KEY = 'runTimer.groups'

export function useGroupList() {
  const [groupNames, dispatch] = usePersistentReducer({
    storageKey: GROUP_LIST_STORAGE_KEY,
    reducer: groupListReducer,
    parseStoredState: parseStoredGroupNames,
    createInitialState: createEmptyGroupList,
  })

  const actions = useMemo(
    () => ({
      addGroup: (groupName: string) => dispatch({ type: 'groupAdded', groupName }),
      removeGroup: (groupName: string) => dispatch({ type: 'groupRemoved', groupName }),
      moveGroupUp: (groupName: string) => dispatch({ type: 'groupMovedUp', groupName }),
    }),
    [dispatch],
  )

  return { groupNames, ...actions }
}

export type GroupListActions = Omit<ReturnType<typeof useGroupList>, 'groupNames'>
