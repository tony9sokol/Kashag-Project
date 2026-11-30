const TONE_VOLUME = 0.35
const SILENT_VOLUME = 0.001

let audioContext: AudioContext | null = null

export function unlockAudio(): void {
  try {
    audioContext ??= new AudioContext()
    if (audioContext.state === 'suspended') void audioContext.resume()
  } catch {
    audioContext = null
  }
}

export function playTone(frequencyHertz: number, durationSeconds: number): void {
  if (!audioContext) return
  try {
    scheduleTone(audioContext, frequencyHertz, durationSeconds)
  } catch {
    return
  }
}

export function vibrate(durationMilliseconds: number): void {
  try {
    navigator.vibrate?.(durationMilliseconds)
  } catch {
    return
  }
}

function scheduleTone(context: AudioContext, frequencyHertz: number, durationSeconds: number): void {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  const startTime = context.currentTime
  oscillator.frequency.value = frequencyHertz
  oscillator.connect(gain)
  gain.connect(context.destination)
  gain.gain.setValueAtTime(TONE_VOLUME, startTime)
  gain.gain.exponentialRampToValueAtTime(SILENT_VOLUME, startTime + durationSeconds)
  oscillator.start(startTime)
  oscillator.stop(startTime + durationSeconds)
}
