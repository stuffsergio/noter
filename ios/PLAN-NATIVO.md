# Plan de la app nativa de iOS de noter

Este documento es el plan de desarrollo. No describe una implementación ya hecha. Hasta que se apruebe y se empiece una tanda, no se programa nada.

La app de iOS tiene que ser **nativa**: SwiftUI, navegación de iOS, teclado, gestos y hojas del sistema. El frontend web no se incrusta en un `WKWebView`. La web y el escritorio siguen siendo la referencia de producto, textos y contrato de API; la interfaz se rehace para iPhone.

---

## 1. Por qué no vale el WebView

La versión instalada ahora carga `http://192.168.1.109:5173` dentro de un visor web. Eso reproduce la web, pero no es una app de iOS:

- Depende de que el ordenador tenga Vite, la API y la Wi‑Fi local en marcha.
- El scroll, el teclado, el menú de selección, las hojas y la navegación se sienten de navegador.
- No hay integración con el portapapeles, el modo de desarrollador ni el ciclo de vida de iOS más allá de abrir una URL.
- Un corte de red deja la app en blanco.

El objetivo es una app que se abra sola, hable con la misma API y se sienta de iOS, con el mismo producto: notas, carpetas, editor, guardado, compartir y cuenta.

---

## 2. Qué hay hoy

| Pieza | Estado |
| --- | --- |
| `ios/` | Proyecto SwiftPM + `xtool`. Compila e instala en el iPhone. |
| UI actual | `WKWebView` apuntando al frontend de desarrollo. |
| `crates/noter-core` | Librería Rust con reglas de título y recuento de palabras. Bindings C para Swift. |
| Web | React + Vite. Landing, docs, login, registro, settings, editor, invitaciones. |
| Escritorio | Tauri. Carga el mismo frontend. |
| API | Fastify en `/api`. Sesión por cookie `noter_session`. |
| Colaboración | Hocuspocus + Yjs en `/collaboration` (puerto `1234`). |
| Contenido | JSON de TipTap (`{ "type": "doc", ... }`). El backend no lo interpreta. |

La app nativa consume ese contrato. No inventa otro modelo de documentos.

---

## 3. Principios

1. **Nativo de iOS.** SwiftUI, `NavigationStack`, hojas, menús contextuales del sistema, Dynamic Type, VoiceOver, teclado y área segura.
2. **Mismo producto, no la misma pantalla.** Carpetas, pestañas o su equivalente móvil, autoguardado, roles y textos en español. No se copia el layout de escritorio (barra de 260 px, pestañas de navegador, hover).
3. **La API manda.** Rutas, cuerpos, errores y cookies son los de `backend/leer_antes_de_empezar/SPECS.md` y el código actual de `backend/src/routes/`.
4. **El JSON de TipTap es el formato de intercambio.** Un documento abierto en iOS tiene que seguir abriéndose en la web, y al revés.
5. **Web y escritorio no cambian** salvo un acuerdo explícito de backend (origen de la app nativa, ver §6).
6. **Una tanda no empieza si la anterior no está terminada** según su criterio.
7. **Build solo con SwiftPM y `xtool`.** Nada de `xcodebuild`, CocoaPods ni `.xcodeproj`.
8. **Español** en toda la interfaz, con los mismos mensajes de error que ya usa la web cuando el backend los define.

---

## 4. Qué entra y qué no

### Entra (app completa)

- Arranque, sesión y cierre de sesión.
- Landing mínima de producto: entrar, crear cuenta, docs. La landing de marketing de la web (hero con scroll, shaders, demo) no se replica píxel a píxel; en iOS la puerta es entrar o crear cuenta, con enlace a docs y a la lista de espera si la app aún no está abierta al público.
- Login, registro, ajustes, zona de peligro.
- Biblioteca: árbol de carpetas y documentos, búsqueda, crear, renombrar, mover, eliminar.
- Editor de documentos propios y compartidos.
- Autoguardado, estados de guardado y reintentos.
- Compartir: miembros, roles `owner` / `editor` / `viewer`, enlace de invitación, aceptar invitación.
- Colaboración en vivo: texto, cursores y presencia.
- Docs de uso.
- Privacidad y términos, si la web los muestra en el alta.
- Accesibilidad, errores de red, estados vacíos y de carga.

### No entra en este plan

