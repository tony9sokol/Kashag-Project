const OBJECT_URL_LIFETIME_MILLISECONDS = 60000

export function downloadFile(file: Blob, fileName: string): void {
  const objectUrl = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), OBJECT_URL_LIFETIME_MILLISECONDS)
}
