import type { Gender } from '../db/schema'

export interface ScorePoint {
  value: number
  score: number
}

export interface AlonGenderTables {
  runSecondsToScore: ScorePoint[]
  pushupsToScore: ScorePoint[]
}

export interface AlonConfig {
  tablesByGender: Record<Gender, AlonGenderTables>
  runWeight: number
  pushupsWeight: number
  passingScore: number
  excellentScore: number
}

export const ALON_CONFIG: AlonConfig = {
  tablesByGender: {
    M: {
      runSecondsToScore: [
        { value: 600, score: 100 },
        { value: 720, score: 80 },
        { value: 840, score: 60 },
        { value: 960, score: 0 },
      ],
      pushupsToScore: [
        { value: 10, score: 0 },
        { value: 30, score: 60 },
        { value: 50, score: 80 },
        { value: 70, score: 100 },
      ],
    },
    F: {
      runSecondsToScore: [
        { value: 720, score: 100 },
        { value: 840, score: 80 },
        { value: 960, score: 60 },
        { value: 1080, score: 0 },
      ],
      pushupsToScore: [
        { value: 5, score: 0 },
        { value: 20, score: 60 },
        { value: 35, score: 80 },
        { value: 50, score: 100 },
      ],
    },
  },
  runWeight: 0.5,
  pushupsWeight: 0.5,
  passingScore: 60,
  excellentScore: 90,
}
