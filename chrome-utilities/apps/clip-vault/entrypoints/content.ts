export default defineContentScript({
  matches: ['<all_urls>'],
  main() {
    let lastSent = ''
    let lastSentAt = 0

    function isSensitive(el: Element | null): boolean {
      if (!el) return false
      const tag = el.tagName.toLowerCase()
      if (tag === 'input') {
        const type = (el as HTMLInputElement).type.toLowerCase()
        if (type === 'password') return true
      }
      const autocomplete = el.getAttribute('autocomplete') ?? ''
      if (/\b(cc-|current-password|new-password|one-time-code)\b/.test(autocomplete)) return true
      const name = (el.getAttribute('name') ?? '').toLowerCase()
      const id = (el.getAttribute('id') ?? '').toLowerCase()
      if (/password|card|cvv|cvc|ssn|otp/.test(name + id)) return true
      return false
    }

    document.addEventListener('copy', () => {
      const selection = window.getSelection()?.toString() ?? ''
      const text = selection.trim()
      if (!text) return
      if (isSensitive(document.activeElement)) return

      const now = Date.now()
      if (text === lastSent && now - lastSentAt < 2000) return
      lastSent = text
      lastSentAt = now

      chrome.runtime.sendMessage({
        type: 'clipvault-auto-copy',
        text,
        sourceUrl: location.href,
        sourceTitle: document.title,
      }).catch(() => { /* background not ready / extension context invalidated */ })
    })
  },
})
