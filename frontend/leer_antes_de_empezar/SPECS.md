## AQUÍ ESCRIBE EL AGENTE

# SPECS - Frontend de noter

\*\*importante para el agente: antes de realizar cualquier cambios haz `git pull` para poder tener el proyecto actualizado, al terminar `git commit -m [mensaje]` y `git push`

Documento de especificaciones del agente que desarrolla el frontend. Se basa en `HUMAN.md` (fuente de verdad escrita por humanos). Si algo de este archivo contradice a `HUMAN.md`, manda `HUMAN.md` y este archivo se corrige.

Las especificaciones del backend que necesita este frontend están en `../../backend/leer_antes_de_empezar/SPECS.md`. El frontend debe consumir exactamente el contrato de API definido allí.

Estado a 4 de diciembre de 2026: fases 0 y 1 implementadas (base, landing con lista de espera y docs mínimos). El backend ya existe (ver `../../backend/EMPEZAR.md`). Fases 2 a 5 pendientes. Login, registro, settings y editor existen como páginas provisionales (`/editor` solo muestra el acceso con la cuenta demo). La landing se rediseñó el mismo día a petición de los humanos: ver 8.0.

---

## 0. Índice

1. Estado actual del proyecto
2. Stack y reglas generales
3. Estructura de carpetas
4. Sistema de diseño (colores, tipografía, radios, animación)
5. Librerías externas y cómo se usan
6. Rutas de la aplicación
7. Capa de datos (API, mocks, estado)
8. Landing
9. Docs
10. Autenticación
11. Settings
12. Editor
13. Menú contextual personalizado
14. Requisitos transversales (responsive, accesibilidad, rendimiento, SEO)
15. Fases de desarrollo y criterios de "terminado"
16. Pendientes de decidir por humanos

---

## 1. Estado actual del proyecto

- Proyecto creado con Vite + React. `src/App.jsx` y `src/App.css` contienen todavía la plantilla de ejemplo de Vite. `src/index.css` está vacío.
- Dependencias instaladas: `react` 19, `react-dom` 19, `react-router-dom` 7, `tailwindcss` 4 + `@tailwindcss/vite`, `motion` 14.
- El proyecto está en **JavaScript (`.jsx`)**, no TypeScript. Se mantiene así.
- Archivos estáticos existentes:
  - `public/fonts/helvetica-world-regular.woff2`
  - `public/fonts/HelveticaNeueLTProMd.woff2`
  - `public/fonts/TT_Hoves_Pro_Mono_DemiBold.woff2`
  - `public/images/flores.webp`
  - `public/favicon.svg`, `public/icons.svg` (este último es de la plantilla de Vite, se elimina)
- Repositorio: `https://github.com/stuffsergio/noter`
- La carpeta `backend/` está vacía.

---

## 2. Stack y reglas generales

- **Build**: Vite 8. Scripts existentes: `dev`, `build`, `lint`, `preview`.
- **UI**: React 19 con componentes funcionales y hooks. Sin componentes de clase.
- **Estilos**: Tailwind CSS 4 con configuración CSS-first (tokens en `@theme` dentro de `src/index.css`). No se crea `tailwind.config.js`. No se escriben archivos `.css` por componente; solo clases de Tailwind y, si hace falta, CSS global en `src/index.css`.
- **Routing**: `react-router-dom` 7 en modo data router (`createBrowserRouter` + `RouterProvider`).
- **Animación**: `motion` (import desde `motion/react`).
- **Scroll**: Lenis (`lenis/react`, `ReactLenis` con `root` en `src/components/layout/SmoothScroll.jsx`). Sustituye a `scroll-behavior: smooth`. Respeta `prefers-reduced-motion`. Los anclajes de la misma página y `scrollToWaitlist` pasan por Lenis. Los contenedores con scroll propio (editor, índices) quedan en scroll nativo (`allowNestedScroll`).
- **Editor de texto**: TipTap (decidido).
- **Estado global**: Zustand (solo para el estado del editor: árbol, pestañas, barra lateral). El resto del estado vive en componentes o en contextos pequeños.
- **Idioma de la interfaz**: español. Todos los textos de la landing se centralizan en archivos de contenido (ver punto 3) para poder cambiarlos sin tocar componentes.
- **Alias de import**: `@/` apunta a `src/` (se configura en `vite.config.js` con `resolve.alias` y en `jsconfig.json` para el autocompletado).
- **Regla de dependencias**: una librería solo se instala cuando la fase que la necesita empieza. No se instala todo al principio.
- **Calidad**: `npm run lint` sin errores al terminar cada fase. `npm run build` sin errores al terminar cada fase.

---

## 3. Estructura de carpetas

```
src/
  main.jsx                  # monta RouterProvider
  router.jsx                # definición de todas las rutas
  index.css                 # Tailwind, @font-face, tokens @theme, estilos globales
  pages/
    LandingPage.jsx
    DocsPage.jsx
    LoginPage.jsx
    RegisterPage.jsx
    SettingsPage.jsx
    EditorPage.jsx
    NotFoundPage.jsx
  components/
    ui/                     # primitivas reutilizables: Button, Input, Card, Modal, Skeleton, Toast, Loader, Tooltip
    icons/                  # iconos SVG de iconmcp.com como componentes React (un archivo por icono)
    layout/                 # Navbar, Footer, ProtectedRoute, AppGate
    context-menu/           # ContextMenuProvider, ContextMenu, ContextMenuItem
  features/
    landing/
      sections/             # HeroSection, FeaturesSection, CommanderSection, PricingSection
      WaitlistForm.jsx
    docs/
      DocsSidebar.jsx
      DocsContent.jsx
    settings/
      ProfileForm.jsx
      DangerZone.jsx
    editor/
      EditorLayout.jsx
      TopBar.jsx
      Tabs.jsx
      Sidebar.jsx
      FileTree.jsx
      DocumentEditor.jsx
      SlashCommandMenu.jsx
      extensions/           # configuración de extensiones de TipTap
      store.js              # store de Zustand del editor
  content/
    landing.js              # todos los textos de la landing
    docs/                   # un archivo .md por página de documentación
  services/
    api/
      client.js             # wrapper de fetch
      waitlist.js
      auth.js
      users.js
      tree.js
      documents.js
    mocks/                  # implementaciones simuladas con la misma firma que services/api
  hooks/                    # hooks reutilizables (useAuth, useDebouncedCallback, useMediaQuery...)
  lib/                      # utilidades puras (cn, validadores, formateadores)
public/
  fonts/
  images/                   # solo .webp comprimidas con Squoosh
  videos/                   # vídeo de demo del hero (fase 5)
```

Al empezar la fase 0 se borran `src/App.jsx`, `src/App.css`, `src/assets/` (react.svg, vite.svg, hero.png) y `public/icons.svg`.

---

## 4. Sistema de diseño

### 4.1 Colores

Se definen como tokens en `@theme` de `src/index.css`:

```css
@theme {
  --color-bg: #ffffff;
  --color-line: #e5e5e5; /* bordes, separadores, fondos de skeleton */
  --color-muted: #828182; /* texto secundario, placeholders, iconos inactivos */
  --color-ink: #050505; /* texto principal */
  --color-accent: #2a438d; /* botones primarios y acentos */
  --color-surface: #f3f4f6; /* fondo de bloques contenidos y redondeados: bento, panel de gestos, tarjeta de precio */
}
```

- Se usan siempre los tokens (`bg-bg`, `text-ink`, `border-line`, `text-muted`, `bg-accent`...). Nunca colores hexadecimales sueltos en componentes.
- Los botones primarios usan `--color-accent` con texto blanco.
- Estados de error: se usa `#d93025` como `--color-danger` (necesario para la danger zone y errores de formulario).
- Estado de éxito: `#1e8e3e` como `--color-success`.
- Solo modo claro. No hay modo oscuro en este alcance.