- App de Android.
- Modo oscuro (la web es solo clara).
- Imágenes dentro del documento (la web tampoco las tiene).
- Cambio de email y recuperación de contraseña (fuera de alcance del backend).
- Servidor MCP.
- Reescribir el frontend web o Tauri.
- Publicar en App Store (el plan llega a una app instalable con `xtool` y usable en el iPhone).

---

## 5. Experiencia nativa (cómo se usa en el iPhone)

La web de escritorio tiene tres columnas. En el iPhone la app se organiza así:

```
Sin sesión
  Bienvenida → Entrar / Crear cuenta / Docs / Lista de espera

Con sesión
  Tab o pila principal
    Notas        → árbol, búsqueda, compartidos
    (al abrir)   → editor a pantalla completa
    Ajustes      → perfil, cuenta, cerrar sesión
```

Reglas de interfaz:

- La biblioteca es una lista nativa con carpetas desplegables, no un árbol de escritorio encogido.
- Abrir una nota empuja el editor. Atrás vuelve a la biblioteca. No hace falta clonar las pestañas del navegador; si más adelante se quieren varias notas recientes, será una tanda propia, no un requisito del primer editor.
- El formato se hace con una barra encima del teclado (equivalente a `MobileEditorBars`), el menú `/` y el menú de selección del sistema adaptado.
- Tirar para actualizar en la biblioteca.
- Hojas (`sheet`) para compartir, mover y confirmar borrados.
- Mantener pulsado en una fila abre el menú de acciones (abrir, renombrar, mover, eliminar).

Referencia visual, no de layout:

- Fondo `#ffffff`, tinta `#050505`, muted `#828182`, línea `#e5e5e5`, acento `#2a438d`, peligro `#d93025`, éxito `#1e8e3e`, superficie `#f3f4f6`.
- Radios 8 / 12 / 20 / 32. Botones en píldora.
- Tipografía: las mismas familias si se pueden empaquetar en el bundle (`Helvetica World`, `Helvetica Neue LT Pro`, `TT Hoves Pro Mono`). Si una fuente no se puede usar en iOS, se documenta el sustituto (SF Pro / New York) sin cambiar colores ni jerarquía.
- Solo modo claro.

---

## 6. Decisiones que hay que cerrar antes de programar la tanda 2

Estas no se resuelven solo en Swift. Hay que dejarlas escritas y aceptadas.

### 6.1 Origen y cookies

La API exige cookie `noter_session` y, en `POST` / `PATCH` / `DELETE`, cabecera `Origin` igual a `FRONTEND_URL` (en desarrollo también acepta hosts privados con el mismo puerto). Una app nativa no tiene origen de página.

Opciones, de más limpia a más frágil:

1. **Recomendada.** El backend acepta un origen de cliente nativo configurado (por ejemplo `noter://ios` o un `FRONTEND_URL` adicional) y CORS/CSRF lo reconocen. Cambio pequeño y explícito en backend, con tests. Web y escritorio no cambian de comportamiento.
2. La app envía `Origin` igual al `FRONTEND_URL` del entorno. Funciona, pero ata iOS a un origen web y es fácil de romper en producción.
3. Relajar CSRF para peticiones sin `Origin`. No se hace: debilita la web.

Hasta que 6.1 esté decidida, la tanda 2 no puede dar login real por bueno.

### 6.2 URL de la API

La app necesita una URL base configurable:

- Desarrollo en el iPhone: IP de la Wi‑Fi del PC, por ejemplo `http://192.168.1.109:3000`, y colaboración en `ws://192.168.1.109:1234`.
- El iPhone no puede usar `localhost` del ordenador.
- Producción: la URL pública de la API, cuando exista.

La URL vive en configuración de la app, no hardcodeada en cada pantalla.

### 6.3 Colaboración

La web usa Yjs + Hocuspocus. En iOS hay tres caminos:

1. Cliente Yjs compatible (puerto Swift o `yrs` en Rust vía UniFFI) hablando el mismo protocolo.
2. Mientras no exista ese cliente, el editor guarda por `PATCH` y recarga; no hay cursores en vivo.
3. No se abre un segundo protocolo de colaboración.

El plan asume el camino 2 hasta la tanda de colaboración, y el camino 1 para dar la tanda por cerrada. El camino 3 queda descartado.

### 6.4 Editor

No se porta TipTap. Se construye un editor nativo (TextKit 2 / `UITextView` envuelto en SwiftUI, o un editor por bloques) que:

