import { useRef, useState } from 'react'
import type { Diagram } from '../types'

interface Props {
  diagrams: Diagram[]
  activeId: string
  query: string
  onQuery: (value: string) => void
  onSelect: (id: string) => void
  onUpload: (files: FileList | File[]) => void
  onDelete: (id: string) => void
  onCreate: () => void
  onRename: (id: string, name: string) => void
}

export function Sidebar({
  diagrams,
  activeId,
  query,
  onQuery,
  onSelect,
  onUpload,
  onDelete,
  onCreate,
  onRename,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const cancelledRef = useRef(false)

  const filtered = diagrams.filter(
    (d) =>
      d.name.toLowerCase().includes(query.toLowerCase()) ||
      d.type.toLowerCase().includes(query.toLowerCase()),
  )

  return (
    <aside
      className={`sidebar${dragging ? ' is-dragging' : ''}`}
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        if (e.dataTransfer.files?.length) onUpload(e.dataTransfer.files)
      }}
    >
      <div className="sidebar__head">
        <div className="brand">
          <span className="brand__mark" aria-hidden>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
              <path
                d="M4 6h6M4 12h16M4 18h10"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="18" cy="6" r="2.5" fill="currentColor" />
              <circle cx="18" cy="18" r="2.5" fill="currentColor" />
            </svg>
          </span>
          <div>
            <strong>Mermaid Viewer</strong>
            <span className="brand__sub">J.G.Arvidsson · Labs</span>
          </div>
        </div>
        <label className="search">
          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden>
            <circle
              cx="11"
              cy="11"
              r="7"
              stroke="currentColor"
              strokeWidth="2"
              fill="none"
            />
            <path
              d="m20 20-3.5-3.5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <input
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder="Buscar diagrama…"
          />
        </label>
      </div>

      <nav className="sidebar__list">
        {filtered.length === 0 && (
          <p className="empty">Sin resultados para «{query}»</p>
        )}
        {filtered.map((d) => (
          <div
            key={d.id}
            className={`item${d.id === activeId ? ' is-active' : ''}${
              editingId === d.id ? ' is-editing' : ''
            }`}
          >
            {editingId === d.id ? (
              <input
                className="item__rename"
                value={draft}
                autoFocus
                onFocus={(e) => e.target.select()}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={() => {
                  if (cancelledRef.current) {
                    cancelledRef.current = false
                    return
                  }
                  onRename(d.id, draft)
                  setEditingId(null)
                }}
                onKeyDown={(e) => {
                  e.stopPropagation()
                  if (e.key === 'Enter') e.currentTarget.blur()
                  if (e.key === 'Escape') {
                    cancelledRef.current = true
                    setEditingId(null)
                  }
                }}
              />
            ) : (
              <button
                type="button"
                className="item__main"
                onClick={() => onSelect(d.id)}
                onDoubleClick={() => {
                  setDraft(d.name)
                  setEditingId(d.id)
                }}
              >
                <span className="item__name">{d.name}</span>
                <span className="chip">{d.type}</span>
              </button>
            )}

            {editingId !== d.id && (
              <button
                type="button"
                className="item__edit"
                title="Renombrar (o doble clic en el nombre)"
                onClick={() => {
                  setDraft(d.name)
                  setEditingId(d.id)
                }}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none">
                  <path
                    d="M4 20h4l10-10-4-4L4 16v4z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M13.5 6.5l4 4"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                </svg>
              </button>
            )}

            {!d.builtin && editingId !== d.id && (
              <button
                type="button"
                className="item__delete"
                title="Eliminar diagrama"
                onClick={() => onDelete(d.id)}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none">
                  <path
                    d="M6 6l12 12M18 6L6 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            )}
          </div>
        ))}
      </nav>

      <div className="sidebar__foot">
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".mmd,.mermaid,.txt,.md"
          hidden
          onChange={(e) => {
            if (e.target.files?.length) onUpload(e.target.files)
            e.target.value = ''
          }}
        />
        <div className="sidebar__actions">
          <button type="button" className="btn" onClick={onCreate}>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none">
              <path
                d="M12 5v14M5 12h14"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            Nuevo
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => inputRef.current?.click()}
          >
            Subir .mmd / .txt
          </button>
        </div>
        <p className="hint">o arrastra los archivos al panel</p>
      </div>
    </aside>
  )
}
