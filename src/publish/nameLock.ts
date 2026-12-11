// Each cadet's result is locked with a key made from their own name, the way the first
// results page worked: the copy holds no names and no list, only locked entries, and a
// result opens only for someone who types that full name. Names are compared without
// quote marks, extra spaces or word order, so "כהן דנה" finds "דנה כהן".

const encoder = new TextEncoder()

export function normalizeNameForLookup(name: string): string {
  return name
    .replace(/["'׳״`’‘-]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(' ')
}

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text)))
}

function toHex(bytes: Uint8Array): string {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function fromBase64(text: string): Uint8Array {
  return Uint8Array.from(atob(text), (character) => character.charCodeAt(0))
}

// The salt keeps the same name from giving the same entry id in different tests.
export async function entryIdFor(salt: string, normalizedName: string): Promise<string> {
  return toHex(await sha256(`id|${salt}|${normalizedName}`)).slice(0, 24)
}

async function keyFor(salt: string, normalizedName: string, usage: KeyUsage): Promise<CryptoKey> {
  const raw = await sha256(`key|${salt}|${normalizedName}`)
  return crypto.subtle.importKey('raw', raw as BufferSource, 'AES-GCM', false, [usage])
}

export async function lockForName(salt: string, normalizedName: string, value: unknown): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await keyFor(salt, normalizedName, 'encrypt')
  const sealed = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(JSON.stringify(value))),
  )
  const joined = new Uint8Array(iv.length + sealed.length)
  joined.set(iv)
  joined.set(sealed, iv.length)
  return toBase64(joined)
}

export async function unlockWithName<T>(salt: string, normalizedName: string, locked: string): Promise<T> {
  const bytes = fromBase64(locked)
  const key = await keyFor(salt, normalizedName, 'decrypt')
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12))
  return JSON.parse(new TextDecoder().decode(plain)) as T
}
