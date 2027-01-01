import { Navigate, type RouteObject } from 'react-router'
import { ResultsScreen } from '../screens/results/ResultsScreen'
import { StrengthScreen } from '../screens/strength/StrengthScreen'
import { NamesScreen } from '../screens/names/NamesScreen'
import { SettingsScreen } from '../screens/settings/SettingsScreen'
import { TestsScreen } from '../screens/tests/TestsScreen'
import { ScoreSearchScreen } from '../screens/scores/ScoreSearchScreen'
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
      { path: 'strength', element: <StrengthScreen /> },
      { path: 'results', element: <ResultsScreen /> },
      { path: 'settings', element: <SettingsScreen /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]

// Commanders have only the entry screens and the score search; any other address goes to them.
export const commanderRoutes: RouteObject[] = [
  { path: '/', element: <TestsScreen /> },
  {
    path: '/tests/:testId',
    element: <TestLayout />,
    children: [
      { index: true, element: <Navigate to="names" replace /> },
      { path: 'names', element: <NamesScreen /> },
      { path: 'strength', element: <StrengthScreen /> },
      { path: 'scores', element: <ScoreSearchScreen /> },
      { path: '*', element: <Navigate to="../names" replace /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]
