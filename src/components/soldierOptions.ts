import type { Gender, LimitedFitnessLevel } from '../db/schema'

// The choices every soldier form offers, in one place so the forms cannot drift apart.
export const GENDER_OPTIONS: Array<{ value: Gender; label: string }> = [
  { value: 'M', label: 'בן' },
  { value: 'F', label: 'בת' },
]

export const LIMITED_FITNESS_OPTIONS: Array<{ value: LimitedFitnessLevel | null; label: string }> = [
  { value: null, label: 'ללא' },
  { value: 0, label: '0' },
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
]