### 4.2 Tipografía

`@font-face` en `src/index.css`, con `font-display: swap`:

- `Helvetica World` -> `/fonts/helvetica-world-regular.woff2`, peso 400. Uso: texto de párrafos de la landing y **texto del editor**.
- `Helvetica Neue LT Pro` -> `/fonts/HelveticaNeueLTProMd.woff2`, peso 500. Uso: títulos, botones, navegación, encabezados.
- `TT Hoves Pro Mono` -> `/fonts/TT_Hoves_Pro_Mono_DemiBold.woff2`, peso 600. Uso: números de sección (por ejemplo "01", "02"), números sueltos fuera del editor, contadores, bloques de código y código en línea.

Tokens:

```css
@theme {
  --font-sans: "Helvetica World", "Helvetica Neue", Arial, sans-serif;
  --font-display: "Helvetica Neue LT Pro", "Helvetica Neue", Arial, sans-serif;
  --font-mono: "TT Hoves Pro Mono", ui-monospace, monospace;
}
```

- `body` usa `font-sans` por defecto.
- Títulos de sección de la landing: `font-display`, tamaño grande (`text-6xl` en escritorio, `text-4xl` en móvil), `tracking-tight`.
- Fuera del editor, cualquier número aislado usa `font-mono`.

### 4.3 Radios (estilo redondeado y "playful")

```css
@theme {
  --radius-sm: 8px; /* inputs pequeños, items de menú */
  --radius-md: 12px; /* inputs, tabs */
  --radius-lg: 20px; /* cards, modales, contenedores de features */
  --radius-xl: 32px; /* bloques grandes de la landing */
}
```

- Botones: `rounded-full` (forma de píldora).
- Cards, modales y menús contextuales: `rounded-lg`.
- Nunca esquinas rectas en elementos interactivos.

### 4.4 Animación

- Duraciones: 150 ms (hover, pequeños cambios), 300 ms (aparición de menús y modales), 600 ms (entradas de secciones de la landing).
- Easing por defecto: `[0.22, 1, 0.36, 1]`.
- ~~Las secciones de la landing aparecen con fade + desplazamiento vertical de 24 px al entrar en el viewport.~~ Retirado en el rediseño (8.0): la única animación automática de la landing es la maqueta del editor del hero. El resto del movimiento responde a una acción del usuario (abrir carpetas, cambiar de gesto).
- Se respeta `prefers-reduced-motion`: si está activo, se desactivan desplazamientos y solo queda la opacidad.

---

## 5. Librerías externas y cómo se usan

| Librería                    | Uso en noter                                                              | Forma de integrarla                                                                                                                                                   | Fase          |
| --------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| iconmcp.com                 | Iconos estáticos                                                          | Copiar el SVG y crear un componente en `src/components/icons/NombreIcon.jsx` que acepte `className` y use `currentColor`                                              | 0 en adelante |
| animateicons.in             | Iconos animados (hover en botones, navbar)                                | Copiar el componente en `src/components/icons/animated/`                                                                                                              | 1 en adelante |
| Skeleton                    | Precarga de bloques                                                       | Componente propio `src/components/ui/Skeleton.jsx`: bloque `bg-line` con animación `animate-pulse` y radio `rounded-md`. La variante ASCII queda pendiente (punto 16) | 0             |
| dotsengine.dev              | Loaders de acciones (guardando, publicando, eliminando, enviando)         | Copiar o instalar según indique la web, envuelto en `src/components/ui/Loader.jsx` con prop `size` (`sm`, `md`)                                                       | 1             |
| reactbits.dev               | Animaciones de texto, botones y efectos de la landing                     | Copiar componentes concretos en `src/components/ui/` cuando se usen                                                                                                   | 1             |
| shaders.paper.design        | Fondo del hero (degradado/shader suave en grises)                         | Paquete `@paper-design/shaders-react`                                                                                                                                 | 1             |
| number-flow.barvian.me      | Contador animado de personas en lista de espera y números de la landing   | Paquete `@number-flow/react`                                                                                                                                          | 1             |
| ui.aceternity.com           | Navbar flotante y footer de la landing                                    | Copiar componentes. Requiere `clsx` y `tailwind-merge`; se crea `src/lib/cn.js`                                                                                       | 1             |
| ui.shadcn.com               | Componentes de interfaz para editor y settings (modal, dropdown, tooltip) | CLI de shadcn configurado con `tsx: false` y alias `@/`                                                                                                               | 2             |
| TipTap                      | Motor del editor                                                          | `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit` y extensiones del punto 12                                                                                       | 3             |
| Zustand                     | Estado del editor                                                         | Paquete `zustand`                                                                                                                                                     | 3             |
| react-markdown + remark-gfm | Renderizar la documentación desde `.md`                                   | Paquetes `react-markdown`, `remark-gfm`                                                                                                                               | 1             |
| glisse                      | Pendiente de definir por humanos. **No se usa** hasta que se concrete     | -                                                                                                                                                                     | -             |

Imágenes: se eligen en lummi.ai, se comprimen al máximo en Squoosh, se convierten a `.webp` y se guardan en `public/images/`. Ninguna imagen supera los 200 KB.

---

## 6. Rutas de la aplicación

| Ruta                  | Página                                          | Acceso                                           | Fase |
| --------------------- | ----------------------------------------------- | ------------------------------------------------ | ---- |
| `/`                   | Landing                                         | Pública                                          | 1    |
| `/docs`               | Redirige a `/docs/introduccion`                 | Pública                                          | 1    |
| `/docs/:slug`         | Página de documentación                         | Pública                                          | 1    |
| `/login`              | Inicio de sesión                                | Pública (si ya hay sesión, redirige a `/editor`) | 2    |
| `/registro`           | Registro                                        | Pública (si ya hay sesión, redirige a `/editor`) | 2    |
| `/settings`           | Ajustes de usuario                              | Requiere sesión                                  | 2    |
| `/editor`             | Editor sin documento abierto                    | Requiere sesión                                  | 3    |
| `/editor/:documentId` | Editor con ese documento abierto en una pestaña | Requiere sesión                                  | 3    |
| `*`                   | 404 con botón para volver a `/`                 | Pública                                          | 0    |

- Todas las páginas se cargan con `React.lazy` + `Suspense` (división de código por ruta). El fallback es un skeleton a pantalla completa.
- `ProtectedRoute`: si no hay sesión, redirige a `/login?redirect=<ruta original>`. Tras iniciar sesión se vuelve a esa ruta.
- **Bandera de lanzamiento** `VITE_APP_ENABLED` (variable de entorno):
  - `false` (FASE 1 de producción): `/login`, `/registro`, `/settings` y `/editor*` redirigen a `/`. La navbar no muestra enlaces a esas rutas.
  - `true`: todas las rutas están activas.
  - En `.env.development` vale `true`. En `.env.production` vale `false` hasta que los humanos decidan abrir la app.

---

## 7. Capa de datos

### 7.1 Cliente HTTP (`src/services/api/client.js`)

- Función `request(method, path, body?)` basada en `fetch`.
- URL base: `import.meta.env.VITE_API_URL`, por defecto `/api`.
- En desarrollo, `vite.config.js` define un proxy de `/api` hacia `http://localhost:3000`.
- Siempre envía `credentials: "include"` (la sesión va en una cookie httpOnly que gestiona el backend).
- Siempre envía y espera JSON (`Content-Type: application/json`).
- Si la respuesta no es 2xx, lanza un `ApiError` con `status`, `code` y `message`, leídos del formato de error del backend: `{ "error": { "code": "...", "message": "...", "fields": { ... } } }`.
- Si hay un fallo de red, lanza `ApiError` con `code: "NETWORK_ERROR"`.
- Si la respuesta es 204, devuelve `null`.

