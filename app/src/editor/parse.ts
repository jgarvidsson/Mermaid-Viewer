import {
  GRID,
  STATE_H,
  STATE_W,
  snapTo,
  uid,
  type Note,
  type VisualDoc,
  type VState,
  type VTransition,
} from './model'

const GATE_REF = '[*]'
const ROW_GAP = 96
const COL_GAP = 72
const START_X = 600
const TOP_Y = 120

interface Parsed {
  labels: Map<string, string>
  notes: Map<string, Note>
  transitions: Array<{
    from: string
    to: string
    label: string
    dotted: boolean
  }>
  hasStart: boolean
  hasEnd: boolean
}

const clean = (line: string) => line.replace(/%%.*$/, '').trim()

/** ¿El código es un stateDiagram? (v1 o sin versión) */
export function isStateDiagram(code: string): boolean {
  const first = code
    .split('\n')
    .map(clean)
    .find((line) => line && !line.startsWith('---'))
  if (!first) return false
  const keyword = first.split(/\s+/)[0].toLowerCase()
  return keyword === 'statediagram' || keyword === 'statediagram-v2'
}

const ARROW = /(\.\.>|-->|<<->>|<<-->>|--x|--o|--)/

function parseLine(line: string, parsed: Parsed): boolean {
  // state "Etiqueta" as ID   |   state ID   |   state ID {
  const decl = line.match(/^state\s+"([^"]*)"\s+as\s+([\w$]+)$/i)
  if (decl) {
    parsed.labels.set(decl[2], decl[1])
    return true
  }
  const open = line.match(/^state\s+([\w$]+)\s*\{?$/i)
  if (open) {
    if (!parsed.labels.has(open[1])) parsed.labels.set(open[1], '')
    return true
  }

  // Note left|right|over of ID: texto
  const note = line.match(
    /^note\s+(left|right|over)\s+of\s+(\[\*\]|[\w$]+)\s*:\s*(.*)$/i,
  )
  if (note) {
    if (note[2] !== GATE_REF) {
      parsed.notes.set(note[2], {
        text: note[3].trim(),
        side: note[1].toLowerCase() as Note['side'],
      })
    }
    return true
  }

  // ID : descripción  (estado con texto)
  const desc = line.match(/^([\w$]+)\s+:\s+(.+)$/)
  if (desc && !ARROW.test(line)) {
    if (!parsed.notes.has(desc[1])) {
      parsed.notes.set(desc[1], { text: desc[2].trim(), side: 'right' })
    }
    return true
  }

  // A --> B: etiqueta   |   A ..> B   |   A -->|etiqueta| B
  const arrow = line.match(
    /^(\[\*\]|[\w$]+)\s+(\.{2,}|<<->>|<<-->>|-->|--x|--o|--)\s*(?:\|([^|]*)\|)?\s*(\[\*\]|[\w$]+)(?:\s*:\s*(.*))?$/,
  )
  if (arrow) {
    const [, from, symbol, inlineLabel, to, tailLabel] = arrow
    parsed.transitions.push({
      from,
      to,
      label: (tailLabel || inlineLabel || '').trim(),
      dotted: symbol.startsWith('..'),
    })
    if (from === GATE_REF) parsed.hasStart = true
    if (to === GATE_REF) parsed.hasEnd = true
    return true
  }

  return false
}

/**
 * Convierte código `stateDiagram-v2` en un documento visual con disposición
 * automática (capas de arriba abajo). Devuelve `null` si no hay nada que
 * dibujar o el código no es un stateDiagram.
 */
