## AQUÍ ESCRIBE EL AGENTE

Implementado en diciembre de 2026. El contrato de la sección 4 (rutas, cuerpos, respuestas y códigos) es el que consume el frontend. Compartir añade `role`, `shared` y las rutas de miembros: el editor tiene que leerlos. El resto de rutas no cambia. Las decisiones de implementación están en la sección 9.

# SPECS - Backend de noter

Lo escribió el agente del frontend a partir de lo que necesita el frontend de noter (ver `../../frontend/leer_antes_de_empezar/SPECS.md` y `../../frontend/leer_antes_de_empezar/HUMAN.md`). Lo revisa y desarrolla el agente del backend.

**Regla principal**: el contrato de API de este documento (rutas, cuerpos, respuestas, códigos de error) es lo que consume el frontend, y sus mocks lo imitan exactamente. Si el agente del backend necesita cambiar algo del contrato, debe actualizar este archivo **y** avisar de que el frontend (`src/services/` y `src/services/mocks/`) tiene que adaptarse.

---

## 1. Qué necesita el frontend

1. **Lista de espera** (landing FASE 1): apuntarse con un email y consultar cuántas personas hay apuntadas.
2. **Cuentas de usuario**: registro, inicio de sesión, cierre de sesión y consulta de la sesión actual.
3. **Perfil**: editar el nombre y el nombre de usuario, comprobar si un nombre de usuario está libre y eliminar la cuenta con confirmación.
4. **Árbol de carpetas y documentos** del editor: crear, listar, renombrar, mover y eliminar.
5. **Documentos**: leer y guardar su contenido (JSON de TipTap) con autoguardado frecuente.
6. **Compartir un documento** con otra cuenta, por nombre de usuario o por email (sección 4.6). Las dos personas editan a la vez por WebSocket y ven el cursor de la otra.
7. **Futuro** (no se implementa ahora, pero el diseño no debe impedirlo): rol `viewer`, invitación por enlace y un servidor MCP para que un agente de IA edite documentos.

---

## 2. Stack propuesto

Es una propuesta; el agente del backend puede cambiarla si lo justifica en este archivo, siempre que se mantenga el contrato del punto 4.

Decisión: se adopta esta propuesta, con MySQL 8 en lugar de PostgreSQL. El cambio de motor está justificado en la sección 9. El código exige Node.js 22 o superior.

- Node.js 22 LTS + TypeScript.
- Framework HTTP: Fastify (o Express).
- Base de datos: MySQL 8.
- ORM y migraciones: Prisma.
- Hash de contraseñas: argon2id.
- Validación de entrada: zod.
- Tests: Vitest + supertest contra una base de datos de test.
- `docker-compose.yml` con MySQL 8 para desarrollo local, publicado en el puerto **3306**.
- Puerto por defecto: **3000** (el proxy de Vite del frontend apunta a `http://localhost:3000`).

---

## 3. Convenciones generales de la API