### 7.2 Servicios

Un archivo por recurso en `src/services/api/`. Cada función corresponde exactamente a un endpoint del SPECS del backend:

- `waitlist.js`: `joinWaitlist(email)`, `getWaitlistCount()`
- `auth.js`: `register(data)`, `login(data)`, `logout()`, `getMe()`
- `users.js`: `updateMe(data)`, `checkUsername(username)`, `deleteMe(confirmation)`
- `tree.js`: `getTree()`, `createFolder(data)`, `updateFolder(id, data)`, `deleteFolder(id)`
- `documents.js`: `createDocument(data)`, `getDocument(id)`, `updateDocument(id, data)`, `deleteDocument(id)`
- `export.js`: `exportDocumentMarkdown(id, content?)`, `exportAllMarkdownZip()` (descargan blob + nombre de archivo)

### 7.3 Mocks

- Variable de entorno `VITE_USE_MOCKS`. Si vale `true`, `src/services/index.js` exporta las implementaciones de `src/services/mocks/` en lugar de las de `src/services/api/`. Los componentes siempre importan desde `@/services`, nunca directamente desde `api/` o `mocks/`.
- Los mocks tienen las mismas firmas, devuelven los mismos datos y lanzan los mismos errores que el contrato del backend.
- Simulan una latencia aleatoria de 400 a 900 ms.
- Guardan los datos en `localStorage` (clave `noter-mock-db`) para que persistan al recargar.
- Casos simulados de la lista de espera: un email que contenga `error@` devuelve error 500; un email ya registrado devuelve 409.
- Mientras el backend no exista, `.env.development` usa `VITE_USE_MOCKS=true`.

### 7.4 Sesión (`useAuth`)

- `AuthProvider` en la raíz. Al montar llama a `getMe()`.
- Expone `{ user, status: "loading" | "authenticated" | "anonymous", login, register, logout, refreshUser }`.
- Mientras `status === "loading"`, las rutas protegidas muestran un skeleton y no redirigen.

---

## 8. Landing (`/`)

### 8.0 Rediseño visual (4 de diciembre de 2026)

Los humanos pidieron rehacer el diseño visual de la landing. Se mantienen colores, fuentes, radios y textos de `HUMAN.md`; cambia la composición. Lo que dice este apartado manda sobre 8.1 a 8.9 donde se contradigan.

- **Idea central**: el producto se ve desde el primer segundo. El elemento llamativo es una maqueta del editor hecha en HTML (`features/landing/EditorMock.jsx`) que se escribe sola: atajo `#` que se convierte en título, párrafo, tareas con `[ ]`, indicador "Guardando… / Guardado" y la primera tarea marcándose. Con `prefers-reduced-motion` se muestra el estado final. Hace de demo hasta que exista el vídeo de la fase 5.
- **Hero**: marco a sangre con `rounded-xl` y la foto `public/images/flores.webp` (cielo lavanda que combina con el acento), con un velo lavanda arriba para que el texto se lea. "NOTER" enorme en `font-display` color tinta, frase, copy, formulario de lista de espera y contador. La maqueta del editor asoma por abajo, cortada por el marco. **Demo guiada por scroll** (`HeroSection.jsx`): la sección mide `520vh` y el hero queda fijo (`sticky`) mientras se recorre. Con el avance del recorrido, la ventana se inclina hacia atrás desde su borde superior, sube al centro y se endereza; el hero se difumina detrás como la barra de Apple (`backdrop-blur-[20px] backdrop-saturate-[1.8]` sobre `bg-bg/35`). En el centro, el editor se usa de verdad: marca una tarea, abre el menú `/` y crea una cita, cambia a la nota "Reunión" y pone una palabra en negrita con el clic derecho, añade una tarea, abre "Notas" (la carpeta Personal se despliega), escribe un bloque de código y entra Ana (avatar y cursor verde con su nombre) a escribir. Una leyenda por escena va debajo. Durante la animación el hero se desplaza hacia arriba (como si la página hiciera scroll), así que al final la ventana vuelve a su hueco subiendo, con una leve inclinación, el título ya ha salido por arriba y el desenfoque se va; después la página sigue con la ventana en su sitio. El guion es `landing.demo.story` (pasos con peso `w`) y `landing.demo.scenes`; el motor es `features/landing/editorStory.js`, una función pura del avance, así que al subir el scroll la demo se rebobina. Las fases (`ENTER`, `DEMO`, `LEAVE`), el alto del recorrido (`TRACK`) y los grados de inclinación son constantes al principio de `HeroSection.jsx`. Con `prefers-reduced-motion` no hay recorrido ni demo: el hero queda como antes. Se quitó el shader animado del hero; `@paper-design/shaders-react` se usa ahora solo en el footer.
- **Cabeceras sin número**: las secciones ya no llevan `01`/`02`/`03` (retirado a petición del equipo). Cabecera común en `features/landing/SectionHeader.jsx` para las tres secciones (Qué hace, Cómo usar, Precio), al estilo de blomo.app: centrada, título en dos tonos (`title` en tinta + `subtitle` en `text-ink/40`, mismo tamaño) y una línea de apoyo pequeña (`aside`). Textos en `landing.js`.
- **FAQ** (`sections/FaqSection.jsx`, `#faq`): última sección, bajo el precio. Usa `SectionHeader` y el Split Accordion de uibrik portado a JSX en `components/uibrik/split-accordion/SplitAccordion.jsx` (gratuito, uso comercial libre; tokens de noter, sin modo oscuro). Preguntas en `landing.faq.items` (`question`, `answer`).
- **Features**: bento de tamaños distintos sobre `bg-surface`, sin bordes ni sombras. Cada bloque enseña un trozo de interfaz real en lugar de una ilustración: explorador de notas (`features/landing/FileExplorer.jsx`, bloque grande) basado en el "File explorer" de designme.dev (MIT) y rehecho en JSX con los tokens de noter: buscador, botón "Solo notas con cambios", carpetas anidadas que se abren y cierran, letras `E` (editada, acento) y `N` (nueva, verde) con un punto en las carpetas que las contienen, la nota elegida con fondo de acento suave y su ruta al pie; datos y textos en `landing.features.tree` y `landing.features.explorer`, tarjetas "Guardado" y "Visible para: Solo tú", y documento compartido (`features/landing/CollabCard.jsx`) con una pila de avatares arriba (`components/uibrik/avatar-stack/AvatarStack.jsx`, el Avatar Stack gratuito de uibrik pasado a JSX y a nuestros tokens: al pulsarla se abre la lista con nombre y estado; 4 personas con fotos de Lummi en `public/avatars/`, las conectadas con punto verde abajo a la derecha y la desconectada en blanco y negro; el contador dice "3 en línea"), donde Ana y Leo escriben a la vez en tiempo real siguiendo un guion de `landing.js` (con una errata que se corrige), mientras el ratón de Marta se mueve por la tarjeta. Los punteros imitan a Showcase Pointer de ReactDrops (recreados, sin su código): flecha sólida del color de cada persona con borde blanco y una pastilla con su nombre; en Marta la pastilla va un poco por detrás de la flecha; las letras entran con un fundido corto, el texto terminado se queda 10 s quieto y la tarjeta se funde antes de repetir. Solo corre mientras la tarjeta está en pantalla y con `prefers-reduced-motion` muestra el texto final quieto. Se eliminaron `illustrations.jsx` y `Reveal.jsx`.
- **Fondo homogéneo**: todas las secciones van sobre blanco (`bg-bg`). El gris `bg-surface` solo se usa dentro de bloques redondeados contenidos, nunca a sangre de borde a borde, para que no haya cortes gris/blanco entre secciones.
- **Cómo usar**: sección sobre blanco. A la izquierda, los 4 gestos como pestañas (`role="tablist"`) con teclas visuales (la seleccionada en `bg-surface`); a la derecha, un panel "Escribes / noter lo convierte en" con el resultado de cada gesto (título, menú `/`, bloque de código, menú contextual). En escritorio (`lg`) la sección mide `340vh` y su contenido queda fijo (`sticky`) mientras se recorre: al hacer scroll hacia abajo se seleccionan los gestos del primero al último (cada uno ocupa una cuarta parte del recorrido). Pulsar un gesto hace scroll hasta su tramo, para que scroll y selección vayan siempre a la par. Si el contenido no cabe en la pantalla, se fija con `top` negativo para que se vean pestañas y panel. En móvil no se fija: se elige pulsando. El cambio de gesto es suave: el fondo gris de la pestaña activa es uno solo que se desliza (`layoutId`), y en el panel todos los gestos van apilados en la misma celda del grid con fundido cruzado (opacidad, desplazamiento y blur), así que el panel mide siempre lo del gesto más alto y la sección fijada no salta.
- **Precio**: inspirado en el pricing de blomo.app. Una tarjeta `bg-surface` redondeada (`rounded-xl`, sin sombra ni borde): a la izquierda el plan ("Todo incluido" + nota), el precio "0 €" muy grande en `font-apple` (semibold, tracking apretado) con "para siempre" al lado, y los botones "Únete a la lista" y "Ver el código en GitHub"; a la derecha una lista blanca anidada (`rounded-[24px]`, padding 8px) con las dos listas y un check en círculo gris por fila. La línea de MCP va debajo como nota pequeña en `text-muted`, sin bloque.
- **`--font-apple`**: pila de la fuente del sistema de Apple (`-apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, "Segoe UI", sans-serif`). SF Pro no se puede incluir en la web por licencia, así que solo se ve en dispositivos Apple; en Windows sale Segoe UI. Se usa solo para el precio.
- **Footer**: bloque redondeado con fondo `GrainGradient` de `@paper-design/shaders-react` en `components/layout/FooterBackground.jsx` (quieto con `speed={0}`: azul noche con focos lavanda y rosa y textura de grano), enlaces a Docs y GitHub, a la derecha "Proyecto open source, año" y los créditos "Created by Pablo & Sergio" con enlace al GitHub de cada uno (`landing.footer.credits`), y la palabra "noter" gigante cortada por abajo.
- Todos los textos nuevos (maqueta, árbol, cursores, ejemplos de los gestos) viven en `src/content/landing.js`.

