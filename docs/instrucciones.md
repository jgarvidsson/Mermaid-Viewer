# Instrucciones · Uso detallado del Mermaid Viewer

Guía completa. Para una visión rápida (instalación, integración en una web,
atajos) está el [`README.md`](../README.md) de la raíz.

Los **ejemplos en crudo** están en esta misma carpeta (`*.mmd`): se pueden
arrastrar al panel del visor o abrirlos con *Subir .mmd / .txt*.

## Arrancar

**Opción 1 — script (recomendada):**

```
F:\04_PROYECTOS\visor\arrancar.bat
```

Busca el primer puerto libre entre **5173 y 5273** (comprobando IPv4 e IPv6
con `puerto.ps1`), arranca el servidor y abre el navegador. Si Vite avisa de
que otro proceso del mismo proyecto está corriendo, el script pasa por alto
ese bloqueo a propósito (`--bypass-lock`), porque el puerto ya se eligió libre.

**Opción 2 — manual:**

```powershell
cd F:\04_PROYECTOS\visor\app
npm install          # solo la primera vez
npm run dev -- --port 5173 --strictPort
```

## Otros comandos

| Comando | Qué hace |
| --- | --- |
| `npm run build` | Type-check (`tsc -b`) + build de producción en `app/dist` |
| `npm run preview` | Sirve el build de producción |
| `npm run lint` | Linter (oxlint) |

## Estructura del proyecto

```
F:\04_PROYECTOS\visor\
├── arrancar.bat                 # arranque con auto-puerto
├── puerto.ps1                   # busca el primer puerto libre (IPv4 + IPv6)
├── docs/
│   ├── *.mmd                    # diagramas de ejemplo (fuente original)
│   ├── pendientes.md            # backlog
│   ├── instrucciones.md         # este archivo
│   ├── diario.md                # bitácora (solo local, no se sube)
│   └── agents.md                # reglas para agentes (solo local)
└── app/                         # proyecto Vite + React + TS
    ├── index.html
    └── src/
        ├── main.tsx             # entrada
        ├── App.tsx              # estado global, modos, layout, subida, acciones
        ├── styles.css           # tema (variables en [data-theme])
        ├── types.ts             # Diagram, MermaidTheme, RenderResult...
        ├── components/
        │   ├── Sidebar.tsx      # lista, búsqueda, subida, borrado
        │   ├── Editor.tsx       # textarea + números de línea
        │   └── Canvas.tsx       # zoom/pan/fit, barra, errores
        ├── editor/              # modo visual (fase 2)
        │   ├── model.ts         # estados, transiciones, cuadrícula, snap
        │   ├── generate.ts      # modelo → código stateDiagram-v2
        │   ├── VisualEditor.tsx # lienzo: colocar, arrastrar, conectar
        │   ├── Palette.tsx      # herramientas + imagen de fondo
        │   ├── Inspector.tsx    # propiedades de la selección
        │   └── editor.css
        ├── lib/mermaid.ts       # init + render + normalización del SVG
        ├── data/samples.ts      # ejemplos embebidos + detectType()
        └── samples/*.mmd        # copias de los ejemplos (import ?raw)
```

## Los dos modos

El conmutador **`Código | Visual`** de la barra superior cambia entre:

| Modo | Qué ves a la izquierda | Flujo |
| --- | --- | --- |
| **Código** | Editor `.mmd` con números de línea | Escribes Mermaid → se renderiza |
| **Visual** | Herramientas + propiedades + código generado | Dibujas → se genera Mermaid → se renderiza |

Notas importantes del modo visual:

- **Cada diagrama tiene su lienzo propio.** Al crear uno con `+ Nuevo`
  entras en blanco (aparece el aviso *Lienzo en blanco*), y al cambiar de
  diagrama en la sidebar verás el dibujo de ese diagrama, no el anterior.
- **La lista se guarda**: subidos, creados y el diagrama activo sobreviven
  a un recargado (`mermaid-viewer:diagrams` / `mermaid-viewer:active`).
- El **código generado** aparece siempre en el panel izquierdo. **Al salir
  del modo Visual se escribe solo** en el diagrama activo, salvo que sea de
  otro tipo (`flowchart`, `sequenceDiagram`…): en ese caso avisa y hay que
  pulsar **`Aplicar`** a mano para sustituirlo.
- La **vista previa** a la derecha es conmutable desde la barra superior y
  está oculta por debajo de 1440 px de ancho.
- El lienzo se guarda solo en `localStorage`
  (`mermaid-viewer:visual-doc`). Borrar datos del navegador = volver a la
  semilla de bienvenida.
- Atajos: `V` seleccionar · `S` estado · `I` inicio · `O` fin ·
  `L` transición · `N` nota · `Esc` cancelar · `Supr` eliminar.

### Flujo típico del modo visual

1. `S` y clic en el lienzo → aparece un estado (se alinea solo a la
   cuadrícula y la vista hace *scroll* hasta él).
2. Selecciona el estado y edita **Etiqueta** en *Propiedades*.
3. `L` → clic en el origen → clic en el destino → transición creada.
4. Sube una imagen de fondo si quieres calcar un boceto y actívala como
   **Bloquear** para no moverla sin querer.
5. Revisa el código generado y pulsa **`Aplicar`** para llevarlo al `.mmd`.

## Añadir diagramas

- **De forma temporal (pruebas):** botón **`+ Nuevo`** (crea un diagrama
  vacío y lo selecciona) o *Subir .mmd / .txt* arrastrando el archivo al
  panel lateral. Formatos admitidos: `.mmd`, `.mermaid`, `.txt` y, entre los
  `.md`, **únicamente `readme.md`** (de él se extraen los bloques
  ```` ```mermaid ````). Cualquier otro `.md` se rechaza: la documentación
  vive en `docs/`, no en el visor.
- **De forma permanente:** guardar el `.mmd` en `app/src/samples/` y
  registrarlo en `src/data/samples.ts`:

  ```ts
  import miEjemplo from '../samples/miEjemplo.mmd?raw'
  // ...
  make('Nombre visible', miEjemplo),
  ```

- Los originales de referencia viven en `docs/*.mmd`. Si cambias uno,
  recuerda actualizar también la copia en `app/src/samples/` (ver
  `pendientes.md` → "Fuentes únicas").

## Convenciones

- **Idioma:** español en la UI, comentarios y documentación.
- **Estilo:** CSS puro con variables en `:root[data-theme]`; sin frameworks
  de estilos. Colores y radios solo viven en `src/styles.css`.
  ⚠️ **No muevas las variables de tema dentro de `.app`**: `body` y otros
  ancestros no podrían leerlas y el texto heredaría negro.
- **Estado:** `useState` en `App.tsx` y props hacia abajo. Sin stores.
- **Sin dependencias nuevas sin comentarlo** (el bundle ya pesa por
  Mermaid; cualquier librería se comenta en `pendientes.md` antes de
  añadirla).
- **Valida los `.mmd` renderizándolos** antes de darlos por buenos: los
  paréntesis en labels requieren comillas y las flechas bidireccionales de
  sequence son `<<->>`.

## Producción

```powershell
cd F:\04_PROYECTOS\visor\app
npm run build      # genera app/dist
```

El `dist` es estático: se puede servir con cualquier servidor (nginx,
`vite preview`, CDN…). Para la integración en la Academy ver `agents.md`
(archivo local, no se sube al repo) → sección "Integración".
