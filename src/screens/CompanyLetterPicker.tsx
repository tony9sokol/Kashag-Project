import { COMPANY_LETTERS, companyLetterOf } from '../db/companyLetter'

interface CompanyLetterPickerProps {
  // The saved company (a letter, or a full name such as דותן from an older list).
  company: string
  onChange: (letter: string) => void
  isInvalid?: boolean
}

// A company is chosen, never typed: one of א to ו.
export function CompanyLetterPicker({ company, onChange, isInvalid }: CompanyLetterPickerProps) {
  const selected = companyLetterOf(company)
  return (
    <div className="segmented-control" role="radiogroup" aria-label="פלוגה" aria-invalid={isInvalid ? true : undefined}>
      {COMPANY_LETTERS.map((letter) => (
        <button
          key={letter}
          type="button"
          role="radio"
          aria-checked={selected === letter}
          className={`segment ${selected === letter ? 'selected' : ''}`}
          onClick={() => onChange(letter)}
        >
          {letter}
        </button>
      ))}
    </div>
  )
}
