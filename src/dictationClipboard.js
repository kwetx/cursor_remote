// Safari requires the write request during the tap, before speech recognition
// finishes. Supply the actual content only when the recognizer has settled.
export function prepareCopy() {
  const clipboard = navigator.clipboard
  if (!clipboard?.write || !window.ClipboardItem) {
    return {
      async complete(text) {
        if (!clipboard?.writeText) throw new Error('Clipboard unavailable')
        await clipboard.writeText(text)
      },
      cancel() {}
    }
  }

  let resolve, reject
  const content = new Promise((accept, decline) => {
    resolve = accept
    reject = decline
  })
  // Either promise can reject first: permission denial or cancelled dictation.
  content.catch(() => {})
  let result
  try {
    const item = new ClipboardItem({ 'text/plain': content })
    result = clipboard.write([item]).then(() => true, () => false)
  } catch {
    result = Promise.resolve(false)
  }
  return {
    async complete(text) {
      resolve(new Blob([text], { type: 'text/plain' }))
      if (!await result) throw new Error('Clipboard write failed')
    },
    cancel() {
      reject(new DOMException('Dictation cancelled', 'AbortError'))
    }
  }
}
