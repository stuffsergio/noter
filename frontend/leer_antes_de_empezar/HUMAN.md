## Este archivo solo lo pueden manipular los desarrollados y contribuidores - NO AGENTS

# FRONTEND

# Cosas a tener en cuenta

Lista de cosas que se deben contemplar

- La página debe transmitir en todo momento un estilo fresco y moderno, tomamos referencia de cómo lo hacen páginas como Blomo.app
  - Se usan tonos claros (#ffffff), con escala de grises (#e5e5e5, #828182, #050505) + accent color (todavía por concretar)
  - Fuentes usadas:
    - Modo regular para el copy y texto en editor
      - Helvetica World Regular.woff2
      - Helvetica Neue LTPro.woff2
    - Mini detalles para números de secciones, números aislados fuera del editor, bloques de código, etc.
      - TT Hoves Pro Mono Tlr Db.woff2
  - Librerías: (1er approach) - puedes encontrar las que están instaladas en `package.json`
    - iconmcp.com - iconos copiados en svg y almacenados en /src/components/icons/
    - skeleton - precarga de elementos en estado de loading para bloques, etc
      - por concretar, puede que bloques con escala de grises o ascii
    - glisse - ¿? (por concretar)
    - dotsengine.dev - loaders (estados de carga de acciones, ya sea guardado, publicado, eliminado, etc.)
    - más por concretar
  - Menú personalizado con click derecho
    - Quitamos el default del navegador (como lo hace documentos de Google)
    - Contiene las opciones de estilo básicas + insertar, copiar/pegar/cortar, etc.
  - archivos importantes:
    - leer_antes_de_empezar/
      - `SPECS.md`: contiene el archivo de especificaciones iniciales del agente que va a desarrollar el frontend - aquí escriben los agentes
      - `HUMAN.md`: contiene información y guías de interpretación del proyecto - aquí únicamente escriben humanos
