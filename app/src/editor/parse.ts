import {
  GRID,
  STATE_H,
  STATE_W,
  snapTo,
  uid,
  type DiagramKind,
  type FlowArrow,
  type FlowDirection,
  type NodeShape,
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

const clean = (line: string) => line.replace(/%%.*$/, '').trim()

const firstLine = (code: string) => {
  const line = code
    .split('\n')
    .map(clean)
    .find((value) => value && !value.startsWith('---'))
  return line ?? ''
}

const keywordOf = (code: string) => firstLine(code).split(/\s+/)[0].toLowerCase()

/** ¿El código es un stateDiagram? (v1 o sin versión) */
export function isStateDiagram(code: string): boolean {
  const keyword = keywordOf(code)
  return keyword === 'statediagram' || keyword === 'statediagram-v2'
}

/** ¿El código es un flowchart? (`flowchart` o el alias `graph`) */
export function isFlowchart(code: string): boolean {
  const keyword = keywordOf(code)
  return keyword === 'flowchart' || keyword === 'graph'
}

/** Tipo que el lienzo sabe importar hoy, o null si aún no se soporta. */
export function supportedKind(code: string): DiagramKind | null {
  if (isStateDiagram(code)) return 'state'
  if (isFlowchart(code)) return 'flow'
  return null
}

/** Importa un código al lienzo según su tipo. */
export function parseDiagram(code: string): VisualDoc | null {
  if (isFlowchart(code)) return parseFlowchart(code)
  if (isStateDiagram(code)) return parseStateDiagram(code)
  return null
}

/* --------------------------- Disposición ---------------------------- */

interface Layer {
  ids: string[]
  edges: Array<{ from: string; to: string }>
}

/** Coloca los nodos en capas (Kahn) y devuelve sus coordenadas. */
function placeByLayers({ ids, edges }: Layer): Map<string, { x: number; y: number }> {
  const level = new Map<string, number>(ids.map((id) => [id, 0]))
  const outgoing = new Map<string, string[]>(ids.map((id) => [id, []]))
  const indegree = new Map<string, number>(ids.map((id) => [id, 0]))

  for (const edge of edges) {
    if (!outgoing.has(edge.from) || !indegree.has(edge.to)) continue
    outgoing.get(edge.from)!.push(edge.to)
    indegree.set(edge.to, (indegree.get(edge.to) ?? 0) + 1)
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

  const rows = new Map<number, string[]>()
  for (const id of ids) {
    const layer = level.get(id) ?? 0
    if (!rows.has(layer)) rows.set(layer, [])
    rows.get(layer)!.push(id)
  }

  const positions = new Map<string, { x: number; y: number }>()
  const ordered = [...rows.keys()].sort((a, b) => a - b)
  ordered.forEach((layer, rowIndex) => {
    const row = rows.get(layer)!
    const width = row.length * STATE_W + (row.length - 1) * COL_GAP
    let x = snapTo(START_X - width / 2, GRID)
    const y = TOP_Y + rowIndex * (STATE_H + ROW_GAP)
    for (const id of row) {
      positions.set(id, { x, y })
      x += STATE_W + COL_GAP
    }
  })

  const minX = Math.min(...[...positions.values()].map((p) => p.x))
  const shift = minX < 96 ? 96 - minX : 0
  if (shift) {
    for (const [id, p] of positions) positions.set(id, { ...p, x: p.x + shift })
  }
  return positions
}

/* ---------------------------- State ---------------------------------- */

interface ParsedState {
  labels: Map<string, string>
  notes: Map<string, Note>
  transitions: Array<{ from: string; to: string; label: string; dotted: boolean }>
  hasStart: boolean
  hasEnd: boolean
}

const ARROW = /(\.\.>|-->|<<->>|<<-->>|--x|--o|--)/

function parseStateLine(line: string, parsed: ParsedState): boolean {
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

  const desc = line.match(/^([\w$]+)\s+:\s+(.+)$/)
  if (desc && !ARROW.test(line)) {
    if (!parsed.notes.has(desc[1])) {
      parsed.notes.set(desc[1], { text: desc[2].trim(), side: 'right' })
    }
    return true
  }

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

export function parseStateDiagram(code: string): VisualDoc | null {
  if (!isStateDiagram(code)) return null

  const parsed: ParsedState = {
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
      if (line.startsWith('}')) depth = Math.max(0, depth - 1)
      else if (line.endsWith('{')) depth++
      continue
    }
    if (line.endsWith('{')) {
      depth = 1
      parseStateLine(line.replace(/\s*\{$/, ''), parsed)
      continue
    }
    parseStateLine(line, parsed)
  }

  if (parsed.labels.size === 0 && parsed.transitions.length === 0) return null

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

  const positions = placeByLayers({
    ids,
    edges: parsed.transitions.filter(
      (t) => t.from !== GATE_REF && t.to !== GATE_REF,
    ),
  })

  const states: VState[] = ids.map((id) => {
    const pos = positions.get(id)!
    const note = parsed.notes.get(id)
    return {
      id,
      label: parsed.labels.get(id) ?? '',
      x: pos.x,
      y: pos.y,
      kind: 'state',
      ...(note ? { note } : {}),
    }
  })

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

/* ---------------------------- Flowchart ------------------------------- */

/** Aperturas de forma, de la más larga a la más corta (para no solapar). */
const OPENERS: Array<{ open: string; close: string; shape: NodeShape }> = [
  { open: '((', close: '))', shape: 'circle' },
  { open: '([', close: '])', shape: 'stadium' },
  { open: '{{', close: '}}', shape: 'hexagon' },
  { open: '[(', close: ')]', shape: 'cylinder' },
  { open: '[/', close: '/]', shape: 'parallelogram' },
  { open: '[', close: ']', shape: 'rect' },
  { open: '(', close: ')', shape: 'rounded' },
  { open: '{', close: '}', shape: 'rhombus' },
]

const esc = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const unquote = (value: string) => {
  const text = value.trim()
  if (
    (text.startsWith('"') && text.endsWith('"')) ||
    (text.startsWith("'") && text.endsWith("'"))
  ) {
    return text.slice(1, -1)
  }
  return text
}

interface Hit {
  id: string
  shape?: NodeShape
  label: string
  start: number
  end: number
}

/** Encuentra los nodos con forma de una línea (`A[Texto]`, `B{¿Sí?}`...). */
function findNodes(line: string): Hit[] {
  const hits: Hit[] = []
  const spans: Array<[number, number]> = []
  const overlaps = (start: number, end: number) =>
    spans.some(([a, b]) => start < b && end > a)

  for (const spec of OPENERS) {
    const pattern = new RegExp(
      `([A-Za-z_][\\w]*)\\s*${esc(spec.open)}([^\\n]*?)${esc(spec.close)}`,
      'g',
    )
    let match: RegExpExecArray | null
    while ((match = pattern.exec(line))) {
      const start = match.index
      const end = match.index + match[0].length
      if (overlaps(start, end)) continue
      spans.push([start, end])
      hits.push({
        id: match[1],
        shape: spec.shape,
        label: unquote(match[2]),
        start,
        end,
      })
    }
  }

  hits.sort((a, b) => a.start - b.start)
  return hits
}

const ARROW_GAP = /^\s*(-->|---|-\.-+>|==>|--o|--x|~~~)\s*(?:\|([^|]*)\|)?\s*$/

const tokenToArrow = (token: string): FlowArrow => {
  if (token === '---') return 'open'
  if (token.startsWith('-.-')) return 'dotted'
  if (token === '==>') return 'thick'
  if (token === '--o') return 'circle'
  if (token === '--x') return 'cross'
  if (token === '~~~') return 'open'
  return 'arrow'
}

const FLOW_SKIP = new Set([
  'subgraph',
  'end',
  'style',
  'classdef',
  'class',
  'linkstyle',
  'click',
  'acctitle',
  'accdescr',
])

export function parseFlowchart(code: string): VisualDoc | null {
  if (!isFlowchart(code)) return null

  const states = new Map<string, VState>()
  const transitions: VTransition[] = []
  let direction: FlowDirection | undefined

  // Dirección de la cabecera: `flowchart LR` / `graph TD`
  const head = firstLine(code).match(/^(?:flowchart|graph)\s+(TB|TD|LR|RL|BT)/i)
  if (head) {
    const value = head[1].toUpperCase()
    direction = (value === 'TD' ? 'TB' : value) as FlowDirection
  }

  const addNode = (hit: Hit) => {
    const existing = states.get(hit.id)
    if (existing) {
      if (hit.shape && !existing.shape) existing.shape = hit.shape
      if (hit.label && !existing.label) existing.label = hit.label
      return
    }
    states.set(hit.id, {
      id: hit.id,
      label: hit.label,
      x: 0,
      y: 0,
      kind: 'state',
      ...(hit.shape ? { shape: hit.shape } : {}),
    })
  }

  for (const raw of code.split('\n')) {
    const line = clean(raw)
    if (!line) continue
    const headWord = line.split(/\s+/)[0].toLowerCase()
    if (FLOW_SKIP.has(headWord)) continue

    const inlineDir = line.match(/^direction\s+(TB|LR|RL|BT)$/i)
    if (inlineDir) {
      const value = inlineDir[1].toUpperCase()
      direction = (value === 'TD' ? 'TB' : value) as FlowDirection
      continue
    }

    const hits = findNodes(line)
    if (hits.length === 0) continue
    hits.forEach(addNode)

    let lastEdge: VTransition | null = null
    for (let i = 0; i < hits.length - 1; i++) {
      const gap = line.slice(hits[i].end, hits[i + 1].start)
      const match = gap.match(ARROW_GAP)
      if (!match) continue
      const arrow = tokenToArrow(match[1])
      const edge: VTransition = {
        id: uid(),
        from: hits[i].id,
        to: hits[i + 1].id,
        label: (match[2] ?? '').trim(),
        dotted: arrow === 'dotted',
        arrow,
      }
      transitions.push(edge)
      lastEdge = edge
    }

    // Etiqueta final: `A --> B: texto`
    if (lastEdge && !lastEdge.label) {
      const tail = line
        .slice(hits[hits.length - 1].end)
        .match(/^\s*:\s*(.+)$/)
      if (tail) lastEdge.label = tail[1].trim()
    }
  }

  if (states.size === 0) return null

  const ids = [...states.keys()]
  const positions = placeByLayers({ ids, edges: transitions })
  for (const [id, pos] of positions) {
    const state = states.get(id)!
    state.x = pos.x
    state.y = pos.y
  }

  const valid = new Set(ids)
  const unique = transitions.filter(
    (t, index) =>
      t.from !== t.to &&
      valid.has(t.from) &&
      valid.has(t.to) &&
      transitions.findIndex(
        (other) =>
          other.from === t.from && other.to === t.to && other.label === t.label,
      ) === index,
  )

  return {
    kind: 'flow',
    direction,
    states: [...states.values()],
    transitions: unique,
    background: null,
  }
}
