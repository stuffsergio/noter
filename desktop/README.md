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

Con la API y el resto del entorno listos para producción:

```powershell
cd desktop
npm run tauri build
```

Ese comando construye `frontend/dist`, lo empaqueta y genera el instalador NSIS en `desktop/src-tauri/target/release/bundle/nsis/`.
