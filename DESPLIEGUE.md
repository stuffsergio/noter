# Despliegue en un VPS

Esto publica el frontend web con nginx y el backend con Docker. La app de escritorio no forma parte de este despliegue.

Hace falta un dominio apuntando al VPS, Docker, Node.js 22 y nginx.

## 1. Backend

```bash
cp deploy/env.example deploy/.env
```

Edita `deploy/.env`: contraseñas nuevas y `FRONTEND_URL` con el origen público, por ejemplo `https://noter.example`.

```bash
docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d --build
```

La API queda en `127.0.0.1:3000` y la colaboración en `127.0.0.1:1234`. MySQL no se publica fuera de Docker. Al arrancar, el contenedor aplica las migraciones.

Comprueba `curl http://127.0.0.1:3000/api/health`.

## 2. Frontend

```bash
cd frontend
npm ci
npm run build
```

El build usa `/api` y no usa mocks. Copia `frontend/dist/` a `/var/www/noter`.

## 3. nginx

Copia `deploy/nginx.conf` a `/etc/nginx/sites-available/noter`, cambia `noter.example` por el dominio y activa el sitio. Luego:

```bash
sudo nginx -t
sudo systemctl reload nginx
```

## 4. HTTPS

En producción la cookie de sesión es `Secure`, así que el login necesita HTTPS. Con el dominio ya sirviendo por HTTP:

```bash
sudo certbot --nginx -d noter.example
```

Después de emitir el certificado, `FRONTEND_URL` en `deploy/.env` tiene que ser `https://noter.example`. Si lo cambias, recrea el backend:

```bash
docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d
```

## Actualizar

```bash
git pull
docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d --build
cd frontend && npm ci && npm run build
```

Vuelve a copiar `frontend/dist/` a `/var/www/noter`.