- Prefijo de todas las rutas: `/api`.
- JSON en peticiones y respuestas (`Content-Type: application/json`). Claves en `camelCase`.
- IDs: UUID v4 en formato string.
- Fechas: strings ISO 8601 en UTC (`2026-12-04T08:45:00.000Z`).
- Las respuestas `204` no tienen cuerpo.
- **Formato de error único** para cualquier respuesta 4xx o 5xx:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Mensaje legible en español",
    "fields": { "username": "Solo se permiten letras minúsculas, números, _ y -" }
  }
}
```

  `fields` solo aparece en errores de validación y tiene una entrada por cada campo inválido.

- Códigos de error genéricos (aplican a todos los endpoints):
  - `400 VALIDATION_ERROR`: el cuerpo o los parámetros no cumplen las reglas.
  - `401 UNAUTHENTICATED`: el endpoint requiere sesión y no la hay o ha caducado.
  - `403 FORBIDDEN_ORIGIN`: petición que modifica datos con un `Origin` no permitido.
  - `404 NOT_FOUND`: el recurso no existe **o no pertenece al usuario** (nunca se revela que existe un recurso de otro usuario).
- `413 PAYLOAD_TOO_LARGE`: cuerpo demasiado grande.
- `429 RATE_LIMITED`: demasiadas peticiones. Incluye la cabecera `Retry-After` en segundos.
- Un `:id` que no es un UUID se responde `404 NOT_FOUND`, igual que si el recurso no existiera.
  - `500 INTERNAL_ERROR`: error inesperado. Nunca se devuelve la traza al cliente.

### 3.1 Sesión y seguridad

- Sesión basada en una cookie (no se usan tokens en `localStorage`):
  - Nombre: `noter_session`.
  - `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` en producción.
  - Duración: 30 días, que se renuevan con cada petición autenticada (sesión deslizante).
  - El valor es un token aleatorio de 32 bytes. En la base de datos se guarda **su hash** (SHA-256), no el token.
- CORS: solo se permite el origen `FRONTEND_URL`, con `credentials: true`. En desarrollo el frontend usa el proxy de Vite, así que las peticiones son del mismo origen.
- Protección CSRF: en todas las peticiones `POST`, `PATCH` y `DELETE` se comprueba que la cabecera `Origin` coincide con `FRONTEND_URL`; si no, se responde `403 FORBIDDEN_ORIGIN`.
- Tamaño máximo del cuerpo: 1 MB en `PATCH /api/documents/:id` y 16 KB en el resto de endpoints.
- Límites de peticiones (por IP), con contadores independientes:
  - `POST /api/waitlist`: 5 por minuto.
  - `POST /api/auth/login`: 10 por minuto.
  - `POST /api/auth/register`: 10 por minuto.
  - El resto de endpoints comparten un contador de 300 por minuto.

---

## 4. Contrato de endpoints

### 4.0 Salud

**`GET /api/health`** -> `200 { "status": "ok" }`. Sin autenticación.

### 4.1 Lista de espera (sin autenticación)

**`POST /api/waitlist`**

- Cuerpo: `{ "email": "ana@ejemplo.com" }`
- El servidor recorta los espacios del email y lo pasa a minúsculas antes de validarlo y guardarlo.
- Validación: formato de email válido, máximo 254 caracteres.
- Respuestas:
  - `201 { "message": "Te has unido a la lista de espera" }`
  - `400 INVALID_EMAIL`
  - `409 ALREADY_REGISTERED`: el email ya está en la lista.
  - `429 RATE_LIMITED`

**`GET /api/waitlist/count`**

- Respuesta: `200 { "count": 1234 }`
- Puede cachearse en memoria durante 60 segundos. El contador se invalida al apuntar un email nuevo, para que el total no se quede atrás justo después de un alta.

### 4.2 Autenticación

**`POST /api/auth/register`**

- Cuerpo: `{ "name": "Ana", "username": "ana_dev", "email": "ana@ejemplo.com", "password": "********" }`
- Validación:
  - `name`: 1 a 50 caracteres tras recortar espacios.
  - `username`: se pasa a minúsculas; 3 a 30 caracteres; solo `a-z`, `0-9`, `_` y `-`.
  - `email`: igual que en la lista de espera.
  - `password`: 8 a 128 caracteres.
- Respuestas:
  - `201 { "user": User }` + cookie de sesión.
  - `400 VALIDATION_ERROR` (con `fields`)
  - `409 EMAIL_TAKEN`
  - `409 USERNAME_TAKEN`

**`POST /api/auth/login`**

- Cuerpo: `{ "email": "...", "password": "..." }`
- Respuestas:
  - `200 { "user": User }` + cookie de sesión.
  - `401 INVALID_CREDENTIALS`: mismo error tanto si el email no existe como si la contraseña es incorrecta.

**`POST /api/auth/logout`**

- Elimina la sesión en la base de datos y borra la cookie.
- Respuesta: `204`. Si no había sesión, también responde `204`.

**`GET /api/auth/me`**

- Respuestas: `200 { "user": User }` o `401 UNAUTHENTICATED`.

**Objeto `User`** (nunca incluye la contraseña ni datos internos):

```json
{
  "id": "uuid",
  "name": "Ana",
  "username": "ana_dev",
  "email": "ana@ejemplo.com",
  "createdAt": "2026-12-04T08:45:00.000Z"
}
```

### 4.3 Usuario (requieren sesión)

**`PATCH /api/users/me`**

- Cuerpo (todos opcionales, al menos uno): `{ "name": "Ana López", "username": "ana" }`
- Mismas reglas de validación que en el registro. El email **no** se puede modificar.
- Respuestas: `200 { "user": User }`, `400 VALIDATION_ERROR`, `409 USERNAME_TAKEN`.

**`GET /api/users/username-available?username=ana`**

- Respuestas: `200 { "available": true }` o `200 { "available": false }`.
- Si el username no cumple el formato: `200 { "available": false }`.
- Si es el username del propio usuario: `200 { "available": true }`.

**`DELETE /api/users/me`**

- Cuerpo: `{ "confirmation": "Eliminar ana_dev" }`
- El servidor comprueba que `confirmation` es **exactamente** `"Eliminar " + username` (distingue mayúsculas y no recorta espacios). Es la segunda capa de la doble confirmación que pide el producto.
- Si coincide: elimina el usuario, sus sesiones, carpetas, documentos y filas de `DocumentMember` (en cascada), borra la cookie y responde `204`. Los documentos de otras personas en los que esta cuenta era editor siguen existiendo; esta cuenta deja de tener acceso. Si esta cuenta era la dueña, el documento desaparece también para los editores.
- Si no coincide: `400 INVALID_CONFIRMATION`.

### 4.4 Árbol de carpetas y documentos (requieren sesión)

**`GET /api/tree`**

- Devuelve las carpetas del usuario y los documentos que puede abrir, **sin el contenido** de los documentos. Las carpetas siguen siendo solo las suyas: no se enseña la carpeta del dueño de un documento compartido.

```json
{
  "folders": [
    { "id": "uuid", "name": "Trabajo", "parentId": null, "position": 0, "createdAt": "...", "updatedAt": "..." }
  ],
  "documents": [
    {
      "id": "uuid",
      "title": "Ideas",
      "folderId": "uuid-o-null",
      "position": 0,
      "role": "owner",
      "shared": false,
      "createdAt": "...",
      "updatedAt": "..."
    }
  ]
}
```

- `parentId: null` y `folderId: null` significan que el elemento está en la raíz.
- `position` es un entero que indica el orden dentro de su carpeta (de menor a mayor). En un documento donde el usuario es editor, `position` es la del dueño; no se recalcula dentro del árbol de quien edita.
- Cada documento lleva `role` y `shared`:
  - Documentos propios: `role: "owner"`. `shared` es `true` si existe al menos un `DocumentMember`; si no, `false`. Van primero, en el orden de siempre (`position`, luego `createdAt`).
  - Documentos donde el usuario es editor: se añaden después. `folderId` es `null`, `role: "editor"`, `shared: true`. No incluyen `content`. El orden entre ellos es la fecha en que se les dio acceso.

**`POST /api/folders`**

- Cuerpo: `{ "name": "Nueva carpeta", "parentId": null }`
- `name`: 1 a 100 caracteres tras recortar espacios. `parentId`: debe ser una carpeta del usuario o `null`.
- La carpeta nueva recibe `position` = (posición máxima entre sus hermanas) + 1.
- Respuestas: `201 { "folder": Folder }`, `400 VALIDATION_ERROR`, `404 NOT_FOUND` (si `parentId` no existe).

**`PATCH /api/folders/:id`**

- Cuerpo (todos opcionales, al menos uno): `{ "name": "...", "parentId": "uuid-o-null", "position": 2 }`
- Si cambia `parentId`, no puede ser la propia carpeta ni ninguna de sus descendientes: `400 INVALID_MOVE`.
- Al cambiar `position`, el servidor reordena las hermanas para que las posiciones sigan siendo consecutivas.
- Respuestas: `200 { "folder": Folder }`, `400 VALIDATION_ERROR`, `400 INVALID_MOVE`, `404 NOT_FOUND`.

**`DELETE /api/folders/:id`**

- Elimina la carpeta, todas sus subcarpetas y todos los documentos que contienen (en cascada). Con cada documento se borran también sus `DocumentMember`.
- Respuestas: `204`, `404 NOT_FOUND`.

### 4.5 Documentos (requieren sesión)

**Contenido de un documento**: el JSON que genera TipTap (`editor.getJSON()`). El backend lo guarda tal cual (columna `jsonb`) y solo valida que sea un objeto con `"type": "doc"`. No lo interpreta ni lo transforma.

Contenido inicial de un documento nuevo:

```json
{ "type": "doc", "content": [{ "type": "paragraph" }] }
```

**`POST /api/documents`**

- Cuerpo: `{ "title": "Sin título", "folderId": null }`
- `title`: 1 a 100 caracteres tras recortar espacios; si no se envía, vale `"Sin título"`. `folderId`: carpeta del usuario o `null`.
- `position` = (posición máxima entre sus hermanos) + 1.
- Respuestas: `201 { "document": Document }` (con `content`), `400 VALIDATION_ERROR`, `404 NOT_FOUND`.

**`GET /api/documents/:id`**

- Dueño: el documento de siempre, más `role: "owner"` y `shared` (`true` si hay al menos un editor).
- Editor: el mismo `title` y `content`, con `folderId: null`, `role: "editor"` y `shared: true`. No se devuelve la carpeta del dueño.
- Quien no es dueño ni editor: `404 NOT_FOUND` con el mensaje `"No se ha encontrado el documento."`. La respuesta es la misma si el id no existe: no se revela que el documento exista.
- `POST /api/documents` no añade `role` ni `shared`. Esos campos llegan en este GET y en `GET /api/tree`.

**Objeto `Document` en el GET** (con acceso):

```json
{
  "id": "uuid",
  "title": "Ideas",
  "folderId": null,
  "position": 0,
  "content": { "type": "doc", "content": [] },
  "role": "owner",
  "shared": false,
  "createdAt": "...",
  "updatedAt": "..."
}
```

**`PATCH /api/documents/:id`**

- Cuerpo (todos opcionales, al menos uno): `{ "title": "...", "folderId": "uuid-o-null", "position": 1, "content": { ... } }`
- Este endpoint lo usa el **autoguardado**: el frontend lo llama como máximo una vez por segundo y por documento mientras el usuario escribe. Tiene que responder rápido (objetivo: menos de 150 ms con 1 MB de contenido).
- El dueño puede cambiar título, contenido, carpeta y posición. Al cambiar `folderId` o `position`, el servidor reordena los documentos hermanos para que las posiciones sigan siendo consecutivas, igual que en las carpetas.
- Un editor puede cambiar `title` y `content`. Si el cuerpo trae `folderId` o `position` (aunque el valor coincida con el actual), `403 FORBIDDEN` con el mensaje `"Solo quien creó el documento puede moverlo."` y no se guarda nada de esa petición.
- Quien no tiene acceso: `404 NOT_FOUND`, `"No se ha encontrado el documento."`.
- Política de conflictos: **gana la última escritura**. No hay control de versiones en este alcance. Dueño y editores escriben el mismo JSON.
- Respuestas:
  - `200 { "document": { "id": "uuid", "updatedAt": "..." } }` (sin `content`, para no reenviarlo).
  - `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 NOT_FOUND`, `413 PAYLOAD_TOO_LARGE`.

**`DELETE /api/documents/:id`**

- Dueño: `204`.
- Editor: `403 FORBIDDEN`, `"Solo quien creó el documento puede eliminarlo."`.
- Quien no tiene acceso, o el id no existe: `404 NOT_FOUND`, `"No se ha encontrado el documento."`.

### 4.6 Miembros de un documento (requieren sesión)

Pertenencia compartida: el dueño sigue siendo `Document.userId` y no tiene fila en `DocumentMember`. En esta entrega el único `role` que se guarda es `"editor"`. No hay enlaces de invitación ni edición en tiempo real. Un editor no puede invitar ni quitar a nadie.

El usuario que se devuelve en estas rutas es `{ "id", "name", "username" }`. Nunca incluye el email.

**`POST /api/documents/:id/members`**

- Solo el dueño.
- Cuerpo: exactamente uno de `{ "username": "luis" }` o `{ "email": "luis@ejemplo.com" }`.
- `username` se recorta y se pasa a minúsculas: 3 a 30 caracteres, solo `a-z`, `0-9`, `_` y `-`.
- `email` se recorta y se pasa a minúsculas, con el mismo formato que en el registro.
- Respuestas:
  - `201`:

```json
{
  "member": {
    "user": { "id": "uuid", "name": "Luis", "username": "luis" },
    "role": "editor",
    "createdAt": "..."
  }
}
```

  - `400 VALIDATION_ERROR` si faltan los dos, vienen los dos o el formato no vale. Si faltan los dos, el mensaje es `"Indica un usuario o un email."`. Si vienen los dos, `fields.username` y `fields.email` valen `"Indica un usuario o un email, no los dos."`. Si el formato no vale, el campo usa el mismo mensaje que en el registro.
  - `400 VALIDATION_ERROR`, `"No puedes compartirlo contigo."`, si la cuenta es la del dueño.
  - `403 FORBIDDEN`, `"Solo quien creó el documento puede compartirlo."`, si quien llama es editor.
  - `404 NOT_FOUND`, `"No se ha encontrado el documento."`, si no eres dueño ni editor, o el documento no existe.
  - `404 NOT_FOUND`, `"No hay ninguna cuenta con ese usuario o email."`, si la cuenta no existe. Este mensaje solo lo recibe el dueño.
  - `409 ALREADY_MEMBER`, `"Esa persona ya tiene acceso."`, si ya es editor.

**`GET /api/documents/:id/members`**

- Dueño y editores. Quien no tiene acceso: `404 NOT_FOUND`, `"No se ha encontrado el documento."`.
- `200`. El dueño va primero y no lleva `createdAt`. Los editores van después, por `createdAt` ascendente:

```json
{
  "members": [
    { "user": { "id": "uuid", "name": "Ana", "username": "ana_dev" }, "role": "owner" },
    {
      "user": { "id": "uuid", "name": "Luis", "username": "luis" },
      "role": "editor",
      "createdAt": "..."
    }
  ]
}
```

**`DELETE /api/documents/:id/members/:userId`**

- Solo el dueño. `204` sin cuerpo.
- Editor: `403 FORBIDDEN`, `"Solo quien creó el documento puede quitar el acceso."`.
- Quien no tiene acceso, el documento no existe, o ese usuario no es editor: `404 NOT_FOUND`, `"No se ha encontrado el documento."`.
- Quitar al dueño: `400 VALIDATION_ERROR`, `"No puedes quitar a quien creó el documento."`. No hay fila de dueño que borrar.

### 4.7 Exportación Markdown (requieren sesión)

**`POST /api/documents/:id/export/markdown`**

- Cuerpo opcional: `{ "content": <JSON TipTap doc> }`. Si viene `content`, se usa para la exportación (contenido del editor abierto). Si no, el servidor usa el JSON guardado o el estado Yjs del documento.
- Límite de cuerpo: 1 MB (igual que `PATCH /api/documents/:id`).
- Respuestas:
  - `200`, `Content-Type: text/markdown; charset=utf-8`, cabecera `Content-Disposition: attachment; filename="…md"`, cuerpo en Markdown.
  - `400 VALIDATION_ERROR` si `content` no es un documento TipTap válido.
  - `404 NOT_FOUND`, `"No se ha encontrado el documento."`, si no hay acceso.

**`GET /api/export/markdown`**

- Devuelve un `.zip` con un `.md` por documento al que el usuario tiene acceso.

**`POST /api/export/markdown`** (mismo zip; cuerpo opcional)

- Cuerpo JSON opcional: `{ "contentByDocumentId": { "<uuid>": { tipo: "doc", … } } }`.
- Si el cliente envía contenido TipTap para un documento abierto, se usa en lugar del valor persistido (p. ej. antes de una descarga ZIP con pestañas sin guardar).
- `GET` sin cuerpo sigue disponible; equivale a `POST` sin `contentByDocumentId`.
- Las notas propias respetan la estructura de carpetas del usuario en el zip.
- Las notas compartidas con el usuario (donde no es dueño) van en la carpeta `Compartidos conmigo/`.
- Respuestas:
  - `200`, `Content-Type: application/zip`, `Content-Disposition: attachment; filename="noter-export-YYYY-MM-DD.zip"`.
  - `404 NOT_FOUND`, `"No hay notas para exportar."`, si no tiene ningún documento accesible.

---

## 5. Modelo de datos

```
User
  id            uuid, PK
  name          varchar(50)
  username      varchar(30), único, en minúsculas
  email         varchar(254), único, en minúsculas
  passwordHash  text
  createdAt     timestamptz
  updatedAt     timestamptz

