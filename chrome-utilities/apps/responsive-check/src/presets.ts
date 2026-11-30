import type { DevicePreset } from './types'

export const DEFAULT_PRESETS: DevicePreset[] = [
  { id: 'sm-mobile', name: 'Small Mobile', width: 360, height: 640, icon: '📱' },
  { id: 'std-mobile', name: 'Mobile', width: 390, height: 844, icon: '📱' },
  { id: 'lg-mobile', name: 'Large Mobile', width: 430, height: 932, icon: '📱' },
  { id: 'tablet', name: 'Tablet', width: 768, height: 1024, icon: '📲' },
  { id: 'laptop', name: 'Laptop', width: 1366, height: 768, icon: '💻' },
  { id: 'desktop', name: 'Desktop', width: 1440, height: 900, icon: '🖥️' },
  { id: 'lg-desktop', name: 'Large Desktop', width: 1920, height: 1080, icon: '🖥️' },
]