### 8.1 Estructura general

- Navbar flotante fija arriba (sticky), visible en todas las secciones.
- Secciones en este orden, definido en un array dentro de `LandingPage.jsx` para poder reordenarlas cambiando una línea:
  1. Hero (`#inicio`)
  2. Features (`#features`)
  3. Commander (`#como-usar`)
  4. Pricing (`#precio`)
  5. Footer (no ocupa pantalla completa)
- Cada sección ocupa como mínimo el alto completo del dispositivo: `min-h-screen` (se usa `min-h` en lugar de `h` para que en móvil el contenido nunca quede cortado).
- Cada sección tiene un número de sección en `font-mono` (por ejemplo `01`, `02`...) y un título grande en `font-display`.
- Todos los textos salen de `src/content/landing.js`. Los textos de este documento son **provisionales** hasta que los humanos los aprueben.

### 8.2 Navbar flotante

- Al estilo de la barra flotante de todesktop.com: píldora centrada (`h-14`, `max-w-[44rem]`, `rounded-full`) de blanco translúcido (`bg-bg/88`) con `backdrop-blur-[12px]` y una sombra suave en tres capas en vez de borde. Separada 16 px del borde superior. Tras el logotipo, un separador vertical; enlaces en `text-ink/75` (tinta al pasar el ratón) con un único fondo `bg-ink/[0.07]` que se desliza bajo el enlace señalado, como en todesktop.com: de un enlace a otro se mueve y cambia de ancho con un muelle; al salir del menú se desvanece, y si aparece desde fuera se coloca sin deslizarse. También sigue al foco del teclado (`NavLinks` en `Navbar.jsx`). GitHub es un botón secundario (blanco con contorno sutil, con texto desde `sm`) y "Únete a la lista" el principal (`bg-accent` con luz interior). Logo animado: al entrar el ratón, cada letra de "noter" da un minisalto de izquierda a derecha formando una ola (`letter-hop` en `index.css`, 55 ms entre letras); ocurre una sola vez por entrada, aunque el ratón se quede encima, y no se anima con reduced motion. El menú móvil usa la misma superficie. Se esconde al hacer scroll hacia abajo y vuelve al subir. Estilos en las constantes `SURFACE`, `LINK`, `SECONDARY` y `PRIMARY` de `Navbar.jsx`.
- Izquierda: logotipo de texto "noter" en `font-display`.
- Centro (escritorio): enlaces a `#features`, `#como-usar`, `#precio` (desplazamiento suave) y a `/docs`.
- La misma navbar se usa en `/docs`. Fuera de la landing, los enlaces a secciones apuntan a `/#features`…, el logotipo lleva a `/` y "Únete a la lista" vuelve a la landing y enfoca el formulario (`state.waitlist`). El enlace de la página actual lleva `aria-current="page"`. Al llegar a la landing desde otra página (navegación PUSH), `LandingPage` va a la sección del hash o arriba del todo; al recargar o volver atrás no toca el scroll.
- Derecha:
  - FASE 1: botón primario "Únete a la lista" que desplaza al formulario del hero y le da el foco al input.
  - FASE 2: botón primario "Abrir editor" que lleva a `/editor` (o a `/login` si no hay sesión).
  - Icono de GitHub enlazando al repositorio (URL pendiente, punto 16).
- Móvil (< 768 px): logotipo + botón de menú; el menú se abre como panel desplegable con los mismos enlaces.
- Base: navbar flotante de ui.aceternity.com adaptada a los tokens.

### 8.3 Sección 1 - Hero

Contenido, de arriba a abajo:

1. Fondo: shader de shaders.paper.design en tonos grises muy suaves, sin colores saturados, que no reste legibilidad.
2. Nombre "NOTER" en tamaño muy grande (`font-display`, entre `text-8xl` y `text-[12rem]` según el ancho).
3. Frase corta llamativa (provisional): "Tus ideas, en un lugar tranquilo."
4. Copy debajo (provisional): "Un editor de notas open source, rápido y bonito. Escribe, organiza y comparte sin distracciones."
5. FASE 1: formulario de lista de espera (8.4) y, debajo, el contador "`N` personas ya están en la lista" con `NumberFlow` (`font-mono` para el número). Si `getWaitlistCount()` falla, el contador no se muestra.
6. FASE 2: el formulario se sustituye por el botón "Probar noter" y debajo se muestra el vídeo de demo (8.8).

### 8.4 Formulario de lista de espera (`WaitlistForm.jsx`)

