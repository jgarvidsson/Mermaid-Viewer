# Agents · Contexto para agentes de IA

Lee esto antes de tocar el proyecto. Complementa a
[instrucciones.md](instrucciones.md) (cómo se usa) y
[pendientes.md](pendientes.md) (qué falta).

## Qué es esto

Visor de diagramas **Mermaid** propio, en React, hecho para incrustarse
más adelante en la **Academy** del equipo. Ahora mismo es un proyecto
independiente de pruebas. UI y textos en **español**.

## Stack y comandos

- Vite 8 + React 19 + TypeScript (strict) + Mermaid 13.
- Linter: **oxlint** (`npm run lint`). Mantenlo limpio: no desactives reglas.
- Build: `npm run build` → `tsc -b && vite build`. Debe pasar siempre.
- Arranque: `..\arrancar.bat` (usa `puerto.ps1` para elegir puerto libre) o
  `npm run dev -- --port 5173 --strictPort`.

## Arquitectura en una frase

`App.tsx` tiene todo el estado (lista de diagramas, código, tema, resultado
del render) y lo reparte por props: `Sidebar` (lista/subida), `Editor`
(código) y `Canvas` (zoom/pan/errores). `lib/mermaid.ts` es el único sitio
que habla con Mermaid.

Flujo del render:

```
código ──(debounce 320 ms)──► renderMermaid(código, tema)
                                   │  normaliza width/height desde viewBox
                                   ▼
                            { svg, width, height } ──► Canvas.fit()
```

### Modo visual (fase 2)

```
lienzodrag/clic ──► VisualDoc (model.ts) ──► generate() ──► código
        ▲                                     │
        └── Inspector / Palette ─────────────┘
                                              ├─► panel "código generado"
                                              └─► renderMermaid(...) ──► vista previa
```

- `App.tsx` mantiene `mode`, `docs` (un lienzo por diagrama), `tool`,
  `selection` y `showPreview`. Todo se persiste en `localStorage`
  (`mermaid-viewer:visual-doc`, `mermaid-viewer:diagrams`,
  `mermaid-viewer:active`). El lienzo activo se deriva:
  `doc = docs[activeId] ?? EMPTY_DOC` y `setDoc` escribe sobre el activo.
- **La dirección es visual → código.** Al cambiar de modo *no* se pisa el
  código existente: el código generado se muestra y solo se escribe en el
  diagrama activo con el botón `Aplicar`.
- Coordenadas en píxeles sobre `AREA_W × AREA_H` (2400×1440), alineadas a
  la cuadrícula: estados a 24 px, puertas `[*]` a 12 px (para que sus
  centros caigan en la misma línea que los estados).

## Reglas duras (no romper)

1. **`renderMermaid()` es la única puerta a Mermaid.** No hagas `import mermaid`
   en componentes: Mermaid se carga con `import()` (500 kB) y romperías el
   code-splitting.
2. **Normalización del SVG.** Mermaid emite `width="100%"`, lo que colapsa el
   layout a 300 px. El fijar `width`/`height` desde el `viewBox` y medir con
   `offsetWidth` en `Canvas.fit()` es lo que hace que el diagrama quede
   centrado. Si lo tocas, comprueba centrado (`dx/dy = 0`) y ajuste.
3. **Estado en `App.tsx`.** Si añades estado, que baje por props. No metas
   stores ni context sin comentarlo.
4. **CSS solo en `src/styles.css`**, con variables por tema. No hay
   framework de estilos: no añadir Tailwind/styled-components.
5. **No hagas `setState` síncrono dentro de un `useEffect`** (regla oxlint).
   O deriva el valor en el render o mételo en un `setTimeout`/evento.
6. **Valida cualquier `.mmd` renderizándolo.** Ver trampas conocidas abajo.
7. **El editor visual no rompe el snap.** Cualquier cambio de posición debe
   pasar por `snapTo(v, step)` (`model.ts`); si se mueve a mano libre, los
   estados dejan de alinearse con la cuadrícula y con las puertas `[*]`.
8. **`generate.ts` es el único que emite `stateDiagram-v2`.** Si cambias el
   formato, actualiza el test mental de la salida y el panel de código
   generado; no generes código Mermaid desde los componentes.
9. **`localStorage` puede fallar** (cuota con imágenes de fondo): los accesos
   van en `try/catch`, no lanzes.
10. **Las variables de tema viven en `:root[data-theme]`** y el atributo lo
    pone `App` sobre `<html>`. Si las devuelves a `.app`, `body` no las lee y
    todo el texto heredado queda negro en tema oscuro.
11. **`edgePoint()` recibe un rectángulo** (`{x, y, w, h}` con `x,y` en la
    esquina superior izquierda), no un centro. Pásale `rectOf(state)`: si le
    pasas `centerOf()`, las líneas arrancan desplazadas medio estado y
    "desaparecen" detrás de las cajas.
12. **El lienzo es por diagrama.** No reintroduzcas un `doc` global: al
    cambiar de diagrama se deriva de `docs[activeId]` y se limpia la
    selección. Si añades un estado nuevo en `App`, recuerda persistirlo en
    el `useEffect` de `DIAGRAMS_KEY`/`ACTIVE_KEY`.

## Trampas conocidas de Mermaid (ya vistas)

| Sintaxis | Problema | Correcto |
| --- | --- | --- |
| `A[X3 (ERP)]` | Paréntesis sin comillas rompe el parser | `A["X3 (ERP)"]` |
| `A<-->B` (sequence) | No existe esa flecha | `A<<->>B` (bidireccional sólida) |
| `flowchart.htmlLabels` | Eliminado de la config en v13 | No usar |
| `themeVariables: undefined` | No limpia la config global entre temas | Pasar tema explícito; probar el cambio claro/oscuro tras tocar la config |

Errores de sintaxis: `mermaid.render()` lanza y deja un nodo huérfano con id
`d<mmd-...>` en el DOM → hay que limpiarlo (ya está en el `catch`).

## Convenciones

- Español en UI, comentarios y docs.
- Sin dependencias nuevas sin dejarlo anotado en `pendientes.md`.
- Archivos `.mmd` de ejemplo: originales en `docs/`, copias embebidas en
  `app/src/samples/` (importadas con `?raw`). **Hoy hay duplicados**: si
  cambias uno, cambia el otro o unifica la fuente (está en el backlog).
- Tipos compartidos en `src/types.ts`.

## Verificación mínima antes de dar por terminado un cambio

1. `npm run lint` → 0 errores.
2. `npm run build` → pasa.
3. Abrir el visor y comprobar: los 4 ejemplos renderizan, el tema
   claro/oscuro cambia el diagrama, `Ajustar` centra el diagrama
   (`dx = dy = 0`), un código roto muestra la tarjeta de error.
4. **Modo visual**: colocar un estado, conectar dos con `L`, arrastrarlo
   (comprobar que las coordenadas siguen siendo múltiplos de 24), subir una
   imagen de fondo y verificar que el código generado cambia en el panel.
5. Anotar el cambio en `docs/diario.md` (nueva entrada arriba).

## Integración (futuro)

Pendiente de decisión (ver `pendientes.md` → "Integración Academy"):

- **A. Componente empaquetado**: extraer `<MermaidViewer />` con props
  (`diagrams`, `initialId`, `theme`, `readOnly`) a un paquete interno.
- **B. Rutas propias** dentro del frontend actual de la Academy.

Mientras no se decida, mantén el acoplamiento bajo: nada de importar desde
`app/` fuera de `app/`, y toda la lógica reutilizable en `lib/` y
`components/`.
