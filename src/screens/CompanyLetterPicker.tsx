import { useState } from 'react'
import { SegmentedControl } from '../components/SegmentedControl'
import { COMPANY_LETTERS, companyLetterOf } from '../db/companyLetter'

interface CompanyLetterPickerProps {
  // The saved company: a letter, a full name such as דותן from an older list, or another
  // company such as מפקצים.
  company: string
  onChange: (company: string) => void
  isInvalid?: boolean
}

const OTHER = 'אחר'
const OPTIONS = [...COMPANY_LETTERS, OTHER].map((option) => ({ value: option, label: option }))

// A company is one of א to ו, or אחר with its name typed (for example מפקצים).
export function CompanyLetterPicker({ company, onChange, isInvalid }: CompanyLetterPickerProps) {
  const letter = companyLetterOf(company)
  const [isOtherChosen, setIsOtherChosen] = useState(false)
  const isOther = (isOtherChosen && letter === null) || (company.trim() !== '' && letter === null)
  return (
    <>
      <SegmentedControl
        label="פלוגה"
        className="company-picker"
        options={OPTIONS}
        value={isOther ? OTHER : letter}
        isInvalid={isInvalid}
        onChange={(option) => {
          setIsOtherChosen(option === OTHER)
          onChange(option === OTHER ? (letter === null ? company : '') : option)
        }}
      />
      {isOther && (
        <input
          aria-label="שם הפלוגה"
          placeholder="למשל מפקצים"
          value={company}
          autoComplete="off"
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </>
  )
}