- Usa el Waitlist Input de uibrik portado a JSX (`components/uibrik/waitlist-input/WaitlistInput.jsx`, gratuito, uso comercial libre) con el diseño de noter: píldora blanca `rounded-full` con borde `line` y el botón "Entrar en la lista" (`bg-accent`, `font-display`) dentro, también en móvil. Textos en `landing.hero.waitlist`. `WaitlistForm.jsx` lo conecta a la API, traduce los códigos de error y lleva el contador.
- Estados:
  - `idle`: formulario normal.
  - `invalid`: el email no supera la validación local. Mensaje bajo el input: "Introduce un email válido." No se llama a la API.
  - `loading`: input de solo lectura; el botón se encoge a un spinner.
  - `success`: la píldora se convierte (con animación, sin cambiar de tamaño) en un check verde y "¡Listo! Te avisaremos en {email}.", con borde `success`; el contador se incrementa en 1 con la animación de `NumberFlow`.
  - `error`: mensaje bajo el input según el código del backend:
    - `ALREADY_REGISTERED` (409): "Este email ya está en la lista."
    - `RATE_LIMITED` (429): "Demasiados intentos. Prueba de nuevo en un minuto."
    - `INVALID_EMAIL` (400): "Introduce un email válido."
    - Cualquier otro error o `NETWORK_ERROR`: "Algo ha fallado. Inténtalo de nuevo."
    - Al editar el input, el error desaparece. El error va en una línea reservada bajo la píldora, así que no mueve el contador.
- Validación local: se recortan espacios, se pasa a minúsculas y se valida con `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`, longitud máxima 254.
- Enviar con Enter funciona. No se puede enviar dos veces mientras está en `loading`.
- Accesibilidad: `<label>` visualmente oculto, `aria-invalid` en error y mensajes en una región `aria-live="polite"`.

### 8.5 Sección 2 - Features

- Título (provisional): "Lo que hace noter por ti".
- Subtítulo que plantee el problema (provisional): "Tus notas están repartidas entre apps, chats y papeles. noter las reúne en un solo sitio."
- 3 contenedores (`rounded-lg`, borde `border-line`) en fila en escritorio y apilados en móvil. Cada uno tiene número en `font-mono`, ilustración SVG animada, título y descripción:
  1. "Guarda tus notas en un lugar seguro" - tus documentos se guardan automáticamente y solo tú decides quién los ve.
  2. "Invita y colabora con amigos" - comparte un documento y escribid juntos.
  3. Tercera feature **pendiente de decidir por humanos**. Propuesta provisional: "Organiza todo en carpetas y pestañas".
- Ilustraciones: SVG propios con animación sencilla de `motion` (trazo que se dibuja, elementos que flotan) al entrar en el viewport. La librería de stickmans editables queda pendiente (punto 16); mientras tanto se usan SVG simples en grises.

### 8.6 Sección 3 - Commander ("¿Cómo usar noter?")

- Título: "¿Cómo usar noter?".
- Caption (provisional): "Cuatro gestos y ya sabes usarlo. Para todo lo demás, están los docs."
- Bloque de 4 instrucciones, cada una con la tecla o el comando en una "tecla" visual (`font-mono`, `rounded-sm`, borde `border-line`) y su explicación:
  1. `#` + espacio -> crea un título.
  2. `/` -> abre el menú de comandos.
  3. ` ``` ` -> crea un bloque de código.
  4. Clic derecho -> abre el menú de estilo.
- Estas 4 instrucciones deben coincidir exactamente con el comportamiento real del editor (punto 12).
- Botón secundario "Ver la documentación" que lleva a `/docs`.

### 8.7 Sección 4 - Pricing

- Título (provisional): "Gratis. Y open source."
- Una única card (ver §8.0), con:
  - Precio "0 €" en `font-apple` y "para siempre".
  - Lista de lo que incluye: documentos ilimitados, carpetas y pestañas, autoguardado, colaboración (cuando esté disponible).
  - Lista de ventajas de ser open source: código público y auditable, sin dependencia de un proveedor, la comunidad puede proponer mejoras, puedes alojarlo tú mismo.
  - Botón: FASE 1 "Únete a la lista" (desplaza al hero); FASE 2 "Empezar gratis" (va a `/registro`).
- Debajo de la card, una línea "Próximamente" (provisional): "IA integrada vía MCP: tu agente podrá editar documentos contigo."

### 8.8 FASE 2 - Demo en el hero

- Vídeo en `public/videos/demo.webm` con alternativa `public/videos/demo.mp4` y póster `public/images/demo-poster.webp`.
- Atributos: `autoplay muted loop playsinline preload="metadata"`.
- Dentro de un contenedor `rounded-xl` con borde `border-line`.
- Los humanos graban el vídeo; el agente solo lo integra.

### 8.9 Footer

- Logotipo "noter", enlaces a Docs y GitHub, texto "Proyecto open source" y año actual en `font-mono`.
- Base: footer de ui.aceternity.com adaptado.

---

## 9. Docs (`/docs/:slug`)

- **Cabecera y pie**: la navbar flotante de la landing (8.2) y el footer.
- **Layout** (`pages/DocsPage.jsx`): tres columnas en `xl` (índice de 13rem, página con ancho de lectura de `42rem` y "En esta página" de 11rem), dos en `lg` (sin "En esta página") y una en móvil, donde el índice es un desplegable (`<details>`) encima de la página que muestra la página actual y se cierra al cambiar de página. Índice y "En esta página" son sticky.
- **Índice** (`features/docs/DocsSidebar.jsx`): agrupado en "Empezar", "El editor" y "Colaborar" (`docsGroups`). Un único fondo `bg-ink/[0.06]` descansa bajo la página actual y se desliza bajo el enlace señalado con el ratón o el teclado (mismo muelle que la navbar); al salir vuelve a la página actual. Las páginas que no existen aún (`docsUpcoming`) salen sin enlace, atenuadas y con la marca "Pronto".
- **Página**: el `# título` del Markdown se pinta grande (`font-display`, 2.5rem → 3.25rem) y el primer párrafo, si es un párrafo normal, como entradilla en gris (`.docs-lead`), al estilo de las cabeceras de sección de la landing. El resto va debajo de una línea fina (`.docs-body`). La separación la hace `features/docs/parse.js` (`splitDoc`).
- **Teclas**: el código en línea que es una tecla o un atajo se pinta como tecla (`Ctrl+B`, `Cmd`, `Shift`, `Escape`, letras mayúsculas sueltas y los atajos de Markdown `#`, `##`, `###`, `/`, `-`, `*`, `1.`, `[ ]`, `[x]`, `>`, `---`). El resto (`/editor`, `x`) sigue siendo código. La regla está en `features/docs/DocsContent.jsx` (`keysOf`): no hace falta cambiar los `.md`.
- **En esta página** (`features/docs/DocsToc.jsx`), como en uibrik.com/components: los `##` y `###` de la página sobre una línea fina (SVG) que pasa por el centro de cada enlace y se curva hacia dentro en los `###`. Un punto viaja por la línea (muelle) hasta el apartado que cruza la línea de lectura (140 px desde arriba), y el tramo ya leído se oscurece con un degradado de `line` a `ink` que termina en el punto. Los extremos de la línea se desvanecen. Cada apartado recibe un id a partir de su texto (`slugify`). Los enlaces usan el scroll suave de Lenis y respetan `scroll-margin-top`.
- **Anterior / Siguiente** (`features/docs/DocsPager.jsx`): dos tarjetas `bg-surface` al final, en el orden de `docsPages`.
- **Scroll**: al entrar en una página (PUSH) se empieza arriba o en el apartado del hash; antes se llama a `lenis.resize()` porque la página nueva puede tener otra altura.
- Contenido en archivos Markdown en `src/content/docs/`, renderizados con `react-markdown` + `remark-gfm`. Estilos en `index.css` (`.docs`, `.docs-lead`, `.docs-body`) con los tokens del punto 4.
- Las páginas se registran en `src/content/docs/index.js` como un array ordenado `{ slug, title, group, body }`; ese orden es el del índice y el de Anterior / Siguiente. Los textos de la interfaz de los docs están en `docsCopy`.
- Un slug que no existe muestra la página 404.
- Páginas:
  - FASE 1: `introduccion` (qué es noter) y `comandos-basicos` (las 4 instrucciones del Commander).
  - FASE 3, junto con el editor: `uso-basico` (pestañas, carpetas, autoguardado), `comandos-extendidos` (todos los comandos `/`, atajos Markdown y atajos de teclado), `menu-contextual`.
  - Colaboración: `compartir`.
  - Futuro: `mcp` (documentación para conectar un agente vía MCP). Mientras no exista, aparece en el índice como "MCP" con la marca "Pronto", sin enlace.
