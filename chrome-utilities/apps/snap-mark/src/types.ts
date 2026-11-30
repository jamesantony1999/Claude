export type ToolType = 'select' | 'arrow' | 'rect' | 'text' | 'blur' | 'crop'

export type AnnotationColor = '#F97316' | '#EF4444' | '#3B82F6' | '#22C55E' | '#8B5CF6' | '#000000' | '#FFFFFF'

export interface Point { x: number; y: number }

export interface Annotation {
  id: string
  type: 'arrow' | 'rect' | 'text' | 'blur'
  x: number
  y: number
  width?: number
  height?: number
  endX?: number
  endY?: number
  text?: string
  color: AnnotationColor
  strokeWidth: number
}

export interface SnapMarkState {
  imageDataUrl: string | null
  annotations: Annotation[]
  selectedId: string | null
}
