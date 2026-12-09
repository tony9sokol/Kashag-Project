export function LoadingScreen({ message }: { message?: string }) {
  return (
    <main className="app loading-screen" aria-busy="true">
      <span className="spinner" aria-hidden="true" />
      {message && <p className="hint-text">{message}</p>}
    </main>
  )
}
