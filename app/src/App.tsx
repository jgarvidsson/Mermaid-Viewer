import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Sidebar } from './components/Sidebar'
import { Editor } from './components/Editor'
import { Canvas } from './components/Canvas'
import { HelpPanel } from './components/HelpPanel'
import type { HelpEntry } from './help/reference'
import { SAMPLES, detectType } from './data/samples'
import { renderMermaid } from './lib/mermaid'
import { VisualEditor } from './editor/VisualEditor'
import { Palette } from './editor/Palette'
import { Inspector } from './editor/Inspector'
import { generate } from './editor/generate'
import { parseDiagram, supportedKind } from './editor/parse'
import {
  docKind,
  emptyDoc,
  removeSelection,
  type DiagramKind,
  type Selection,
  type Tool,
  type VisualDoc,
} from './editor/model'
import type { Diagram, MermaidTheme, RenderError } from './types'

const DOC_KEY = 'mermaid-viewer:visual-doc'
const DIAGRAMS_KEY = 'mermaid-viewer:diagrams'
const ACTIVE_KEY = 'mermaid-viewer:active'
const ACCENT_KEY = 'mermaid-viewer:accent'

/** Colores de acento predefinidos (legibles en tema claro y oscuro). */
const ACCENTS = [
  '#5b8cff',
  '#0ea5e9',
  '#14b8a6',
  '#22c55e',
  '#84cc16',
  '#f59e0b',
  '#ef4444',
  '#ec4899',
  '#a855f7',
  '#64748b',
]

const loadAccent = (): string | null => {
  try {
    return localStorage.getItem(ACCENT_KEY)
  } catch {
    return null
  }
}

/** Lienzo compartido para diagramas sin dibujo (nunca se muta). */
const EMPTY_DOC: VisualDoc = { states: [], transitions: [], background: null }

type DocMap = Record<string, VisualDoc>

const loadDocs = (): DocMap => {
  try {
    const raw = localStorage.getItem(DOC_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as VisualDoc | DocMap
      if (parsed && Array.isArray((parsed as VisualDoc).states)) {
        // Formato antiguo (un solo lienzo): se asocia al primer diagrama
        return { [SAMPLES[0].id]: parsed as VisualDoc }
      }
      if (parsed && typeof parsed === 'object') {
        const clean: DocMap = {}
        for (const [id, value] of Object.entries(parsed)) {
          const doc = value as VisualDoc
          if (doc && Array.isArray(doc.states) && Array.isArray(doc.transitions)) {
            clean[id] = doc
          }
        }
        return clean
      }
    }
  } catch {
    /* almacenamiento no disponible o datos corruptos */
  }
  // Sin semilla: cada lienzo empieza vacío y el importador lo rellena
  // desde el código (o muestra el aviso si el tipo no es editable)
  return {}
}

const isDiagram = (value: unknown): value is Diagram => {
  const d = value as Diagram
  return !!d && typeof d.id === 'string' && typeof d.source === 'string'
}

