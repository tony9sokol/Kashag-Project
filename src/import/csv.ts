const BYTE_ORDER_MARK = '﻿'
const CANDIDATE_DELIMITERS = [',', ';', '\t']
const QUOTE = '"'

interface CsvReadState {
  records: string[][]
  cell: string
  isQuoted: boolean
}

export function parseCsv(text: string): string[][] {
  const content = text.startsWith(BYTE_ORDER_MARK) ? text.slice(1) : text
  const delimiter = detectDelimiter(content)
  return splitRecords(content, delimiter).filter((record) => record.some((cell) => cell.trim() !== ''))
}

function detectDelimiter(content: string): string {
  const firstLine = content.split(/\r?\n/, 1)[0] ?? ''
  const counts = CANDIDATE_DELIMITERS.map((delimiter) => firstLine.split(delimiter).length)
  return CANDIDATE_DELIMITERS[counts.indexOf(Math.max(...counts))]
}

function splitRecords(content: string, delimiter: string): string[][] {
  const state: CsvReadState = { records: [[]], cell: '', isQuoted: false }
  for (let position = 0; position < content.length; position++) {
    position = state.isQuoted
      ? readQuotedCharacter(state, content, position)
      : readPlainCharacter(state, content[position], delimiter, position)
  }
  endCell(state)
  return state.records
}

function readPlainCharacter(state: CsvReadState, character: string, delimiter: string, position: number): number {
  if (character === QUOTE && state.cell === '') state.isQuoted = true
  else if (character === delimiter) endCell(state)
  else if (character === '\n') endRecord(state)
  else if (character !== '\r') state.cell += character
  return position
}

function readQuotedCharacter(state: CsvReadState, content: string, position: number): number {
  if (content[position] !== QUOTE) {
    state.cell += content[position]
    return position
  }
  if (content[position + 1] === QUOTE) {
    state.cell += QUOTE
    return position + 1
  }
  state.isQuoted = false
  return position
}

function endCell(state: CsvReadState): void {
  state.records[state.records.length - 1].push(state.cell)
  state.cell = ''
}

function endRecord(state: CsvReadState): void {
  endCell(state)
  state.records.push([])
}