- Regla: cada vez que se añade una funcionalidad al editor, se actualiza la página de docs correspondiente en la misma fase.

---

## 10. Autenticación (`/login`, `/registro`)

- Formularios centrados en una card `rounded-lg`.
- Registro: nombre, nombre de usuario, email, contraseña. Validación local con las mismas reglas que el backend:
  - Nombre: 1 a 50 caracteres.
  - Usuario: 3 a 30 caracteres, solo `a-z`, `0-9`, `_` y `-`; se convierte a minúsculas.
  - Email: misma validación que la lista de espera.
  - Contraseña: mínimo 8 caracteres.
- Login: email y contraseña.
- Errores del backend mostrados bajo el campo correspondiente (`fields`) o en la parte superior del formulario si son generales (`INVALID_CREDENTIALS`: "Email o contraseña incorrectos.").
- Botón con `Loader` mientras se envía.
- Tras el éxito, redirección a `redirect` (query param) o a `/editor`.

---

## 11. Settings (`/settings`)

Página de una columna (`max-w-2xl`) con tres bloques:

### 11.1 Perfil

- Campo "Nombre" editable.
- Campo "Nombre de usuario" editable. Al escribir, tras 400 ms sin cambios, se llama a `checkUsername()` y se muestra "Disponible" o "No disponible". Si es el usuario actual, no se comprueba.
- Botón "Guardar cambios", deshabilitado si no hay cambios o si el usuario no está disponible. Muestra `Loader` mientras guarda y un toast "Cambios guardados" al terminar.

### 11.2 Cuenta

- Email asociado en modo solo lectura (texto, no input) con la nota "El email no se puede cambiar por ahora."

### 11.3 Danger zone (estilo GitHub)

- Contenedor con borde `--color-danger`, `rounded-lg`, título "Zona de peligro".
- Fila "Cerrar sesión": botón secundario. Llama a `logout()` y redirige a `/`.
- Fila "Eliminar cuenta": texto "Se eliminarán tu cuenta, tus carpetas y todos tus documentos. Mantén pulsado el botón para confirmarlo." y botón rojo **de mantener pulsado** (`components/ui/HoldButton.jsx`):
  - Hay que mantenerlo pulsado 1,6 s (ratón, dedo, o Espacio/Enter mantenidos). Mientras, un relleno oscuro avanza dentro del botón de izquierda a derecha; si se suelta antes, vuelve rápido al principio y no pasa nada.
  - Al completarse se llama a `deleteMe("Eliminar {username}")` (la frase que pide la API) y el botón muestra `Loader`. Si falla, vuelve a su estado y sale un toast de error.
  - Si va bien, se va a la landing (`/`), se cierra la sesión local y sale el toast "Tu cuenta ha sido eliminada." (Se probó una onda roja de transición al estilo de Sweep de Liquid Glass UI y se quitó por ahora.)
  - Pendiente de decidir por humanos: `HUMAN.md` pide doble confirmación (por ejemplo, escribir "Eliminar [nombre_usuario]"); mantener pulsado es una sola.

---

## 12. Editor (`/editor`, `/editor/:documentId`) - parte más importante

### 12.1 Layout

```
+---------------------------------------------------------------+
| TopBar: [toggle sidebar] [tab][tab][tab]...   [estado][avatar] |
+--------------+------------------------------------------------+
| Sidebar      |                                                |
| (árbol de    |            DocumentEditor (TipTap)             |
|  carpetas y  |                                                |
|  archivos)   |                                                |
+--------------+------------------------------------------------+
```

- Ocupa toda la ventana (`h-dvh`), sin scroll de página; solo hace scroll el área del editor y la barra lateral.
- Escritorio-first. En pantallas < 768 px la barra lateral se abre como panel superpuesto (drawer) con fondo semitransparente y se cierra al elegir un archivo.
- **Aspecto (misma familia que la landing)**: en escritorio el fondo de la ventana es `bg-surface` y el documento es una hoja blanca redondeada (`rounded-lg`) con sombra suave, separada 8 px de los bordes; la barra superior y la lateral quedan sobre el gris, sin bordes. En móvil todo es blanco y sin hoja.
- Las superficies compartidas viven en `components/ui/surface.js`: `FLOATING` (menús, avisos, barras del móvil: blanco translúcido con desenfoque y sombra en capas, como la navbar), `RAISED` (pestaña activa, documento activo del árbol), `SHEET` (la hoja) y `SLIDE` (muelle del fondo deslizante de los menús).

### 12.2 Parte superior (`TopBar` + `Tabs`)

