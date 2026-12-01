export interface DevicePreset {
  id: string
  name: string
  width: number
  height: number
  icon: string
  isCustom?: boolean
  /** Whether this preset represents a touch/mobile device (drives real emulation defaults). */
  mobile?: boolean
  deviceScaleFactor?: number
  userAgent?: string
}

export interface EmulationState {
  active: boolean
  tabId: number | null
  width: number
  height: number
  deviceScaleFactor: number
  mobile: boolean
  presetName: string
}
