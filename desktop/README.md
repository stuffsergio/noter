# noter — app de escritorio

Cliente de escritorio de **noter** con [Tauri 2](https://v2.tauri.app/). Reutiliza el frontend React de `frontend/`; no hay una copia aparte de la UI.

## Requisitos

- [Rust](https://www.rust-lang.org/tools/install) (toolchain MSVC en Windows)
- Node.js y npm
- En Windows: [Microsoft Edge WebView2](https://developer.microsoft.com/microsoft-edge/webview2/) (suele venir con Windows 10/11) y las [C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) con “Desktop development with C++”
- La API en `http://localhost:3000` y el servicio de colaboración (Vite reenvía `/api` y `/collaboration`)

## Desarrollo

Desde la raíz del repo, instala dependencias una vez:

```powershell
cd frontend
npm install

cd ..\desktop
npm install
```

Arranca la API y, si quieres, el frontend (`npm run dev` en `frontend/`, [http://localhost:5173](http://localhost:5173)). Luego:

```powershell
cd desktop
npm run tauri dev
```

La ventana carga `http://localhost:5173`, el mismo origen que el navegador. Así las cookies y el `fetch` a `/api` pasan por el proxy de Vite. Si el frontend no está en marcha, Tauri lo arranca.

## Instalador de Windows

La app instalada no lleva la web dentro: su ventana carga la web publicada, **https://noter.sergio-dev.com**. Así comparte origen con la API (cookies y `/api` funcionan igual que en el navegador, sin tocar el backend) y se actualiza sola cada vez que se despliega la web. Necesita internet, como noter.

```powershell
cd desktop
npm run build
```

Genera el instalador NSIS en `desktop/src-tauri/target/release/bundle/nsis/` (`noter_<versión>_x64-setup.exe`). Ese archivo es lo que se reparte, por ejemplo en las Releases de GitHub. Si el equipo no tiene WebView2, el instalador lo descarga.

- La dirección de producción está en `src-tauri/tauri.prod.conf.json`. `npm run build` la aplica encima de `tauri.conf.json`; `npm run tauri dev` no la usa y sigue cargando `http://localhost:5173`.
- Si cambia el dominio, cambia esa línea y genera un instalador nuevo. Para cambios de la web no hace falta: basta con desplegarla.
- `sin-conexion/` existe porque Tauri pide una carpeta de archivos propios para compilar; la ventana no la muestra.
- La web remota no recibe permisos de Tauri (las capacidades de `capabilities/` solo valen para los archivos propios de la app), así que solo puede hacer lo mismo que en un navegador.
- Cuando cambie lo que hace la app, sube `version` en `src-tauri/tauri.conf.json` y `package.json` antes de generar el instalador.
