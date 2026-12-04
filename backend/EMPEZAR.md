# Cómo empezar a desarrollar noter-backend

Puerta de entrada para quien vaya a tocar esta API. No sustituye al contrato ni a la guía de comandos: los enlaza.

## Qué leer, y en este orden

1. Este archivo.
2. [`leer_antes_de_empezar/SPECS.md`](leer_antes_de_empezar/SPECS.md): contrato (sección 4), stack (sección 2) y decisiones ya tomadas (sección 9). Lo que no hay que construir ahora está en la sección 8.
3. [`README.md`](README.md): requisitos, variables de entorno y comandos.

El contexto del cliente está en `../frontend/leer_antes_de_empezar/`.

## Qué es, y qué no hay que romper

`noter-backend` es la API de noter: lista de espera, cuentas, perfil, carpetas y documentos. Escucha en el puerto **3000**. El frontend (Vite, `http://localhost:5173`) llega a ella por el proxy.

El contrato lo consume el frontend en `../frontend`, carpetas `src/services/` y `src/services/mocks/`. Ese contrato es la sección 4 de [`leer_antes_de_empezar/SPECS.md`](leer_antes_de_empezar/SPECS.md): rutas, cuerpos, respuestas y códigos de error.

Si cambias una ruta, un cuerpo, una respuesta o un código de error:

1. Actualiza `leer_antes_de_empezar/SPECS.md`.
2. Avisa de que el frontend tiene que adaptar `src/services/` y `src/services/mocks/`.

Si el contrato no cambia, el frontend puede usar la API real (`VITE_USE_MOCKS=false`) sin tocar esos archivos.

## Stack actual

Esto es lo que ya está en el repo, no una propuesta. El motor es **MySQL 8**. PostgreSQL no forma parte del proyecto.

| Pieza | Qué hay |
| --- | --- |
| Runtime | Node.js 22 o superior, TypeScript (`"type": "module"`) |
| HTTP | Fastify |
| Datos | Prisma sobre MySQL 8 |
| Contraseñas | argon2id |
| Validación | zod |
| Tests | Vitest y supertest |

- API: `http://localhost:3000`
- MySQL del contenedor `noter-mysql`: puerto **3306**, usuario `noter`, contraseña `noter`, base `noter`. URL por defecto: `mysql://noter:noter@127.0.0.1:3306/noter`
- Tests: el mismo servidor, base `noter_test`
- Origen permitido: `FRONTEND_URL`. En local, `http://localhost:5173`

**Servicio Windows `MySQL80`.** Si está arrancado, ocupa el 3306 y choca con el contenedor. Déjalo parado (`Stop-Service MySQL80`) o cambia el puerto publicado en `docker-compose.yml` y en `DATABASE_URL`. Solo uno de los dos puede usar el 3306.

El modelo está en [`prisma/schema.prisma`](prisma/schema.prisma): `User`, `Session`, `WaitlistEntry`, `Folder`, `Document`. Identificadores UUID en `CHAR(36)`, fechas `DATETIME(3)` en UTC, contenido del documento en JSON.

## Levantar el entorno desde cero

Hacen falta Node.js 22 o superior y Docker. `.env` no está en git. Si no existe:

```powershell
Copy-Item .env.example .env
```

Después:

```bash
docker compose up -d
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev
```

`npm install` genera el cliente de Prisma. `npm run dev` lo regenera y arranca `src/index.ts` con recarga. La API queda en `http://localhost:3000`. `GET /api/health` responde `{ "status": "ok" }`.

El seed (`prisma/seed.ts`, también `npm run db:seed`) crea el usuario `demo@noter.dev` / `demo1234` (nombre de usuario `demo`), las carpetas Trabajo y Personal, y tres documentos: Ideas, Reunión y Notas. Se puede volver a ejecutar: si ese usuario ya tiene carpetas, no duplica el árbol.

Para comprobar el código:

```bash
npm test
npm run typecheck
```

`npm test` corre Vitest contra `noter_test` y no toca la base `noter`. Si MySQL no acepta conexiones, `tests/global-setup.ts` ejecuta `docker compose up -d` y espera. Los archivos de test van en serie.

