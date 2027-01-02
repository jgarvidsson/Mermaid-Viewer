import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AREA_H,
  AREA_W,
  GATE,
  GATE_STEP,
  GRID,
  SHAPE_SIZE,
  STATE_H,
  STATE_W,
  clamp,
  docKind,
  nextId,
  removeSelection as removeDocSelection,
  sizeOf,
  snapTo,
  uid,
  type NodeShape,
  type Selection,
  type Tool,
  type VisualDoc,
  type VState,
} from './model'
import './editor.css'

interface Props {
  doc: VisualDoc
  onChange: (doc: VisualDoc) => void
  tool: Tool
  setTool: (tool: Tool) => void
  selection: Selection
  setSelection: (selection: Selection) => void
  /** Aviso cuando el lienzo no puede representar el diagrama activo. */
  notice?: { title: string; text: string } | null
}

type DragState =
  | { kind: 'state'; id: string; px: number; py: number; ox: number; oy: number }
  | { kind: 'bg'; px: number; py: number; ox: number; oy: number }

/** Rectángulo real del estado (x,y es la esquina superior izquierda). */
const rectOf = (s: VState) => ({ x: s.x, y: s.y, ...sizeOf(s) })

const centerOf = (s: VState) => {
  const { w, h } = sizeOf(s)
  return { x: s.x + w / 2, y: s.y + h / 2 }
}

/** Punto donde una línea desde el centro sale del rectángulo hacia `toward`. */
function edgePoint(
  rect: { x: number; y: number; w: number; h: number },
  toward: { x: number; y: number },
) {
  const cx = rect.x + rect.w / 2
  const cy = rect.y + rect.h / 2
  const dx = toward.x - cx
  const dy = toward.y - cy
  if (dx === 0 && dy === 0) return { x: cx, y: cy }
  const hw = rect.w / 2 + 5
  const hh = rect.h / 2 + 5
  const tx = dx === 0 ? Number.POSITIVE_INFINITY : hw / Math.abs(dx)
  const ty = dy === 0 ? Number.POSITIVE_INFINITY : hh / Math.abs(dy)
  const t = Math.min(tx, ty)
  return { x: cx + dx * t, y: cy + dy * t }
}

