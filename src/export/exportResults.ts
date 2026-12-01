import type { TestData } from '../db/schema'
import { getFirstStartTime } from '../db/timerSelectors'
import { shareOrDownload } from '../lib/shareOrDownload'
import { formatIsoDate } from '../lib/timeFormatting'
import { fillResultsWorkbook } from './resultsWorkbook'

const XLSX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

export async function exportResults(testData: TestData): Promise<void> {
  const testDate = new Date(getFirstStartTime(testData.waves) ?? testData.test.createdAt)
  const workbookFile = await buildResultsFile(testData, testDate)
  await shareOrDownload(workbookFile, buildExportFileName(testData.test.name, testDate))
}

export async function buildResultsFile(testData: TestData, testDate: Date): Promise<Blob> {
  const { default: ExcelJS } = await import('exceljs')
  const workbook = new ExcelJS.Workbook()
  fillResultsWorkbook(workbook, testData, testDate)
  const content = await workbook.xlsx.writeBuffer()
  return new Blob([content], { type: XLSX_MIME_TYPE })
}

export function buildExportFileName(testName: string, testDate: Date): string {
  return `${testName.replace(/[\\/:*?"<>|]/g, ' ').trim()} ${formatIsoDate(testDate)}.xlsx`
}
