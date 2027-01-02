import { useEffect, useMemo, useState } from 'react'
import { GROUPS, REFERENCE, type HelpEntry } from '../help/reference'
import '../help/help.css'

interface Props {
  onClose: () => void
  onOpenExample: (entry: HelpEntry) => void
}

export function HelpPanel({ onClose, onOpenExample }: Props) {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('Todos')
  const [copied, setCopied] = useState<string | null>(null)

  // Esc cierra el panel
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return REFERENCE.filter((entry) => {
      if (group !== 'Todos' && entry.group !== group) return false
      if (!q) return true
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        entry.group.toLowerCase().includes(q) ||
        entry.example.toLowerCase().includes(q)
      )
    })
  }, [query, group])

  const copy = async (entry: HelpEntry) => {
    try {
      await navigator.clipboard.writeText(entry.example)
      setCopied(entry.id)
      window.setTimeout(() => setCopied(null), 1600)
    } catch {
      /* sin portapapeles */
    }
  }

  return (
    <div className="help" role="dialog" aria-modal="true" aria-label="Referencia de Mermaid">
      <div className="help__backdrop" onClick={onClose} />
      <div className="help__panel">
        <header className="help__head">
          <div className="help__heading">
            <strong>Referencia de Mermaid</strong>
            <span>
              {filtered.length} de {REFERENCE.length}
            </span>
          </div>

          <label className="help__search">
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
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar tipo, sintaxis, ejemplo…"
            />
          </label>

          <button
            type="button"
            className="help__close"
            onClick={onClose}
            aria-label="Cerrar referencia"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </header>

        <div className="help__groups">
          {['Todos', ...GROUPS].map((name) => (
            <button
              key={name}
              type="button"
              className={`help__chip${group === name ? ' is-active' : ''}`}
              onClick={() => setGroup(name)}
            >
              {name}
            </button>
          ))}
        </div>

        <div className="help__list">
          {filtered.length === 0 && (
            <p className="help__empty">
              Nada para «{query}». Prueba con <em>flowchart</em>,{' '}
              <em>secuencia</em>, <em>colores</em>…
            </p>
          )}

          {filtered.map((entry) => (
            <article className="card" key={entry.id}>
              <div className="card__head">
                <code className="card__title">{entry.title}</code>
                <span className="help__badge help__badge--group">
                  {entry.group}
                </span>
                <span
                  className={`help__badge help__badge--${entry.visual}`}
                  title={
                    entry.visual === 'lienzo'
                      ? 'Se puede dibujar en el modo Visual'
                      : 'Se edita en el modo Código'
                  }
                >
                  {entry.visual === 'lienzo' ? 'lienzo visual' : 'modo código'}
                </span>
              </div>

              <p className="card__summary">{entry.summary}</p>

              <pre className="card__code">
                <code>{entry.example}</code>
              </pre>

              <div className="card__actions">
                <button type="button" className="btn" onClick={() => copy(entry)}>
                  {copied === entry.id ? '✓ Copiado' : 'Copiar'}
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => onOpenExample(entry)}
                >
                  Abrir como diagrama
                </button>
                <a
                  className="btn btn--ghost card__link"
                  href={entry.docs}
                  target="_blank"
                  rel="noreferrer"
                >
                  Doc oficial ↗
                </a>
              </div>
            </article>
          ))}
        </div>

        <footer className="help__foot">
          Los ejemplos se han comprobado renderizándolos en este visor. Toda la
          documentación oficial en{' '}
          <a href="https://mermaid.js.org" target="_blank" rel="noreferrer">
            mermaid.js.org
          </a>
          .
        </footer>
      </div>
    </div>
  )
}