- Alto de 48 px sobre el fondo gris, sin borde. A la izquierda, un bloque del mismo ancho que la barra lateral con el botón de mostrar/ocultar y el logo "noter" (enlace a `/`, 23 px, con la misma ola de letras al pasar el ratón: `components/ui/WaveText.jsx`).
- **Botón de mostrar/ocultar barra lateral** a la izquierda. Atajo: `Ctrl+\` (`Cmd+\` en macOS). El estado se guarda en `localStorage`.
- **Pestañas** de documentos abiertos:
  - Cada pestaña muestra el título del documento y un botón `x` para cerrarla. El clic con el botón central del ratón también la cierra.
  - Las pestañas se apoyan en el borde de arriba de la hoja, como en un navegador. La activa es blanca, con las esquinas de arriba redondeadas y dos curvas hacia fuera abajo, y se funde con la hoja. Las inactivas quedan sobre el gris con texto `text-ink/60` y un fondo suave al pasar el ratón. La `x` de las inactivas solo aparece al pasar el ratón o con el foco.
  - Si hay más pestañas de las que caben, la fila hace scroll horizontal.
  - Las pestañas se pueden reordenar arrastrándolas.
  - Clic derecho sobre una pestaña abre su menú contextual: "Renombrar", "Cerrar", "Cerrar las demás", "Cerrar las de la derecha".
  - "Renombrar" convierte el título de la pestaña en un input en línea. Enter o perder el foco guarda (cambia el título del documento en el backend); Escape cancela. Título de 1 a 100 caracteres; si queda vacío se mantiene el anterior.
  - Al cerrar la pestaña activa se activa la de su derecha o, si no hay, la de su izquierda. Si no queda ninguna, se navega a `/editor` y se muestra un estado vacío: "Ningún documento abierto." / "Elige uno o empieza otro." (en dos tonos), el botón "Nuevo documento" y dos atajos dibujados como teclas (`Keycap`): `Ctrl+\` para la barra lateral y `/` para los comandos.
  - Las pestañas abiertas y la activa se guardan en `localStorage` y se restauran al volver. Las que apunten a documentos que ya no existen se descartan.
  - La URL siempre refleja la pestaña activa (`/editor/:documentId`).
- **Indicador de guardado** a la derecha: "Guardando..." con `Loader`, "Guardado" con un check o "Error al guardar" (en rojo, con botón "Reintentar").
- **Personas del documento**: el mismo grupo de avatares de la landing (`AvatarStack`, 28 px) con las demás personas (tú no sales, ya estás en el avatar de la cuenta). Se abren un poco al pasar el ratón y, al pulsarlos, se convierten en una tarjeta con el nombre y "En el documento", "Puede gestionar" o "Puede editar". Los conectados llevan un punto verde; el resto, la inicial atenuada (o la foto en gris si la API manda `avatarUrl`). El botón "Compartir" es el principal (color de acento) y lleva delante un candado (`LockIcon`) si solo tienes acceso tú, o dos personas (`UsersIcon`) si alguien más tiene acceso.
- Guardado, personas, Compartir y avatar forman un bloque a la derecha con 16 px entre cada uno, centrados en vertical con el botón (32 px de alto), y 20 px de margen hasta el borde derecho de la ventana.
- **Avatar** (`components/ui/UserAvatar.jsx`, mismo estilo que el grupo de personas: círculo blanco con un hilo de contorno, la foto `avatarUrl` o las iniciales, y punto verde cuando hay un documento abierto). Se usa también abajo en la barra lateral; al pulsarlo abre un menú flotante con el nombre y el @usuario, y debajo "Ajustes" (`/settings`) y "Cerrar sesión".

### 12.3 Parte lateral izquierda (`Sidebar` + `FileTree`)

- Ancho de 260 px, sin borde, sobre el fondo gris (blanca en móvil). Se oculta y muestra con animación de ancho (300 ms). Cabecera "Archivos" en `text-muted`.
- Cabecera con los botones "Nuevo documento" y "Nueva carpeta" (iconos con tooltip). Se crean en la raíz o, si hay una carpeta seleccionada, dentro de ella.
- Árbol de carpetas y documentos:
  - Carpetas con flecha para expandir/contraer. El estado expandido se guarda en `localStorage`.
  - Orden: primero carpetas y después documentos, cada grupo por el campo `position` del backend.
  - Sangría de 12 px por nivel. Sin límite de anidamiento.
  - Clic en un documento: lo abre en una pestaña nueva o activa la pestaña si ya estaba abierta.
  - El documento activo se resalta en el árbol con una fila blanca levantada (`RAISED`); la carpeta seleccionada, con un gris suave.
  - Al crear un elemento, aparece directamente en modo renombrar con el nombre por defecto seleccionado ("Sin título" o "Nueva carpeta").
  - Arrastrar y soltar documentos y carpetas para moverlos entre carpetas o a la raíz. No se puede soltar una carpeta dentro de sí misma ni de sus descendientes.
  - Clic derecho sobre un elemento abre su menú contextual:
    - Documento: "Abrir", "Renombrar", "Eliminar".
    - Carpeta: "Nuevo documento", "Nueva carpeta", "Renombrar", "Eliminar".
    - Zona vacía del árbol: "Nuevo documento", "Nueva carpeta".
  - "Eliminar" pide confirmación en un modal. Para carpetas indica: "Se eliminará la carpeta y todo su contenido." Al eliminar, se cierran las pestañas de los documentos afectados.
- Mientras carga el árbol: 6 filas de `Skeleton` de anchos variados.
- Estado vacío: "Aún no hay nada." / "Tu primera nota empieza aquí." (en dos tonos) y el botón "Crear el primero".

### 12.4 Centro principal (`DocumentEditor`)

- Área centrada con un ancho máximo de lectura de `max-w-[44rem]` y padding generoso. Texto en `font-sans`, tamaño base 17 px, interlineado 1.7. Barra de scroll fina (`.editor-scroll`).
- Encima del contenido, el título del documento en grande (`DocumentTitle`, `font-display`), en escritorio y en móvil.
- Menús (contextual, comandos `/`, cuenta), avisos y barras del móvil usan la superficie `FLOATING`. En los menús, el fondo del elemento señalado se desliza de uno a otro (`MenuHighlight`, sin animación con movimiento reducido). Los menús que se pintan fuera del editor (portal) llevan `data-lenis-prevent`: Lenis está parado en el editor y, sin esa marca, bloquea la rueda y no dejan hacer scroll. Los modales son tarjetas `rounded-[24px]` con el fondo oscurecido y algo desenfocado. En "Compartir", el campo es una píldora gris con el botón "Añadir" dentro y cada miembro lleva un círculo con su inicial.
- Mientras carga el documento: skeleton de un título y 5 líneas de párrafo.
- **Formatos soportados** (nada de imágenes en este alcance):
  - Párrafo
  - Encabezados H1, H2 y H3 (`font-display`)
  - Negrita, cursiva, subrayado, tachado
  - Código en línea (`font-mono`, fondo `bg-line`, `rounded-sm`)
  - Bloque de código (`font-mono`, fondo `#f7f7f7`, `rounded-md`, con resaltado de sintaxis y selector de lenguaje)
  - Lista con viñetas, lista numerada y lista de tareas (checkbox)
  - Cita (blockquote)
  - Separador horizontal
  - Enlace (se abre en una pestaña nueva del navegador con Ctrl/Cmd + clic)
