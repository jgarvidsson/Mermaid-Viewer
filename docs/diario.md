# Diario de desarrollo · Mermaid Viewer

Bitácora cronológica. Cada entrada: qué se hizo, qué se decidió y qué queda
pendiente. Nueva entrada arriba.

---

## 2026-12-31 · Día 2 · Publicación v1.0.0 en GitHub

**Repositorio:** <https://github.com/jgarvidsson/Mermaid-Viewer>

- **README raíz** con funcionalidades, versión `1.0.0`, uso local
  (`arrancar.bat` / `run.bat`) y **cuatro vías de integración en una web**:
  estático + nginx, `<iframe>`, subdominio y componente React (pendiente).
- **Regla de documentación:** en la raíz solo `README.md`. Reforzado en
  `.gitignore` con `/*.md` + `!/README.md`; el resto vive en `docs/`
  (`instrucciones.md` = uso detallado, `*.mmd` = ejemplos arrastrables).
- **Subida restringida en el visor:** de los `.md` solo se admite
  `readme.md`, y de él se extraen los bloques ` ```mermaid `. Cualquier
  otro `.md` se ignora y el toast lo cuenta.
- **Limpieza previa al commit:** iconos fuera de los comentarios
  (`→ × …`), comentarios acortados, marca **J.G.Arvidsson · Labs** en
  sidebar/título, y assets sobrantes de Vite (`hero.png`, `react.svg`,
  `vite.svg`, `icons.svg`) eliminados.
- **Git:** `git init` → `safe.directory` (F: no registra propiedad) →
  commit `v1.0.0` → merge con el remoto (`LICENSE` MIT conservado, README
  resuelto a favor del nuestro) → **push a `main`**.

---

## 2026-12-31 · Día 2 · Renombrar, guardar y limpieza previa al commit

### Renombrar y guardar (preguntas del usuario)

- **«¿Cómo cambio el nombre?»** → no existía. Añadido **lápiz** en la lista
  (junto al borrado) y **doble clic** sobre el nombre: se abre un input en
  línea, `Enter` confirma, `Esc` cancela y `Enter` no se come el
  reintento del foco (`cancelledRef`).
- **«¿Cómo guardo un diagrama?»** → solo había guardado automático en
  `localStorage`. Añadido **`⤓ Guardar .mmd`** en la barra superior y
  atajo **`Ctrl/Cmd + S`**: descarga el código que estás viendo (en modo
  visual, el generado). Si está vacío, avisa en lugar de bajar un archivo
  vacío.

### Limpieza previa al commit

- **Marca:** `Academy · Labs` → **`J.G.Arvidsson · Labs`** en el sidebar,
  la cabecera de `styles.css` y el `<title>` de `index.html`.
- **Iconos en comentarios eliminados:** `→` (App, generate), `×`
  (model, Canvas), `…` (model). Los símbolos de la interfaz (`☀ ☾ ⤓ ◫`)
  **se mantienen**: son UI, no comentarios.
- **Comentarios acortados** (de 4 líneas a 1 donde no aportaban):
  cabecera de `model.ts`, bloque de `createDiagram`, bloque de
  `downloadMmd`, comentario del tema y el de la normalización del SVG.
- **Versión:** `app/package.json` → `1.0.0` (antes `0.0.0`).

### Documentación

- **`README.md`** en la raíz (GitHub): funcionalidades, `v1.0.0`, uso local
  con `arrancar.bat`, y **cuatro vías de integración en una web**
  (estático + nginx, `<iframe>`, subdominio, componente React pendiente).
- `run.bat` como alias en inglés de `arrancar.bat`.
- `app/README.md` pasa a ser un puntero al README raíz (antes era el
  boilerplate de Vite).

---

## 2026-12-31 · Día 2 · Un lienzo por diagrama (y lista persistente)

**Reporte:** «creo un diagrama nuevo, el editor va bien, pero al pasar a
Visual me sale un diagrama anterior y no puedo empezar de 0».

**Causa:** el lienzo visual era **global** (`doc` único en `App`), así que
todos los diagramas compartían el mismo dibujo.

**Solución:**

- `doc` pasa a ser **`docs: Record<diagramId, VisualDoc>`**; el activo se
  deriva con `useMemo` y `setDoc` acepta valor u optimizador, escribiendo
  siempre sobre `docs[activeId]`.
- `+ Nuevo` crea la entrada con `EMPTY_DOC` → lienzo en blanco.
- Al cambiar de diagrama se limpian `selection` y `tool` (apuntaban al
  lienzo anterior).
- Al borrar un diagrama se borra también su lienzo.
- **Nuevo aviso en lienzo vacío:** «Lienzo en blanco · pulsa `S` y haz
  clic…», para que el estado inicial se entienda sin instrucciones.
- **Migración**: el valor antiguo (un solo `VisualDoc`) se asocia al primer
  diagrama; si el formato no cuadra, se descarta y se usa la semilla.

**Hallazgo adicional (mismo test):** la **lista de diagramas no se
persistía**: al recargar desaparecían los subidos y los creados. Ahora se
guardan en `mermaid-viewer:diagrams` + `mermaid-viewer:active`, y el
estado inicial se calcula en `INITIAL` (lista + activo + código).

**Verificación** (recargando de por medio):

| Paso | Resultado |
| --- | --- |
| `+ Nuevo` → Visual | 0 estados + aviso «Lienzo en blanco» ✓ |
| Dibujar 1 estado | 1 estado, código `state "Nuevo estado" as S1` ✓ |
| Cambiar a «Secuencia» → Visual | 0 estados (lienzo propio) ✓ |
| Recargar | Los 5 diagramas siguen ahí y el activo se restaura ✓ |
| Volver a «Diagrama 5» → Visual | 1 estado recuperado ✓ |

> Pendiente conocido: si se actualizan los ejemplos de `SAMPLES`, un usuario
> con lista guardada se quedará con su copia (ver `pendientes.md`).

---

## 2026-12-31 · Día 2 · Correcciones tras la primera prueba del modo visual

Tres incidencias reportadas al probar el editor en tema oscuro.

### 1. El tema oscuro "no se aplicaba" en el modo visual

**Síntoma:** el conmutador cambiaba el estado (`data-theme="dark"`) y los
paneles se ponían oscuros, pero el texto de estados, ayudas y etiquetas
se quedaba **negro** sobre fondo oscuro → invisible. En tema claro
"funcionaba" porque el negro coincide por casualidad con `--text`.

**Causa:** las variables vivían en `.app[data-theme]`, pero `body { color:
var(--text) }` está **encima** en el árbol: `body` no puede leer variables
de un descendiente, así que la propiedad resultaba inválida y `color`
caía a su valor heredado (negro). Todo lo que no fijara `color` a mano
heredaba negro.

**Solución:**

- Variables movidas a `:root[data-theme='dark'|'light']` en `styles.css`.
- `App` publica el tema en `<html data-theme>` (con `useEffect`), y
  `index.html` arranca con `data-theme="dark"` para evitar parpadeos.
- Verificado: `body.color = rgb(230,233,239)` en oscuro.

### 2. Las transiciones salían "por debajo" de los estados

**Síntoma:** al crear una transición, la línea quedaba corta, metida dentro
de las cajas o no llegaba a los símbolos `[*]`.

**Causa:** `edgePoint()` espera el **rectángulo** (esquina superior
izquierda), pero se le pasaba `centerOf()` + tamaño, así que calculaba el
centro como `x + w/2` → el punto de partida estaba desplazado medio estado.
Ejemplo real: `Cerrada → [*]` se dibujaba como un trozo de 9 px.

**Solución:** nuevo `rectOf(state)` (`x, y, w, h` reales) y se usa en el
origen, el destino y la línea de goma. Además `.vedges` sube a
`z-index: 4` para que puntas y etiquetas nunca queden tapadas por los
estados.

**Comprobación:** líneas `125→163`, `317→403`, `480 (293→379)`,
`557→619` — todas empiezan y terminan a 5 px de los bordes.

### 3. No había forma de crear un diagrama nuevo

Añadido el botón **`+ Nuevo`** en la sidebar (junto a *Subir*). Crea
`Diagrama N` vacío, lo selecciona y salta al modo código con el editor en
blanco. El toast explica que también se puede dibujar en modo `Visual`.

> Decisión: el lienzo visual sigue siendo **uno solo** por ahora (ver
> `pendientes.md` → "Guardar varios lienzos"), así que un diagrama nuevo
> arranca en modo código para no pisar lo que tengas dibujado.

---

## 2026-12-31 · Día 2 · Fase 2 · Editor visual

**Objetivo:** poder *dibujar* un `stateDiagram-v2` en una cuadrícula y que
salga el código Mermaid, con imagen de fondo para calcar.

### Decisiones (confirmadas con el usuario)

| Pregunta | Decisión |
| --- | --- |
| ¿Dónde vive? | **Modo visual dentro del mismo visor** (conmutador `Código \| Visual`) |
| ¿Flujo? | **Solo visual → código** (sin parseo de código existente en v1) |
| ¿Papel de las imágenes? | **Fondo de referencia** (opacidad + bloqueo, para calcar encima) |

### Creado en `app/src/editor/`

| Archivo | Responsabilidad |
| --- | --- |
| `model.ts` | Modelo (`VState`, `VTransition`, `Background`), cuadrícula, `snap`, ids, poda, selección |
| `generate.ts` | Modelo → código `stateDiagram-v2` |
| `VisualEditor.tsx` | Lienzo: cuadrícula, colocar, arrastrar con *snap*, conectar, notas, teclado |
| `Palette.tsx` | Herramientas (V/S/I/O/L/N), imagen de fondo, vaciar |
| `Inspector.tsx` | Propiedades del estado / transición / imagen |
| `editor.css` | Estilos del modo visual |

### Funcionalidad

- **Cuadrícula** de 24 px con línea fuerte cada 120 px; los estados se
  alinean a 24 px y las puertas de inicio/fin a 12 px (para que sus centros
  caigan sobre la misma línea que los estados).
- **Herramientas**: Seleccionar `V`, Estado `S`, Inicio `I`, Fin `O`,
  Transición `L`, Nota `N`, `Esc` cancela, `Supr` elimina.
- **Transición**: clic en origen → clic en destino (línea de goma con
  punta discontinua mientras tanto).
- **Inspector**: identificador (renombra también las transiciones), etiqueta,
  nota con posición (izquierda/derecha/encima), trazo sólido/punteado,
  invertir dirección, eliminar.
- **Imagen de fondo**: se sube, se coloca a 35 % detrás de la cuadrícula, se
  arrastra, se cambia tamaño/opacidad y se puede bloquear para calcar.
- **Código generado** visible en el panel izquierdo con `Copiar` y
  `Aplicar` (escribe el código en el diagrama activo).
- **Vista previa** a la derecha con el render real de Mermaid; conmutable
  (`Ver/Ocultar vista previa`) y desactivada por defecto por debajo de
  1440 px para no robarle sitio al lienzo.
- **Persistencia** en `localStorage` (`mermaid-viewer:visual-doc`), con
  semilla de bienvenida (Recibida → Asignada → Cerrada).

### Problemas encontrados y solución

| Problema | Causa | Solución |
| --- | --- | --- |
| La vista previa medía 1445 px de alto | La fila del `grid` era `auto` y crecía con el contenido | `grid-template-rows: minmax(0, 1fr)` en `.split` |
| Zoom de la vista previa al 200 % | `fit()` permitía escalar hasta 2× | Tope de **1.25×** en el ajuste |
| El lienzo solo tenía 288 px | Columnas fijas + media queries en conflicto | Vista previa conmutable y media query sobre `.has-preview` |
| El estado nuevo salía del área visible | Se colocaba fuera del *scroll* | `reveal()` con `scrollTo` suave tras colocar |
| `arrancar.bat` devolvía un puerto ocupado | El servidor escucha **solo en `::1`** y se comprobaba `127.0.0.1` | `puerto.ps1` comprueba las dos pilas (IPv4 e IPv6) |
| `'em' is not recognized` en el `.bat` | PowerShell incrustado en línea frágil dentro de `for /f` | Lógica extraída a **`puerto.ps1`**, el `.bat` solo lo invoca |
| `Port 5173 already in use` (Vite 8) | *Command lock*: una instancia por proyecto | `--bypass-lock` en el `.bat` (el puerto ya se eligió libre) |

### Verificación en navegador

- Colocar estado → `S4` creado y código con `state "Nuevo estado" as S4`.
- Conectar → transiciones 4 → 5 y el SVG de la vista previa se actualiza.
- Arrastrar → `S2` de `(408,240)` a `(552,312)`: ambos múltiplos de 24.
- Imagen de fondo → `.vbg` con 520×320 al 35 %, detrás de la cuadrícula.
- `npm run lint` y `npm run build` en verde (índice 254 kB sin contar el
  chunk de Mermaid, que se carga bajo demanda).

---

## 2026-12-31 · Día 1 · Proyecto base

**Objetivo:** visor de ficheros Mermaid propio, sencillo y visualmente
impecable, pensado para integrarlo más adelante en la Academy.

### Creación

- Scaffold con `npm create vite@latest app -- --template react-ts` en
  `F:\04_PROYECTOS\visor\app`.
- Dependencias: `react@19`, `react-dom@19`, `mermaid@13`.
- Elegido **Vite + React + TypeScript** (decisión del usuario) y alcance
  **"básico completo + subida de archivos"**.

### Ejemplos `docs/`

- Los originales estaban en `.txt`; se convirtieron a `.mmd` y se borraron
  los `.txt`:
  - `sequenceDiagram.txt` → `docs/sequenceDiagram.mmd` (contenido válido).
  - `flowchart TB.txt` → **estaba vacío (0 bytes)**; se creó
    `docs/flowchart TB.mmd` con un ejemplo representativo del flujo
    NavTS ↔ X3.
- Dos errores reales detectados al renderizar los originales:
  1. `L[X3 (ERP)]` → los paréntesis en un label deben ir entre comillas:
     `L["X3 (ERP)"]`.
  2. `Nav<-->DB` → la flecha bidireccional válida en `sequenceDiagram` es
     `<<->>` (confirmado en el propio lexer de Mermaid: `["<<->>", BidirectionalSolidArrow]`).
- Conclusión: **los ejemplos hay que validarlos renderizándolos**, no solo
  viéndolos. Se añadió `docs/pendientes.md` con esa nota.

### Funcionalidad implementada

- **Sidebar**: lista de diagramas, búsqueda, chip con el tipo detectado
  (`detectType()`), subida por botón o arrastrando archivos, borrado de
  los subidos.
- **Editor**: `textarea` con números de línea sincronizados, `Tab` = 4
  espacios, contador de líneas.
- **Canvas**: render en vivo con *debounce* de 320 ms, zoom con rueda
  (centrado en el cursor), arrastrar para mover, botones
  `− / % / + / Ajustar / 100%`.
- **Barra superior**: copiar código, descargar SVG, cambio de tema.
- **Errores**: tarjeta con el mensaje limpio + detalle del parser.
- **Tema** claro/oscuro (CSS variables en `data-theme`).
- **Layout**: panel redimensionable con *splitter* (20 %–75 %) y versión
  apilada bajo 900 px.

### Problemas encontrados y solución

| Problema | Causa | Solución |
| --- | --- | --- |
| SVG colapsado a 300 px y mal centrado | Mermaid emite `width="100%"` | Fijar `width`/`height` desde el `viewBox` en `renderMermaid()` y medir con `offsetWidth` (ignora el `transform`) para el `fit()` |
| Tema oscuro del diagrama no cambiaba al pasar a claro | `themeVariables: undefined` no limpia la config global | Verificado: funciona; se vigila en futuros cambios |
| `setLoading(true)` en el effect | Regla `react(set-state-in-effect)` de oxlint | Movido dentro del `setTimeout` del debounce |
| Bundle de 521 kB | Mermaid entra en el chunk principal | `import('mermaid')` bajo demanda en `src/lib/mermaid.ts` → **índice 236 kB** |

### Verificación en navegador

- Los 4 ejemplos renderizan (flowchart, sequence, class, state).
- `fit()` con `dx = 0`, `dy = 0` y `fits = true` en los dos diagramas
  probados (centrado exacto).
- Tema claro OK, subida de archivos OK (ignora vacíos y muestra toast),
  tarjeta de error de sintaxis OK.
- `npm run lint` y `npm run build` en verde.

### Herramientas creadas

- `arrancar.bat` → busca puerto libre 5173–5273 y arranca el dev server
  (verificación: con 5173 ocupado devuelve **5174** correctamente).

### Documentación

Creados en `docs/` los cuatro archivos de seguimiento:

- `pendientes.md` — backlog priorizado (corto/medio/largo plazo + integración).
- `diario.md` — esta bitácora.
- `instrucciones.md` — arranque, estructura, cómo añadir diagramas y convenciones.
- `agents.md` — contexto y reglas duras para agentes de IA.

> Nota: el usuario pidió `diario.dm`; se creó como `diario.md` (extensión
> estándar de Markdown).

### Pendiente inmediato

- Confirmar que `arrancar.bat` arranca de punta a punta (servidor + navegador).

---

## Próximo hito

Definir cómo se integra en la Academy: ¿componente suelto con props, o
rutas propias dentro del frontend actual? Ver `pendientes.md` 🔴 y
`agents.md` → "Integración".
