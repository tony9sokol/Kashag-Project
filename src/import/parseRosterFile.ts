import { parseCsv } from './csv'

const CSV_EXTENSION = /\.(csv|txt)$/i

export async function parseRosterFile(file: File): Promise<string[][]> {
  if (CSV_EXTENSION.test(file.name)) return parseCsv(await file.text())
  return parseWorkbookRows(await file.arrayBuffer())
}

async function parseWorkbookRows(content: ArrayBuffer): Promise<string[][]> {
  const { default: ExcelJS } = await import('exceljs')
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(content)
  const sheet = workbook.worksheets[0]
  if (!sheet) return []
  const rows: string[][] = []
  sheet.eachRow((row) => {
    rows.push(Array.from({ length: sheet.columnCount }, (_unused, index) => row.getCell(index + 1).text.trim()))
  })
  return rows
}
