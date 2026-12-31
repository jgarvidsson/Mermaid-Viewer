import type { VisualDoc, VState } from './model'

const isGate = (s: VState) => s.kind !== 'state'

/** Referencia en código: las puertas de inicio/fin son `[*]`. */
const ref = (s: VState) => (isGate(s) ? '[*]' : s.id)

const escapeLabel = (text: string) => text.replace(/"/g, "'")

/**
 * Convierte el documento visual en código `stateDiagram-v2`:
 * cabecera, declaraciones, notas y transiciones.
 */
export function generate(doc: VisualDoc): string {
  const lines: string[] = ['stateDiagram-v2']

  const declared = doc.states.filter((s) => !isGate(s) && s.label.trim())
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