export function VisualEditor({
  doc,
  onChange,
  tool,
  setTool,
  selection,
  setSelection,
  notice = null,
}: Props) {
  const innerRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragState | null>(null)
  const [linkFrom, setLinkFrom] = useState<string | null>(null)
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null)

  const stateById = (id: string) => doc.states.find((s) => s.id === id)

  const toLocal = (e: { clientX: number; clientY: number }) => {
    const rect = innerRef.current?.getBoundingClientRect()
    if (!rect) return { x: 0, y: 0 }
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  /* ------------------------ creación de elementos ------------------------ */

  const reveal = (x: number, y: number) => {
    const el = scrollRef.current
    if (!el) return
    el.scrollTo({
      left: Math.max(0, x - el.clientWidth / 2),
      top: Math.max(0, y - el.clientHeight / 2),
      behavior: 'smooth',
    })
  }

  const placeState = (kind: 'state' | 'start' | 'end', at: { x: number; y: number }) => {
    const flow = docKind(doc) === 'flow'
    // En flowchart las herramientas crean nodos con forma; en estado, puertas
    const shape: NodeShape | undefined = flow
      ? kind === 'state'
        ? 'rect'
        : kind === 'start'
          ? 'stadium'
          : 'circle'
      : undefined
    const size = shape
      ? SHAPE_SIZE[shape]
      : kind === 'state'
        ? { w: STATE_W, h: STATE_H }
        : { w: GATE, h: GATE }
    const step = flow || kind === 'state' ? GRID : GATE_STEP
    const w = size.w
    const h = size.h

    const state: VState = {
      id: flow || kind === 'state' ? nextId(doc.states) : `g${uid()}`,
      label: flow
        ? kind === 'state'
          ? 'Nodo'
          : kind === 'start'
            ? 'Inicio'
            : 'Fin'
        : kind === 'state'
          ? 'Nuevo estado'
          : '',
      x: clamp(snapTo(at.x - w / 2, step), 0, AREA_W - w),
      y: clamp(snapTo(at.y - h / 2, step), 0, AREA_H - h),
      kind: flow ? 'state' : kind,
      ...(shape ? { shape } : {}),
    }
    onChange({ ...doc, states: [...doc.states, state] })
    setSelection({ kind: 'state', id: state.id })
    setTool('select')
    reveal(state.x + w / 2, state.y + h / 2)
  }

  /* ----------------------------- interacción ----------------------------- */

  const handleCanvasPointerDown = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement
    if (target !== innerRef.current) return

    const point = toLocal(e)

    if (tool === 'state') return placeState('state', point)
    if (tool === 'start') return placeState('start', point)
    if (tool === 'end') return placeState('end', point)
    if (tool === 'link' && linkFrom) {
      setLinkFrom(null)
      setCursor(null)
      return
    }
    setSelection(null)
  }

  const handleStatePointerDown = (e: React.PointerEvent, state: VState) => {
    e.stopPropagation()

    if (tool === 'link') {
      if (!linkFrom) {
        setLinkFrom(state.id)
        return
      }
      if (linkFrom === state.id) {
        setLinkFrom(null)
        return
      }
      const transition = {
        id: uid(),
        from: linkFrom,
        to: state.id,
        label: '',
        dotted: false,
      }
      onChange({ ...doc, transitions: [...doc.transitions, transition] })
      setLinkFrom(null)
      setCursor(null)
      setSelection({ kind: 'transition', id: transition.id })
      setTool('select')
      return
    }

    if (tool === 'note') {
      if (state.kind !== 'state' || docKind(doc) === 'flow') return
      onChange({
        ...doc,
        states: doc.states.map((s) =>
          s.id === state.id
            ? { ...s, note: s.note ?? { text: 'Nota', side: 'right' } }
            : s,
        ),
      })
      setSelection({ kind: 'state', id: state.id })
      setTool('select')
      return
    }

    setSelection({ kind: 'state', id: state.id })
    if (tool !== 'select') return

    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    dragRef.current = {
      kind: 'state',
      id: state.id,
      px: e.clientX,
      py: e.clientY,
      ox: state.x,
      oy: state.y,
    }
  }

  const handleBgPointerDown = (e: React.PointerEvent) => {
    if (tool !== 'select' || !doc.background || doc.background.locked) return
    e.stopPropagation()
    setSelection({ kind: 'bg' })
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    dragRef.current = {
      kind: 'bg',
      px: e.clientX,
      py: e.clientY,
      ox: doc.background.x,
      oy: doc.background.y,
    }
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (linkFrom) setCursor(toLocal(e))

    const drag = dragRef.current
    if (!drag) return
    const dx = e.clientX - drag.px
    const dy = e.clientY - drag.py

    if (drag.kind === 'state') {
      const state = stateById(drag.id)
      if (!state) return
      const { w, h } = sizeOf(state)
      const step = state.kind === 'state' ? GRID : GATE_STEP
      onChange({
        ...doc,
        states: doc.states.map((s) =>
          s.id === drag.id
            ? {
                ...s,
                x: clamp(snapTo(drag.ox + dx, step), 0, AREA_W - w),
                y: clamp(snapTo(drag.oy + dy, step), 0, AREA_H - h),
              }
            : s,
        ),
      })
      return
    }

    if (drag.kind === 'bg' && doc.background) {
      onChange({
        ...doc,
        background: {
          ...doc.background,
          x: drag.ox + dx,
          y: drag.oy + dy,
        },
      })
    }
  }

  const handlePointerUp = () => {
    dragRef.current = null
  }

  /* -------------------------------- teclado ------------------------------ */

  const removeSelection = useCallback(() => {
    if (!selection) return
    onChange(removeDocSelection(doc, selection))
    setSelection(null)
  }, [doc, onChange, selection, setSelection])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return
      }
      if (e.key === 'Escape') {
        setLinkFrom(null)
        setCursor(null)
        setTool('select')
        setSelection(null)
        return
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        removeSelection()
        return
      }
      const key = e.key.toLowerCase()
      const map: Record<string, Tool> = {
        v: 'select',
        s: 'state',
        l: 'link',
        n: 'note',
        i: 'start',
        o: 'end',
      }
      if (map[key] && !(key === 'n' && docKind(doc) === 'flow')) {
        setLinkFrom(null)
        setTool(map[key])
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [doc, removeSelection, setSelection, setTool])

  /* -------------------------------- dibujo -------------------------------- */

  const linkSource = linkFrom ? stateById(linkFrom) : null
  const rubberStart =
    linkSource && cursor ? edgePoint(rectOf(linkSource), cursor) : null

  return (
    <div className="vcanvas">
      <div className="vcanvas__hint">
        {tool === 'link' && linkFrom
          ? `Elige el ${docKind(doc) === 'flow' ? 'nodo' : 'estado'} de destino · Esc cancela`
          : tool === 'select'
            ? `Arrastra para mover · Supr elimina · ${
                docKind(doc) === 'flow'
                  ? 'V S I O L cambian de herramienta'
                  : 'V S L N cambian de herramienta'
              }`
            : 'Haz clic en el lienzo para colocar'}
      </div>

      <div className="vcanvas__scroll" ref={scrollRef}>
        <div
          ref={innerRef}
          className={`vcanvas__inner${tool !== 'select' ? ` is-tool-${tool}` : ''}`}
          style={{ width: AREA_W, height: AREA_H }}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        >
          {doc.background && (
            <img
              className={`vbg${doc.background.locked ? ' is-locked' : ''}`}
              src={doc.background.src}
              alt=""
              draggable={false}
              style={{
                left: doc.background.x,
                top: doc.background.y,
                width: doc.background.w,
                height: doc.background.h,
                opacity: doc.background.opacity,
              }}
              onPointerDown={handleBgPointerDown}
            />
          )}

          <svg
            className="vedges"
            width={AREA_W}
            height={AREA_H}
            aria-hidden
          >
            <defs>
              <marker
                id="varrow"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M0,0 L10,5 L0,10 z" className="vedges__arrow" />
              </marker>
              <marker
                id="varrow-active"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M0,0 L10,5 L0,10 z" className="vedges__arrow-active" />
              </marker>
            </defs>

            {doc.transitions.map((t) => {
              const from = stateById(t.from)
              const to = stateById(t.to)
              if (!from || !to) return null
              const start = edgePoint(rectOf(from), centerOf(to))
              const end = edgePoint(rectOf(to), centerOf(from))
              const selected = selection?.kind === 'transition' &&
                selection.id === t.id
              const mid = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 }
              return (
                <g key={t.id} className={selected ? 'is-selected' : undefined}>
                  <line
                    className="vedges__line"
                    x1={start.x}
                    y1={start.y}
                    x2={end.x}
                    y2={end.y}
                    strokeDasharray={t.dotted ? '6 6' : undefined}
                    markerEnd={selected ? 'url(#varrow-active)' : 'url(#varrow)'}
                  />
                  {t.label.trim() && (
                    <g transform={`translate(${mid.x}, ${mid.y})`}>
                      <rect
                        className="vedges__label-bg"
                        x={-t.label.length * 3.4 - 7}
                        y={-9}
                        width={t.label.length * 6.8 + 14}
                        height={18}
                        rx={9}
                      />
                      <text className="vedges__label" textAnchor="middle" y={4}>
                        {t.label}
                      </text>
                    </g>
                  )}
                  <line
                    className="vedges__hit"
                    x1={start.x}
                    y1={start.y}
                    x2={end.x}
                    y2={end.y}
                    onPointerDown={(e) => {
                      e.stopPropagation()
                      setSelection({ kind: 'transition', id: t.id })
                      setTool('select')
                    }}
                  />
                </g>
              )
            })}

            {rubberStart && cursor && (
              <line
                className="vedges__rubber"
                x1={rubberStart.x}
                y1={rubberStart.y}
                x2={cursor.x}
                y2={cursor.y}
              />
            )}
          </svg>

          {doc.states.map((state) => {
            const { w, h } = sizeOf(state)
            const selected =
              selection?.kind === 'state' && selection.id === state.id
            const linking = linkFrom === state.id
            if (state.kind !== 'state') {
              return (
                <button
                  key={state.id}
                  type="button"
                  className={`vgate vgate--${state.kind}${selected ? ' is-selected' : ''}${linking ? ' is-linking' : ''}`}
                  style={{ left: state.x, top: state.y, width: w, height: h }}
                  title={state.kind === 'start' ? 'Inicio' : 'Fin'}
                  onPointerDown={(e) => handleStatePointerDown(e, state)}
                >
                  <span className="vgate__dot" />
                </button>
              )
            }
            return (
              <div
                key={state.id}
                className={`vstate${state.shape ? ` vstate--${state.shape}` : ''}${selected ? ' is-selected' : ''}${linking ? ' is-linking' : ''}`}
                style={{ left: state.x, top: state.y, width: w, height: h }}
                onPointerDown={(e) => handleStatePointerDown(e, state)}
              >
                <span className="vstate__label">
                  {state.label.trim() || state.id}
                </span>
                <span className="vstate__id">{state.id}</span>
                {state.note?.text.trim() && (
                  <span className={`vstate__note vstate__note--${state.note.side}`}>
                    {state.note.text}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {doc.states.length === 0 && (
        <div className="vcanvas__empty">
          {notice ? (
            <>
              <strong>{notice.title}</strong>
              <p>{notice.text}</p>
            </>
          ) : (
            <>
              <strong>Lienzo en blanco</strong>
              <p>
                Pulsa <kbd>S</kbd> y haz clic para colocar el primer estado,
                o sube una imagen de fondo y calca encima.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  )
}
