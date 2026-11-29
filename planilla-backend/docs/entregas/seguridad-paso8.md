# Entrega: Seguridad · Control de Planilla (paso 8 de mover el comodín)

- **Fecha:** 28 nov 2026
- **Rama / archivos:** revisión de `chore/quitar-transicion-comodin` en `wiqi20/planilla-backend` (`0673b91`, `793daf7`; `bbfc90c` es solo la entrega) y en `wiqi20/planilla-frontend` (`dc55083`). Informe en `docs/seguridad-paso8` (backend): `planilla-backend/docs/entregas/seguridad-paso8.md`.
- **Veredicto:** APROBADO

## Resumen
El paso 8 quita la forma vieja `<etiqueta>.sticr.app` del CORS del backend y del reconocimiento de hosts del frontend, como piden `mover-comodin.md` (paso 8 y 3.2) y `dominios.md` (sección 4). Ataqué el CORS contra el servidor real en modo producción: todos los `*.sticr.app` de un nivel quedan rechazados y solo se aceptan `sticr.app`, `planilla.sticr.app` y `*.planilla.sticr.app` de un nivel. No encontré ningún bypass. La precarga de prueba `test/soporte/avisar-peticiones.js` solo se carga desde el arnés de pruebas. Definir `PRUEBA_AVISAR_PETICIONES` en producción no hace nada. No quedan hallazgos críticos, altos ni medios.

## Qué se entrega
- `planilla-backend/docs/entregas/seguridad-paso8.md`: este informe. No toqué el código.

## Cómo se comprobó

### CORS (backend, `src/cors.js`)
- Lectura del diff: se borran `TRANSICION_COMODIN_VIEJO`, `permitidoEnTransicion` y la importación de `OTROS_SISTEMAS`. Quedan solo `POR_DEFECTO` (tres expresiones ancladas `^…$`, sin bandera `m`) y `localhost` fuera de producción. `CORS_ORIGINS` sigue mandando y solo admite orígenes exactos.
- Ataque en vivo con el servidor arrancado por `npm start` (`NODE_ENV=production`, Postgres desechable propio, puerto único), con `GET /health` y con preflight `OPTIONS /api/empleados` (`POST`, `authorization,content-type`). En total 43 orígenes que deben rechazarse, cada uno probado de las dos formas:
  - **Rechazados (sin `Access-Control-Allow-Origin`):** `demo`, `cliente`, `cliente9`, `xplanilla`, `crumble`, `crumble-admin`, `pasteleria-demo`, `pasteleria-demo-admin`, `www`, `planilla-api`, `admin`, `api`, `posadasweet`, `evilplanilla` y `demo-planilla` `.sticr.app`. También `a.b.planilla.sticr.app`, `planilla.sticr.app.evil.com`, `evil.com/.planilla.sticr.app`, las variantes `http://`, mayúsculas, punto final, puerto (`:443`, `:8443`), barra final, `-x.` y `x-.`, etiqueta vacía, `user@…`, `…@evil.com`, guion bajo, `%2e` y `%00`, `null`, `*`, una lista con coma, punycode con sufijo ajeno y `http(s)://localhost:3000` en producción.
  - **Aceptados (eco exacto del origen):** `https://sticr.app`, `https://planilla.sticr.app`, `demo`, `cliente9`, `minegocio`, `a`, `crumble` y `xn--dmo-bpa` `.planilla.sticr.app`. Ninguno lleva `Access-Control-Allow-Credentials`, y `Vary: Origin` está presente.
  - Resultado: 0 bypass. El script marcó un único caso, `"https://sticr.app "` (con un espacio al final), y es un falso positivo: el analizador HTTP de Node quita el espacio final de la cabecera, el valor comparado es `https://sticr.app` (legítimo) y un navegador nunca manda ese espacio.
- Casos a nivel de función (`origenPermitido`): fallan los saltos de línea dentro del origen o al final, `\0`, la letra de ancho completo `ａ`, una etiqueta de 64 caracteres (la de 63 pasa) y `CORS_ORIGINS=" , "` contra `demo.sticr.app`.
- Pruebas del repositorio: `test/unidad.test.js` y `test/seguridad.test.js` ya cubren `demo`, `xplanilla`, `cliente9`, `crumble*`, `pasteleria-demo*`, `www` y `planilla-api` `.sticr.app` como rechazados, también fuera de producción.

