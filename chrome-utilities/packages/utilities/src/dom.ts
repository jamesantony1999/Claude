export function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Partial<HTMLElementTagNameMap[K]> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag)
  Object.assign(el, attrs)
  el.append(...children)
  return el
}

export function getComputedStyleValue(el: Element, prop: string): string {
  return window.getComputedStyle(el).getPropertyValue(prop).trim()
}

export function isTextNode(node: Node): node is Text {
  return node.nodeType === Node.TEXT_NODE
}

export function getScrollPosition(): { x: number; y: number } {
  return { x: window.scrollX, y: window.scrollY }
}

export function getDevicePixelRatio(): number {
  return window.devicePixelRatio || 1
}
