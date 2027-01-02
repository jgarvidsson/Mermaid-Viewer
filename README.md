# Mermaid Viewer

**v1.0.0** — Visor y editor de diagramas [Mermaid](https://mermaid.js.org/)
con **modo visual** para dibujar sobre una cuadrícula y generar el código
automáticamente. Funciona con cualquier tipo de diagrama Mermaid que
admita la librería.

**Repositorio:** <https://github.com/jgarvidsson/Mermaid-Viewer>

Hecho con **React 19 + Vite + TypeScript** y **Mermaid 13**. Sin backend: todo
se ejecuta en el navegador y se guarda en `localStorage`.

---

## Funcionalidades

### Visor (modo Código)

- Lista de diagramas con **búsqueda** y chip con el tipo detectado
  (`flowchart`, `sequenceDiagram`, `classDiagram`, `stateDiagram-v2`...).
- **Subida** de `.mmd` / `.mermaid` / `.txt` por botón o **arrastrando** al panel.
  Entre los `.md` solo se admite **`readme.md`** (se extraen sus bloques
  ```` ```mermaid ````); el resto de documentación va en `docs/`.
- **Editor** con números de línea, `Tab` = 4 espacios y contador de líneas.
- **Render en vivo** con *debounce* (320 ms).
- **Zoom** con rueda (centrado en el cursor), **arrastrar** para mover,
  botones `− / % / + / Ajustar / 100%`.
- **Errores de sintaxis** con mensaje limpio + detalle del parser.
- **Tema claro / oscuro**.
- **Descargar SVG** del diagrama renderizado.

### Editor visual (modo Visual)

> El lienzo de dibujo trabaja hoy con **`stateDiagram-v2`** (es el primer
> tipo soportado, no el alcance del proyecto). Los demás tipos —`flowchart`,
> `sequenceDiagram`, `classDiagram`…— se visualizan y editan en **modo
> Código**; el visor los reconoce y avisa al intentar abrirlos en el lienzo.

- **Cuadrícula** con encaje automático (estados a 24 px, puertas `[*]` a 12 px).
- Herramientas: **Seleccionar, Estado, Inicio, Fin, Transición, Nota**
  (atajos `V S I O L N`, `Esc` cancela, `Supr` elimina).
- **Transiciones** clic-origen → clic-destino, con etiqueta, trazo sólido o
  punteado e inversión de dirección.
- **Notas** ancladas a un estado (izquierda / derecha / encima).
- **Imagen de fondo** para calcar un boceto: opacidad, tamaño, bloqueo.
- **Código generado** en vivo con `Copiar` y `Aplicar`. Al salir del modo
  Visual el código **se escribe solo** en el diagrama activo (si es un
  `stateDiagram` o está vacío; para sustituir otro tipo hay que pulsar
  `Aplicar` a mano, así no se pisa un `flowchart` sin avisar).
- **Vista previa** con el render real de Mermaid (conmutable).
- **Importación automática**: al abrir un `stateDiagram-v2` en el lienzo
  (o al entrar en Visual) se dibuja solo, con disposición por capas.
- **Un lienzo por diagrama** y **lista persistente**: lo que dibujas sobrevive
  a un recargado.

### Utilidades

- **`+ Nuevo`**: crea un diagrama vacío (arranca en blanco, listo para empezar).
- **Renombrar**: lápiz en la lista o doble clic sobre el nombre.
- **Guardar `.mmd`**: descarga el diagrama activo (`Ctrl + S`).
- **Color de acento**: 10 colores predefinidos + selector personalizado para
  la interfaz; se guarda en el navegador.
- **Referencia de Mermaid** (`F1` o `?`): 21 tipos y conceptos con sintaxis,
  ejemplo copiable, botón para abrirlo como diagrama y enlace a la doc
  oficial. Funciona sin conexión.
- **Eliminar** diagramas subidos o creados.

## Ejemplo

Arrastra este `README.md` al visor y se abrirá el siguiente diagrama (el
visor extrae los bloques marcados como `mermaid`):

```mermaid
flowchart LR
    A[Código Mermaid] -->|Modo código| B[Lienzo visual]
    B -->|generate| C[Código .mmd]
    C --> D[Render SVG]
    D --> E[Descarga SVG / .mmd]
```

---

## Uso local

### Desde el repositorio

```bash
git clone https://github.com/jgarvidsson/Mermaid-Viewer.git
cd Mermaid-Viewer
```

### Opción 1 — script (recomendada)

Doble clic en **`arrancar.bat`** (Windows):

1. Busca el primer puerto libre entre **5173 y 5273** (IPv4 e IPv6) mediante
   `puerto.ps1`, así puedes tener varios proyectos en marcha a la vez.
2. Arranca el servidor de desarrollo y abre el navegador.

### Opción 2 — manual

```bash
cd app
npm install        # primera vez
npm run dev
```

### Otros comandos

| Comando | Descripción |
| --- | --- |
| `npm run build` | Type-check + build de producción en `app/dist` |
| `npm run preview` | Sirve el build de producción |
| `npm run lint` | Linter (oxlint) |

---

## Integración en una web

### A. Servir el build estático (cualquier hosting)

```bash
cd app
npm run build      # genera app/dist
```

`dist` es **estático y autocontenido**: súbelo a nginx, Apache, S3, CDN o
GitHub Pages sin tocar nada más.

```nginx
server {
    listen 80;
    server_name diagramas.ejemplo.com;
    root /var/www/mermaid-viewer;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Recomendado: cachear los assets con hash
    location /assets/ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

### B. Incrustar en una página existente con `<iframe>`

```html
<iframe
  src="/visores/mermaid/index.html"
  title="Visor de diagramas"
  style="width:100%; height:720px; border:1px solid #e4e8ee; border-radius:12px"
  loading="lazy"
></iframe>
```

Es la opción más desacoplada: la web contenedora no necesita React ni
conocer el código del visor.

### C. Usarlo como aplicación propia (subdominio)

Despliega `dist` en un subdominio (`visor.ejemplo.com`) y enlázalo desde la
Academy. Mismos pasos que la opción A.

### D. Integrarlo como componente React (pendiente)

La extracción a un paquete interno (`@academy/mermaid-viewer` con props
`diagrams`, `initialId`, `theme`, `readOnly`) está planificada pero **aún no
está hecha**: ver [`docs/pendientes.md`](docs/pendientes.md) → *Integración
Academy*. Mientras tanto, la opción recomendada es **A** o **B**.

---

## Estructura

```
visor/
├── arrancar.bat          # arranque local con auto-puerto
├── puerto.ps1            # devuelve el primer puerto libre
├── README.md             # este archivo
├── docs/
│   ├── *.mmd             # diagramas de ejemplo
│   ├── instrucciones.md  # uso detallado
│   ├── pendientes.md     # backlog
│   ├── diario.md         # bitácora (local, no se sube)
│   └── agents.md         # reglas para agentes (local, no se sube)
└── app/                  # proyecto Vite + React + TS
    └── src/
        ├── App.tsx       # estado global, modos, layout
        ├── components/   # Sidebar, Editor, Canvas
        ├── editor/       # modo visual (modelo, generador, lienzo)
        ├── lib/          # integración con Mermaid
        └── data/         # ejemplos embebidos
```

---

## Almacenamiento

Todo vive en `localStorage` (sin servidor):

| Clave | Contenido |
| --- | --- |
| `mermaid-viewer:diagrams` | Lista de diagramas y cuál está activo |
| `mermaid-viewer:visual-doc` | Lienzos del modo visual, por diagrama |
| `mermaid-viewer:accent` | Color de acento elegido (opcional) |

Para empezar de cero, borra estas claves desde las herramientas del
navegador.

---

## Atajos de teclado

| Tecla | Acción |
| --- | --- |
| `V` / `S` / `I` / `O` / `L` / `N` | Herramientas del modo visual |
| `Esc` | Cancelar / volver a seleccionar |
| `Supr` | Eliminar la selección |
| `Ctrl + S` | Guardar el diagrama como `.mmd` |
| `F1` o `?` | Abrir la **referencia de Mermaid** |

---

## Documentación y ejemplos

El repo está organizado así: **en la raíz solo vive `README.md`** (regla
reforzada en [`.gitignore`](.gitignore): cualquier otro `.md` que aparezca en
la raíz se ignora). Todo lo demás está dentro de `docs/`:

| Archivo | Qué contiene |
| --- | --- |
| [`docs/instrucciones.md`](docs/instrucciones.md) | **Uso detallado**: los dos modos, flujo del editor visual, estructura de carpetas, cómo añadir diagramas y convenciones del código |
| [`docs/*.mmd`](docs) | **Ejemplos** en crudo (`flowchart`, `sequenceDiagram`...) listos para arrastrarlos al visor o abrirlos con *Subir .mmd / .txt* |
| [`docs/pendientes.md`](docs/pendientes.md) | Backlog priorizado |

> Hay dos notas de trabajo (`diario.md` y `agents.md`) que se quedan
> **solo en local** y no se suben al repo.

**Para colaboradores:** si necesitas añadir documentación, créala dentro de
`docs/` con un nombre descriptivo (`mi-guia.md`). El README se reserva para
lo esencial: qué es, cómo se arranca y cómo se integra.

## Notas

- Mermaid se carga **bajo demanda** (`import()`), por eso el arranque no
  penaliza el bundle principal.
- Los diagramas de ejemplo están en `docs/*.mmd` y se embeben desde
  `app/src/samples/`.
