import flowchartSrc from '../samples/flowchart.mmd?raw'
import sequenceSrc from '../samples/sequence.mmd?raw'
import classSrc from '../samples/class.mmd?raw'
import stateSrc from '../samples/state.mmd?raw'
import type { Diagram } from '../types'

/** Detecta el tipo de diagrama a partir de la primera línea con contenido. */
export function detectType(source: string): string {
  const line = source
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l && !l.startsWith('%%'))
  if (!line) return 'mermaid'

  const first = line.split(/\s+/)[0].toLowerCase()
  const known = [
    'flowchart',
    'graph',
    'sequencediagram',
    'classdiagram',
    'statediagram',
    'statediagram-v2',
    'erdiagram',
    'gantt',
    'pie',
    'journey',
    'mindmap',
    'timeline',
    'quadrantchart',
    'gitgraph',
    'requirementdiagram',
    'c4context',
    'block',
    'sankey-beta',
    'packet-beta',
    'kanban',
  ]
  if (!known.includes(first)) return 'mermaid'
  return first === 'statediagram-v2' ? 'stateDiagram-v2' : first
}

const make = (name: string, source: string): Diagram => ({
  id: `builtin-${name.toLowerCase().replace(/\s+/g, '-')}`,
  name,
  source,
  type: detectType(source),
  builtin: true,
})

export const SAMPLES: Diagram[] = [
  make('Flujo de servicio (TB)', flowchartSrc),
  make('Secuencia · NavTS + X3', sequenceSrc),
  make('Clases · Dominio', classSrc),
  make('Estados · Ciclo de vida', stateSrc),
]
