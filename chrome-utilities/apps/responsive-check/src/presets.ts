import type { DevicePreset } from './types'

const MOBILE_UA =
  'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
const TABLET_UA =
  'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'

export const DEFAULT_PRESETS: DevicePreset[] = [
  { id: 'sm-mobile', name: 'Small Mobile', width: 360, height: 640, icon: '📱', mobile: true, deviceScaleFactor: 3, userAgent: MOBILE_UA },
  { id: 'std-mobile', name: 'Mobile', width: 390, height: 844, icon: '📱', mobile: true, deviceScaleFactor: 3, userAgent: MOBILE_UA },
  { id: 'lg-mobile', name: 'Large Mobile', width: 430, height: 932, icon: '📱', mobile: true, deviceScaleFactor: 3, userAgent: MOBILE_UA },
  { id: 'tablet', name: 'Tablet', width: 768, height: 1024, icon: '📲', mobile: true, deviceScaleFactor: 2, userAgent: TABLET_UA },
  { id: 'laptop', name: 'Laptop', width: 1366, height: 768, icon: '💻', mobile: false, deviceScaleFactor: 1 },
  { id: 'desktop', name: 'Desktop', width: 1440, height: 900, icon: '🖥️', mobile: false, deviceScaleFactor: 1 },
  { id: 'lg-desktop', name: 'Large Desktop', width: 1920, height: 1080, icon: '🖥️', mobile: false, deviceScaleFactor: 1 },
]
