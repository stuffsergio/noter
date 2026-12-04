## Este archivo solo lo pueden manipular los desarrollados y contribuidores - NO AGENTS

# FRONTEND

# Cosas a tener en cuenta

Lista de cosas que se deben contemplar para entender el proyecto

- La página debe transmitir en todo momento un estilo fresco y moderno, tomamos referencia de cómo lo hacen páginas como Blomo.app
  - Se usan tonos claros (#ffffff), con escala de grises (#e5e5e5, #828182, #050505) + accent color (#2A438D)
  - Fuentes usadas (se guardan en /public/fonts)
    - Modo regular para el copy y texto en editor
      - Helvetica World Regular.woff2
      - Helvetica Neue LTPro.woff2
    - Mini detalles para números de secciones, números aislados fuera del editor, bloques de código, etc.
      - TT Hoves Pro Mono Tlr Db.woff2
  - Textos y copy
    - En la landing títulos grandes para cada sección
    - En el editor se puede modificar por el usuario
  - Librerías: (1er approach) - puedes encontrar las que están instaladas en `package.json`
    - iconmcp.com - iconos copiados en svg y almacenados en /src/components/icons/
    - skeleton - precarga de elementos en estado de loading para bloques, etc
      - por concretar, puede que bloques con escala de grises o ascii
    - glisse - ¿? (por concretar)
    - dotsengine.dev - loaders (estados de carga de acciones, ya sea guardado, publicado, eliminado, etc.)
    - reactbits.dev - galeria de animaciones responsivas, botones, y mucho mas para react
    - shaders.paper.design - fondos, degradados, etc... para la landing
    - number-flow.barvian.me - animacion para numeros
    - animateicons.in - muy buena, iconos animados a gusto
    - ui.aceternity.com - buenisima para la landing, tiene footers, headers, etc...
    - ui.shadcn.com - un monton de componentes animados e interfaces muy interesantes
    - lenis - para el scroll
    - más por concretar
  - Menú personalizado con click derecho
    - Quitamos el default del navegador (como lo hace documentos de Google)
    - Contiene las opciones de estilo básicas + insertar, copiar/pegar/cortar, etc.
  - Imágenes
    - Selección de imágenes de alta calidad en lummi.ai
    - importante: deben ser comprimidas lo máximo que se pueda en Squoosh convirtiéndola a .webp
    - se guardan en /public/images/
  - Dirección de estilo
    - redondeados para añadir valor moderno y playful
  - archivos importantes:
    - leer_antes_de_empezar/
      - `SPECS.md`: contiene el archivo de especificaciones iniciales del agente que va a desarrollar el frontend - aquí escriben los agentes
      - `HUMAN.md`: contiene información y guías de interpretación del proyecto - aquí únicamente escriben humanos

# PÁGINAS Y SECCIONES QUE TIENE noter

Páginas de landing, editor, docs, settings

# Landing

FASE 1: landing con signup para lista de espera de usuarios
FASE 2: landing con demo inicial en primera plana

Secciones dentro de la landing - cada una ocupa `h-screen` (alto completo del dispsitivos)

- Sección 1 - HERO
  - nombre NOTER en grande, contiene el navbar flotante, breve texto que llame la atención + copy debajo, luego el signup en la primera fase y luego la demo de la app (vídeo escribiendo)
  - formulario simple del correo y botón de entrar en lista - manejar estados de carga y confirmación o error
- Sección 2 - FEATURES
  - mostar acción que hacemos + problema que resolvemos
  - 3 contenedores con las acciones que puedes realizar con NOTER -> guardado de notas en lugar seguro + invitar/compartir con amigos (collaborative) + sistema de carpetas y archivos
  - puede que usemos gráficos svgs con pequeña animación para llamar la atención (buscar alguna librería que tenga stickmans que un agente pueda editar para montar escenas)
- Sección 3 - COMMANDER
  - título de "¿Cómo usar noter?" + caption de ayuda a las instrucciones y mostrar que existen los docs
  - bloque de 3-4 instrucciones básicas que se pueden usar dentro del editor
  - button para ir a /docs
- Sección 4 - PRICING
  - Nuestro iniciativa es opensource, quizás meterle IA en un futuro, por ejemplo mcp, tú agente pueda editar en un documento contigo, como hace PaperDesign
  - Card de modelo Free + pros de que sea opensource (creo que añade valor)

# Editor (parte más importante)

3 partes importantes en las que se divide el editor

- Parte superior:
  - barra para control de mostrar/ocultar barra lateral, manejo de tabs abiertos (posibilidad de cerrar con 'x' + click dcho para editar el tab, nombre, o lo que sea)
- Parte lateral izq:
  - barra desplegable con el esquema de carpetas y archivos del proyecto
- Centro principal:
  - aquí está el editor: aquí ya se verá lo que el usuario escriba en el documento
  - tenemos que establecer un formateo de los texto
    - bloques de código, nada de imágenes por el momento, encabezados, párrafos, etc.

# Docs

Documentación de uso del editor
Se irá actualizando con cada funcionalidad que se vaya añadiendo a noter - Secciones como: uso básico, comandos versión reducido + extended, documentación MCP para que un agente se pueda conectar, etc

# Settings

Ajustes del perfil del usuario, manejar datos, etc - Editar nombre, nombre de usuario, mostrar email asociado - Danger zone como GitHub: cerrar sesión, eliminar cuenta - El botón del eliminar cuenta debe tener una doble confirmación, por ejemplo, escribiendo el texto "Eliminar [nombre_usuario]"