export function parseStateDiagram(code: string): VisualDoc | null {
  if (!isStateDiagram(code)) return null

  const parsed: Parsed = {
    labels: new Map(),
    notes: new Map(),
    transitions: [],
    hasStart: false,
    hasEnd: false,
  }

  let depth = 0
  for (const raw of code.split('\n')) {
    const line = clean(raw)
    if (!line) continue
    if (depth > 0) {
      // interior de un estado compuesto: se ignora, el estado ya existe
      if (line.startsWith('}')) depth = Math.max(0, depth - 1)
      else if (line.endsWith('{')) depth++
      continue
    }
    if (line.endsWith('{')) {
      depth = 1
      parseLine(line.replace(/\s*\{$/, ''), parsed)
      continue
    }
    parseLine(line, parsed)
  }

  if (parsed.labels.size === 0 && parsed.transitions.length === 0) return null

  // Nodos: los declarados + los que solo aparecen en transiciones
  const ids: string[] = []
  const push = (id: string) => {
    if (id !== GATE_REF && !ids.includes(id)) ids.push(id)
  }
  parsed.labels.forEach((_, id) => push(id))
  parsed.transitions.forEach((t) => {
    push(t.from)
    push(t.to)
  })
  if (ids.length === 0) return null

  // Capas: relaxación en orden topológico (Kahn); los ciclos quedan en 0
  const level = new Map<string, number>(ids.map((id) => [id, 0]))
  const outgoing = new Map<string, string[]>(ids.map((id) => [id, []]))
  const indegree = new Map<string, number>(ids.map((id) => [id, 0]))

  for (const t of parsed.transitions) {
    if (t.from === GATE_REF || t.to === GATE_REF) continue
    outgoing.get(t.from)!.push(t.to)
    indegree.set(t.to, (indegree.get(t.to) ?? 0) + 1)
  }

  const queue = ids.filter((id) => (indegree.get(id) ?? 0) === 0)
  const seen = new Set<string>()
  while (queue.length) {
    const id = queue.shift()!
    if (seen.has(id)) continue
    seen.add(id)
    const next = (level.get(id) ?? 0) + 1
    for (const target of outgoing.get(id) ?? []) {
      if ((level.get(target) ?? 0) < next) level.set(target, next)
      indegree.set(target, (indegree.get(target) ?? 0) - 1)
      if ((indegree.get(target) ?? 0) <= 0) queue.push(target)
    }
  }

  // Filas por capa
  const rows = new Map<number, string[]>()
  for (const id of ids) {
    const l = level.get(id) ?? 0
    if (!rows.has(l)) rows.set(l, [])
    rows.get(l)!.push(id)
  }

  const ordered = [...rows.keys()].sort((a, b) => a - b)
  const positions = new Map<string, { x: number; y: number }>()
  const rowY = new Map<number, number>()

  ordered.forEach((l, rowIndex) => {
    const row = rows.get(l)!
    const width = row.length * STATE_W + (row.length - 1) * COL_GAP
    let x = snapTo(START_X - width / 2, GRID)
    const y = TOP_Y + rowIndex * (STATE_H + ROW_GAP)
    rowY.set(l, y)
    for (const id of row) {
      positions.set(id, { x, y })
      x += STATE_W + COL_GAP
    }
  })

  // Desplazamos para que nada quede fuera del área positiva
  const minX = Math.min(...[...positions.values()].map((p) => p.x))
  const shift = minX < 96 ? 96 - minX : 0

  const states: VState[] = ids.map((id) => {
    const pos = positions.get(id)!
    const note = parsed.notes.get(id)
    return {
      id,
      label: parsed.labels.get(id) ?? '',
      x: pos.x + shift,
      y: pos.y,
      kind: 'state',
      ...(note ? { note } : {}),
    }
  })

  // Puertas [*]: una sola de cada tipo, pegada al estado vecino
  const gateId = (kind: 'start' | 'end') => `${kind}-${uid()}`
  const startTarget = parsed.transitions.find((t) => t.from === GATE_REF)?.to
  const endSource = parsed.transitions.find((t) => t.to === GATE_REF)?.from

  if (parsed.hasStart && startTarget) {
    const target = states.find((s) => s.id === startTarget)
    if (target) {
      states.push({
        id: gateId('start'),
        label: '',
        x: snapTo(target.x - 72, 12),
        y: target.y + 12,
        kind: 'start',
      })
    }
  }
  if (parsed.hasEnd && endSource) {
    const source = states.find((s) => s.id === endSource)
    if (source) {
      states.push({
        id: gateId('end'),
        label: '',
        x: snapTo(source.x + STATE_W + 72, 12),
        y: source.y + 12,
        kind: 'end',
      })
    }
  }

  const startId = states.find((s) => s.kind === 'start')?.id
  const endId = states.find((s) => s.kind === 'end')?.id
  const valid = new Set(states.map((s) => s.id))

  const transitions: VTransition[] = []
  for (const t of parsed.transitions) {
    const from = t.from === GATE_REF ? startId : t.from
    const to = t.to === GATE_REF ? endId : t.to
    if (!from || !to) continue
    if (!valid.has(from) || !valid.has(to)) continue
    if (from === to) continue
    transitions.push({ id: uid(), from, to, label: t.label, dotted: t.dotted })
  }

  return { states, transitions, background: null }
}
