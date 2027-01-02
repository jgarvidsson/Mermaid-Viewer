import {
  sanitizeId,
  type DiagramKind,
  type FlowArrow,
  type FlowDirection,
  type NodeShape,
  type Selection,
  type VisualDoc,
} from './model'

interface Props {
  kind: DiagramKind
  doc: VisualDoc
  selection: Selection
  onChange: (doc: VisualDoc) => void
  onDelete: () => void
}

const SHAPES: NodeShape[] = [
  'rect',
  'rounded',
  'stadium',
  'rhombus',
  'circle',
  'cylinder',
  'parallelogram',
  'hexagon',
]

const SHAPE_LABEL: Record<NodeShape, string> = {
  rect: 'Caja',
  rounded: 'Redondeada',
  stadium: 'Terminal',
  rhombus: 'Decisión',
  circle: 'Círculo',
  cylinder: 'Base de datos',
  parallelogram: 'Paralelogramo',
  hexagon: 'Hexágono',
}

const ARROWS: FlowArrow[] = ['arrow', 'open', 'dotted', 'thick', 'circle', 'cross']

const ARROW_LABEL: Record<FlowArrow, string> = {
  arrow: 'Con flecha (--> )',
  open: 'Línea simple (---)',
  dotted: 'Punteada (-.->)',
  thick: 'Gruesa (==>)',
  circle: 'Con círculo (--o)',
  cross: 'Con cruz (--x)',
}

