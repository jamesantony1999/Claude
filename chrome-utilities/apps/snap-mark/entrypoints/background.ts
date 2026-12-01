import { defineBackground } from 'wxt/sandbox'

interface RegionSelectedMessage {
  type: 'snapmark-region-selected'
  rect: { x: number; y: number; width: number; height: number }
  dpr: number
}

const PENDING_CAPTURE_KEY = 'snapmark-pending-capture'

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

async function cropToRegion(
  fullPageDataUrl: string,
  rect: { x: number; y: number; width: number; height: number },
  dpr: number
): Promise<string> {
  const response = await fetch(fullPageDataUrl)
  const blob = await response.blob()
  const bitmap = await createImageBitmap(blob)

  // captureVisibleTab returns a bitmap sized in physical/device pixels, but
  // the selection rectangle from the content script is in CSS pixels, so it
  // must be scaled by devicePixelRatio before cropping.
  const sx = Math.max(0, Math.round(rect.x * dpr))
  const sy = Math.max(0, Math.round(rect.y * dpr))
  const sw = Math.min(bitmap.width - sx, Math.max(1, Math.round(rect.width * dpr)))
  const sh = Math.min(bitmap.height - sy, Math.max(1, Math.round(rect.height * dpr)))

  const canvas = new OffscreenCanvas(sw, sh)
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, sw, sh)

  const croppedBlob = await canvas.convertToBlob({ type: 'image/png' })
  return blobToDataUrl(croppedBlob)
}

export default defineBackground(() => {
  chrome.runtime.onMessage.addListener((message: RegionSelectedMessage, sender) => {
    if (message?.type !== 'snapmark-region-selected') return undefined

    ;(async () => {
      const windowId = sender.tab?.windowId
      if (windowId === undefined) return

      try {
        const fullPageDataUrl = await chrome.tabs.captureVisibleTab(windowId, { format: 'png' })
        const croppedDataUrl = await cropToRegion(fullPageDataUrl, message.rect, message.dpr)
        await chrome.storage.session.set({ [PENDING_CAPTURE_KEY]: croppedDataUrl })
        await chrome.tabs.create({ url: chrome.runtime.getURL('/editor.html') })
      } catch (err) {
        console.error('[SnapMark] region capture failed', err)
      }
    })()

    return undefined
  })
})