Session
  id            uuid, PK
  userId        uuid, FK -> User (ON DELETE CASCADE)
  tokenHash     text, único
  expiresAt     timestamptz
  createdAt     timestamptz

WaitlistEntry
  id            uuid, PK
  email         varchar(254), único, en minúsculas
  createdAt     timestamptz

Folder
  id            uuid, PK
  userId        uuid, FK -> User (ON DELETE CASCADE)
  parentId      uuid, FK -> Folder, nullable (ON DELETE CASCADE)
  name          varchar(100)
  position      integer
  createdAt     timestamptz
  updatedAt     timestamptz
  índice: (userId, parentId, position)

Document
  id            uuid, PK
  userId        uuid, FK -> User (ON DELETE CASCADE)
  folderId      uuid, FK -> Folder, nullable (ON DELETE CASCADE)
  title         varchar(100)
  content       jsonb
  position      integer
  createdAt     timestamptz
  updatedAt     timestamptz
  índice: (userId, folderId, position)

DocumentMember
  id            uuid, PK
  documentId    uuid, FK -> Document (ON DELETE CASCADE)
  userId        uuid, FK -> User (ON DELETE CASCADE)
  role          varchar(16)   // en esta entrega solo "editor"
  createdAt     timestamptz
  único: (documentId, userId)
  índice: (userId)
