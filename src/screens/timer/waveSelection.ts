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

// A wave's label for reading: companies are kept as bare letters ("א, ב").
export function describeWave(companies: string[], marks: string[], label: string): string {
  if (companies.length + marks.length === 0) return label
  const companyPart =
    companies.length === 0 ? [] : [`${companies.length === 1 ? 'פלוגה' : 'פלוגות'} ${companies.join(', ')}`]
  return [...companyPart, ...marks.map(findMarkLabel)].join(', ')
}
