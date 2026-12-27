// How much is done, next to text that says it in numbers.
export function ProgressBar({ done, total }: { done: number; total: number }) {
  return (
    <div className="progress-bar" aria-hidden="true">
      <span style={{ flexGrow: done }} />
      <span className="is-rest" style={{ flexGrow: total - done }} />
    </div>
  )
}
