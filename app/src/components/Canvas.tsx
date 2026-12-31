import { useCallback, useEffect, useRef, useState } from 'react'
import type { RenderError } from '../types'

interface Props {
  svg: string | null
  width: number
  height: number
  loading: boolean
  error: RenderError | null
  onDownload: () => void
  onCopy: () => void
}

const MIN_SCALE = 0.1
const MAX_SCALE = 4
const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v))

export function Canvas({
  svg,
  width,
  height,
  loading,
  error,
  onDownload,
  onCopy,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const [tx, setTx] = useState(0)
  const [ty, setTy] = useState(0)
  const pan = useRef<{ id: number; x: number; y: number; tx: number; ty: number } | null>(
    null,
  )
  const [isPanning, setIsPanning] = useState(false)

  const fit = useCallback(() => {
    const el = containerRef.current
    if (!el) return
    // Medimos el tamaño real ya renderizado (offsetWidth ignora el transform)
    const w = contentRef.current?.offsetWidth || width
    const h = contentRef.current?.offsetHeight || height
    if (!w || !h) return
    const cw = el.clientWidth
    const ch = el.clientHeight
    const pad = 56
    // Tope 1.25x: los diagramas pequeños no deben quedar enormes
    const s = clamp(
      Math.min(cw / (w + pad), ch / (h + pad)),
      MIN_SCALE,
      1.25,
    )
    setScale(s)
    setTx((cw - w * s) / 2)
    setTy((ch - h * s) / 2)
  }, [width, height])

  const zoomAt = useCallback((factor: number, cx: number, cy: number) => {
    setScale((prev) => {
      const next = clamp(prev * factor, MIN_SCALE, MAX_SCALE)
      if (next === prev) return prev
      const ratio = next / prev
      setTx((t) => cx - (cx - t) * ratio)
      setTy((t) => cy - (cy - t) * ratio)
      return next
    })
  }, [])

  // Re-encajar cuando cambia el diagrama renderizado
  useEffect(() => {
    fit()
  }, [fit, svg])

  // Zoom con rueda (requiere listener no pasivo)
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      const factor = Math.exp(-e.deltaY * 0.0016)
      zoomAt(factor, e.clientX - rect.left, e.clientY - rect.top)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [zoomAt])

  const startPan = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    pan.current = { id: e.pointerId, x: e.clientX, y: e.clientY, tx, ty }
    setIsPanning(true)
  }
  const movePan = (e: React.PointerEvent) => {
    const p = pan.current
    if (!p || p.id !== e.pointerId) return
    setTx(p.tx + (e.clientX - p.x))
    setTy(p.ty + (e.clientY - p.y))
  }
  const endPan = (e: React.PointerEvent) => {
    if (pan.current?.id === e.pointerId) {
      pan.current = null
      setIsPanning(false)
    }
  }

  const percent = Math.round(scale * 100)

  return (
    <section className="canvas">
      <div className="canvas__bar">
        <div className="canvas__actions">
          <button type="button" className="btn btn--ghost" onClick={onCopy}>
            Copiar código
          </button>
          <button type="button" className="btn" onClick={onDownload}>
            Descargar SVG
          </button>
        </div>
        <div className="zoom">
          <button
            type="button"
            className="zoom__btn"
            title="Alejar"
            onClick={() => {
              const el = containerRef.current
              if (el) zoomAt(1 / 1.2, el.clientWidth / 2, el.clientHeight / 2)
            }}
          >
            −
          </button>
          <span className="zoom__value">{percent}%</span>
          <button
            type="button"
            className="zoom__btn"
            title="Acercar"
            onClick={() => {
              const el = containerRef.current
              if (el) zoomAt(1.2, el.clientWidth / 2, el.clientHeight / 2)
            }}
          >
            +
          </button>
          <button type="button" className="btn btn--ghost" onClick={fit}>
            Ajustar
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              const el = containerRef.current
              if (!el) return
              setScale(1)
              setTx((el.clientWidth - width) / 2)
              setTy((el.clientHeight - height) / 2)
            }}
          >
            100%
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        className={`canvas__viewport${isPanning ? ' is-panning' : ''}`}
        onPointerDown={startPan}
        onPointerMove={movePan}
        onPointerUp={endPan}
        onPointerCancel={endPan}
      >
        {svg && !error && (
          <div
            ref={contentRef}
            className="canvas__content"
            style={{
              transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
            }}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        )}

        {loading && (
          <div className="canvas__badge">
            <span className="spinner" /> Renderizando…
          </div>
        )}

        {error && (
          <div className="canvas__error" role="alert">
            <strong>Error de sintaxis</strong>
            <p>{error.message}</p>
            {error.detail && <pre>{error.detail}</pre>}
          </div>
        )}

        {!svg && !error && !loading && (
          <div className="canvas__placeholder">
            <p>Escribe o selecciona un diagrama para verlo aquí</p>
          </div>
        )}
      </div>
    </section>
  )
}
