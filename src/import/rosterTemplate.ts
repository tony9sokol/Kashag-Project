import type { Workbook } from 'exceljs'
import { ROSTER_COLUMNS, TEMPLATE_EXAMPLE_ROWS } from './rosterColumns'

const XLSX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const EXPLANATION_COLUMN_WIDTHS = [14, 60]
export const TEMPLATE_FILE_NAME = 'תבנית רישום.xlsx'

export async function buildRosterTemplate(): Promise<Blob> {
  const { default: ExcelJS } = await import('exceljs')
  const workbook = new ExcelJS.Workbook()
  addRosterSheet(workbook)
  addExplanationSheet(workbook)
  const content = await workbook.xlsx.writeBuffer()
  return new Blob([content], { type: XLSX_MIME_TYPE })
}

function addRosterSheet(workbook: Workbook): void {
  const sheet = workbook.addWorksheet('רישום', { views: [{ rightToLeft: true, state: 'frozen', ySplit: 1 }] })
  sheet.columns = ROSTER_COLUMNS.map((column) => ({ header: column.header, width: column.width }))
  sheet.getRow(1).font = { bold: true }
  sheet.addRows(TEMPLATE_EXAMPLE_ROWS)
}

function addExplanationSheet(workbook: Workbook): void {
  const sheet = workbook.addWorksheet('הסבר', { views: [{ rightToLeft: true }] })
  sheet.columns = EXPLANATION_COLUMN_WIDTHS.map((width) => ({ width }))
  sheet.addRow(['עמודה', 'מה כותבים']).font = { bold: true }
  sheet.addRows(ROSTER_COLUMNS.map((column) => [column.header, column.explanation]))
  sheet.addRow([])
  sheet.addRow(['', 'את שורות הדוגמה בגיליון "רישום" מוחקים ומחליפים ברשימה האמיתית.'])
}