### Precarga `test/soporte/avisar-peticiones.js` (`793daf7`)
- `grep` en todo el repositorio: solo la nombran `test/soporte/servidor.js` (el `--require` del `spawn` del arnés de pruebas), `test/cierre-arranque.test.js` y la entrega. `src/` no la requiere y no lee `PRUEBA_AVISAR_PETICIONES`.
- Producción arranca con `"start": "node src/server.js"`, sin `--require`. No hay `Dockerfile`, `Procfile`, `railway.json` ni `nixpacks.toml` que añadan flags, ni `NODE_OPTIONS` en el repositorio ni en `.env.example`.
- Prueba directa: `npm start` en producción con `PRUEBA_AVISAR_PETICIONES=1` y unas 100 peticiones de ataque dio **0** líneas `[prueba]` en la salida. Definir la variable en Railway no carga el módulo.
- La única forma de cargarlo en producción es poner `NODE_OPTIONS=--require ./test/soporte/avisar-peticiones.js` en Railway. Hacerlo exige el mismo acceso a Railway con el que ya se podría ejecutar cualquier código. Aun así, el módulo solo escribe una línea fija por petición, sin datos de la petición ni datos personales. La carpeta `test/` sí viaja en el despliegue (no hay `.dockerignore`), pero eso no tiene efecto si nadie la requiere.

### Frontend (`dc55083`, `planilla-frontend/index.html`)
- Lectura del diff: se borran `COMODIN_VIEJO` y su rama del `<head>`. La única expresión que queda es `^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)\.planilla\.sticr\.app$`. Reproduje la clasificación en Node: `demo`, `cliente`, `crumble`, `www`, `planilla-api` y `xplanilla` `.sticr.app`, igual que `a.b.planilla.sticr.app`, quedan como `desconocida` (pantalla «no existe» sin consultar la API). `demo.planilla.sticr.app` queda como `empresa` y `planilla.sticr.app` como `raiz`.
- El cambio de `--ink-soft` es solo de color, sin efecto en seguridad.

### Suite, dependencias y secretos
- `npm test` del backend contra Postgres 16 desechable: **115/115**. La prueba de SIGTERM repetida 3 veces más: 6/6 en cada corrida.
- `npm audit --omit=dev`: 0 vulnerabilidades. `package-lock.json` versionado.
- Diff `origin/main..chore/quitar-transicion-comodin` (backend): ninguna clave, token ni dirección de base de datos.

## Hallazgos
- **Bajo / informativo (sin cambio pedido):** el CORS acepta cualquier etiqueta válida de un nivel bajo `planilla.sticr.app`, incluidas las reservadas (`crumble.planilla.sticr.app`, `www.planilla.sticr.app`). Es lo que pide `dominios.md` (sección 4) y no abre nada: esas direcciones son del mismo servicio `planilla-web`, el frontend las trata como «no existe» y la API usa `Authorization` sin cookies ni `Allow-Credentials`.

## Decisiones tomadas
- La precarga de prueba la doy por aceptable. Con el código actual no se puede activar en producción, y activarla por `NODE_OPTIONS` ya requiere control total del servicio.

## Pendientes y riesgos
- **No revisé Railway.** En esta sesión no tuve acceso a las variables de `planilla-api` ni de `planilla-web`. Si `CORS_ORIGINS` está definida en `planilla-api`, manda sobre todo lo revisado aquí. DevOps debe confirmar que no existe o que no incluye `https://demo.sticr.app` ni otro `*.sticr.app` de un nivel, y que no hay `NODE_OPTIONS` ni `PRUEBA_*` definidas.
- No revisé el estado del DNS ni de los dominios en Railway (paso 7). Este cambio de código debe desplegarse después de que `demo.sticr.app` deje de resolver, como ordena el plan.
- No corrí las pruebas Playwright del frontend. Revisé el diff y la expresión. QA las cubre.
- No volví a revisar el resto del sistema (permisos, aislamiento entre empresas, webhooks, Ley 8968): no cambia en este paso. Sigue valiendo `seguridad-comodin-planilla.md`.

## Preguntas para el Project Manager
- ¿Quién confirma en Railway que `CORS_ORIGINS`, `NODE_OPTIONS` y `PRUEBA_*` no están definidas en `planilla-api` antes de desplegar?

## Dependencias nuevas
- Ninguna.
