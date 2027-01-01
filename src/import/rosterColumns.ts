export type RosterField =
  'name' | 'teamName' | 'company' | 'genderText' | 'prayingText' | 'limitedFitnessText' | 'battalionText' | 'levelText'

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
    explanation:
      'כושר מוגבל: 0 (רק ריצה), 1 (הליכה ושכיבות), 2 (רק שכיבות), 3 (לא נבחן), 1+0 (רק הליכה) או 2+0 (לא נבחן). ריק לשאר',
  },
  {
    field: 'battalionText',
    header: 'גדוד',
    alternativeHeaders: [],
    isRequired: false,
    width: 10,
    explanation: 'לא חובה. אלון וארז נמדדים כמטה, גפן כמובחר ב׳',
  },
  {
    field: 'levelText',
    header: 'רמת מבחן',
    alternativeHeaders: ['רמה'],
    isRequired: false,
    width: 12,
    explanation: 'לא חובה: בנים 1, 2 או 3, בנות 1 או 2. ריק למטה. באלון, ארז וגפן לא נחשב',
  },
]

export const TEMPLATE_EXAMPLE_ROWS = [
  ['ישראל ישראלי', '11', 'א', 'בן', '', '', '', ''],
  ['נועה כהן', '12', 'א', 'בת', '', '2', '', ''],
  ['דוד לוי', '21', 'ב', 'בן', 'כן', '', 'רימון', '2'],
]
