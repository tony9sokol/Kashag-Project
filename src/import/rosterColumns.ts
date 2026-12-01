export type RosterField = 'name' | 'teamName' | 'company' | 'genderText' | 'mark'

interface RosterColumn {
  field: RosterField
  header: string
  isRequired: boolean
  width: number
  explanation: string
}

export const ROSTER_COLUMNS: RosterColumn[] = [
  { field: 'name', header: 'שם מלא', isRequired: true, width: 24, explanation: 'שם פרטי ושם משפחה' },
  {
    field: 'teamName',
    header: 'צוות',
    isRequired: true,
    width: 10,
    explanation: 'שם הצוות. הצוותים והפלוגות נבנים מהקובץ',
  },
  {
    field: 'company',
    header: 'פלוגה',
    isRequired: true,
    width: 12,
    explanation: 'הפלוגה של הצוות. כל צוות שייך לפלוגה אחת',
  },
  { field: 'genderText', header: 'מין', isRequired: true, width: 8, explanation: 'בן או בת' },
  {
    field: 'mark',
    header: 'סימון',
    isRequired: false,
    width: 12,
    explanation: 'ריק אם מזנק עם הפלוגה. אחרת: כ"מ 1 או מתפלל',
  },
]

export const TEMPLATE_EXAMPLE_ROWS = [
  ['ישראל ישראלי', '11', 'א', 'בן', ''],
  ['נועה כהן', '12', 'א', 'בת', ''],
  ['דוד לוי', '21', 'ב', 'בן', 'מתפלל'],
]
