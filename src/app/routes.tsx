import { Navigate, type RouteObject } from 'react-router'
import { ResultsScreen } from '../screens/results/ResultsScreen'
import { NamesScreen } from '../screens/names/NamesScreen'
import { RosterScreen } from '../screens/roster/RosterScreen'
import { SettingsScreen } from '../screens/settings/SettingsScreen'
import { TestsScreen } from '../screens/tests/TestsScreen'
import { TimerScreen } from '../screens/timer/TimerScreen'
import { TestLayout } from './TestLayout'

export const appRoutes: RouteObject[] = [
  { path: '/', element: <TestsScreen /> },
  {
    path: '/tests/:testId',
    element: <TestLayout />,
    children: [
      { index: true, element: <Navigate to="timer" replace /> },
      { path: 'timer', element: <TimerScreen /> },
      { path: 'names', element: <NamesScreen /> },
      { path: 'roster', element: <RosterScreen /> },
      { path: 'results', element: <ResultsScreen /> },
      { path: 'settings', element: <SettingsScreen /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]
