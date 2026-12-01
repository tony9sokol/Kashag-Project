import type { Gender } from '../db/schema'

export interface ScorePoint {
  value: number
  score: number
}

export interface AlonConfig {
  runSecondsToScoreByGender: Record<Gender, ScorePoint[]>
  passingScore: number
  excellentScore: number
}

export const ALON_CONFIG: AlonConfig = {
  runSecondsToScoreByGender: {
    M: [
      { value: 600, score: 100 },
      { value: 720, score: 80 },
      { value: 840, score: 60 },
      { value: 960, score: 0 },
    ],
    F: [
      { value: 720, score: 100 },
      { value: 840, score: 80 },
      { value: 960, score: 60 },
      { value: 1080, score: 0 },
    ],
  },
  passingScore: 60,
  excellentScore: 90,
}
