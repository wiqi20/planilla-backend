// Se carga con `node --require` en el servidor de pruebas (no es código del servidor). Si PRUEBA_AVISAR_PETICIONES
// está definida, escribe una línea en la salida cada vez que el servidor HTTP empieza a atender una petición.
// Lo usa la prueba de SIGTERM para mandar la señal solo cuando las peticiones están de verdad en curso en el
// servidor, y no apenas conectadas (una conexión aceptada sin petición leída cuenta como inactiva y se cierra).
if (process.env.PRUEBA_AVISAR_PETICIONES) {
  const http = require('node:http');
  const emitir = http.Server.prototype.emit;
  http.Server.prototype.emit = function (evento, ...args) {
    if (evento === 'request') process.stdout.write('[prueba] petición recibida\n');
    return emitir.call(this, evento, ...args);
  };
}