- Lee y escribe el JSON de TipTap que ya guarda la API.
- Soporta los mismos nodos: párrafo, H1–H3, negrita, cursiva, subrayado, tachado, código en línea, bloque de código, listas, tareas, cita, separador, enlace.
- Conserva nodos que aún no sepa pintar, sin borrarlos al guardar.

Si un documento trae un nodo desconocido, se muestra como bloque de solo lectura y se reescribe intacto.

---

## 7. Arquitectura prevista

Sin implementar todavía. Sirve para que las tandas no se pisen.

```
ios/
  Sources/Noter/
    App/                 arranque, sesión, rutas
    Design/              colores, tipo, botones, campos, toasts
    API/                 cliente HTTP, cookies, errores
    Models/              User, Folder, Document, Member, Invite
    Features/
      Welcome/
      Auth/
      Library/
      Editor/
      Share/
      Settings/
      Docs/
    Collab/              Yjs / Hocuspocus, cuando toque
  Sources/CNoterCore/    bindings actuales de Rust
crates/noter-core/       reglas de título; se amplía solo si hace falta
```

Capas:

- **Vistas** SwiftUI, sin `URLSession` dentro.
- **Modelos de pantalla** (`Observable`) que llaman a servicios.
- **Servicios** con la misma forma que `frontend/src/services/api/`.
- **Cliente** único: JSON, cookie, `Origin`, errores `{ error: { code, message, fields } }`.
- **Rust** solo para reglas compartidas (título, y más adelante quizá Yjs). No se mete la UI en Rust.

Persistencia local:

- Cookie de sesión en el almacén de cookies del sistema, no en `UserDefaults`.
- Preferencias de biblioteca (carpetas abiertas) en `UserDefaults`.
- Borrador no guardado en disco si la app pasa a segundo plano, para no perder texto.

---

## 8. Niveles y tandas

Cada tanda indica objetivo, trabajo, criterio de terminado y lo que no se toca.

Los niveles agrupan tandas. Un nivel está cerrado cuando todas sus tandas lo están.

---

### Nivel 0 — Cimientos

Objetivo: dejar de ser un WebView y tener un cascarón nativo instalable.

#### Tanda 0.1 — Retirar el visor web

- Quitar `WKWebView`, la URL del frontend y la pantalla de reintento de carga.
- Dejar una raíz SwiftUI mínima: nombre `noter` y un texto de estado.
- Conservar el enlace con `noter-core` (título por defecto) solo como comprobación interna, no como pantalla de producto.
- Seguir compilando con `ios/build-rust.sh` y `xtool`.

**Terminado cuando:** la app instalada en el iPhone abre una pantalla nativa, sin cargar ninguna URL.

#### Tanda 0.2 — Sistema de diseño

- Tokens de color, tipo, radios y espaciado.
- Componentes: botón primario/secundario/peligro, campo, toast, hoja de confirmación, skeleton, estado vacío, estado de error.
- Empaquetar fuentes si se usan las de la web.
- Icono de app a partir del de escritorio, si el PNG sirve para `xtool`.

**Terminado cuando:** una pantalla de muestra enseña botones, campos y toast con los tokens; Dynamic Type no rompe el layout.

#### Tanda 0.3 — Navegación y configuración

- Flujo sin sesión / con sesión (aunque la sesión aún sea falsa).
- Pantalla de configuración de desarrollo: URL de API, visible solo en debug.
- `GET /api/health` contra la URL configurada, con mensaje claro si el PC no responde.

**Terminado cuando:** en el iPhone, con la API en marcha en la Wi‑Fi, la app muestra “API disponible”; si la API está parada, muestra el error y se puede reintentar.

---

### Nivel 1 — Cuenta

Objetivo: la misma cuenta de la web entra y sale desde iOS.

#### Tanda 1.1 — Cliente HTTP y sesión

- Cliente con cookie, JSON y cabecera `Origin` según la decisión 6.1.
- Mapa de errores: red, `401`, `403`, `429`, validación.
- `GET /api/auth/me` al arrancar: cargando / autenticado / anónimo.

**Terminado cuando:** con una cookie válida la app reconoce al usuario; sin cookie, queda anónima. Un `Origin` incorrecto se ve como error, no como éxito silencioso.

#### Tanda 1.2 — Entrar y crear cuenta

- Login: email y contraseña. `INVALID_CREDENTIALS` → “Email o contraseña incorrectos.”
- Registro: nombre, usuario, email, contraseña, con las mismas reglas que la API.
- Tras el éxito, pasar a la biblioteca (aunque la biblioteca aún sea un hueco).
- Enlaces a privacidad y términos si el alta web los muestra.

