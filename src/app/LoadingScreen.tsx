import { TickRing } from '../components/TickRing'

export function LoadingScreen({ message }: { message?: string }) {
  return (
    <main className="app loading-screen" aria-busy="true">
      <TickRing tickCount={12} litCount={9} />
      {message && <p className="hint-text">{message}</p>}
    </main>
  )
}
