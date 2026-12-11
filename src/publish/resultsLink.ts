// The cadets' link is the same for every test of a team and every phone of the team: it is
// derived from the team code, one way, so the link does not reveal the code.
export async function deriveResultsToken(spaceCode: string): Promise<string> {
  const bytes = new TextEncoder().encode(`kashag-results:${spaceCode}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)]
    .slice(0, 16)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export function buildResultsUrl(token: string, origin = window.location.origin): string {
  return `${origin}/r/${token}`
}

export function readResultsTokenFromPath(pathname: string): string | null {
  const match = /^\/r\/([0-9a-f]{32})\/?$/.exec(pathname)
  return match ? match[1] : null
}