const loadStoredDiagrams = (): Diagram[] => {
  try {
    const raw = localStorage.getItem(DIAGRAMS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (Array.isArray(parsed) && parsed.every(isDiagram)) {
      // Solo los que no son de fábrica: así una copia vieja (o retirada)
      // de un ejemplo nunca resucita; los ejemplos llegan de SAMPLES.
      return parsed.filter((diagram) => !diagram.builtin)
    }
  } catch {
    /* datos corruptos: volvemos a los de fábrica */
  }
  return []
}

/** Estado inicial: ejemplos + diagramas propios guardados + activo guardado. */
const INITIAL = (() => {
  const diagrams = [...SAMPLES, ...loadStoredDiagrams()]
  let activeId = SAMPLES[0].id
  try {
    const saved = localStorage.getItem(ACTIVE_KEY)
    if (saved && diagrams.some((d) => d.id === saved)) activeId = saved
  } catch {
    /* sin almacenamiento */
  }
  const active = diagrams.find((d) => d.id === activeId) ?? diagrams[0]
  return { diagrams, activeId: active.id, code: active.source }
})()

const uid = () =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `d-${Date.now()}-${Math.random().toString(36).slice(2)}`

export default function App() {
  const [diagrams, setDiagrams] = useState<Diagram[]>(INITIAL.diagrams)
  const [activeId, setActiveId] = useState(INITIAL.activeId)
  const [code, setCode] = useState(INITIAL.code)
  const [query, setQuery] = useState('')
  const [theme, setTheme] = useState<MermaidTheme>('dark')
  const [accent, setAccent] = useState<string | null>(loadAccent)
  const [paletteOpen, setPaletteOpen] = useState(false)

  // El tema se publica en <html>: body y los herederos no leen variables de .app
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  // El acento elegido sustituye al de la tema (inline: gana a cualquier regla)
  useEffect(() => {
    const root = document.documentElement
    if (accent) {
      root.style.setProperty('--accent', accent)
      root.style.setProperty(
        '--accent-soft',
        `color-mix(in srgb, ${accent} 14%, transparent)`,
      )
    } else {
      root.style.removeProperty('--accent')
      root.style.removeProperty('--accent-soft')
    }
    try {
      if (accent) localStorage.setItem(ACCENT_KEY, accent)
      else localStorage.removeItem(ACCENT_KEY)
    } catch {
      /* sin almacenamiento */
    }
  }, [accent])

  const [svg, setSvg] = useState<string | null>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [error, setError] = useState<RenderError | null>(null)
  const [loading, setLoading] = useState(true)

  const [split, setSplit] = useState(40)
  const [toast, setToast] = useState<string | null>(null)
  const splitRef = useRef<HTMLDivElement>(null)

  // Modo visual: un lienzo por diagrama (docs[activeId])
  const [mode, setMode] = useState<'code' | 'visual'>('code')
  const [docs, setDocs] = useState<DocMap>(loadDocs)
  const [tool, setTool] = useState<Tool>('select')
  const [selection, setSelection] = useState<Selection>(null)
  // En pantallas estrechas la vista previa roba sitio al lienzo
  const [showPreview, setShowPreview] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 1440,
  )
  const [helpOpen, setHelpOpen] = useState(false)

  // Referencia: F1 o ? (si no se está escribiendo)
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
      if (e.key === 'F1' || (e.key === '?' && !e.ctrlKey && !e.metaKey)) {
        e.preventDefault()
        setHelpOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const doc = useMemo(() => docs[activeId] ?? EMPTY_DOC, [docs, activeId])

  /** Escribe el lienzo del diagrama activo (valor u optimizador). */
  const setDoc = useCallback(
    (next: VisualDoc | ((prev: VisualDoc) => VisualDoc)) => {
      setDocs((prev) => {
        const current = prev[activeId] ?? EMPTY_DOC
        const value = typeof next === 'function' ? next(current) : next
        return { ...prev, [activeId]: value }
      })
    },
    [activeId],
  )

  const active = diagrams.find((d) => d.id === activeId)

  // El documento visual genera el código; en modo código se usa el editor.
  const generated = useMemo(() => generate(doc), [doc])

  // Aviso si el lienzo no puede representar el diagrama activo
  const visualNotice = useMemo(() => {
    if (mode !== 'visual' || doc.states.length > 0) return null
    const source = code.trim()
    if (!source) return null
    if (supportedKind(source)) {
      return parseDiagram(source)
        ? null
        : {
            title: 'No se pudo importar',
            text: 'Este diagrama usa sintaxis que el lienzo aún no reconoce; edítalo en modo Código.',
          }
    }
    return {
      title: `Este diagrama es un ${detectType(source)}`,
      text: 'El lienzo visual dibuja stateDiagram-v2 y flowchart. Edítalo en modo Código o pulsa «Nuevo» para dibujar desde cero.',
    }
  }, [mode, doc.states.length, code])
  const source = (mode === 'visual' ? generated : code).trim()

  // Lienzos: se guardan solo de los diagramas que siguen en la lista
  useEffect(() => {
    try {
      const ids = new Set(diagrams.map((d) => d.id))
      const pruned = Object.fromEntries(
        Object.entries(docs).filter(([id]) => ids.has(id)),
      )
      localStorage.setItem(DOC_KEY, JSON.stringify(pruned))
    } catch {
      /* cuota superada (fotografías grandes): seguimos sin persistir */
    }
  }, [docs, diagrams])

  // Lista de diagramas y selección: al recargar no se pierde lo subido.
  // Solo se guardan los que no son de fábrica (ver loadStoredDiagrams).
  useEffect(() => {
    try {
      localStorage.setItem(
        DIAGRAMS_KEY,
        JSON.stringify(diagrams.filter((d) => !d.builtin)),
      )
      localStorage.setItem(ACTIVE_KEY, activeId)
    } catch {
      /* sin almacenamiento: seguimos en memoria */
    }
  }, [diagrams, activeId])

  const showToast = useCallback((message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(null), 1800)
  }, [])

  // Render en vivo con debounce
  useEffect(() => {
    let cancelled = false

    const timer = window.setTimeout(async () => {
      if (!source) {
        setSvg(null)
        setError(null)
        setLoading(false)
        return
      }

      setLoading(true)
      try {
        const result = await renderMermaid(source, theme)
        if (cancelled) return
        setSvg(result.svg)
        setSize({ width: result.width, height: result.height })
        setError(null)
      } catch (err) {
        if (cancelled) return
        setSvg(null)
        setError(err as RenderError)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, 320)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [source, theme])

  /**
   * Si el lienzo del diagrama está vacío, lo rellena desde su código.
   * Nunca pisa un dibujo ya existente.
   */
  const importToCanvas = (id: string, source: string) => {
    if (!source.trim()) return
    const current = docs[id]
    if (current && current.states.length > 0) return
    const parsed = parseDiagram(source)
    if (!parsed) return
    setDocs((prev) => ({ ...prev, [id]: parsed }))
    showToast('Diagrama importado al lienzo')
  }

  /**
   * ¿Se puede escribir el lienzo sobre el código de este diagrama?
   * Solo si está vacío o si es del mismo tipo que el lienzo: nunca se pisa
   * un diagrama de otro tipo sin pedirlo explícitamente.
   */
  const canOverwrite = (source: string) =>
    !source.trim() || supportedKind(source) === docKind(doc)

  const selectDiagram = (id: string) => {
    const target = diagrams.find((d) => d.id === id)
    if (!target) return
    // En modo visual, el dibujo actual se guarda en su diagrama antes de
    // cambiar de uno (si no, el código quedaría desactualizado)
    if (
      id !== activeId &&
      mode === 'visual' &&
      doc.states.length > 0 &&
      generated.trim() !== code.trim() &&
      canOverwrite(code)
    ) {
      changeCode(generated)
    }
    setActiveId(id)
    setCode(target.source)
    // La selección apunta al lienzo anterior: se limpia
    setSelection(null)
    setTool('select')
    importToCanvas(id, target.source)
  }

  const changeCode = (next: string) => {
    setCode(next)
    setDiagrams((list) =>
      list.map((d) =>
        d.id === activeId ? { ...d, source: next, type: detectType(next) } : d,
      ),
    )
  }

  /**
   * Admite .mmd/.mermaid/.txt. De los .md solo readme.md: el resto de
   * documentación vive en docs/, no en el visor.
   */
  const admitido = (file: File) => {
    if (/\.md$/i.test(file.name)) return /^readme\.md$/i.test(file.name)
    if (/\.(mmd|mermaid|txt)$/i.test(file.name)) return true
    return file.type.startsWith('text/')
  }

  /** De un readme.md se extraen los bloques ```mermaid. */
  const extraerMermaid = (text: string) =>
    [...text.matchAll(/```mermaid[ \t]*\n([\s\S]*?)```/g)]
      .map((match) => match[1].trim())
      .filter(Boolean)
      .join('\n\n')

  const upload = async (files: FileList | File[]) => {
    const all = Array.from(files)
    const list = all.filter(admitido)
    const rechazados = all.length - list.length

    if (list.length === 0) {
      showToast(
        rechazados > 0
          ? 'Solo se admiten .mmd, .mermaid, .txt y readme.md'
          : 'Formato no admitido (.mmd, .mermaid, .txt)',
      )
      return
    }

    const added: Diagram[] = []
    let sinBloques = 0
    for (const file of list) {
      const texto = await file.text()
      const esMd = /\.md$/i.test(file.name)
      const source = esMd ? extraerMermaid(texto) : texto
      if (esMd && !source) {
        sinBloques++
        continue
      }
      if (!source.trim()) continue
      const name = file.name.replace(/\.(mmd|mermaid|txt|md)$/i, '')
      added.push({
        id: uid(),
        name,
        source,
        type: detectType(source),
      })
    }

    if (added.length === 0) {
      showToast(
        sinBloques > 0
          ? 'readme.md sin bloques ```mermaid'
          : 'Los archivos estaban vacíos',
      )
      return
    }

    setDiagrams((prev) => [...prev, ...added])
    setActiveId(added[0].id)
    setCode(added[0].source)
    showToast(
      rechazados > 0 || sinBloques > 0
        ? `${added.length} añadidos · ${rechazados + sinBloques} ignorados`
        : `${added.length} archivo(s) añadidos`,
    )
  }

  const removeDiagram = (id: string) => {
    setDiagrams((prev) => {
      const next = prev.filter((d) => d.id !== id)
      if (id === activeId && next.length) {
        setActiveId(next[0].id)
        setCode(next[0].source)
      }
      return next
    })
    setDocs((prev) => {
      if (!(id in prev)) return prev
      const copy = { ...prev }
      delete copy[id]
      return copy
    })
  }

  /** Crea un diagrama vacío en modo código, sin pisar el lienzo actual. */
  const createDiagram = () => {
    const diagram: Diagram = {
      id: uid(),
      name: `Diagrama ${diagrams.length + 1}`,
      source: '',
      type: 'mermaid',
    }
    setDiagrams((prev) => [...prev, diagram])
    // Lienzo en blanco propio: al entrar en Visual no aparece nada
    setDocs((prev) => ({ ...prev, [diagram.id]: EMPTY_DOC }))
    setActiveId(diagram.id)
    setCode('')
    setMode('code')
    setSelection(null)
    setTool('select')
    showToast('Diagrama nuevo: escribe Mermaid o pulsa «Visual» para dibujarlo')
  }

  /** Abre un ejemplo de la referencia como diagrama nuevo. */
  const openExample = (entry: HelpEntry) => {
    const diagram: Diagram = {
      id: uid(),
      name: entry.title,
      source: entry.example,
      type: detectType(entry.example),
    }
    setDiagrams((prev) => [...prev, diagram])
    setDocs((prev) => ({ ...prev, [diagram.id]: EMPTY_DOC }))
    setActiveId(diagram.id)
    setCode(entry.example)
    setMode('code')
    setSelection(null)
    setTool('select')
    setHelpOpen(false)
    showToast(`Ejemplo de ${entry.title} abierto`)
  }

  const renameDiagram = (id: string, name: string) => {
    const clean = name.trim()
    if (!clean) return
    setDiagrams((prev) =>
      prev.map((d) => (d.id === id ? { ...d, name: clean } : d)),
    )
  }

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(source)
      showToast('Código copiado')
    } catch {
      showToast('No se pudo copiar')
    }
  }

  const downloadSvg = () => {
    const node = document.querySelector('.canvas__content svg')
    if (!node) {
      showToast('No hay diagrama que descargar')
      return
    }
    const clone = node.cloneNode(true) as SVGElement
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    const source = new XMLSerializer().serializeToString(clone)
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(active?.name ?? 'diagrama').replace(/[^\wáéíóúüñ -]/gi, '')}.svg`
    a.click()
    URL.revokeObjectURL(url)
    showToast('SVG descargado')
  }

  /** Descarga el diagrama activo como archivo .mmd. */
  const downloadMmd = useCallback(() => {
    if (!source.trim()) {
      showToast('El diagrama está vacío')
      return
    }
    const name =
      (active?.name ?? 'diagrama').replace(/[^\wáéíóúüñ -]/gi, '').trim() ||
      'diagrama'
    const blob = new Blob([`${source}\n`], {
      type: 'text/plain;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${name}.mmd`
    a.click()
    URL.revokeObjectURL(url)
    showToast(`Guardado ${name}.mmd`)
  }, [source, active, showToast])

  // Ctrl/Cmd + S guarda el diagrama
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        downloadMmd()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [downloadMmd])

  /* ----------------------------- modo visual ----------------------------- */

  const onBackgroundFile = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const src = String(reader.result)
      const image = new Image()
      image.onload = () => {
        const scale = Math.min(1, 1200 / image.width)
        setDoc((prev) => ({
          ...prev,
          background: {
            src,
            x: 0,
            y: 0,
            w: Math.round(image.width * scale),
            h: Math.round(image.height * scale),
            opacity: 0.35,
            locked: false,
          },
        }))
        setSelection({ kind: 'bg' })
      }
      image.src = src
    }
    reader.readAsDataURL(file)
  }

  /** Cambia el tipo de lienzo (solo permitido cuando está vacío). */
  const changeCanvasKind = (next: DiagramKind) => {
    setDoc((prev) => ({
      ...prev,
      kind: next,
      direction: next === 'flow' ? prev.direction ?? 'TB' : undefined,
    }))
  }

  const clearCanvas = () => {
    if (!window.confirm('¿Vaciar el lienzo visual? Se perderá lo dibujado.'))
      return
    setDoc(emptyDoc())
    setSelection(null)
    showToast('Lienzo vaciado')
  }

  const deleteSelection = () => {
    if (!selection) return
    setDoc((prev) => removeSelection(prev, selection))
    setSelection(null)
  }

  const switchMode = (next: 'code' | 'visual') => {
    setMode(next)
    setSelection(null)
    setTool('select')
    if (next === 'visual') {
      importToCanvas(activeId, code)
      showToast('Modo visual: dibuja y el código se genera solo')
    } else if (doc.states.length > 0 && generated.trim() !== code.trim()) {
      if (canOverwrite(code)) {
        // Al salir del lienzo, su código pasa al editor
        changeCode(generated)
        showToast('Código actualizado desde el lienzo')
      } else {
        showToast(
          'Este diagrama no es un stateDiagram: pulsa «Aplicar» en modo Visual para sustituirlo',
        )
      }
    }
  }

  const applyGenerated = () => {
    changeCode(generated)
    showToast('Código aplicado al diagrama')
  }

  // Panel redimensionable
  const startSplit = (e: React.PointerEvent) => {
    const el = splitRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)

    const move = (ev: PointerEvent) => {
      const pct = ((ev.clientX - rect.left) / rect.width) * 100
      setSplit(Math.min(75, Math.max(20, pct)))
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  return (
    <div className="app">
      <Sidebar
        diagrams={diagrams}
        activeId={activeId}
        query={query}
        onQuery={setQuery}
        onSelect={selectDiagram}
        onUpload={upload}
        onDelete={removeDiagram}
        onCreate={createDiagram}
        onRename={renameDiagram}
      />

      <main className="main">
        <header className="topbar">
          <div className="topbar__title">
            <strong>{active?.name ?? 'Sin diagrama'}</strong>
            {active && <span className="chip">{active.type}</span>}
          </div>
          <div className="topbar__actions">
            <button
              type="button"
              className="btn"
              onClick={() => setHelpOpen(true)}
              title="Referencia de Mermaid (F1 o ?)"
            >
              ? Referencia
            </button>

            <div className="palette">
              <button
                type="button"
                className={`btn${paletteOpen ? ' is-active' : ''}`}
                onClick={() => setPaletteOpen((v) => !v)}
                title="Elegir el color de acento"
                aria-expanded={paletteOpen}
              >
                <span
                  className="palette__dot"
                  style={{ background: accent ?? 'var(--accent)' }}
                />
                Color
              </button>
              {paletteOpen && (
                <>
                  <div
                    className="palette__backdrop"
                    onClick={() => setPaletteOpen(false)}
                  />
                  <div className="palette__panel" role="dialog">
                    <p className="palette__title">Color de acento</p>
                    <div className="palette__grid">
                      {ACCENTS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          className={`swatch${accent === color ? ' is-active' : ''}`}
                          style={{ background: color }}
                          title={color}
                          aria-label={`Acento ${color}`}
                          onClick={() => {
                            setAccent(color)
                            setPaletteOpen(false)
                          }}
                        />
                      ))}
                      <label
                        className={`swatch swatch--custom${accent && !ACCENTS.includes(accent) ? ' is-active' : ''}`}
                        title="Color personalizado"
                      >
                        <input
                          type="color"
                          value={accent ?? '#5b8cff'}
                          onChange={(e) => setAccent(e.target.value)}
                        />
                      </label>
                    </div>
                    <button
                      type="button"
                      className="btn btn--block"
                      onClick={() => {
                        setAccent(null)
                        setPaletteOpen(false)
                      }}
                    >
                      Volver al color del tema
                    </button>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              className="btn"
              onClick={downloadMmd}
              title="Descarga el diagrama como archivo .mmd (Ctrl+S)"
            >
              ⤓ Guardar .mmd
            </button>
            <div className="seg seg--mode">
              <button
                type="button"
                className={mode === 'code' ? 'is-active' : ''}
                onClick={() => switchMode('code')}
              >
                Código
              </button>
              <button
                type="button"
                className={mode === 'visual' ? 'is-active' : ''}
                onClick={() => switchMode('visual')}
              >
                Visual
              </button>
            </div>
            {mode === 'visual' && (
              <button
                type="button"
                className={`btn btn--ghost${showPreview ? '' : ' is-off'}`}
                onClick={() => setShowPreview((v) => !v)}
                title="Mostrar u ocultar la vista previa del código generado"
              >
                {showPreview ? '◫ Ocultar vista previa' : '◫ Ver vista previa'}
              </button>
            )}
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              {theme === 'dark' ? '☀ Tema claro' : '☾ Tema oscuro'}
            </button>
          </div>
        </header>

        {mode === 'code' ? (
          <div
            className="split"
            ref={splitRef}
            style={{ gridTemplateColumns: `${split}% 10px 1fr` }}
          >
            <Editor value={code} onChange={changeCode} />
            <div
              className="splitter"
              onPointerDown={startSplit}
              role="separator"
              aria-orientation="vertical"
            />
            <Canvas
              svg={svg}
              width={size.width}
              height={size.height}
              loading={loading}
              error={error}
              onCopy={copyCode}
              onDownload={downloadSvg}
            />
          </div>
        ) : (
          <div
            className={`split split--visual${showPreview ? ' has-preview' : ''}`}
            style={{
              gridTemplateColumns: showPreview ? '320px 1fr 420px' : '320px 1fr',
            }}
          >
            <div className="vtools">
              <Palette
                kind={docKind(doc)}
                hasContent={doc.states.length > 0}
                onKindChange={changeCanvasKind}
                tool={tool}
                setTool={setTool}
                hasBackground={!!doc.background}
                onBackgroundFile={onBackgroundFile}
                onClear={clearCanvas}
              />
              <Inspector
                kind={docKind(doc)}
                doc={doc}
                selection={selection}
                onChange={setDoc}
                onDelete={deleteSelection}
              />
              <div className="codeout">
                <div className="codeout__head">
                  <span className="codeout__title">código generado</span>
                  <div className="codeout__actions">
                    <button type="button" className="btn" onClick={copyCode}>
                      Copiar
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={applyGenerated}
                    >
                      Aplicar
                    </button>
                  </div>
                </div>
                <pre>{generated}</pre>
              </div>
            </div>

            <VisualEditor
              doc={doc}
              onChange={setDoc}
              tool={tool}
              setTool={setTool}
              selection={selection}
              setSelection={setSelection}
              notice={visualNotice}
            />

            {showPreview && (
              <Canvas
                svg={svg}
                width={size.width}
                height={size.height}
                loading={loading}
                error={error}
                onCopy={copyCode}
                onDownload={downloadSvg}
              />
            )}
          </div>
        )}
      </main>

      {helpOpen && (
        <HelpPanel
          onClose={() => setHelpOpen(false)}
          onOpenExample={openExample}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
