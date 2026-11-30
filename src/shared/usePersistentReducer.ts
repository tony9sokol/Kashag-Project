import { useEffect, useReducer } from 'react'
import { readStoredValue, writeStoredValue } from './storage'

interface PersistentReducerOptions<State, Action> {
  storageKey: string
  reducer: (state: State, action: Action) => State
  parseStoredState: (storedValue: unknown) => State | null
  createInitialState: () => State
}

export function usePersistentReducer<State, Action>(options: PersistentReducerOptions<State, Action>) {
  const { storageKey, reducer, parseStoredState, createInitialState } = options
  const [state, dispatch] = useReducer(reducer, storageKey, (key: string) =>
    loadInitialState(key, parseStoredState, createInitialState),
  )

  useEffect(() => {
    writeStoredValue(storageKey, state)
  }, [storageKey, state])

  return [state, dispatch] as const
}

function loadInitialState<State>(
  storageKey: string,
  parseStoredState: (storedValue: unknown) => State | null,
  createInitialState: () => State,
): State {
  return parseStoredState(readStoredValue(storageKey)) ?? createInitialState()
}
