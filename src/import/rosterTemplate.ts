import { ROSTER_COLUMNS, TEMPLATE_EXAMPLE_ROW } from './rosterColumns'

const XLSX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
export const TEMPLATE_FILE_NAME = 'תבנית רישום.xlsx'

export async function buildRosterTemplate(): Promise<Blob> {
  const { default: ExcelJS } = await import('exceljs')
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('רישום', { views: [{ rightToLeft: true, state: 'frozen', ySplit: 1 }] })
  sheet.columns = ROSTER_COLUMNS.map((column) => ({ header: column.header, width: column.width }))
  sheet.getRow(1).font = { bold: true }
  sheet.addRow(TEMPLATE_EXAMPLE_ROW)
  const content = await workbook.xlsx.writeBuffer()
  return new Blob([content], { type: XLSX_MIME_TYPE })
}
