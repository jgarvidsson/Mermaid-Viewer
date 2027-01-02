import {
  docKind,
  type FlowArrow,
  type NodeShape,
  type VisualDoc,
  type VState,
} from './model'

const GATE_REF = '[*]'

/** Referencia en código: las puertas de inicio/fin son `[*]`. */
const ref = (s: VState) => (s.kind !== 'state' ? GATE_REF : s.id)

const escapeLabel = (text: string) => text.replace(/"/g, "'")

/** Convierte el documento visual en el código Mermaid que le corresponde. */
export function generate(doc: VisualDoc): string {
  return docKind(doc) === 'flow' ? generateFlow(doc) : generateState(doc)
}

/* ------------------------------- Estado -------------------------------- */

function generateState(doc: VisualDoc): string {
  const lines: string[] = ['stateDiagram-v2']

  const declared = doc.states.filter((s) => s.kind === 'state' && s.label.trim())
  for (const state of declared) {
    lines.push(`    state "${escapeLabel(state.label.trim())}" as ${state.id}`)
  }

  for (const state of doc.states) {
    const note = state.note?.text.trim()
    if (!note) continue
    lines.push(`    Note ${state.note!.side} of ${ref(state)}: ${note}`)
  }

  for (const t of doc.transitions) {
    const from = doc.states.find((s) => s.id === t.from)
    const to = doc.states.find((s) => s.id === t.to)
    if (!from || !to) continue
    const arrow = t.dotted ? '..>' : '-->'
    const label = t.label.trim()
    lines.push(
      `    ${ref(from)} ${arrow} ${ref(to)}${label ? `: ${label}` : ''}`,
    )
  }

  return lines.join('\n')
}

/* ------------------------------ Flowchart ------------------------------ */

const ARROW_TOKEN: Record<FlowArrow, string> = {
  arrow: '-->',
  open: '---',
  dotted: '-.->',
  thick: '==>',
  circle: '--o',
  cross: '--x',
}

const quote = (label: string) => `"${label.replace(/["|]/g, "'")}"`

/** Envuelve la etiqueta con la forma elegida. */
export function wrapShape(shape: NodeShape, label: string): string {
  const text = label.trim()
  if (!text) return ''
  const l = quote(text)
  switch (shape) {
    case 'rounded':
      return `(${l})`
    case 'stadium':
      return `([${l}])`
    case 'rhombus':
      return `{${l}}`
    case 'circle':
      return `((${l}))`
    case 'cylinder':
      return `[(${l})]`
    case 'parallelogram':
      return `[/${l}/]`
    case 'hexagon':
      return `{{${l}}}`
    default:
      return `[${l}]`
  }
}

function generateFlow(doc: VisualDoc): string {
  const lines: string[] = [`flowchart ${doc.direction ?? 'TB'}`]

  for (const state of doc.states) {
    const body = wrapShape(state.shape ?? 'rect', state.label)
    lines.push(body ? `    ${state.id}${body}` : `    ${state.id}`)
  }

  for (const t of doc.transitions) {
    const token =
      ARROW_TOKEN[t.arrow ?? (t.dotted ? 'dotted' : 'arrow')] ?? '-->'
    const label = t.label.trim().replace(/\|/g, '/')
    lines.push(`    ${t.from} ${token}${label ? `|${label}|` : ''} ${t.to}`)
  }

  return lines.join('\n')
}
