# Backend de noter

API de noter: lista de espera, cuentas, carpetas y documentos. Para desarrollar o ampliarla, empieza por [`EMPEZAR.md`](EMPEZAR.md). El contrato está en [`leer_antes_de_empezar/SPECS.md`](leer_antes_de_empezar/SPECS.md). El frontend la consume en `http://localhost:3000` a través del proxy de Vite.

## Requisitos

- Node.js 22 o superior
- Docker, para MySQL 8

MySQL queda publicado en el puerto **3306**. La API sigue en el **3000**. En esta máquina puede existir un servicio de Windows llamado `MySQL80`: si está en marcha, ocupa el 3306 y choca con el contenedor. Déjalo parado (`Stop-Service MySQL80`) o cambia el puerto publicado en `docker-compose.yml` y en `DATABASE_URL`.

## Puesta en marcha

```bash
docker compose up -d
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev
```

La API queda en `http://localhost:3000`. Variables en [`.env.example`](.env.example):

| Variable | Uso |
| --- | --- |
| `PORT` | Puerto HTTP. Por defecto `3000`. |
| `DATABASE_URL` | Conexión MySQL. Por defecto `mysql://noter:noter@127.0.0.1:3306/noter`. |
| `FRONTEND_URL` | Origen permitido para CORS y para las peticiones que modifican datos. En local, `http://localhost:5173`. |
| `NODE_ENV` | `development`, `production` o `test`. |
| `SESSION_TTL_DAYS` | Duración de la sesión. Por defecto `30`. |

El seed crea el usuario `demo@noter.dev` / `demo1234` (nombre de usuario `demo`) con las carpetas Trabajo y Personal y tres documentos. Se puede volver a ejecutar: si el árbol ya existe, no lo duplica.

## Comandos

```bash
npm run dev          # servidor con recarga
npm run build        # compila a dist/
npm start            # ejecuta dist/index.js
npm test             # tests de integración contra noter_test
npm run typecheck
npm run db:migrate   # crea una migración nueva durante el desarrollo
npm run db:deploy    # aplica las migraciones
npm run db:seed
```

Los tests usan la base `noter_test` en el mismo MySQL. Si el servidor no está levantado, `npm test` ejecuta `docker compose up -d` y espera a que acepte conexiones.

## Sesión

La sesión viaja en la cookie `noter_session` (`HttpOnly`, `SameSite=Lax`, `Secure` en producción). En la base solo se guarda el SHA-256 del token. Las peticiones `POST`, `PATCH` y `DELETE` tienen que traer la cabecera `Origin` con el valor de `FRONTEND_URL`.
