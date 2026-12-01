export type RosterField = 'name' | 'teamName' | 'company' | 'genderText' | 'prayingText' | 'limitedFitnessText'

interface RosterColumn {
  field: RosterField
  header: string
  alternativeHeaders: string[]
  isRequired: boolean
  width: number
  explanation: string
}

export const ROSTER_COLUMNS: RosterColumn[] = [
  {
    field: 'name',
    header: 'שם מלא',
    alternativeHeaders: ['שם'],
    isRequired: true,
    width: 24,
    explanation: 'שם פרטי ושם משפחה',
  },
  {
    field: 'teamName',
    header: 'צוות',
    alternativeHeaders: [],
    isRequired: true,
    width: 10,
    explanation: 'שם הצוות. הצוותים והפלוגות נבנים מהקובץ',
  },
  {
    field: 'company',
    header: 'פלוגה',
    alternativeHeaders: [],
    isRequired: true,
    width: 12,
    explanation: 'הפלוגה של הצוות. כל צוות שייך לפלוגה אחת',
  },
  {
    field: 'genderText',
    header: 'מין',
    alternativeHeaders: [],
    isRequired: true,
    width: 8,
    explanation: 'בן או בת',
  },
  {
    field: 'prayingText',
    header: 'מתפלל',
    alternativeHeaders: ['מתפללת', 'מתפלל/ת'],
    isRequired: false,
    width: 10,
    explanation: 'כן למי שמתפלל ומזנק עם קבוצת המתפללים. ריק לשאר',
  },
  {
    field: 'limitedFitnessText',
    header: 'כ"מ',
    alternativeHeaders: ['כמ', 'כושר מוגבל'],
    isRequired: false,
    width: 8,
    explanation: 'כושר מוגבל: 1 או 2. ריק לשאר',
  },
]

export const TEMPLATE_EXAMPLE_ROWS = [
  ['ישראל ישראלי', '11', 'א', 'בן', '', ''],
  ['נועה כהן', '12', 'א', 'בת', '', '2'],
  ['דוד לוי', '21', 'ב', 'בן', 'כן', ''],
]