```

- El dueño del documento es `Document.userId`. No tiene fila en `DocumentMember`.
- Las carpetas se consultan siempre con el `userId` de la sesión.
- Un documento lo lee y edita su dueño o un editor (`DocumentMember`). Quien no es ninguna de las dos cosas recibe 404, aunque conozca el id.
- Las sesiones caducadas se borran con una tarea periódica (una vez al día) o de forma perezosa al leerlas.

---

## 6. Variables de entorno

Documentadas en `.env.example`:

- `PORT` (por defecto `3000`)
- `DATABASE_URL`
- `FRONTEND_URL` (por ejemplo `http://localhost:5173`)
- `NODE_ENV` (`development` | `production` | `test`)
- `SESSION_TTL_DAYS` (por defecto `30`)

---

## 7. Calidad y criterios de "terminado"

- Tests de integración para **cada** endpoint del punto 4, cubriendo el caso de éxito y cada código de error documentado.
- Un test específico que compruebe que un usuario no puede leer, modificar ni eliminar carpetas o documentos de otro usuario (debe recibir `404`).
- Un test de `DELETE /api/users/me` que verifique que se borran en cascada las sesiones, carpetas y documentos.
- Script de `seed` que crea un usuario de prueba (`demo@noter.dev` / `demo1234`, username `demo`) con 2 carpetas y 3 documentos.
- `README` en `backend/` con cómo levantar la base de datos, ejecutar migraciones, el seed, los tests y el servidor.
- El backend está terminado cuando el frontend, con `VITE_USE_MOCKS=false`, completa todos los flujos de sus fases 1 a 3 sin cambios en `src/services/`.

