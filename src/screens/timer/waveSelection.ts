import { ALON_RULES } from '../../scoring/rules/alonRules'

export function toggleSelection(selectedValues: string[], value: string): string[] {
  return selectedValues.includes(value)
    ? selectedValues.filter((selectedValue) => selectedValue !== value)
    : [...selectedValues, value]
}

export function buildWaveLabel(companies: string[], marks: string[]): string {
  return [...companies, ...marks.map(findMarkLabel)].join(', ')
}

export function findMarkLabel(startGroupId: string): string {
  return ALON_RULES.startGroups.find((group) => group.id === startGroupId)?.label ?? startGroupId
}
