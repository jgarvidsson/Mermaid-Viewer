import type { MermaidTheme, RenderError, RenderResult } from '../types'

const FONT_FAMILY =
  "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif"

let counter = 0

// Mermaid pesa ~500 kB: lo cargamos bajo demanda para no penalizar el arranque
type Mermaid = typeof import('mermaid').default
let loader: Promise<Mermaid> | null = null
const getMermaid = () => (loader ??= import('mermaid').then((m) => m.default))

async function init(theme: MermaidTheme) {
  const mermaid = await getMermaid()
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'loose',
    theme: theme === 'dark' ? 'dark' : 'default',
    fontFamily: FONT_FAMILY,
    flowchart: { curve: 'basis', padding: 14 },
    sequence: { useMaxWidth: true, diagramMarginX: 24, diagramMarginY: 16 },
    class: { useMaxWidth: true },
    state: { useMaxWidth: true },
    themeVariables:
      theme === 'dark'
        ? {
            background: '#0f1115',
            primaryColor: '#1b2431',
            primaryTextColor: '#e6e9ef',
            primaryBorderColor: '#3d4a5c',
            lineColor: '#8a94a6',
            secondaryColor: '#16202c',
            tertiaryColor: '#131a24',
          }
        : undefined,
  })
  return mermaid
}

/** Renderiza código Mermaid a SVG. Lanza RenderError en caso de fallo. */
export async function renderMermaid(
  code: string,
  theme: MermaidTheme,
): Promise<RenderResult> {
  const mermaid = await init(theme)

  const id = `mmd-${theme}-${++counter}`
  const cleanId = `d${id}`

  try {
    const { svg } = await mermaid.render(id, code)
    const host = document.createElement('div')
    host.innerHTML = svg
    const svgEl = host.querySelector('svg')

    if (!svgEl) throw new Error('Mermaid no devolvió un SVG válido')

    // Mermaid emite width="100%" y colapsa el layout: lo fijamos a su viewBox
    let width = 0
    let height = 0
    const vb = svgEl.viewBox.baseVal

    if (vb && vb.width && vb.height) {
      width = vb.width
      height = vb.height
    } else {
      try {
        const box = svgEl.getBBox()
        width = box.width
        height = box.height
        svgEl.setAttribute(
          'viewBox',
          `${box.x} ${box.y} ${box.width} ${box.height}`,
        )
      } catch {
        /* getBBox puede fallar si no está en el DOM */
      }
    }

    if (!width || !height) {
      width = width || 900
      height = height || 600
    }

    svgEl.setAttribute('width', String(Math.ceil(width)))
    svgEl.setAttribute('height', String(Math.ceil(height)))
    svgEl.style.maxWidth = 'none'

    return {
      svg: new XMLSerializer().serializeToString(svgEl),
      width: Math.ceil(width),
      height: Math.ceil(height),
    }
  } catch (err) {
    // Mermaid deja un nodo huérfano en el DOM cuando falla
    document.getElementById(cleanId)?.remove()

    const raw = err instanceof Error ? err.message : String(err)
    const message = raw
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('Error:'))
      .pop()

    const failure: RenderError = {
      message: message || 'No se pudo interpretar el diagrama',
      detail: raw,
    }
    throw failure
  }
}