El resto de scripts (`build`, `start`, `db:migrate`, `db:deploy`) y la tabla de variables están en el [README](README.md).

## Mapa del repo

```
src/index.ts          arranque, puerto y limpieza de sesiones
src/app.ts            Fastify, CORS, errores, hooks y prefijo /api
src/routes/           health, waitlist, auth, users, tree, folders, documents
src/schemas.ts        esquemas zod y parseBody
src/errors.ts         AppError
src/session.ts        cookie noter_session y requireUser
src/origin.ts         comprobación de Origin
src/serialize.ts      User, Folder y Document públicos
src/ordering.ts       posiciones al crear y al mover
prisma/schema.prisma  modelo
prisma/migrations/    SQL que aplica migrate deploy
prisma/seed.ts        usuario demo
tests/                un archivo por recurso, más isolation y security
tests/helpers.ts      app de test, vaciado de noter_test, cookie y Origin
docker-compose.yml    MySQL 8
```

### Añadir un endpoint

1. Esquema zod en `src/schemas.ts`. Valida el cuerpo con `parseBody`.
2. Handler en el archivo de `src/routes/` que corresponda. La sesión se exige con `requireUser`. Carpetas y documentos se buscan con `userId` de esa sesión. Los fallos se lanzan con `new AppError(status, code, mensaje)`.
3. Si el archivo de rutas es nuevo, regístralo en `src/app.ts`, dentro del bloque con `prefix: "/api"`.
4. Test de integración en `tests/`, con `useTestApp()` de `tests/helpers.ts`: el caso de éxito y cada código de error del contrato. Las peticiones que modifican datos llevan `Origin: http://localhost:5173`.
5. Si cambia una ruta, un cuerpo, una respuesta o un código de error, actualiza la sección 4 de `SPECS.md` y avisa de que el frontend debe adaptarse.

## Convenciones que ya existen

El detalle está en la sección 3 de SPECS. Hay que mantener esto:

- Prefijo `/api`. JSON con claves en `camelCase`. IDs UUID. Fechas ISO 8601 en UTC. Una respuesta `204` no lleva cuerpo.
- Cualquier 4xx o 5xx sale así. `fields` solo aparece en errores de validación:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Mensaje legible en español",
    "fields": { "username": "Solo se permiten letras minúsculas, números, _ y -" }
  }
}
```

Lanza `AppError`. El manejador de `src/app.ts` construye ese JSON. Al cliente no se le devuelve la traza.

- La sesión viaja en la cookie `noter_session` (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` en producción). En la base se guarda el SHA-256 del token. Dura 30 días y se renueva con cada petición autenticada.
- CSRF: `POST`, `PATCH` y `DELETE` tienen que traer `Origin` igual a `FRONTEND_URL`. Si no coincide, la respuesta es `403 FORBIDDEN_ORIGIN`.
- Toda lectura o escritura de carpetas y documentos filtra por el `userId` de la sesión.
- Un recurso de otro usuario, o un `:id` que no es un UUID, responde `404 NOT_FOUND`. No se informa de que el recurso existe y pertenece a otra cuenta.

## Cómo mejorar el proyecto sin salirse de alcance

Cada cambio de API lleva su test de integración: éxito y cada error documentado. El aislamiento entre usuarios está en `tests/isolation.test.ts`; un usuario que toca datos de otro tiene que seguir recibiendo `404`.

No implementes ahora lo de la sección 8 de SPECS, salvo que se pida de forma explícita:

- compartir documentos y colaboración en tiempo real (Yjs)
- servidor MCP
- emails (cambio de email, recuperación de contraseña, aviso a la lista de espera)

Tampoco cierres el diseño de forma que eso deje de caber. El contenido sigue siendo el JSON de TipTap, guardado tal cual, y la pertenencia de carpetas y documentos sigue colgando de `userId`.

MySQL 8, Fastify, argon2id y el resto de decisiones cerradas están en la sección 9 de SPECS. No las cambies si la tarea no lo pide.
