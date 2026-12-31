export type MermaidTheme = 'light' | 'dark'

export interface Diagram {
  id: string
  name: string
  source: string
  /** Tipo detectado: flowchart, sequenceDiagram, classDiagram... */
  type: string
  builtin?: boolean
}

export interface RenderResult {
  svg: string
  width: number
  height: number
}

export interface RenderError {
  message: string
  /** Fragmento de la pila del parser si está disponible */
  detail?: string
}
