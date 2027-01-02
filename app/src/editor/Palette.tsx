import { useRef, type ReactElement } from 'react'
import type { DiagramKind, Tool } from '../editor/model'

interface Props {
  kind: DiagramKind
  hasContent: boolean
  onKindChange: (kind: DiagramKind) => void
  tool: Tool
  setTool: (tool: Tool) => void
  hasBackground: boolean
  onBackgroundFile: (file: File) => void
  onClear: () => void
}

const TOOLS: {
  id: Tool
  label: string
  /** Nombre alternativo en modo flowchart. */
  flowLabel?: string
  /** En flowchart no existen las notas. */
  stateOnly?: boolean
  key: string
  icon: ReactElement
}[] = [
  {
    id: 'select',
    label: 'Seleccionar',
    key: 'V',
    icon: (
      <path
        d="M5 3l14 8-6 1.5L10 20 5 3z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    ),
  },
  {
    id: 'state',
    label: 'Estado',
    flowLabel: 'Nodo',
    key: 'S',
    icon: (
      <rect
        x="3"
        y="7"
        width="18"
        height="10"
        rx="3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    ),
  },
  {
    id: 'start',
    label: 'Inicio',
    flowLabel: 'Terminal',
    key: 'I',
    icon: <circle cx="12" cy="12" r="6" fill="currentColor" />,
  },
  {
    id: 'end',
    label: 'Fin',
    flowLabel: 'Círculo',
    key: 'O',
    icon: (
      <>
        <circle
          cx="12"
          cy="12"
          r="7"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <circle cx="12" cy="12" r="3" fill="currentColor" />
      </>
    ),
  },
  {
    id: 'link',
    label: 'Transición',
    flowLabel: 'Conexión',
    key: 'L',
    icon: (
      <>
        <circle cx="5" cy="19" r="2.4" fill="currentColor" />
        <circle cx="19" cy="5" r="2.4" fill="currentColor" />
        <path
          d="M6.6 17.4 17.4 6.6"
          stroke="currentColor"
          strokeWidth="1.8"
        />
      </>
    ),
  },
  {
    id: 'note',
    label: 'Nota',
    key: 'N',
    stateOnly: true,
    icon: (
      <>
        <path
          d="M4 5h16v10H9l-5 4V5z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </>
    ),
  },
]

export function Palette({
  kind,
  hasContent,
  onKindChange,
  tool,
  setTool,
  hasBackground,
  onBackgroundFile,
  onClear,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const tools = TOOLS.filter((entry) => !(kind === 'flow' && entry.stateOnly))

  return (
    <section className="panel">
      <h2 className="panel__title">Herramientas</h2>
      <div className="tools">
        {tools.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`tool${tool === t.id ? ' is-active' : ''}`}
            onClick={() => setTool(t.id)}
            title={`${kind === 'flow' ? t.flowLabel ?? t.label : t.label} (${t.key})`}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
              {t.icon}
            </svg>
            <span>{kind === 'flow' ? t.flowLabel ?? t.label : t.label}</span>
            <kbd>{t.key}</kbd>
          </button>
        ))}
      </div>

      <h2 className="panel__title">Lienzo</h2>

      <label className="field">
        <span>Tipo de lienzo</span>
        <select
          value={kind}
          disabled={hasContent}
          title={
            hasContent
              ? 'Borra el lienzo para cambiar de tipo'
              : 'Tipo de diagrama que vas a dibujar'
          }
          onChange={(e) => onKindChange(e.target.value as DiagramKind)}
        >
          <option value="state">stateDiagram-v2</option>
          <option value="flow">flowchart</option>
        </select>
      </label>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onBackgroundFile(file)
          e.target.value = ''
        }}
      />
      <div className="panel__row">
        <button
          type="button"
          className="btn btn--block"
          onClick={() => fileRef.current?.click()}
        >
          {hasBackground ? 'Cambiar imagen' : 'Imagen de fondo'}
        </button>
      </div>
      <div className="panel__row">
        <button type="button" className="btn btn--block" onClick={onClear}>
          Vaciar lienzo
        </button>
      </div>

      <p className="panel__help">
        Sube un boceto o captura, colócalo detrás de la cuadrícula y calca
        encima. Se guarda con tu diagrama.
      </p>
    </section>
  )
}
