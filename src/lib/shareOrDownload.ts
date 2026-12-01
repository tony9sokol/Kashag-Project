import { downloadFile } from './downloadFile'

export async function shareOrDownload(file: Blob, fileName: string): Promise<void> {
  const shareableFile = new File([file], fileName, { type: file.type })
  if (!canShareFile(shareableFile)) {
    downloadFile(file, fileName)
    return
  }
  try {
    await navigator.share({ files: [shareableFile], title: fileName })
  } catch (error) {
    if (!isShareCancelled(error)) downloadFile(file, fileName)
  }
}

function canShareFile(file: File): boolean {
  const isTouchDevice = navigator.maxTouchPoints > 0
  return isTouchDevice && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })
}

function isShareCancelled(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}
