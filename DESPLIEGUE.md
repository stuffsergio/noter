# Despliegue en un VPS

Esto publica noter con Docker: MySQL, la API y el frontend. Nginx Proxy Manager pone el dominio y el HTTPS delante. La app de escritorio no forma parte de este despliegue: su ventana carga esta web publicada y el instalador se genera aparte (ver `desktop/README.md`).

Hace falta un dominio apuntando al VPS, Docker y Nginx Proxy Manager.

## 1. Variables

```bash
cp deploy/env.example deploy/.env
```

Edita `deploy/.env`: contraseñas nuevas y `FRONTEND_URL`. Mientras no haya certificado, usa `http://TU_DOMINIO`. Cuando Proxy Manager sirva HTTPS, cámbialo a `https://TU_DOMINIO`.

## 2. Contenedores

```bash
docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d --build
```

- La web queda en el puerto `8080` del VPS.
- La API queda en `127.0.0.1:3000` y la colaboración en `127.0.0.1:1234`.
- MySQL no se publica fuera de Docker.
- Al arrancar, la API aplica las migraciones.

Comprueba:

```bash
curl http://127.0.0.1:3000/api/health
curl -I http://127.0.0.1:8080/
```

## 3. Nginx Proxy Manager

Crea un Proxy Host:

- Domain Names: tu dominio
- Scheme: `http`
- Forward Hostname / IP: la IP del VPS, o `172.17.0.1` si Proxy Manager corre en Docker y no alcanza `127.0.0.1`
- Forward Port: `8080`
- Websockets Support: activado
- Block Common Exploits: activado

En SSL, pide un certificado y activa Force SSL.

El contenedor de la web ya reenvía `/api` a la API y `/collaboration` a la colaboración. En Proxy Manager no hace falta crear esas rutas.

## 4. HTTPS y la cookie

En producción la cookie de sesión es `Secure`, así que el login necesita HTTPS. Cuando el certificado esté activo:

```bash
nano deploy/.env
```

Deja `FRONTEND_URL=https://TU_DOMINIO` y recrea la API:

```bash
docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d
```

## Actualizar

```bash
git pull
docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d --build
```