**Terminado cuando:** `demo@noter.dev` / `demo1234` entra en el iPhone; un alta nueva crea la cuenta; un email o usuario repetido muestra el error del backend.

#### Tanda 1.3 — Ajustes y zona de peligro

- Ver y editar nombre y usuario. Comprobar disponibilidad a los 400 ms.
- Email en solo lectura.
- Cerrar sesión.
- Eliminar cuenta con la confirmación que pida el producto en ese momento (hoy la web usa mantener pulsado y envía `Eliminar {username}`). Si los humanos cambian a doble confirmación escrita, iOS sigue esa decisión.

**Terminado cuando:** un cambio de nombre se ve al volver a entrar; cerrar sesión vuelve a la bienvenida; eliminar la cuenta de prueba la borra y la API responde como en la web.

---

### Nivel 2 — Biblioteca

Objetivo: ver y organizar las mismas notas que en la web.

#### Tanda 2.1 — Árbol

- `GET /api/tree`.
- Carpetas anidadas, documentos propios y grupo “Compartidos contigo”.
- Orden: carpetas y luego documentos, por `position`.
- Estados: carga, vacío (“Aún no hay nada.”), error y reintento.
- Tirar para actualizar.

**Terminado cuando:** la cuenta demo muestra las mismas carpetas y notas que el editor web.

#### Tanda 2.2 — Crear, renombrar, mover, eliminar

- Nuevo documento (`Sin título`) y nueva carpeta, en la raíz o dentro de la carpeta abierta.
- Renombrar con las reglas de título de `noter-core` (recorte, 1–100, vacío → `Sin título` solo donde la API lo permite; un título vacío al renombrar no pisa el anterior, como en la web).
- Mover a otra carpeta o a la raíz. Una carpeta no entra en sí misma ni en una descendiente.
- Eliminar con confirmación. En carpeta: “Se eliminará la carpeta y todo su contenido.”
- Actualización optimista y reversión si la API falla, como la web.

**Terminado cuando:** crear, renombrar, mover y borrar en el iPhone se ve igual al recargar la web, y al revés.

#### Tanda 2.3 — Búsqueda

- `GET /api/search?q=` (mínimo 2 caracteres, máximo 20 resultados).
- Lista con título y extracto. Pulsar abre el documento.

**Terminado cuando:** buscar un texto que existe en una nota de la demo la encuentra y la abre.

---

### Nivel 3 — Editor

Objetivo: leer y escribir el mismo documento que TipTap, con guardado real.

#### Tanda 3.1 — Modelo de documento

- Tipos Swift del JSON de TipTap.
- Ida y vuelta: JSON → modelo → JSON, sin perder nodos conocidos ni desconocidos.
- Título del documento editable, con las reglas de la API.
- `GET /api/documents/:id`. 404 → “No se ha encontrado el documento.”

**Terminado cuando:** las tres notas del seed se abren en iOS con el mismo texto que en la web; un JSON de ida y vuelta es equivalente.

#### Tanda 3.2 — Lectura con formato

- Pintar párrafo, títulos, listas, tareas, cita, código, separador y marcas.
- Documento vacío: “Escribe algo, o pulsa / para ver los comandos” (el `/` llega en la tanda siguiente).
- Rol `viewer`: solo lectura, sin barra de formato.

**Terminado cuando:** una nota con títulos, tareas y un bloque de código se lee igual de contenido que en la web.

#### Tanda 3.3 — Edición y barra de formato

