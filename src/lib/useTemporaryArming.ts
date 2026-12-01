import { useEffect, useState } from 'react'

const ARMED_DURATION_MILLISECONDS = 3000

export function useTemporaryArming<Value>() {
  const [armedValue, setArmedValue] = useState<Value | null>(null)

  useEffect(() => {
    if (armedValue === null) return
    const timeoutId = window.setTimeout(() => setArmedValue(null), ARMED_DURATION_MILLISECONDS)
    return () => window.clearTimeout(timeoutId)
  }, [armedValue])

  return {
    armedValue,
    arm: (value: Value) => setArmedValue(() => value),
    disarm: () => setArmedValue(null),
  }
}
