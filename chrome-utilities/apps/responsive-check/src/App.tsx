import React, { useState, useEffect } from 'react'
import { copyToClipboard } from '@chrome-utils/utilities'
import { DEFAULT_PRESETS } from './presets'
import type { DevicePreset, EmulationState } from './types'

const STORAGE_KEY = 'responsivecheck-data'
const EMULATION_STATE_KEY = 'responsivecheck-emulation'
const DEBUGGER_ACK_KEY = 'responsivecheck-debugger-ack'

const EMPTY_EMULATION: EmulationState = {
  active: false, tabId: null, width: 0, height: 0, deviceScaleFactor: 1, mobile: false, presetName: '',
}

interface StoredData {
  customPresets: DevicePreset[]
  lastWidth: number
  lastHeight: number
}

async function load(): Promise<StoredData> {
  if (typeof chrome === 'undefined' || !chrome.storage) return { customPresets: [], lastWidth: 1280, lastHeight: 800 }
  const r = await chrome.storage.local.get(STORAGE_KEY)
  return (r[STORAGE_KEY] as StoredData) ?? { customPresets: [], lastWidth: 1280, lastHeight: 800 }
}

async function save(data: StoredData) {
  if (typeof chrome === 'undefined' || !chrome.storage) return
  await chrome.storage.local.set({ [STORAGE_KEY]: data })
}


