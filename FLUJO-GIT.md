# Flujo de trabajo con Git y GitHub

Este documento es la fuente de verdad del flujo de Git para **personas y agentes** que trabajen en [noter](https://github.com/stuffsergio/noter). Léelo antes de crear ramas, hacer commit, push o abrir un pull request.

Noter es un repositorio fullstack monolítico. El frontend y el backend viven en el mismo historial de Git.

| Carpeta | Qué es |
| --- | --- |
| `frontend/` | App React + Vite. Dependencias en `frontend/package.json`. |
| `backend/` | API Node + TypeScript + Fastify + Prisma. Dependencias en `backend/package.json`. Base de datos con `backend/docker-compose.yml`. |
| raíz | Archivos compartidos del repo: `README.md`, `.gitignore`, este archivo. |

La rama de integración es **`main`**. Nadie desarrolla directamente sobre ella.

## Regla principal

Aunque una persona toque solo `frontend/` y la otra solo `backend/`, Git trata el repositorio como **una sola unidad**. Trabajar los dos a la vez en `main` no genera conflictos de código en la mayoría de los casos, pero **sí bloquea el push**: el segundo en subir recibe `Updates were rejected because the remote contains work that you do not have locally`.

La forma de no estorbarse es una rama por tarea, creada en local y subida a GitHub, e integrar con pull request hacia `main`.

## Conflictos de código

En la gran mayoría de los casos **no hay merge conflicts** si cada uno edita su carpeta.

Git fusiona solo los cambios de directorios distintos. El conflicto aparece solo si las dos ramas modifican **las mismas líneas** del mismo archivo.

Archivos que se pisan con facilidad porque son compartidos o los tocan las dos partes:

- Raíz: `README.md`, `.gitignore`, `FLUJO-GIT.md`
- Frontend: `frontend/package.json`, `frontend/package-lock.json`, `frontend/.env.example`
- Backend: `backend/package.json`, `backend/package-lock.json`, `backend/.env.example`, `backend/docker-compose.yml`, `backend/prisma/schema.prisma` y las migraciones en `backend/prisma/migrations/`

Un merge limpio no garantiza que la app funcione. El contrato entre `frontend/src/services/api/` y `backend/src/routes/` puede romperse aunque Git no marque conflicto. Si una tarea cambia la API o el esquema de Prisma, la otra parte tiene que enterarse antes de fusionar.

No se versionan secretos ni basura de build. Están ignorados y no deben añadirse a un commit:

- `frontend/.env`, `backend/.env` y cualquier `.env.*` que no sea `.env.example`
- `node_modules/`, `frontend/dist/`, `backend/dist/`

## Dónde se crean las ramas

Cada persona (o agente, si se le pide) crea la rama **en su máquina** y luego la sube. No hace falta crearla antes en la web de GitHub.

1. Partir de `main` actualizado:

```bash
git checkout main
git pull
```

2. Crear la rama y entrar en ella:

```bash
git checkout -b feat/backend-login
```

Convención de nombres:

- `feat/frontend-…` y `feat/backend-…` para funcionalidad
- `fix/frontend-…` y `fix/backend-…` para correcciones

Ejemplos: `feat/frontend-home`, `feat/backend-login`, `fix/backend-sesion`.

3. Trabajar y hacer commits en esa rama.
4. La primera subida crea la rama en GitHub y la enlaza con la local:

```bash
git push -u origin feat/backend-login
```

A partir de ahí, las siguientes subidas de esa rama son `git push`.

Cada uno puede hacer commit y push en **su** rama cuando quiera. Esos push no se rechazan entre sí, porque no comparten rama.

## Qué pasa si se trabaja en la misma rama

Si las dos personas commitean en `main` (o en cualquier rama compartida), no pueden subir de forma independiente.

Cuando el remoto ya tiene commits que no están en local, Git rechaza el push. Antes de volver a intentar:

```bash
git pull --rebase
git push
```

`git pull --rebase` descarga el trabajo remoto y recoloca los commits locales encima. Úsalo también en tu rama de feature si `main` avanzó y quieres actualizarte (ver conflictos más abajo).

## Integrar con pull request

Cuando la tarea está lista, se abre un pull request **hacia `main`** desde GitHub. No se fusiona la feature a `main` en local para luego pushear `main`.

En la mayoría de los casos la integración es automática:

- GitHub muestra *This branch has no conflicts with the base branch*.
- Quien revisa pulsa **Merge pull request**. GitHub une el historial; no hay que copiar líneas a mano.

El caso excepcional es un conflicto real (mismas líneas en un archivo compartido). GitHub bloquea el botón. Se resuelve en la rama de la feature, no editando `main` a mano:

```bash
git checkout feat/backend-login
git fetch origin
git pull --rebase origin main
```

Se eligen las líneas que deben quedar, se termina el rebase y se sube de nuevo:

```bash
git push
```

El pull request vuelve a quedar libre de conflictos y se puede fusionar con el botón.

Después de fusionar, la otra persona actualiza su `main` local antes de abrir la siguiente rama:

```bash
git checkout main
git pull
```

## Secuencia corta

```bash
git checkout main
git pull
git checkout -b feat/backend-login
# …trabajo y commits…
git push -u origin feat/backend-login
# Pull request hacia main en GitHub. Merge cuando esté en verde.
git checkout main
git pull
```

Sustituye el nombre de la rama por la tarea real. Quien vaya al frontend usa el prefijo `feat/frontend-` o `fix/frontend-`.

## Reglas para agentes

Un agente sigue este mismo flujo. Además:

- No hagas `git commit`, `git push`, ni abras o fusiones un pull request salvo que la persona lo pida de forma explícita en ese mensaje.
- No trabajes sobre `main`. Si hay que cambiar código, usa una rama `feat/…` o `fix/…` creada desde `main` actualizado (`git pull` antes).
- No hagas force push, `git reset --hard`, ni `git push --force` a `main`. No uses `--no-verify` ni saltarte hooks.
- No actualices `git config`.
- Antes de un push, si la rama remota tiene commits que no están en local, integra con `git pull --rebase` y recién entonces `git push`.
- No añadas `.env`, `node_modules/` ni `dist/`.
- Si el cambio toca un archivo compartido de la lista de arriba, o el contrato entre `frontend/src/services/api/` y `backend/src/routes/`, dilo en el resumen del trabajo.
- Si un pull request tiene conflictos, tráelos a la rama de la feature con `git pull --rebase origin main`, resuélvelos ahí y vuelve a hacer push. No fusiones a `main` en local para “saltarte” el pull request.
