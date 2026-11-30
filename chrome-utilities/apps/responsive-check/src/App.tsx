import React, { useState, useEffect } from 'react'
import { useToast } from '@chrome-utils/ui'
import { copyToClipboard } from '@chrome-utils/utilities'
import { DEFAULT_PRESETS } from './presets'
import type { DevicePreset } from './types'

const STORAGE_KEY = 'responsivecheck-data'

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

export default function App() {
  const { show } = useToast()
  const [width, setWidth] = useState(1280)
  const [height, setHeight] = useState(800)
  const [landscape, setLandscape] = useState(false)
  const [customPresets, setCustomPresets] = useState<DevicePreset[]>([])
  const [newPresetName, setNewPresetName] = useState('')
  const [showAddPreset, setShowAddPreset] = useState(false)
  const [widthError, setWidthError] = useState('')
  const [heightError, setHeightError] = useState('')
  const [currentWindowId, setCurrentWindowId] = useState<number | null>(null)

  const allPresets = [...DEFAULT_PRESETS, ...customPresets]

  useEffect(() => {
    load().then((data) => {
      setCustomPresets(data.customPresets)
      setWidth(data.lastWidth)
      setHeight(data.lastHeight)
    })
  }, [])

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
    <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 380, minHeight: 520 }}>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border)]">
        <div className="h-7 w-7 rounded-lg bg-[var(--accent)] flex items-center justify-center text-white text-sm font-bold">R</div>
        <span className="text-sm font-semibold text-[var(--text-primary)]">ResponsiveCheck</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        <div className="p-3 bg-[var(--bg-secondary)] rounded-xl border border-[var(--border)]">
          <p className="text-xs font-medium text-[var(--text-secondary)] mb-2">Viewport Size</p>
          <div className="flex gap-2 items-start">
            <div className="flex-1">
              <label className="text-xs text-[var(--text-tertiary)] mb-1 block">Width (px)</label>
              <input
                type="number" value={width}
                onChange={(e) => { setWidth(Number(e.target.value)); setWidthError('') }}
                className={`w-full h-9 px-2.5 text-sm bg-[var(--bg-primary)] border rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)] text-[var(--text-primary)] ${widthError ? 'border-red-500' : 'border-[var(--border)]'}`}
                min={200} max={7680}
              />
              {widthError && <p className="text-xs text-red-500 mt-0.5">{widthError}</p>}
            </div>
            <div className="pt-5 text-[var(--text-tertiary)] text-xs">×</div>
            <div className="flex-1">
              <label className="text-xs text-[var(--text-tertiary)] mb-1 block">Height (px)</label>
              <input
                type="number" value={height}
                onChange={(e) => { setHeight(Number(e.target.value)); setHeightError('') }}
                className={`w-full h-9 px-2.5 text-sm bg-[var(--bg-primary)] border rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)] text-[var(--text-primary)] ${heightError ? 'border-red-500' : 'border-[var(--border)]'}`}
                min={200} max={4320}
              />
              {heightError && <p className="text-xs text-red-500 mt-0.5">{heightError}</p>}
            </div>
          </div>

          <div className="flex items-center justify-between mt-2">
            <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox" checked={landscape}
                onChange={(e) => setLandscape(e.target.checked)}
                className="accent-[var(--accent)]"
              />
              Landscape
            </label>
            <button
              onClick={() => copyToClipboard(`${effectiveW}×${effectiveH}`).then(() => show('Copied!', 'success'))}
              className="text-xs text-[var(--text-tertiary)] hover:text-[var(--accent)]"
            >
              Copy {effectiveW}×{effectiveH}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={openPreviewWindow}
            className="h-9 text-xs font-medium bg-[var(--accent)] text-white rounded-lg hover:opacity-90 transition-opacity"
          >
            Open Preview Window
          </button>
          <button
            onClick={resizeCurrentWindow}
            className="h-9 text-xs font-medium bg-[var(--bg-secondary)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg hover:border-[var(--accent)] transition-colors"
          >
            Resize This Window
          </button>
        </div>

        <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-700">
          <strong>Note:</strong> Window resizing does not emulate mobile hardware, device pixel ratios, or mobile user agents. Use Chrome DevTools for full mobile emulation.
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-medium text-[var(--text-secondary)]">Presets</p>
            <button
              onClick={() => setShowAddPreset(!showAddPreset)}
              className="text-xs text-[var(--accent)] hover:underline"
            >+ Custom</button>
          </div>

          {showAddPreset && (
            <div className="p-2.5 mb-2 bg-[var(--bg-secondary)] rounded-lg border border-[var(--border)] space-y-2">
              <input
                value={newPresetName}
                onChange={(e) => setNewPresetName(e.target.value)}
                placeholder="Preset name..."
                className="w-full h-7 px-2.5 text-xs bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-1 focus:ring-[var(--accent)] text-[var(--text-primary)]"
                onKeyDown={(e) => e.key === 'Enter' && saveCustomPreset()}
              />
              <div className="flex gap-1.5">
                <button onClick={saveCustomPreset} className="flex-1 h-7 text-xs bg-[var(--accent)] text-white rounded-lg hover:opacity-90">
                  Save {width}×{height}
                </button>
                <button onClick={() => setShowAddPreset(false)} className="h-7 px-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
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
                      ? 'border-[var(--accent)] bg-[var(--accent)]/5 text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--bg-secondary)] hover:border-[var(--accent)]/50'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm">{preset.icon}</span>
                    <div>
                      <p className="text-xs font-medium text-[var(--text-primary)] leading-tight">{preset.name}</p>
                      <p className="text-xs text-[var(--text-tertiary)]">{preset.width}×{preset.height}</p>
                    </div>
                  </div>
                </button>
                {preset.isCustom && (
                  <button
                    onClick={() => deletePreset(preset.id)}
                    className="absolute top-1 right-1 h-4 w-4 text-xs text-[var(--text-tertiary)] hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-label="Delete preset"
                  >✕</button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
