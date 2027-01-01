interface SegmentedControlProps<Value> {
  label: string
  options: ReadonlyArray<{ value: Value; label: string }>
  value: Value | null
  className?: string
  isInvalid?: boolean
  onChange: (value: Value) => void
}

// A few choices side by side, with one of them chosen.
export function SegmentedControl<Value extends string | number | null>({
  label,
  options,
  value,
  className = '',
  isInvalid = false,
  onChange,
}: SegmentedControlProps<Value>) {
  return (
    <div
      className={`segmented-control ${className}`.trim()}
      role="radiogroup"
      aria-label={label}
      aria-invalid={isInvalid || undefined}
    >
      {options.map((option) => (
        <button
          key={option.label}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          className={`segment ${value === option.value ? 'selected' : ''}`.trim()}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
