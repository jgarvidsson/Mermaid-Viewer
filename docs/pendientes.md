# Pendientes · Mermaid Viewer

> Backlog del visor. Lo que está hecho se registra en `diario.md`
> (archivo local, no se sube al repo).
> Orden aproximado de prioridad: 🔴 alto · 🟡 medio · 🟢 bajo.

---

## ✅ Completado

- [x] Visor con editor, zoom/pan, tema claro/oscuro, errores y descarga SVG.
- [x] Subida de `.mmd`/`.txt` por botón y arrastrando (y `readme.md`,
      extrayendo sus bloques ```mermaid ```).
- [x] `arrancar.bat` / `run.bat` con auto-puerto (5173–5273) + `puerto.ps1`.
- [x] **Fase 2**: modo visual (cuadrícula, estados, transiciones, notas,
      imagen de fondo, código generado y vista previa).
- [x] **Un lienzo por diagrama** (`docs[diagramId]` en `localStorage`) y
      **lista de diagramas persistente** (subidos, creados y activo).
- [x] **Importar código → lienzo**: al entrar en Visual (o al seleccionar
      un diagrama) con el lienzo vacío se parsea el `stateDiagram-v2` y se
      coloca solo, con disposición por capas. Si el tipo no es editable se
      muestra un aviso en lugar de un lienzo en blanco.
- [x] **Selector visual de color de acento** (10 presets + selector
      personalizado), persistido en `mermaid-viewer:accent`.
- [x] **Renombrar** diagramas (lápez o doble clic) y **guardar `.mmd`**
      (botón + `Ctrl+S`).
- [x] README raíz `v1.0.0` con uso local e integración en una web.
- [x] **Referencia offline** (`?` o `F1`): 21 entradas en 9 grupos con
      búsqueda, ejemplo copiable, botón *Abrir como diagrama*, enlace a la
      doc oficial y badge de si se edita en el lienzo o en modo código.
      **Los 21 ejemplos se comprobó que renderizan** en el visor.
- [x] **Fuentes únicas para los ejemplos**: solo `app/src/samples/*.mmd`
      (los duplicados de `docs/` se retiraron junto con los ejemplos
      privados).
- [x] **Versionado de la lista guardada**: en `localStorage` solo se
      persisten los diagramas que **no** son de fábrica; al cargar se
      combinan con `SAMPLES`, así una copia vieja o retirada de un ejemplo
      nunca resucita.

---

## 🔴 Ejemplos privados retirados (2027-01-02)

Se quitaron de la app dos ejemplos que contenían **nombres y flujos reales
del proyecto**, junto con sus `.mmd` en `app/src/samples/` y `docs/`. En el
repo solo quedan ejemplos genéricos (`class.mmd`, `state.mmd`) y en
`agents.md` consta la regla de no meter contenido privado en `SAMPLES`.

> Nota: el contenido sigue accesible en commits antiguos del historial.
> El equipo lo ha valorado como aceptable; si algún día importa, se
> reescribe el historial (`git filter-repo`) con *force push*.

---

## 🔴 Lienzo visual · todos los tipos (siguiente gran hito)

El modelo actual (`VState` / `VTransition`) está pensado para
`stateDiagram-v2`. Soportar el resto exige **generalizar el modelo**:
nodos con tipo + contenido y aristas con tipo, con `generate()` y `parse()`
por cada tipo. Sin ese refactor, cada tipo nuevo sería parche encima de
parche.

- [ ] **Refactor del modelo** a genérico (nodo/arista con `kind`), dejando
      `stateDiagram-v2` exactamente igual que hoy (sin regresiones).
- [ ] **`flowchart`**: nodos con forma (rombo, cilindro, caja…), aristas con
      etiqueta y trazo. Encaja casi directo con el modelo.
- [ ] **`classDiagram`**: cajas con atributos/métodos + relaciones
      (asociación, herencia `--|>`, composición `*--`, multiplicidades).
      Es el ejemplo que se está viendo: hoy sus miembros no aparecen en el
      lienzo ni en el panel generado.
- [ ] **`erDiagram`**: entidades, subatributos y cardinalidades (`||--o{`).
- [ ] **`sequenceDiagram`**: participantes y mensajes; modelo distinto
      (carriles verticales + activaciones), valorarlo aparte.
- [ ] **Resto** (gantt, pie, mindmap, timeline, gitGraph…): decidir por
      demanda; muchos son mejor en modo código que en un lienzo.
