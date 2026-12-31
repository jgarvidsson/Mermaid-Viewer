# Pendientes · Mermaid Viewer

> Backlog del visor. Lo que está hecho se registra en `diario.md`
> (archivo local, no se sube al repo).
> Orden aproximado de prioridad: 🔴 alto · 🟡 medio · 🟢 bajo.

---

## ✅ Completado

- [x] Visor con editor, zoom/pan, tema claro/oscuro, errores y descarga SVG.
- [x] Subida de `.mmd`/`.txt` por botón y arrastrando.
- [x] `arrancar.bat` con auto-puerto (5173–5273) + `puerto.ps1`.
- [x] **Fase 2**: modo visual (cuadrícula, estados, transiciones, notas,
      imagen de fondo, código generado y vista previa).

---

## 🔴 Editor visual · siguiente paso

- [ ] **Deshacer/rehacer** (`Ctrl+Z` / `Ctrl+Shift+Z`). Hoy cada cambio
      sobrescribe el documento; un historial de 50 pasos sería suficiente.
- [ ] **Importar código → visual** (la decisión fue dejarlo para después,
      pero es lo que más se va a echar de menos al abrir un `.mmd`
      existente): parsear `state "X" as id`, transiciones, notas y `[*]`.
- [ ] **Estados compuestos** (`state A { ... }`): hoy solo estados simples,
      puertas `[*]`, notas y transiciones.
- [ ] **Mover el lienzo con arrastre** (pan) y zoom; ahora se navega con
      scroll. Añadiría `+/-` como en la vista previa.
- [ ] **Selección múltiple** y alineación/ distribución automática.
- [ ] **Tests de `generate.ts`**: un caso por tipo de elemento (declaración,
      nota, `[*]`, trazo punteado) para que no se rompa el formato.

## 🟢 Editor visual · pulido

- [ ] Doble clic sobre un estado para editar la etiqueta *in situ*.
- [ ] Manejas de redimensionamiento (hoy el tamaño es fijo: 6×2 celdas).
- [ ] Exportar el lienzo como imagen (el SVG de la vista previa ya sirve).
- [ ] Cuadrícula configurable (16/24/32 px) y opción "ajustar a 8 px".
- [ ] Adaptar a pantalla táctil (hoy el arrastre usa puntero, funciona en
      desktop; en móvil haría falta revisar `touch-action`).

> Hecho: **un lienzo por diagrama** (`docs[diagramId]` en `localStorage`) y
> lista de diagramas persistente.

---

## 🔴 Corto plazo

- [ ] **Versionado de la lista guardada.** `mermaid-viewer:diagrams` guarda
      la lista completa (incluidos los ejemplos). Si se actualiza
      `SAMPLES`, un usuario con datos guardados se quedará con su copia
      vieja. Solución probable: guardar solo los no-ejemplo y hacer *merge*
      por `id` con `SAMPLES` al cargar, o bump de versión de la clave.
- [ ] **Fuentes únicas para los ejemplos.** Hoy hay dos copias del mismo ejemplo:
  `docs/*.mmd` (originales) y `app/src/samples/*.mmd` (embebidos en el bundle
  con `?raw`). Si se cambia uno y no el otro, divergen. Opción:
  importar directamente `../../docs/*.mmd?raw` ampliando `server.fs.allow`
  en `vite.config.ts`.
- [ ] **Persistir los diagramas subidos.** Ahora se pierden al recargar.
  Guardar en `localStorage` (o IndexedDB si crecen) con clave
  `mermaid-viewer:diagrams`.
- [ ] **Recordar tema y panel.** `theme` (claro/oscuro) y el ancho del split
  deberían sobrevivir a un reload (`localStorage`).
- [ ] **Revisar `flowchart TB.mmd`.** Es un ejemplo sustituido (el original
  estaba vacío). Confirmar con el equipo si refleja el flujo real
  NavTS ↔ X3 o hay que reemplazarlo por uno definitivo.

## 🟡 Medio plazo

- [ ] **Exportar PNG.** Además de SVG: capturar a canvas con
  `xml -> Image -> canvas.toBlob`. Ojo con fuentes y `foreignObject`.
- [ ] **Compartir diagrama por URL.** Codificar el código en el hash
  (`#code=...`, LZ-string o base64url) para poder mandar un enlace.
- [ ] **Atajos de teclado.** `Ctrl/Cmd + S` → descargar SVG, `Ctrl + +/-` →
  zoom, `Ctrl + 0` → ajustar, `Ctrl + K` → buscar diagrama.
- [ ] **Editor con resaltado de sintaxis.** Actualmente es un `textarea`
  (ligero y sin dependencias). Si se quiere más polish: CodeMirror 6
  (recomendado por peso) o Monaco (pesado).
- [ ] **Tests.** Mínimo: `detectType()`, parseo de errores de `renderMermaid()`
  y la lógica de `fit()` con Vitest.
- [ ] **A11y.** Revisar contraste, foco visible en todos los controles,
  navegación por teclado en la lista de diagramas y `aria-live` en el toast.

## 🟢 Largo plazo / integración Academy

- [ ] **Extraer a componente reutilizable.** Aislar `<MermaidViewer />` con
  props (`diagrams`, `initialId`, `theme`, `onRender`) y dejar la app como
  demo. Ideal publicar como paquete interno (`@academy/mermaid-viewer`).
- [ ] **Rutas de diagramas desde la propia Academy.** Cargar los `.mmd` de
  cada lección desde el contenido del curso en vez de subirlos a mano.
- [ ] **Modo solo lectura.** Para incrustar en una lección sin editor
  (`readOnly={true}` → oculta editor y toolbar de código).
- [ ] **i18n.** Cadenas de UI en un solo módulo (hoy están en español
  inline en los componentes).
- [ ] **Rendimiento.** Mermaid ya se carga bajo demanda (`import()` en
  `src/lib/mermaid.ts`). Valorar precargar el chunk tras el primer render.

---

## Ideas descartadas (por ahora)

- Monaco completo → pesado para un visor lateral.
- Colaboración en tiempo real → fuera del alcance de la Academy v1.