- Escribir y borrar.
- Barra sobre el teclado: negrita, cursiva, subrayado, tachado, código, listas, tarea, cita, título, enlace.
- Atajos Markdown al escribir: `#`, `##`, `###`, `-`, `1.`, `[ ]`, `>`, ` ``` `, `---`.
- Menú `/` con los mismos comandos que la web.
- Menú de selección: cortar, copiar, pegar, estilos.
- Deshacer / rehacer.
- Teclado externo: los mismos atajos que en Mac cuando existan (`Cmd+B`, etc.).

**Terminado cuando:** se puede crear una nota en el iPhone con título, tarea y negrita, y la web la muestra con esos formatos.

#### Tanda 3.4 — Autoguardado

- Debounce de 1000 ms, igual que la web.
- `PATCH /api/documents/:id` con `{ content }` y, si cambió, `{ title }`.
- Estados: Guardando…, Guardado, Error al guardar.
- Reintentos a los 2, 4 y 8 segundos, luego botón Reintentar.
- Al salir del editor o pasar a segundo plano, guardar lo pendiente.
- `viewer` no llama a `PATCH`.
- Un `editor` puede guardar título y contenido; no mueve el documento.

**Terminado cuando:** escribir en el iPhone y abrir la misma nota en la web, tras el guardado, muestra el texto nuevo. Cortar la red muestra error y, al volver, Reintentar guarda.

---

### Nivel 4 — Compartir

Objetivo: el mismo acceso compartido que la web.

#### Tanda 4.1 — Miembros

- Listar miembros. Dueño primero.
- Añadir por usuario o email. Errores: cuenta inexistente, uno mismo, ya es miembro, no eres el dueño.
- Quitar acceso (solo dueño).
- Cambiar rol si la API ya lo permite (`editor` / `viewer`).

**Terminado cuando:** compartir una nota de la demo con otra cuenta la hace aparecer en “Compartidos contigo” de esa cuenta, en iOS y en la web.

#### Tanda 4.2 — Enlace de invitación

- Crear, leer, cambiar rol y revocar el enlace del documento.
- Copiar el enlace al portapapeles.
- Abrir `/i/:token` desde un enlace universal o pegando el token: ver invitación, aceptar, entrar al documento.
- Si no hay sesión, pedir login y volver a la invitación.

**Terminado cuando:** un enlace creado en la web se acepta en iOS y el documento se abre con el rol correcto.

#### Tanda 4.3 — Permisos en la interfaz

- `viewer`: sin edición, sin compartir, sin borrar.
- `editor`: edita título y contenido; no mueve, no borra, no invita.
- `owner`: todo lo anterior, más miembros y enlace.

**Terminado cuando:** las tres roles ven solo las acciones que la API les permite; una acción prohibida muestra el mensaje del backend.

---

### Nivel 5 — Colaboración en vivo

Objetivo: dos personas escriben a la vez, como en la web.

#### Tanda 5.1 — Transporte

- Conectar a Hocuspocus con la cookie de sesión.
- URL de desarrollo: `ws://<ip-del-pc>:1234` (en la web el proxy es `/collaboration`).
- Estados: conectando, en vivo, reintento.

**Terminado cuando:** abrir una nota compartida en iOS deja la sesión de colaboración conectada; al cortar la red, la app lo indica y reconecta.

#### Tanda 5.2 — Documento Yjs

- El contenido en vivo es el Y.Doc, no solo el JSON del `GET`.
- Lo que escribe la web aparece en iOS sin recargar, y al revés.
- El JSON persistido sigue siendo compatible con `GET /api/documents/:id`.

**Terminado cuando:** un párrafo escrito en la web aparece en el iPhone sin salir de la nota, y un párrafo escrito en el iPhone aparece en la web.

#### Tanda 5.3 — Presencia

- Nombre y color de las otras personas.
- Cursor o selección remota, en la medida en que el editor nativo pueda pintarla.
- Lista de quién está en el documento.

**Terminado cuando:** al entrar otra cuenta, iOS muestra su nombre; al salir, desaparece.

---

### Nivel 6 — Producto alrededor del editor

Objetivo: el resto de la app, ya con el núcleo usable.

#### Tanda 6.1 — Bienvenida, lista de espera y docs

- Pantalla inicial si no hay sesión: entrar, crear cuenta, docs.
- Lista de espera: email, estados de la web (`ALREADY_REGISTERED`, `RATE_LIMITED`, email inválido) y contador.
- Docs: las mismas páginas Markdown (`introduccion`, `comandos-basicos`, `uso-basico`, `comandos-extendidos`, `menu-contextual`, `compartir`), adaptando atajos de ratón a gestos de iOS donde el texto hable de clic derecho.
- 404 / enlace roto.

**Terminado cuando:** se puede leer la documentación completa sin sesión, y la lista de espera acepta un email nuevo contra la API.

#### Tanda 6.2 — Pulido de iOS

- Área segura, teclado, rotación, tamaños de letra.
- VoiceOver en biblioteca, editor y formularios.
- Movimiento reducido.
- Icono, nombre visible `noter`, pantalla de arranque.
- Aviso si hay cambios sin guardar al salir del editor.

**Terminado cuando:** la app se usa de punta a punta con VoiceOver en login, biblioteca y una nota; rotar no pierde el documento abierto.

