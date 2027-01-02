/**
 * Referencia offline de Mermaid. Es el contenido del panel de ayuda (?).
 * Cada ejemplo debe ser válido: se comprueba renderizándolo en el visor.
 */

export interface HelpEntry {
  id: string
  title: string
  group: string
  summary: string
  example: string
  /** Documentación oficial del tipo. */
  docs: string
  /** Dónde se edita hoy: el lienzo visual o solo el modo código. */
  visual: 'lienzo' | 'codigo'
}

export const DOCS_BASE = 'https://mermaid.js.org/syntax/'

export const REFERENCE: HelpEntry[] = [
  /* ------------------------------- Básicos ------------------------------- */
  {
    id: 'flowchart',
    title: 'flowchart',
    group: 'Básicos',
    summary:
      'Diagrama de flujo con nodos y flechas. La forma más habitual de representar procesos.',
    docs: `${DOCS_BASE}flowchart.html`,
    visual: 'codigo',
    example: `flowchart TD
    A[Inicio] --> B{¿Válido?}
    B -- Sí --> C[Procesar]
    B -- No --> D[Rechazar]
    C --> E[(Base de datos)]
    D --> F[Fin]
    E --> F

    style C fill:#e8f5e9,stroke:#2e7d32`,
  },
  {
    id: 'sequence',
    title: 'sequenceDiagram',
    group: 'Básicos',
    summary:
      'Mensajes entre participantes a lo largo del tiempo. Ideal para flujos de comunicación.',
    docs: `${DOCS_BASE}sequence.html`,
    visual: 'codigo',
    example: `sequenceDiagram
    autonumber
    participant N as NavTS
    participant D as DB Central
    N->>D: Sync inicial
    D-->>N: Confirmación
    loop Cada 30 min
        N->>D: Reporte de avances
    end
    Note over D,N: Sin cambios = sin tráfico`,
  },
  {
    id: 'state',
    title: 'stateDiagram-v2',
    group: 'Básicos',
    summary:
      'Ciclo de vida con estados y transiciones. Es el tipo que edita el lienzo visual.',
    docs: `${DOCS_BASE}state.html`,
    visual: 'lienzo',
    example: `stateDiagram-v2
    [*] --> Pendiente
    Pendiente --> Asignada : técnico acepta
    Asignada --> EnCurso : sync inicial
    EnCurso --> Cerrada : informe enviado
    Cerrada --> [*]

    Note right of Asignada: Notifica al calendario`,
  },
  {
    id: 'class',
    title: 'classDiagram',
    group: 'UML',
    summary:
      'Clases con atributos y métodos, más relaciones entre ellas (herencia, asociación...).',
    docs: `${DOCS_BASE}class.html`,
    visual: 'codigo',
    example: `classDiagram
    direction TB

    class Servicio {
        +String id
        +DateTime fechaInicio
        +Estado estado
        +asignarTecnico(tecnico)
        +cerrar(informe)
    }

    class Tecnico {
        +String nombre
        +aceptar(servicio)
    }

    Servicio "1" --> "1..*" Tecnico : asignado a`,
  },
  {
    id: 'er',
    title: 'erDiagram',
    group: 'Datos',
    summary:
      'Entidades y relaciones para modelar bases de datos (cardinalidades con símbolos).',
    docs: `${DOCS_BASE}entity-relationship.html`,
    visual: 'codigo',
    example: `erDiagram
    CLIENTE ||--o{ PEDIDO : realiza
    PEDIDO ||--|{ LINEA : contiene
    LINEA }o--|| PRODUCTO : referencia`,
  },

  /* ------------------------------ Especiales ----------------------------- */
  {
    id: 'gantt',
    title: 'gantt',
    group: 'Planificación',
    summary: 'Cronograma por tareas con dependencias y estados.',
    docs: `${DOCS_BASE}gantt.html`,
    visual: 'codigo',
    example: `gantt
    title Plan del trimestre
    dateFormat YYYY-MM-DD
    axisFormat %d/%m

    section Fase 1
    Visor v1          :done, a1, 2027-01-01, 14d
    Editor visual     :active, a2, after a1, 21d

    section Fase 2
    Referencia offline : a3, after a2, 10d
    Firebase           :crit, a4, after a3, 30d`,
  },
  {
    id: 'pie',
    title: 'pie',
    group: 'Datos',
    summary: 'Gráfico circular para proporciones.',
    docs: `${DOCS_BASE}pie.html`,
    visual: 'codigo',
    example: `pie title Distribución del tiempo
    "Desarrollo" : 45
    "Diseño" : 20
    "Reuniones" : 35`,
  },
  {
    id: 'journey',
    title: 'journey',
    group: 'Datos',
    summary: 'Recorrido del usuario por fases, con puntuaciones.',
    docs: `${DOCS_BASE}journey.html`,
    visual: 'codigo',
    example: `journey
    title Alta de un servicio
    section Asignación
      Técnico abre la app     : 5: Técnico
      Acepta el servicio      : 4: Técnico
    section Cierre
      Envía el informe        : 4: Técnico`,
  },
  {
    id: 'quadrant',
    title: 'quadrantChart',
    group: 'Datos',
    summary: 'Matriz de priorización por dos ejes.',
    docs: `${DOCS_BASE}quadrant-chart.html`,
    visual: 'codigo',
    example: `quadrantChart
    title Priorización
    x-axis Bajo --> Alto
    y-axis Poco --> Mucho
    quadrant-1 "Hacer ya"
    quadrant-2 "Planificar"
    quadrant-3 "Descartar"
    quadrant-4 "Rápido"
    "Referencia offline": [0.8, 0.6]
    "Firebase": [0.3, 0.7]`,
  },
  {
    id: 'gitgraph',
    title: 'gitGraph',
    group: 'DevOps',
    summary: 'Historial de ramas y fusiones de un repositorio.',
    docs: `${DOCS_BASE}gitgraph.html`,
    visual: 'codigo',
    example: `gitGraph
    commit id: "inicio"
    branch dev
    commit id: "editor visual"
    checkout main
    merge dev id: "v1.0"
    commit id: "docs"`,
  },
  {
    id: 'timeline',
    title: 'timeline',
    group: 'Planificación',
    summary: 'Línea temporal de hitos por periodo.',
    docs: `${DOCS_BASE}timeline.html`,
    visual: 'codigo',
    example: `timeline
    title Hoja de ruta
    2026 : Visor v1 : Editor visual
    2027 : Referencia offline : Integración Academy
    2028 : Firebase : Colaboración`,
  },
  {
    id: 'mindmap',
    title: 'mindmap',
    group: 'Ideas',
    summary: 'Mapa mental jerárquico a partir de un nodo raíz.',
    docs: `${DOCS_BASE}mindmap.html`,
    visual: 'codigo',
    example: `mindmap
  root((Mermaid))
    Básicos
      Flowchart
      Sequence
      Estado
    UML
      Class
      ER
    Uso
      Academy
      Documentación`,
  },
  {
    id: 'requirement',
    title: 'requirementDiagram',
    group: 'UML',
    summary: 'Requisitos con riesgo y esfuerzo, y sus relaciones.',
    docs: `${DOCS_BASE}requirement.html`,
    visual: 'codigo',
    example: `requirementDiagram
    requirement Visor {
        id: 1
        text: "Renderizar cualquier Mermaid"
        risk: high
        verifymethod: test
    }
    requirement EditorVisual {
        id: 2
        text: "Dibujar sobre cuadricula"
        risk: medium
        verifymethod: test
    }
    EditorVisual - refines -> Visor`,
  },
  {
    id: 'block',
    title: 'block-beta',
    group: 'Datos',
    summary: 'Bloques en rejilla para esquemas simples (UI, arquitectura).',
    docs: `${DOCS_BASE}block.html`,
    visual: 'codigo',
    example: `block-beta
    columns 3
    a["Cabecera"]:3
    b["Lateral"] c["Contenido"]:2
    d["Pie"]:3`,
  },
  {
    id: 'sankey',
    title: 'sankey-beta',
    group: 'Datos',
    summary: 'Flujo con volumen entre nodos (qué se lleva qué parte).',
    docs: `${DOCS_BASE}sankey.html`,
    visual: 'codigo',
    example: `sankey-beta
    Tiempo,Desarrollo,45
    Tiempo,Diseno,20
    Tiempo,Reuniones,35`,
  },
  {
    id: 'c4',
    title: 'C4Context',
    group: 'Arquitectura',
    summary:
      'Diagrama C4 de contexto: personas, sistemas y cómo se relacionan.',
    docs: 'https://mermaid.js.org/syntax/c4.html',
    visual: 'codigo',
    example: `C4Context
    title Sistema de pedidos
    Person(user, "Usuario", "Pedido desde el móvil")
    System(app, "Aplicación", "Gestiona pedidos")
    System_Ext(bank, "Banco", "Cobra los pagos")
    Rel(user, app, "Usa")
    Rel(app, bank, "Cobra", "HTTPS")`,
  },

  /* --------------------------- Sintaxis común ---------------------------- */
  {
    id: 'comments',
    title: 'Comentarios y notas',
    group: 'Sintaxis común',
    summary:
      'Comentario de una línea con %%, texto multilínea con triple %% y notas sueltas.',
    docs: 'https://mermaid.js.org/syntax/comments.html',
    visual: 'codigo',
    example: `%% Comentario de una línea: no se dibuja
sequenceDiagram
    participant A as Cliente
    participant B as Servidor
    A->>B: Petición

    %% Otro comentario entre mensajes
    B-->>A: Respuesta
    Note over A,B: Los comentarios no aparecen en el dibujo`,
  },
  {
    id: 'shapes',
    title: 'Formas de los nodos',
    group: 'Sintaxis común',
    summary:
      'Corchetes, paréntesis, rombos, cilindros y más: la forma comunica el tipo de dato.',
    docs: 'https://mermaid.js.org/syntax/flowchart.html#shape-of-nodes',
    visual: 'codigo',
    example: `flowchart LR
    a[Rectángulo] --- b(Redondeado)
    b --- c{Rombo de decisión}
    c --- d[(Cilindro)]
    d --- e>Forma flecha]
    e --- f((Circular))
    f --- g[/Paralelogramo/]
    h[Etiqueta con **negrita** y \`código\`]`,
  },
  {
    id: 'links',
    title: 'Estilos de línea',
    group: 'Sintaxis común',
    summary:
      'Línea sólida, punteada, con o sin flecha, y texto en medio de la línea.',
    docs: 'https://mermaid.js.org/syntax/flowchart.html#link-syntax',
    visual: 'codigo',
    example: `flowchart LR
    A --- B
    A -.-> C
    A ==> D
    A -->|etiqueta| E
    A ~~~ F
    A -- texto largo --> G`,
  },
  {
    id: 'styling',
    title: 'Colores y estilos',
    group: 'Sintaxis común',
    summary:
      'classDef para definir clases de estilo y style para pintar un nodo concreto.',
    docs: 'https://mermaid.js.org/syntax/flowchart.html#styling-and-classes',
    visual: 'codigo',
    example: `flowchart TD
    A[Correcto] --> B[Revisar]
    C[Error] --> B

    classDef ok fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    class A ok
    class C bad`,
  },
  {
    id: 'direction',
    title: 'Dirección y subgrafos',
    group: 'Sintaxis común',
    summary:
      'TB/LR/RL/BT cambian el sentido; subgraph agrupa nodos en un recuadro.',
    docs: 'https://mermaid.js.org/syntax/flowchart.html#direction',
    visual: 'codigo',
    example: `flowchart LR
    subgraph Grupo["Fase 1"]
        A[Entrada] --> B[Validación]
    end
    subgraph Salida["Fase 2"]
        C[Almacén] --> D[Informe]
    end
    B --> C`,
  },
]

/** Grupos en el orden en que se muestran. */
export const GROUPS = [...new Set(REFERENCE.map((entry) => entry.group))]
