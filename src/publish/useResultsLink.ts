import { useEffect, useState } from 'react'
import { readSpaceCode } from '../space/spaceCode'
import { isFirebaseConfigured } from '../sync/firebaseConfig'
import { buildResultsUrl, deriveResultsToken } from './resultsLink'

// The cadets' link of the team this phone is logged in to, or null without a team login,
// where results can only stay on this phone.
export function useResultsLink(): string | null {
  const [link, setLink] = useState<string | null>(null)
  useEffect(() => {
    const spaceCode = isFirebaseConfigured() ? readSpaceCode() : null
    if (!spaceCode) return
    let isCurrent = true
    void deriveResultsToken(spaceCode).then((token) => {
      if (isCurrent) setLink(buildResultsUrl(token))
    })
    return () => {
      isCurrent = false
    }
  }, [])
  return link
}
