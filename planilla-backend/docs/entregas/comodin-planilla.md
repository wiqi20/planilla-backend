# Entrega: Backend · Control de Planilla (mover el comodín a `*.planilla.sticr.app`)

- **Fecha:** 23 nov 2026
- **Rama / archivos:** `feat/comodin-planilla` en `wiqi20/planilla-backend` (commit `743be77`): `src/cors.js`, `src/subdominios.js` (solo comentarios), `src/routes/auth.routes.js` (solo comentario), `db/seed-admin.js` (texto de un aviso), `.env.example`, `README.md`, `docs/api.md`, `test/unidad.test.js`, `test/seguridad.test.js`, `test/direccion.test.js`
- **Plan:** `docs/proyectos/planilla/mover-comodin.md`, sección 2.2, y `docs/estandares/dominios.md` (STICR_landingpage, rama `docs/comodin-por-sistema`, PR #49)

## Resumen
El CORS de la API acepta ahora `https://sticr.app`, `https://planilla.sticr.app` y `https://<etiqueta>.planilla.sticr.app` de un solo nivel. Durante la transición sigue aceptando la forma vieja `https://<etiqueta>.sticr.app` de un nivel, **salvo los nombres de otros sistemas de STI**, así que `https://crumble.sticr.app` queda rechazado. Es el paso 1 del orden de despliegue; falta revisión de Seguridad y QA.

## Qué se entrega
- `src/cors.js`: lista por defecto nueva (`POR_DEFECTO`) y la forma de transición aparte (`TRANSICION_COMODIN_VIEJO` y `permitidoEnTransicion`), marcada para quitar en el paso 8. `CORS_ORIGINS` sigue mandando sobre todo (orígenes exactos, sin comodines). Localhost solo fuera de producción, sin cambios.
- `src/subdominios.js`: sin cambios de lógica. Comentarios: `cliente.planilla.sticr.app`; `OTROS_SISTEMAS` y `NUNCA_CLIENTE` ya no se explican por compartir comodín sino por no vender nombres que confundan; `planilla.sticr.app` es la raíz y el frontend la manda a la ficha.
- `db/seed-admin.js`: el aviso para nombres de `NUNCA_CLIENTE` ya no dice que se entra por `planilla.sticr.app` con la empresa `admin` (ese modo se elimina en el frontend).
- `.env.example`, `README.md`, `docs/api.md`: direcciones nuevas, ejemplo de `CORS_ORIGINS=https://planilla.sticr.app,https://demo.planilla.sticr.app` y una sección «Desde qué páginas se puede llamar (CORS)» en la API.
- Pruebas:
  - Unidad: casos de 3.2 (acepta `sticr.app`, la raíz, `minegocio.planilla.sticr.app` y etiquetas de 1 y 63 caracteres; rechaza `http://`, dos niveles, `planilla.sticr.app.ejemplo.com`, `-x.`, `x-.`, 64 caracteres, barra final, puerto y mayúsculas), transición (acepta `demo.sticr.app` y similares; rechaza los 4 nombres de otros sistemas, dos niveles y `http://`) y `CORS_ORIGINS` exacta y sin comodines.
  - Integración: `seguridad.test.js` con orígenes nuevos y de transición, rechazo de `crumble.sticr.app`, y preflight desde `minegocio.planilla.sticr.app`. `direccion.test.js`: la respuesta se puede leer desde `crumble.planilla.sticr.app` (con `existe:false`, sin cambios) y **no** desde `crumble.sticr.app` (misma respuesta 200, sin `Access-Control-Allow-Origin`).

## Cómo se comprobó
- Postgres 16 desechable en `/var/lib/postgresql/pg-comodin-planilla-be-526`, puerto 55437 en localhost, base `planilla_test`. Se apagó y se borró al terminar.
- `TEST_DATABASE_URL=postgres://postgres@localhost:55437/planilla_test npm test`, primera corrida: 113 de 115. Fallaron `xplanilla.sticr.app` (ver la segunda decisión) y `las peticiones en vuelo durante SIGTERM...` (`ECONNRESET`).
- `node --test test/cierre-arranque.test.js` tres veces: falló 1 de 3 y pasó 2 de 3. Depende de tiempos y no toca CORS ni direcciones.
- `npm test` completo tras el ajuste: **115 de 115, 0 fallos, 0 omitidas**.
- `npm audit --omit=dev`: **found 0 vulnerabilities**.
- `npm ci`: 102 paquetes, sin cambios en `package.json` ni en `package-lock.json`.

## Decisiones tomadas
- **La transición excluye `crumble`, `crumble-admin`, `pasteleria-demo` y `pasteleria-demo-admin`** (`OTROS_SISTEMAS`), aunque el plan (3.2) dice que en la transición se acepta `crumble.sticr.app`. Así lo pidió el Project Manager en este encargo: esos orígenes son de otro sistema y no tienen por qué leer la API de Planilla. Es más estricto y no afecta a la demo ni a ningún cliente.
- **`https://xplanilla.sticr.app` se acepta mientras dure la transición.** El plan (3.2) lo pone entre los rechazados, pero es un primer nivel bajo `sticr.app` y lo cubre la forma vieja, que el mismo plan exige mantener. La prueba lo marca así y pasa a «rechazado» en el paso 8.
- Las etiquetas del comodín nuevo siguen la regla de etiqueta DNS (1 a 63 caracteres), igual que `/api/auth/direccion`. Las reglas de venta (3 a 30 caracteres) no se aplican aquí porque existen empresas heredadas fuera de ellas.
- `/api/auth/direccion`, `src/demo.js`, el aprovisionamiento, el inicio de sesión y la base de datos no cambian.

## Pendientes y riesgos
- **Paso 8 (limpieza):** en `src/cors.js`, borrar `TRANSICION_COMODIN_VIEJO`, `permitidoEnTransicion`, la línea marcada `TRANSICIÓN` en `origenPermitido` y, si nadie más lo usa, el `require` de `OTROS_SISTEMAS`. En `test/unidad.test.js`, convertir la prueba «CORS (transición)» en rechazos: todo `*.sticr.app` de un nivel, incluidos `demo.sticr.app` y `xplanilla.sticr.app`. En `test/seguridad.test.js`, pasar `demo.sticr.app` y `cliente9.sticr.app` a la lista de rechazados. Quitar las líneas de transición de `.env.example`, `README.md` y `docs/api.md`.
- `CORS_ORIGINS` en Railway (`planilla-api`): si está definida, manda y dejaría fuera los orígenes nuevos. Lo revisa DevOps en el paso 0.
- La prueba de SIGTERM (`test/cierre-arranque.test.js`) falla a veces por tiempos (`ECONNRESET`). Este cambio no toca esa prueba ni lo que comprueba; no se verificó si en `main` falla con la misma frecuencia. Puede pintar de rojo el CI.

## Preguntas para el Project Manager
- ¿Se actualiza el plan 3.2 para que diga que en la transición se rechazan los 4 nombres de otros sistemas y se acepta `xplanilla.sticr.app` hasta el paso 8?

## Dependencias nuevas
- Ninguna.

## Paso 8: quitar la transición `<etiqueta>.sticr.app`

Rama `chore/quitar-transicion-comodin` desde `origin/main` (9f83c6b). En producción ya funcionan `*.planilla.sticr.app` y `planilla.sticr.app` con certificado válido, y el comodín viejo `*.sticr.app` ya no está en Railway ni en el DNS.

### Qué se entrega
- **Commit 1 (transición):**
  - `src/cors.js`: fuera `TRANSICION_COMODIN_VIEJO`, `permitidoEnTransicion`, la línea `TRANSICIÓN` de `origenPermitido` y el `require` de `OTROS_SISTEMAS` (ya nadie lo usaba en ese archivo). Por defecto quedan solo `https://sticr.app`, `https://planilla.sticr.app`, `https://<etiqueta>.planilla.sticr.app` de un nivel y, fuera de producción, `http://localhost:<puerto>`.
  - `src/subdominios.js`: solo el comentario de `OTROS_SISTEMAS` (ya no menciona el CORS de transición). `OTROS_SISTEMAS` y `NUNCA_CLIENTE` siguen igual.
  - `test/unidad.test.js`: la prueba «CORS (transición)» pasa a «*.sticr.app de un nivel queda rechazado»: `demo`, `xplanilla`, `cliente9`, `cliente-1`, `posadasweet`, los 4 nombres de otros sistemas, `www`, `planilla-api`, dos niveles y `http://`. También fuera de producción.
  - `test/seguridad.test.js`: `demo.sticr.app` y `cliente9.sticr.app` pasan a rechazados (con `xplanilla.sticr.app`); se comprueba por HTTP que no reciben `Access-Control-Allow-Origin`.
  - `.env.example`, `README.md` y `docs/api.md`: fuera las líneas de transición.
- **Commit 2 (prueba inestable de SIGTERM):** corrección solo en las pruebas; el código del servidor no cambia.

### Prueba de SIGTERM (`ECONNRESET` bajo carga)
- **Causa:** la prueba «las peticiones en vuelo durante SIGTERM se completan» mandaba la señal 30 ms después del evento `connect` del cliente. `connect` solo dice que el núcleo completó la conexión TCP; no que el servidor haya leído la petición. Con el event loop ocupado (bcrypt de los otros logins, más aún con la CPU cargada), el servidor podía atender SIGTERM antes de leer esas peticiones. Para Node, una conexión sin petición empezada está inactiva: `servidor.close()` y `closeIdleConnections()` la cierran (y las que seguían en la cola de `listen` se cortan al cerrar el puerto). El cliente ve `ECONNRESET`. Ese comportamiento del servidor es correcto: esa petición todavía no estaba en curso. El error estaba en la prueba, que dependía de tiempos.
- **Corrección:** `test/soporte/avisar-peticiones.js`, una precarga de prueba (como `reloj.js`) que, con `PRUEBA_AVISAR_PETICIONES=1`, escribe una línea cada vez que el servidor HTTP empieza a atender una petición. La prueba espera a ver las 6 antes de mandar SIGTERM (máx. 10 s) y quita los 30 ms. Ahora sí comprueba lo que dice su nombre.
- **Comprobación:** solo esa prueba, 15 veces seguidas con bucles de CPU ocupando los 2 núcleos de la máquina. **Antes: 11 de 15 fallaron con `read ECONNRESET`. Después: 0 de 15.**

### Cómo se comprobó
- `npm ci`, sin cambios en `package.json` ni en `package-lock.json`.
- `npm test` completo contra un Postgres 16 desechable (`/var/lib/postgresql/pg-paso8-611`, puerto 55838, solo `localhost`, base `planilla_paso8_test`), con los dos commits: **115 de 115, 0 fallos, 0 omitidas**. Postgres apagado y borrado al terminar.
- `npm audit --omit=dev`: **found 0 vulnerabilities**.
- `grep -i transici` en `src/`, `.env.example`, `README.md` y `docs/api.md`: sin resultados.

### Pendientes y riesgos
- Si `CORS_ORIGINS` está definida en Railway (`planilla-api`), manda sobre la lista por defecto; lo revisó DevOps en el paso 0.
- Después de desplegar: `https://crumble.sticr.app` y cualquier otro primer nivel dejan de recibir `Access-Control-Allow-Origin`. Es lo que pide el plan; ya no hay DNS para `*.sticr.app`, así que no afecta a nadie.
- Sin PR ni merge: los abre el Project Manager. Revisan Seguridad y QA.
