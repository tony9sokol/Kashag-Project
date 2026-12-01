import { MARK_OPTIONS } from '../../db/soldierValidation'

export function toggleSelection(selectedValues: string[], value: string): string[] {
  return selectedValues.includes(value)
    ? selectedValues.filter((selectedValue) => selectedValue !== value)
    : [...selectedValues, value]
}

export function buildWaveLabel(companies: string[], marks: string[]): string {
  return [...companies, ...marks.map(findMarkLabel)].join(', ')
}

export function findMarkLabel(mark: string): string {
  return MARK_OPTIONS.find((option) => option.value === mark)?.label ?? mark
}