type ToastType = 'success' | 'error' | 'info'
function useToast() {
  const [toast, setToast] = React.useState<{ msg: string; type: ToastType } | null>(null)
  React.useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2500)
    return () => clearTimeout(t)
  }, [toast])
  const toastBg = { success: '#10B981', error: '#EF4444', info: '#3B82F6' }
  const ToastEl = toast ? (
    <div style={{ position: 'fixed', bottom: 12, left: '50%', transform: 'translateX(-50%)', background: toastBg[toast.type], color: '#fff', padding: '6px 14px', borderRadius: 8, fontSize: 12, zIndex: 9999, whiteSpace: 'nowrap', boxShadow: '0 2px 8px rgba(0,0,0,0.18)' }}>
      {toast.msg}
    </div>
  ) : null
  return { show: (msg: string, type: ToastType = 'info') => setToast({ msg, type }), ToastEl }
}
export default function App() {
  const { show, ToastEl } = useToast()
  const [width, setWidth] = useState(1280)
  const [height, setHeight] = useState(800)
  const [landscape, setLandscape] = useState(false)
  const [customPresets, setCustomPresets] = useState<DevicePreset[]>([])
  const [newPresetName, setNewPresetName] = useState('')
  const [showAddPreset, setShowAddPreset] = useState(false)
  const [widthError, setWidthError] = useState('')
  const [heightError, setHeightError] = useState('')
  const [currentWindowId, setCurrentWindowId] = useState<number | null>(null)
  const [emulation, setEmulation] = useState<EmulationState>(EMPTY_EMULATION)
  const [debuggerAck, setDebuggerAck] = useState(false)
  const [showDebuggerInfo, setShowDebuggerInfo] = useState(false)
  const [emulating, setEmulatingBusy] = useState(false)

  const allPresets = [...DEFAULT_PRESETS, ...customPresets]

  useEffect(() => {
    load().then((data) => {
      setCustomPresets(data.customPresets)
      setWidth(data.lastWidth)
      setHeight(data.lastHeight)
    })

    if (typeof chrome === 'undefined' || !chrome.storage) return
    chrome.storage.local.get([EMULATION_STATE_KEY, DEBUGGER_ACK_KEY]).then((r) => {
      if (r[EMULATION_STATE_KEY]) setEmulation(r[EMULATION_STATE_KEY] as EmulationState)
      if (r[DEBUGGER_ACK_KEY]) setDebuggerAck(true)
    })
    const listener = (changes: { [key: string]: chrome.storage.StorageChange }, area: string) => {
      if (area !== 'local') return
      if (changes[EMULATION_STATE_KEY]) setEmulation((changes[EMULATION_STATE_KEY].newValue as EmulationState) ?? EMPTY_EMULATION)
    }
    chrome.storage.onChanged.addListener(listener)
    return () => chrome.storage.onChanged.removeListener(listener)
  }, [])

  async function startDeviceEmulation(preset: DevicePreset) {
    if (typeof chrome === 'undefined' || !chrome.tabs || !chrome.runtime) {
      show('Extension APIs unavailable', 'error')
      return
    }
    if (!debuggerAck) {
      setShowDebuggerInfo(true)
      return
    }
    setEmulatingBusy(true)
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!tab?.id) { show('No active tab', 'error'); setEmulatingBusy(false); return }
      const response = await chrome.runtime.sendMessage({
        type: 'rc-start-emulation',
        tabId: tab.id,
        width: preset.width,
        height: preset.height,
        deviceScaleFactor: preset.deviceScaleFactor ?? 1,
        mobile: preset.mobile ?? false,
        userAgent: preset.userAgent,
        presetName: preset.name,
      })
      if (response?.ok) {
        show(`Emulating ${preset.name} — Chrome will show a "being debugged" banner while active`, 'success')
      } else {
        show(response?.error ? `Emulation failed: ${response.error}` : 'Emulation failed', 'error')
      }
    } catch {
      show('Cannot start device emulation on this page', 'error')
    } finally {
      setEmulatingBusy(false)
    }
  }

  async function stopDeviceEmulation() {
    if (typeof chrome === 'undefined' || !chrome.runtime || emulation.tabId === null) return
    setEmulatingBusy(true)
    try {
      await chrome.runtime.sendMessage({ type: 'rc-stop-emulation', tabId: emulation.tabId })
      show('Device emulation stopped', 'info')
    } catch {
      show('Could not stop emulation — the tab may already be closed', 'error')
    } finally {
      setEmulatingBusy(false)
    }
  }

  async function acknowledgeDebuggerWarning() {
    setDebuggerAck(true)
    setShowDebuggerInfo(false)
    if (typeof chrome !== 'undefined' && chrome.storage) {
      await chrome.storage.local.set({ [DEBUGGER_ACK_KEY]: true })
    }
  }

  function getEffectiveSize() {
    return landscape ? { w: Math.max(width, height), h: Math.min(width, height) } : { w: width, h: height }
  }

  function validateDimensions(w: number, h: number): boolean {
    let valid = true
    if (w < 200 || w > 7680) { setWidthError('Width must be 200–7680px'); valid = false } else setWidthError('')
    if (h < 200 || h > 4320) { setHeightError('Height must be 200–4320px'); valid = false } else setHeightError('')
    return valid
  }

  async function openPreviewWindow() {
    if (typeof chrome === 'undefined' || !chrome.windows || !chrome.tabs) {
      show('Extension APIs unavailable', 'error')
      return
    }

    const { w, h } = getEffectiveSize()
    if (!validateDimensions(w, h)) return

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      const url = tab?.url || 'about:blank'

      if (currentWindowId) {
        try {
          await chrome.windows.update(currentWindowId, { width: w, height: h, focused: true })
          show(`Resized to ${w}×${h}`, 'success')
          return
        } catch {
          setCurrentWindowId(null)
        }
      }

      const win = await chrome.windows.create({
        url,
        width: w,
        height: h,
        type: 'popup',
      })

      if (win?.id) {
        setCurrentWindowId(win.id)
        show(`Opened at ${w}×${h}`, 'success')
      }

      const data = await load()
      await save({ ...data, lastWidth: width, lastHeight: height })
    } catch {
      show('Cannot open preview window', 'error')
    }
  }

  async function resizeCurrentWindow() {
    if (typeof chrome === 'undefined' || !chrome.windows) {
      show('Extension APIs unavailable', 'error')
      return
    }
    const { w, h } = getEffectiveSize()
    if (!validateDimensions(w, h)) return
    try {
      const currentWindow = await chrome.windows.getCurrent()
      if (currentWindow.id) {
        await chrome.windows.update(currentWindow.id, { width: w, height: h })
        show(`Window resized to ${w}×${h}`, 'success')
      }
    } catch {
      show('Could not resize window', 'error')
    }
  }

  function selectPreset(preset: DevicePreset) {
    if (landscape) {
      setWidth(Math.max(preset.width, preset.height))
      setHeight(Math.min(preset.width, preset.height))
    } else {
      setWidth(preset.width)
      setHeight(preset.height)
    }
    setWidthError('')
    setHeightError('')
  }

  async function saveCustomPreset() {
    if (!newPresetName.trim()) { show('Enter a preset name', 'error'); return }
    if (!validateDimensions(width, height)) return
    const preset: DevicePreset = {
      id: `custom-${Date.now()}`,
      name: newPresetName.trim(),
      width,
      height,
      icon: '📐',
      isCustom: true,
    }
    const updated = [...customPresets, preset]
    setCustomPresets(updated)
    const data = await load()
    await save({ ...data, customPresets: updated })
    setNewPresetName('')
    setShowAddPreset(false)
    show('Preset saved', 'success')
  }

  async function deletePreset(id: string) {
    const updated = customPresets.filter((p) => p.id !== id)
    setCustomPresets(updated)
    const data = await load()
    await save({ ...data, customPresets: updated })
  }

  const { w: effectiveW, h: effectiveH } = getEffectiveSize()

  return (
    <div className="flex flex-col bg-[#ffffff]" style={{ width: 380, minHeight: 520 }}>
      {ToastEl}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[#E8ECF4]">
        <div className="h-7 w-7 rounded-lg bg-[#2563EB] flex items-center justify-center text-white text-sm font-bold">R</div>
        <span className="text-sm font-semibold text-[#111827]">ResponsiveCheck</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E8ECF4]">
          <p className="text-xs font-medium text-[#6B7280] mb-2">Viewport Size</p>
          <div className="flex gap-2 items-start">
            <div className="flex-1">
              <label className="text-xs text-[#9CA3AF] mb-1 block">Width (px)</label>
              <input
                type="number" value={width}
                onChange={(e) => { setWidth(Number(e.target.value)); setWidthError('') }}
                className={`w-full h-9 px-2.5 text-sm bg-[#ffffff] border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#111827] ${widthError ? 'border-red-500' : 'border-[#E8ECF4]'}`}
                min={200} max={7680}
              />
              {widthError && <p className="text-xs text-red-500 mt-0.5">{widthError}</p>}
            </div>
            <div className="pt-5 text-[#9CA3AF] text-xs">×</div>
            <div className="flex-1">
              <label className="text-xs text-[#9CA3AF] mb-1 block">Height (px)</label>
              <input
                type="number" value={height}
                onChange={(e) => { setHeight(Number(e.target.value)); setHeightError('') }}
                className={`w-full h-9 px-2.5 text-sm bg-[#ffffff] border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#111827] ${heightError ? 'border-red-500' : 'border-[#E8ECF4]'}`}
                min={200} max={4320}
              />
              {heightError && <p className="text-xs text-red-500 mt-0.5">{heightError}</p>}
            </div>
          </div>

          <div className="flex items-center justify-between mt-2">
            <label className="flex items-center gap-1.5 text-xs text-[#6B7280] cursor-pointer">
              <input
                type="checkbox" checked={landscape}
                onChange={(e) => setLandscape(e.target.checked)}
                className="accent-[#2563EB]"
              />
              Landscape
            </label>
            <button
              onClick={() => copyToClipboard(`${effectiveW}×${effectiveH}`).then(() => show('Copied!', 'success'))}
              className="text-xs text-[#9CA3AF] hover:text-[#2563EB]"
            >
              Copy {effectiveW}×{effectiveH}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={openPreviewWindow}
            className="h-9 text-xs font-medium bg-[#2563EB] text-white rounded-lg hover:opacity-90 transition-opacity"
          >
            Open Preview Window
          </button>
          <button
            onClick={resizeCurrentWindow}
            className="h-9 text-xs font-medium bg-[#F8FAFC] border border-[#E8ECF4] text-[#111827] rounded-lg hover:border-[#2563EB] transition-colors"
          >
            Resize This Window
          </button>
        </div>

        <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-700">
          <strong>Viewport preview only:</strong> the two buttons above just resize a browser window. They do not
          change the device pixel ratio, user agent, or touch behavior the page sees — some responsive sites will
          still render their desktop layout. For a genuine mobile test, use <strong>Device Emulation</strong> below.
        </div>

        <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E8ECF4] space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#6B7280]">Device Emulation (real)</p>
            {emulation.active && (
              <span className="text-xs px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                Active: {emulation.presetName}
              </span>
            )}
          </div>
          <p className="text-xs text-[#9CA3AF]">
            Uses Chrome's debugging protocol to actually override viewport, device pixel ratio, touch events and
            user agent on the current tab — true mobile behavior, not just a resized window.
          </p>

          {emulation.active ? (
            <button
              onClick={stopDeviceEmulation}
              disabled={emulating}
              className="w-full h-8 text-xs font-medium bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50"
            >
              ■ Stop Emulation & Restore Tab
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              {DEFAULT_PRESETS.filter((p) => p.mobile).map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => startDeviceEmulation(preset)}
                  disabled={emulating}
                  className="h-8 text-xs font-medium bg-[#2563EB] text-white rounded-lg hover:opacity-90 disabled:opacity-50"
                >
                  {preset.icon} {preset.name}
                </button>
              ))}
            </div>
          )}

          <p className="text-xs text-[#9CA3AF]">
            Chrome will show a visible "is debugging this browser" banner on the tab the whole time emulation
            is active — this is a mandatory Chrome security indicator and cannot be hidden.
          </p>
        </div>

        {showDebuggerInfo && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" style={{ width: 380 }}>
            <div className="bg-[#ffffff] border border-[#E8ECF4] rounded-xl p-4 space-y-3 max-w-sm">
              <p className="text-sm font-semibold text-[#111827]">Before enabling Device Emulation</p>
              <p className="text-xs text-[#6B7280]">
                This feature attaches Chrome's debugger to the current tab so it can override viewport size,
                device pixel ratio, touch events and user agent — the same mechanism Chrome DevTools uses for
                its own device toolbar.
              </p>
              <ul className="text-xs text-[#6B7280] list-disc pl-4 space-y-1">
                <li>Chrome shows a persistent "ResponsiveCheck is debugging this browser" banner while active.</li>
                <li>The tab will reload once to apply the emulated device.</li>
                <li>Stopping emulation detaches the debugger and reloads the tab back to normal.</li>
              </ul>
              <div className="flex gap-2 pt-1">
                <button onClick={acknowledgeDebuggerWarning} className="flex-1 h-8 text-xs font-medium bg-[#2563EB] text-white rounded-lg hover:opacity-90">
                  I understand, enable
                </button>
                <button onClick={() => setShowDebuggerInfo(false)} className="h-8 px-3 text-xs text-[#6B7280] hover:text-[#111827]">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-medium text-[#6B7280]">Presets</p>
            <button
              onClick={() => setShowAddPreset(!showAddPreset)}
              className="text-xs text-[#2563EB] hover:underline"
            >+ Custom</button>
          </div>

          {showAddPreset && (
            <div className="p-2.5 mb-2 bg-[#F8FAFC] rounded-lg border border-[#E8ECF4] space-y-2">
              <input
                value={newPresetName}
                onChange={(e) => setNewPresetName(e.target.value)}
                placeholder="Preset name..."
                className="w-full h-7 px-2.5 text-xs bg-[#ffffff] border border-[#E8ECF4] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#2563EB] text-[#111827]"
                onKeyDown={(e) => e.key === 'Enter' && saveCustomPreset()}
              />
              <div className="flex gap-1.5">
                <button onClick={saveCustomPreset} className="flex-1 h-7 text-xs bg-[#2563EB] text-white rounded-lg hover:opacity-90">
                  Save {width}×{height}
                </button>
                <button onClick={() => setShowAddPreset(false)} className="h-7 px-2 text-xs text-[#6B7280] hover:text-[#111827]">
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5">
            {allPresets.map((preset) => (
              <div key={preset.id} className="relative group">
                <button
                  onClick={() => selectPreset(preset)}
                  className={`w-full text-left p-2 rounded-lg border transition-colors ${
                    width === preset.width && height === preset.height
                      ? 'border-[#2563EB] bg-[#2563EB]/5 text-[#2563EB]'
                      : 'border-[#E8ECF4] bg-[#F8FAFC] hover:border-[#2563EB]/50'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm">{preset.icon}</span>
                    <div>
                      <p className="text-xs font-medium text-[#111827] leading-tight">{preset.name}</p>
                      <p className="text-xs text-[#9CA3AF]">{preset.width}×{preset.height}</p>
                    </div>
                  </div>
                </button>
                {preset.isCustom && (
                  <button
                    onClick={() => deletePreset(preset.id)}
                    className="absolute top-1 right-1 h-4 w-4 text-xs text-[#9CA3AF] hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-label="Delete preset"
                  >✕</button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <a
        href="https://buymeacoffee.com/jamesantony"
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          gap: 8, margin: '8px 12px 10px', padding: '10px 0', borderRadius: 10,
          fontSize: 13, fontWeight: 600, color: '#111827', textDecoration: 'none',
          background: '#FFDD00', boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.background = '#FFC800' }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.background = '#FFDD00' }}
      >
        ☕ Buy me a coffee
      </a>
    </div>
  )
}
