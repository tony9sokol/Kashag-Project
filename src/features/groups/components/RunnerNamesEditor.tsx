import { useState } from 'react'
import { formatRunnerNames, parseRunnerNames } from '../group'

interface RunnerNamesEditorProps {
  groupName: string
  runnerNames: string[]
  onSave: (runnerNames: string[]) => void
}

export function RunnerNamesEditor({ groupName, runnerNames, onSave }: RunnerNamesEditorProps) {
  const [draftText, setDraftText] = useState(() => formatRunnerNames(runnerNames))

  function handleBlur() {
    const parsedNames = parseRunnerNames(draftText)
    setDraftText(formatRunnerNames(parsedNames))
    onSave(parsedNames)
  }

  return (
    <details className="runner-names">
      <summary>שמות ({runnerNames.length})</summary>
      <textarea
        aria-label={`שמות בקבוצה ${groupName}`}
        placeholder="שם אחד בכל שורה. אפשר להדביק רשימה."
        rows={6}
        value={draftText}
        onChange={(event) => setDraftText(event.target.value)}
        onBlur={handleBlur}
      />
    </details>
  )
}
