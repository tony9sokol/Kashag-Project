import { useState } from 'react'
import { COMPANY_LETTERS, companyLetterOf } from '../db/companyLetter'

interface CompanyLetterPickerProps {
  // The saved company: a letter, a full name such as דותן from an older list, or another
  // company such as מפקצים.
  company: string
  onChange: (company: string) => void
  isInvalid?: boolean
}

const OTHER = 'אחר'

// A company is one of א to ו, or אחר with its name typed (for example מפקצים).
export function CompanyLetterPicker({ company, onChange, isInvalid }: CompanyLetterPickerProps) {
  const letter = companyLetterOf(company)
  const [isOtherChosen, setIsOtherChosen] = useState(false)
  const isOther = (isOtherChosen && letter === null) || (company.trim() !== '' && letter === null)
  const selected = isOther ? OTHER : letter
  return (
    <>
      <div
        className="segmented-control company-picker"
        role="radiogroup"
        aria-label="פלוגה"
        aria-invalid={isInvalid ? true : undefined}
      >
        {[...COMPANY_LETTERS, OTHER].map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={selected === option}
            className={`segment ${selected === option ? 'selected' : ''}`}
            onClick={() => {
              setIsOtherChosen(option === OTHER)
              onChange(option === OTHER ? (letter === null ? company : '') : option)
            }}
          >
            {option}
          </button>
        ))}
      </div>
      {isOther && (
        <input
          className="company-other-input"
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