export function Inspector({
  kind,
  doc,
  selection,
  onChange,
  onDelete,
}: Props) {
  if (!selection) {
    return (
      <section className="panel">
        <h2 className="panel__title">Propiedades</h2>

        {kind === 'flow' && (
          <label className="field">
            <span>Dirección del diagrama</span>
            <select
              value={doc.direction ?? 'TB'}
              onChange={(e) =>
                onChange({
                  ...doc,
                  direction: e.target.value as FlowDirection,
                })
              }
            >
              <option value="TB">De arriba abajo (TB)</option>
              <option value="LR">De izquierda a derecha (LR)</option>
              <option value="RL">De derecha a izquierda (RL)</option>
              <option value="BT">De abajo arriba (BT)</option>
            </select>
          </label>
        )}

        <p className="panel__help">
          Selecciona un elemento para editarlo.
        </p>
        <ul className="panel__legend">
          <li>
            <kbd>V</kbd> seleccionar
          </li>
          <li>
            <kbd>S</kbd> {kind === 'flow' ? 'nuevo nodo' : 'nuevo estado'}
          </li>
          <li>
            <kbd>L</kbd> {kind === 'flow' ? 'conexión' : 'transición'} (origen
            → destino)
          </li>
          {kind === 'state' && (
            <li>
              <kbd>N</kbd> nota sobre un estado
            </li>
          )}
          <li>
            <kbd>Supr</kbd> eliminar selección
          </li>
        </ul>
      </section>
    )
  }

  if (selection.kind === 'transition') {
    const transition = doc.transitions.find((t) => t.id === selection.id)
    if (!transition) return null
    const from = doc.states.find((s) => s.id === transition.from)
    const to = doc.states.find((s) => s.id === transition.to)

    return (
      <section className="panel">
        <h2 className="panel__title">Transición</h2>

        <label className="field">
          <span>Etiqueta</span>
          <input
            type="text"
            value={transition.label}
            placeholder="evento"
            onChange={(e) =>
              onChange({
                ...doc,
                transitions: doc.transitions.map((t) =>
                  t.id === transition.id ? { ...t, label: e.target.value } : t,
                ),
              })
            }
          />
        </label>

        {kind === 'flow' ? (
          <label className="field">
            <span>Trazo</span>
            <select
              value={
                transition.arrow ?? (transition.dotted ? 'dotted' : 'arrow')
              }
              onChange={(e) => {
                const arrow = e.target.value as FlowArrow
                onChange({
                  ...doc,
                  transitions: doc.transitions.map((t) =>
                    t.id === transition.id
                      ? { ...t, arrow, dotted: arrow === 'dotted' }
                      : t,
                  ),
                })
              }}
            >
              {ARROWS.map((arrow) => (
                <option key={arrow} value={arrow}>
                  {ARROW_LABEL[arrow]}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <div className="field">
            <span>Trazo</span>
            <div className="seg">
              <button
                type="button"
                className={!transition.dotted ? 'is-active' : ''}
                onClick={() =>
                  onChange({
                    ...doc,
                    transitions: doc.transitions.map((t) =>
                      t.id === transition.id ? { ...t, dotted: false } : t,
                    ),
                  })
                }
              >
                Sólida
              </button>
              <button
                type="button"
                className={transition.dotted ? 'is-active' : ''}
                onClick={() =>
                  onChange({
                    ...doc,
                    transitions: doc.transitions.map((t) =>
                      t.id === transition.id ? { ...t, dotted: true } : t,
                    ),
                  })
                }
              >
                Punteada
              </button>
            </div>
          </div>
        )}

        <p className="field__meta">
          {from?.label || from?.id} → {to?.label || to?.id}
        </p>

        <div className="panel__row">
          <button
            type="button"
            className="btn btn--block"
            onClick={() =>
              onChange({
                ...doc,
                transitions: doc.transitions.map((t) =>
                  t.id === transition.id
                    ? { ...t, from: t.to, to: t.from }
                    : t,
                ),
              })
            }
          >
            Invertir dirección
          </button>
        </div>
        <div className="panel__row">
          <button type="button" className="btn btn--block btn--danger" onClick={onDelete}>
            Eliminar transición
          </button>
        </div>
      </section>
    )
  }

  if (selection.kind === 'bg') {
    const bg = doc.background
    if (!bg) return null
    return (
      <section className="panel">
        <h2 className="panel__title">Imagen de fondo</h2>

        <label className="field">
          <span>Opacidad · {Math.round(bg.opacity * 100)}%</span>
          <input
            type="range"
            min={5}
            max={100}
            value={Math.round(bg.opacity * 100)}
            onChange={(e) =>
              onChange({
                ...doc,
                background: { ...bg, opacity: Number(e.target.value) / 100 },
              })
            }
          />
        </label>

        <label className="field">
          <span>Tamaño</span>
          <input
            type="range"
            min={120}
            max={2400}
            value={Math.round(bg.w)}
            onChange={(e) => {
              const w = Number(e.target.value)
              onChange({
                ...doc,
                background: { ...bg, w, h: Math.round(bg.h * (w / bg.w)) },
              })
            }}
          />
        </label>

        <label className="check">
          <input
            type="checkbox"
            checked={bg.locked}
            onChange={(e) =>
              onChange({
                ...doc,
                background: { ...bg, locked: e.target.checked },
              })
            }
          />
          Bloquear (para calcar encima)
        </label>

        <div className="panel__row">
          <button
            type="button"
            className="btn btn--block"
            onClick={() =>
              onChange({
                ...doc,
                background: { ...bg, x: 0, y: 0 },
              })
            }
          >
            Reiniciar posición
          </button>
        </div>
        <div className="panel__row">
          <button
            type="button"
            className="btn btn--block btn--danger"
            onClick={onDelete}
          >
            Quitar imagen
          </button>
        </div>
      </section>
    )
  }

  const state = doc.states.find((s) => s.id === selection.id)
  if (!state) return null

  return (
    <section className="panel">
      <h2 className="panel__title">
        {state.kind === 'state' ? 'Estado' : state.kind === 'start' ? 'Inicio' : 'Fin'}
      </h2>

      <label className="field">
        <span>Identificador</span>
        <input
          type="text"
          value={state.id}
          disabled={state.kind !== 'state'}
          onChange={(e) => {
            const next = sanitizeId(e.target.value, doc.states, state.id)
            onChange({
              ...doc,
              states: doc.states.map((s) =>
                s.id === state.id ? { ...s, id: next } : s,
              ),
              transitions: doc.transitions.map((t) => ({
                ...t,
                from: t.from === state.id ? next : t.from,
                to: t.to === state.id ? next : t.to,
              })),
            })
          }}
        />
      </label>

      {state.kind === 'state' && (
        <>
          <label className="field">
            <span>Etiqueta</span>
            <input
              type="text"
              value={state.label}
              placeholder="Nombre visible"
              onChange={(e) =>
                onChange({
                  ...doc,
                  states: doc.states.map((s) =>
                    s.id === state.id ? { ...s, label: e.target.value } : s,
                  ),
                })
              }
            />
          </label>

          {kind === 'flow' && (
            <label className="field">
              <span>Forma</span>
              <select
                value={state.shape ?? 'rect'}
                onChange={(e) =>
                  onChange({
                    ...doc,
                    states: doc.states.map((s) =>
                      s.id === state.id
                        ? { ...s, shape: e.target.value as NodeShape }
                        : s,
                    ),
                  })
                }
              >
                {SHAPES.map((shape) => (
                  <option key={shape} value={shape}>
                    {SHAPE_LABEL[shape]}
                  </option>
                ))}
              </select>
            </label>
          )}

          {kind === 'state' && (
            <>
              <label className="field">
                <span>Nota</span>
                <textarea
                  rows={2}
                  value={state.note?.text ?? ''}
                  placeholder="Texto de la nota"
                  onChange={(e) =>
                    onChange({
                      ...doc,
                      states: doc.states.map((s) =>
                        s.id === state.id
                          ? {
                              ...s,
                              note: {
                                text: e.target.value,
                                side: s.note?.side ?? 'right',
                              },
                            }
                          : s,
                      ),
                    })
                  }
                />
              </label>

              <label className="field">
                <span>Posición de la nota</span>
                <select
                  value={state.note?.side ?? 'right'}
                  disabled={!state.note?.text.trim()}
                  onChange={(e) =>
                    onChange({
                      ...doc,
                      states: doc.states.map((s) =>
                        s.id === state.id && s.note
                          ? {
                              ...s,
                              note: {
                                ...s.note,
                                side: e.target.value as 'left' | 'right' | 'over',
                              },
                            }
                          : s,
                      ),
                    })
                  }
                >
                  <option value="left">Izquierda</option>
                  <option value="right">Derecha</option>
                  <option value="over">Encima</option>
                </select>
              </label>
            </>
          )}
        </>
      )}

      <p className="field__meta">
        x: {state.x} · y: {state.y}
      </p>

      <div className="panel__row">
        <button
          type="button"
          className="btn btn--block btn--danger"
          onClick={onDelete}
        >
          Eliminar
        </button>
      </div>
    </section>
  )
}