- [ ] Actualizar el **badge `lienzo/código`** del panel de referencia
      conforme se soporte cada tipo (hoy solo `stateDiagram-v2` es `lienzo`).

## 🔴 Editor visual · siguiente paso

- [ ] **Deshacer/rehacer** (`Ctrl+Z` / `Ctrl+Shift+Z`). Hoy cada cambio
      sobrescribe el documento; un historial de 50 pasos sería suficiente.
- [ ] **Estados compuestos** (`state A { ... }`): hoy solo estados simples,
      puertas `[*]`, notas y transiciones. El importador ignora el interior
      del bloque.
- [ ] **Mover el lienzo con arrastre** (pan) y zoom; ahora se navega con
      scroll. Añadiría `+/-` como en la vista previa.
- [ ] **Selección múltiple** y alineación/distribución automática.
- [ ] **Tests de `generate.ts` y `parse.ts`**: un caso por tipo de elemento
      (declaración, nota, `[*]`, trazo punteado, ida y vuelta
      generar → parsear) para que no se rompa el formato.

## 🟢 Editor visual · pulido

- [ ] Doble clic sobre un estado para editar la etiqueta *in situ*.
- [ ] Manejas de redimensionamiento (hoy el tamaño es fijo: 6x2 celdas).
- [ ] Exportar el lienzo como imagen (el SVG de la vista previa ya sirve).
- [ ] Cuadrícula configurable (16/24/32 px) y opción "ajustar a 8 px".
- [ ] Adaptar a pantalla táctil (hoy el arrastre usa puntero, funciona en
      desktop; en móvil haría falta revisar `touch-action`).
- [ ] Mejorar la disposición automática del importador: algoritmo de capas
      con criterio de compacidad y reordenación de ciclos.

---

## 🔴 Corto plazo

- [ ] **Recordar tema y panel.** `theme` (claro/oscuro) y el ancho del split
      deberían sobrevivir a un reload (`localStorage`).

## 🟡 Medio plazo

- [ ] **Guardar online (Firebase).** Sincronizar diagramas entre
      dispositivos y darles persistencia real además de `localStorage`.
      *Pendiente grande: empezar por un esquema de colecciones y reglas de
      seguridad antes de tocar el código.*
- [ ] **Exportar PNG.** Además de SVG: capturar a canvas con
      `xml -> Image -> canvas.toBlob`. Ojo con fuentes y `foreignObject`.
- [ ] **Compartir diagrama por URL.** Codificar el código en el hash
      (`#code=...`, LZ-string o base64url) para mandar un enlace.
- [ ] **Atajos de teclado.** `Ctrl + +/-` → zoom, `Ctrl + 0` → ajustar,
      `Ctrl + K` → buscar diagrama. (`Ctrl + S` ya guarda el `.mmd`.)
- [ ] **Editor con resaltado de sintaxis.** Actualmente es un `textarea`
      (ligero y sin dependencias). Si se quiere más polish: CodeMirror 6
      (recomendado por peso) o Monaco (pesado).
- [ ] **Tests de la app.** Mínimo: `detectType()`, parseo de errores de
      `renderMermaid()` y la lógica de `fit()` con Vitest.
- [ ] **A11y.** Revisar contraste, foco visible en todos los controles,
      navegación por teclado en la lista de diagramas y `aria-live` en el
      toast.

## 🟢 Largo plazo / integración Academy

- [ ] **Extraer a componente reutilizable.** Aislar `<MermaidViewer />` con
      props (`diagrams`, `initialId`, `theme`, `onRender`) y dejar la app
      como demo. Ideal publicar como paquete interno
      (`@academy/mermaid-viewer`).
- [ ] **Rutas de diagramas desde la propia Academy.** Cargar los `.mmd` de
      cada lección desde el contenido del curso en vez de subirlos a mano.
- [ ] **Modo solo lectura.** Para incrustar en una lección sin editor
      (`readOnly={true}` → oculta editor y toolbar de código).
- [ ] **i18n.** Cadenas de UI en un solo módulo (hoy están en español
      inline en los componentes).
- [ ] **Más tipos en el lienzo visual.** `flowchart` sería el siguiente
      candidato; hasta entonces esos tipos se editan en modo Código.
- [ ] **Rendimiento.** Mermaid ya se carga bajo demanda (`import()` en
      `src/lib/mermaid.ts`). Valorar precargar el chunk tras el primer
      render.

---

## Ideas descartadas (por ahora)

- Monaco completo → pesado para un visor lateral.
- Colaboración en tiempo real → fuera del alcance de la Academy v1.
