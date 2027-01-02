/**
 * Modelo visual del editor (stateDiagram-v2): píxeles alineados a la
 * cuadrícula; el código Mermaid lo genera `generate.ts`.
 */

/** Tamaño de celda de la cuadrícula (px). */
export const GRID = 24
/** Los estados grandes ocupan 6x2 celdas. */
export const STATE_W = GRID * 6
export const STATE_H = GRID * 2
/** Puertas de inicio/fin: 24 px, pero se alinean por centro (paso 12). */
export const GATE = 24
export const GATE_STEP = 12

export const AREA_W = 2400
export const AREA_H = 1440

/** Tipo de diagrama que dibuja el lienzo. */
export type DiagramKind = 'state' | 'flow'

/** Formas de nodo del flowchart (coinciden con generate/parse). */
export type NodeShape =
  | 'rect'
  | 'rounded'
  | 'stadium'
  | 'rhombus'
  | 'circle'
  | 'cylinder'
  | 'parallelogram'
  | 'hexagon'

/** Trazos de arista del flowchart. */
export type FlowArrow =
  | 'arrow'
  | 'open'
  | 'dotted'
  | 'thick'
  | 'circle'
  | 'cross'

export type FlowDirection = 'TB' | 'LR' | 'RL' | 'BT'

/** Tamaño de cada forma de nodo. */
export const SHAPE_SIZE: Record<NodeShape, { w: number; h: number }> = {
  rect: { w: STATE_W, h: STATE_H },
  rounded: { w: STATE_W, h: STATE_H },
  stadium: { w: 152, h: 44 },
  rhombus: { w: 152, h: 96 },
  circle: { w: 96, h: 96 },
  cylinder: { w: 136, h: 64 },
  parallelogram: { w: 152, h: 48 },
  hexagon: { w: 152, h: 56 },
}

export type Tool = 'select' | 'state' | 'start' | 'end' | 'link' | 'note'

export type Selection =
  | { kind: 'state'; id: string }
  | { kind: 'transition'; id: string }
  | { kind: 'bg' }
  | null

export interface Note {
  text: string
  side: 'left' | 'right' | 'over'
}

export interface VState {
  id: string
  label: string
  x: number
  y: number
  kind: 'state' | 'start' | 'end'
  /** Forma en flowchart. Los documentos de estado la ignoran. */
  shape?: NodeShape
  note?: Note
}

export interface VTransition {
  id: string
  from: string
  to: string
  label: string
  dotted: boolean
  /** Trazo en flowchart; si falta se deriva de `dotted`. */
  arrow?: FlowArrow
}

export interface Background {
  src: string
  x: number
  y: number
  w: number
  h: number
  opacity: number
  locked: boolean
}

export interface VisualDoc {
  /** Ausente = 'state' (documentos guardados antes del refactor). */
  kind?: DiagramKind
  /** Dirección del flowchart. */
  direction?: FlowDirection
  states: VState[]
  transitions: VTransition[]
  background: Background | null
}

/** Tipo real del documento (los guardados antes del refactor son 'state'). */
export const docKind = (doc: VisualDoc): DiagramKind => doc.kind ?? 'state'

/** Tamaño real de un nodo según su forma. */
export function sizeOf(state: VState): { w: number; h: number } {
  if (state.shape && SHAPE_SIZE[state.shape]) return SHAPE_SIZE[state.shape]
  return state.kind === 'state'
    ? { w: STATE_W, h: STATE_H }
    : { w: GATE, h: GATE }
}

/** ¿Es una puerta `[*]` (solo existe en diagramas de estado)? */
export const isGate = (state: VState) => state.kind !== 'state'

export const snapTo = (value: number, step: number = GRID) =>
  Math.round(value / step) * step

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

export const uid = () =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID().slice(0, 8)
    : `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`

/** Siguiente identificador libre con formato S1, S2, S3... */
export function nextId(states: VState[]): string {
  const used = new Set(states.map((s) => s.id))
  let n = 1
  while (used.has(`S${n}`)) n++
  return `S${n}`
}

/** Quita las transiciones que apunten a estados inexistentes. */
export function prune(doc: VisualDoc): VisualDoc {
  const ids = new Set(doc.states.map((s) => s.id))
  const transitions = doc.transitions.filter(
    (t) => ids.has(t.from) && ids.has(t.to),
  )
  return transitions.length === doc.transitions.length
    ? doc
    : { ...doc, transitions }
}

export const emptyDoc = (): VisualDoc => ({
  states: [],
  transitions: [],
  background: null,
})

/** Devuelve el documento sin la selección indicada. */
export function removeSelection(
  doc: VisualDoc,
  selection: Selection,
): VisualDoc {
  if (!selection) return doc
  if (selection.kind === 'state') {
    return prune({
      ...doc,
      states: doc.states.filter((s) => s.id !== selection.id),
    })
  }
  if (selection.kind === 'transition') {
    return {
      ...doc,
      transitions: doc.transitions.filter((t) => t.id !== selection.id),
    }
  }
  return { ...doc, background: null }
}

/** Normaliza un identificador para que sea válido en Mermaid. */
export function sanitizeId(
  raw: string,
  states: VState[],
  selfId?: string,
): string {
  let base = raw.replace(/[^\w]/g, '_')
  if (!base) base = 'S'
  if (/^\d/.test(base)) base = `_${base}`

  const taken = (id: string) =>
    states.some((s) => s.id === id && s.id !== selfId)

  if (!taken(base)) return base
  let n = 2
  while (taken(`${base}${n}`)) n++
  return `${base}${n}`
}