#### Tanda 6.3 — Cierre

- Recorrido completo en el iPhone: alta o login demo → biblioteca → editar → compartir → abrir en la web → volver a iOS.
- Lista de huecos conocidos.
- Notas de build: `ios/build-rust.sh`, `xtool dev`, URL de API, Wi‑Fi.

**Terminado cuando:** ese recorrido funciona en el iPhone de prueba y la web sigue viendo los mismos datos.

---

## 9. Orden de ejecución

```
Nivel 0  →  decisión 6.1  →  Nivel 1  →  Nivel 2  →  Nivel 3
                                                      ↓
Nivel 6.1 puede empezar en paralelo cuando el Nivel 1 esté cerrado
                                                      ↓
                                         Nivel 4  →  Nivel 5  →  6.2 y 6.3
```

No se empieza el editor (Nivel 3) sin biblioteca real (Nivel 2). No se empieza colaboración (Nivel 5) sin editor que ya guarde JSON válido (Nivel 3) y permisos (Nivel 4).

---

## 10. Contrato que la app tiene que cubrir

Cuando el Nivel 6 esté cerrado, iOS habrá usado al menos:

| Área | Rutas |
| --- | --- |
| Salud | `GET /api/health` |
| Lista de espera | `POST /api/waitlist`, `GET /api/waitlist/count` |
| Sesión | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| Usuario | `PATCH /api/users/me`, `GET /api/users/username-available`, `DELETE /api/users/me` |
| Árbol | `GET /api/tree`, `POST/PATCH/DELETE /api/folders` |
| Documentos | `POST /api/documents`, `GET/PATCH/DELETE /api/documents/:id` |
| Búsqueda | `GET /api/search` |
| Miembros | `GET/POST /api/documents/:id/members`, `PATCH/DELETE .../members/:userId` |
| Invitaciones | `GET/POST/PATCH/DELETE /api/documents/:id/invite`, `GET/POST /api/invites/:token` |
| Vivo | WebSocket de colaboración, cookie de sesión |

Si el backend añade un campo o un código, iOS lo trata; no se inventa un contrato paralelo.

---

## 11. Pruebas en cada tanda

En el iPhone, no solo en el simulador (aquí no hay simulador de Xcode):

1. Compilar la librería Rust si cambió.
2. `xtool` : construir, firmar e instalar.
3. Recorrer el criterio de terminado de la tanda.
4. Repetir el mismo dato en la web para comprobar que no se ha roto el formato.
5. Casos de error: API parada, sesión caducada, 404, sin red.

La cuenta de prueba del seed es `demo@noter.dev` / `demo1234`.

---

## 12. Riesgos

| Riesgo | Efecto | Mitigación |
| --- | --- | --- |
| CSRF/`Origin` | Login y guardado fallan con 403 | Cerrar la decisión 6.1 antes del Nivel 1 |
| JSON de TipTap | La web deja de abrir notas editadas en iOS | Ida y vuelta obligatoria en la tanda 3.1; no borrar nodos desconocidos |
| Yjs en Swift | Colaboración se atasca | Editor usable sin vivo hasta el Nivel 5; no inventar otro protocolo |
| Wi‑Fi / IP del PC | La app de desarrollo no llega a la API | Pantalla de URL y health check desde la tanda 0.3 |
| Teclado y editor | El editor nativo se come el alcance | Tandas 3.1 → 3.4, sin colaboración dentro del primer editor |
| Fuentes web | No se pueden empaquetar | Sustituto del sistema, misma jerarquía |
| Cuenta gratuita de Apple | La app caduca a los pocos días | Reinstalar con `xtool`; no bloquea el desarrollo |

---

## 13. Criterio de app completa

La app nativa está completa cuando, en el iPhone:

- Se entra con una cuenta real.
- Se ven, crean, organizan, buscan y borran notas y carpetas.
- Se edita una nota con los formatos de la web y se guarda sola.
- Se comparte, se acepta una invitación y se respetan los roles.
- Dos clientes (iOS y web) escriben a la vez en la misma nota.
- Ajustes, docs y lista de espera funcionan.
- Nada de eso pasa por un WebView.
- La web y el escritorio siguen funcionando igual que antes de este plan.

---

## 14. Siguiente paso

Cuando este plan se dé por bueno, el primer trabajo es solo la **tanda 0.1**: quitar el WebView y dejar un cascarón nativo instalable. Hasta entonces no se escribe código de la app.
