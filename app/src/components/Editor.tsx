import { useEffect, useRef } from 'react'

interface Props {
  value: string
  onChange: (value: string) => void
}

/** Editor de código con números de línea sincronizados. */
export function Editor({ value, onChange }: Props) {
  const gutterRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const lines = value.split('\n').length

  useEffect(() => {
    const ta = textareaRef.current
    const gutter = gutterRef.current
    if (!ta || !gutter) return
    const sync = () => {
      gutter.scrollTop = ta.scrollTop
    }
    ta.addEventListener('scroll', sync)
    return () => ta.removeEventListener('scroll', sync)
  }, [])

  return (
    <div className="editor">
      <div className="editor__bar">
        <span className="editor__title">código mermaid</span>
        <span className="editor__stats">{lines} líneas</span>
      </div>
      <div className="editor__body">
        <div className="editor__gutter" ref={gutterRef} aria-hidden>
          {Array.from({ length: lines }, (_, i) => (
            <span key={i}>{i + 1}</span>
          ))}
        </div>
        <textarea
          ref={textareaRef}
          value={value}
          spellCheck={false}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Tab') {
              e.preventDefault()
              const el = e.currentTarget
              const { selectionStart, selectionEnd } = el
              const next =
                value.slice(0, selectionStart) +
                '    ' +
                value.slice(selectionEnd)
              onChange(next)
              requestAnimationFrame(() => {
                el.selectionStart = el.selectionEnd = selectionStart + 4
              })
            }
          }}
        />
      </div>
    </div>
  )
}
