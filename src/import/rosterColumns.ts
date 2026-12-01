export type RosterField = 'bibText' | 'name' | 'teamName' | 'company' | 'genderText' | 'mark'

export const ROSTER_COLUMNS: { field: RosterField; header: string; isRequired: boolean; width: number }[] = [
  { field: 'bibText', header: 'מספר', isRequired: false, width: 8 },
  { field: 'name', header: 'שם מלא', isRequired: true, width: 24 },
  { field: 'teamName', header: 'צוות', isRequired: true, width: 10 },
  { field: 'company', header: 'פלוגה', isRequired: false, width: 12 },
  { field: 'genderText', header: 'מין', isRequired: true, width: 8 },
  { field: 'mark', header: 'סימון', isRequired: false, width: 12 },
]

export const TEMPLATE_EXAMPLE_ROW = ['', 'ישראל ישראלי', '11', 'א', 'ב', '']