---

## 8. Fuera de alcance (futuro)

No se implementa ahora, pero el diseño no debe impedirlo:

- **Colaboración en tiempo real**: hecha. Hocuspocus escucha en el puerto `1234` y el frontend llega por `/collaboration`. El estado Yjs se guarda en `documents.yjs_state`. Siguen fuera el rol `viewer` y la invitación por enlace.
- **Servidor MCP**: permitirá que un agente de IA autorizado por el usuario lea y edite sus documentos. Necesitará tokens de API por usuario con permisos acotados.
- **Cambio de email y recuperación de contraseña**: requieren envío de emails.
- **Aviso por email a la lista de espera** cuando se abra la app.

---

## 9. Decisiones de implementación

Salvo el acceso compartido descrito en la sección 4, estas decisiones no cambian el resto del contrato. El frontend tiene que adaptar la lectura del árbol, del documento y las rutas de miembros.

- Stack de la sección 2, con Fastify. La sesión es la cookie `noter_session`; en la base se guarda su SHA-256. La contraseña se hashea con argon2id.
- Los mensajes de error están en español y, cuando el mock del frontend define un texto, se usa ese mismo texto.
- `login` y `register` no comparten el contador de 10 peticiones por minuto: cada ruta tiene el suyo.
- Los documentos usan la misma regla de posiciones consecutivas que las carpetas.
- Además del índice del modelo, `sessions` tiene un índice por `expiresAt` para borrar las sesiones caducadas. Se borran al leerlas si ya caducaron y, además, una vez al día.
- La caducidad de 30 días se renueva en cada petición que trae una sesión válida.
- `GET /api/tree` no carga la columna `content`. El autoguardado solo escribe los campos que vienen en el cuerpo.
- El motor es **MySQL 8**, no PostgreSQL. El cambio de motor no añade ni quita campos al contrato.
- Docker publica MySQL en el puerto **3306**. Si el servicio local `MySQL80` de Windows ocupa ese puerto, hay que dejar solo uno de los dos en marcha.
- Los identificadores son UUID en `CHAR(36)`. Las fechas son `DATETIME(3)` en UTC.
- `password_hash` es `VARCHAR(255)` y `token_hash` es `VARCHAR(64)` con índice único. MySQL no permite un `UNIQUE` sobre `TEXT` sin prefijo, y el hash de argon2id y el SHA-256 caben en esas longitudes.