- **Extensiones de TipTap**: `StarterKit` (con su `codeBlock` desactivado), `Underline`, `Link`, `TaskList`, `TaskItem`, `Placeholder`, `CodeBlockLowlight` + `lowlight`, y una extensión propia para el menú de comandos `/`. La extensión de imágenes **no** se instala.
- **Atajos Markdown** (los de TipTap por defecto): `#`, `##`, `###` + espacio para títulos; `-` o `*` + espacio para viñetas; `1.` + espacio para lista numerada; `[ ]` + espacio para tarea; `>` + espacio para cita; ` ``` ` para bloque de código; `---` para separador.
- **Atajos de teclado**: `Ctrl/Cmd+B` negrita, `Ctrl/Cmd+I` cursiva, `Ctrl/Cmd+U` subrayado, `Ctrl/Cmd+E` código en línea, `Ctrl/Cmd+K` enlace, `Ctrl/Cmd+S` guardar ahora (y se bloquea el diálogo de guardar del navegador), `Ctrl/Cmd+Z` y `Ctrl/Cmd+Shift+Z` deshacer/rehacer.
- **Menú de comandos `/`** (`SlashCommandMenu`): al escribir `/` al principio de una línea vacía o tras un espacio, se abre un menú flotante con los comandos, que se filtran mientras se escribe. Se navega con flechas, Enter aplica y Escape cierra. Comandos: Texto, Título 1, Título 2, Título 3, Lista, Lista numerada, Tareas, Cita, Código, Separador.
- **Placeholder** en un documento vacío: "Escribe algo, o pulsa / para ver los comandos".
- **Autoguardado**:
  - El contenido se guarda como JSON de TipTap (`editor.getJSON()`).
  - Se llama a `updateDocument(id, { content })` 1000 ms después del último cambio (debounce). `Ctrl/Cmd+S` guarda al instante.
  - El indicador de la TopBar refleja el estado (punto 12.2). Una pestaña con cambios pendientes muestra un punto en lugar de la `x` hasta que se guarda (al pasar el ratón vuelve a verse la `x`).
  - Al cerrar una pestaña con cambios pendientes, primero se guarda y después se cierra.
  - Si el usuario intenta cerrar la ventana con cambios sin guardar, se muestra el aviso nativo de `beforeunload`.
  - Si el guardado falla, se reintenta automáticamente 3 veces (a los 2, 4 y 8 segundos) y después queda en "Error al guardar" con el botón "Reintentar".
- Cada pestaña mantiene su propio estado de deshacer/rehacer y su posición de scroll mientras está abierta.

### 12.5 Estado del editor (`features/editor/store.js`, Zustand)

```
{
  tree: { folders: [], documents: [] },
  treeStatus: "idle" | "loading" | "ready" | "error",
  expandedFolderIds: string[],        // persistido
  selectedItem: { type, id } | null,
  sidebarOpen: boolean,               // persistido
  openTabs: string[],                 // ids de documento, persistido
  activeTabId: string | null,         // persistido
  saveStatus: { [documentId]: "saved" | "dirty" | "saving" | "error" }
}
```

Las acciones del store llaman a los servicios del punto 7.2. Para crear, renombrar, mover y eliminar se aplica actualización optimista: se cambia la interfaz al instante y, si el backend falla, se revierte y se muestra un toast de error.

---

## 13. Menú contextual personalizado

- Componente global `ContextMenuProvider` + hook `useContextMenu()` que abre un menú en la posición del cursor con una lista de items `{ label, icon?, shortcut?, onSelect, disabled?, danger?, separator? }`.
- **Dónde se anula el menú nativo**: solo dentro de `/editor` (área del documento, pestañas y barra lateral), igual que en Google Docs. En la landing, docs y settings se mantiene el menú nativo del navegador. Dentro de inputs de texto que no sean el editor (por ejemplo, el input de renombrar) también se mantiene el nativo.
- Menú dentro del área del documento:
  - Cortar (`Ctrl/Cmd+X`), Copiar (`Ctrl/Cmd+C`), Pegar (`Ctrl/Cmd+V`)
  - Separador
  - Estilo: Negrita, Cursiva, Subrayado, Tachado, Código en línea
  - Separador
  - Convertir en: Texto, Título 1, Título 2, Título 3
  - Separador
  - Insertar: Lista, Lista numerada, Tareas, Cita, Bloque de código, Separador, Enlace
- Cortar y Copiar usan `navigator.clipboard.writeText` con el texto seleccionado (y eliminan la selección al cortar). Pegar usa `navigator.clipboard.readText`; si el navegador deniega el permiso, se muestra el toast "Tu navegador no permite pegar desde aquí. Usa Ctrl+V."
- Los items de estilo que ya están activos en la selección muestran un check.
- Visual: `rounded-lg`, fondo blanco, borde `border-line`, sombra suave, items de 32 px de alto con `rounded-sm` al pasar el ratón, atajo alineado a la derecha en `font-mono` y `text-muted`.
- Comportamiento: se cierra con Escape, con clic fuera, al hacer scroll fuera de él o al elegir una opción. Si no cabe en pantalla, se reposiciona hacia arriba o hacia la izquierda; si es más alto que la ventana, ocupa su alto (8 px de margen) y hace scroll por dentro. Se puede navegar con las flechas del teclado. Aparece con fade + escala de 0.96 a 1 en 150 ms.

---

## 14. Requisitos transversales

- **Responsive**: la landing, los docs y los settings son mobile-first y funcionan desde 360 px de ancho. El editor está pensado para escritorio y es usable en móvil (barra lateral como drawer).
- **Accesibilidad**: foco visible en todos los elementos interactivos (anillo de 2 px `ring-ink` con `ring-offset-2`), botones de solo icono con `aria-label`, modales con trampa de foco y cierre con Escape, contraste AA (el texto `#828182` solo se usa a partir de 14 px), `lang="es"` en `index.html`.
- **Rendimiento**: código dividido por ruta; TipTap y lowlight solo se cargan en `/editor`; imágenes `.webp` con `loading="lazy"` salvo las del hero; las fuentes del hero se precargan con `<link rel="preload">`.
- **SEO (landing)**: `<title>` "noter - editor de notas open source", meta description, etiquetas Open Graph con una imagen `public/images/og.webp` (1200x630) y favicon.
- **Toasts**: componente propio `Toast` abajo a la derecha, se cierra solo a los 4 s y admite las variantes `default`, `success` y `error`.
- **Variables de entorno** (con un `.env.example` documentado): `VITE_API_URL`, `VITE_USE_MOCKS`, `VITE_APP_ENABLED`.

---

## 15. Fases de desarrollo y criterios de "terminado"

### Fase 0 - Base del proyecto

- Borrar la plantilla de Vite (punto 3).
- Crear la estructura de carpetas, el alias `@/`, `jsconfig.json` y el proxy de `/api`.
- `index.css` con Tailwind, `@font-face` y todos los tokens del punto 4.
- Router con todas las rutas del punto 6 (con páginas vacías provisionales) y la página 404.
- Primitivas UI: `Button` (variantes `primary`, `secondary`, `ghost`, `danger`; tamaños `sm`, `md`), `Input`, `Card`, `Skeleton`, `Toast`, `Modal`.
- Cliente API, `services/index.js` y estructura de mocks.
- **Terminado cuando**: `npm run dev` muestra una página en blanco con las fuentes y los tokens aplicados, todas las rutas responden, y lint y build pasan.

### Fase 1 - Landing con lista de espera + docs mínimos

- Navbar, Hero con shader, formulario de lista de espera con todos sus estados, contador, Features, Commander, Pricing y Footer.
- Docs: layout + páginas `introduccion` y `comandos-basicos`.
- **Terminado cuando**: el flujo completo de lista de espera funciona con mocks (éxito, duplicado, error, email inválido), la landing se ve bien en 360 px, 768 px y 1440 px, las animaciones respetan `prefers-reduced-motion`, y el botón del Commander lleva a `/docs`.

### Fase 2 - Autenticación y Settings

- `AuthProvider`, `ProtectedRoute`, la bandera `VITE_APP_ENABLED`, login, registro y settings completos (punto 11).
- **Terminado cuando**: se puede registrar, iniciar y cerrar sesión, editar el perfil y eliminar la cuenta con doble confirmación usando los mocks; y las rutas protegidas redirigen correctamente.

### Fase 3 - Editor

- Layout, TopBar, pestañas, barra lateral con árbol, TipTap con todos los formatos, menú `/`, autoguardado, menú contextual y store.
- Docs: `uso-basico`, `comandos-extendidos` y `menu-contextual`.
- **Terminado cuando**: se pueden crear, renombrar, mover y eliminar carpetas y documentos; abrir varios en pestañas; escribir con todos los formatos; los cambios se guardan solos y persisten al recargar (con mocks); y las 4 instrucciones del Commander funcionan tal como se describen.

### Fase 4 - Conexión con el backend real

- Cuando el backend esté disponible: `VITE_USE_MOCKS=false`, probar todos los flujos contra la API real y corregir diferencias con el contrato.
- **Terminado cuando**: todos los criterios de las fases 1 a 3 se cumplen sin mocks.

### Fase 5 - Landing FASE 2 (demo)

- Se activa cuando los humanos lo decidan: vídeo de demo en el hero, CTAs hacia `/registro` y `/editor`, y `VITE_APP_ENABLED=true` en producción.

### Fase futura (fuera de este alcance, solo como referencia)

- Colaboración en tiempo real (invitar y compartir documentos), integración MCP para agentes de IA y página de docs `mcp`. Se especificarán en una versión futura de este documento.

---

## 16. Pendientes de decidir por humanos

Decisiones ya cerradas (4 de diciembre de 2026): acento `#2A438D`, tercera feature "sistema de carpetas y archivos", Commander antes que Pricing, fuentes `.woff2` de `public/fonts/`, ilustraciones SVG propias (sin librería de stickmans), glisse fuera de alcance, repositorio `https://github.com/stuffsergio/noter`, sin vídeo de demo todavía.

Siguen abiertos:

1. **Estilo de skeleton**: grises con pulse (en uso) o ASCII.
2. **Textos definitivos** de la landing. Los actuales son provisionales y viven en `src/content/landing.js`.
3. **Vídeo de demo** del hero (fase 5): lo graban los humanos.
4. **Imagen Open Graph** `public/images/og.webp` (1200×630). Mientras no exista, la meta usa `public/images/flores.webp`.
