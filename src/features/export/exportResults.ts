import writeXlsxFile from 'write-excel-file/browser'
import { downloadFile } from '../../shared/downloadFile'
import type { Measurement } from '../measurement/measurement'
import { buildExportFileName, buildResultsSheets, type ResultsSheet } from './resultsWorkbook'

export async function exportResults(measurement: Measurement): Promise<void> {
  const resultsSheets = buildResultsSheets(measurement)
  const workbookFile = await writeWorkbook(resultsSheets)
  const fileName = buildExportFileName(measurement, Date.now())
  downloadFile(workbookFile, fileName)
}

function writeWorkbook(resultsSheets: ResultsSheet[]): Promise<Blob> {
  const librarySheets = resultsSheets.map((resultsSheet) => ({
    data: resultsSheet.rows,
    sheet: resultsSheet.name,
    columns: resultsSheet.columnWidths.map((width) => ({ width })),
    rightToLeft: true,
    stickyRowsCount: 1,
  }))
  return writeXlsxFile(librarySheets).toBlob()
}
