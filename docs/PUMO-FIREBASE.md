# Ranking de PUMO

La vista de desarrollo en localhost guarda datos de prueba en `.pumo-preview/` cuando faltan credenciales. Estos datos quedan fuera de Git y no se suben a Firebase.

## Activación privada

1. En el proyecto `trcsports-58e06`, crea la base Firestore nativa `pumo-games` en modo restringido. Mantén denegado el acceso directo desde clientes a todos los documentos de esta base. El servidor usa Firebase Admin. Conserva las reglas de las otras bases.
2. Configura la identidad del servidor con permisos de lectura y escritura en esa base. Usa credenciales predeterminadas de Google o el secreto de servidor `FIREBASE_SERVICE_ACCOUNT` con el JSON de la cuenta de servicio. No lo incluyas en Git ni en el navegador.
3. Configura `PUMO_CLIENT_KEY` en el servidor con un valor aleatorio privado, por ejemplo el resultado de `openssl rand -hex 32`. Despliega por HTTPS.
4. Entrega a clientes el enlace `https://tu-dominio/juegos#cliente=VALOR_DE_PUMO_CLIENT_KEY`. Cualquiera que reciba una copia puede entrar. La rotación de esta clave invalida también las sesiones anteriores.
5. Comprueba con dos navegadores que se puede guardar una partida, consultar el ranking y eliminar la foto del propio perfil. La sesión dura 90 días. Cambiar de jugador sustituye la sesión y no borra el perfil anterior.

## Datos

El ranking muestra los 50 mejores resultados por juego, con un resultado por perfil. Los resultados proceden del navegador y no se verifican de forma independiente. La edad y la foto opcional se guardan en el perfil privado. En un navegador compartido, la sesión sigue abierta hasta cambiar de jugador o borrar las cookies. Antes de usar datos reales de menores, define el consentimiento, la retención y el procedimiento de eliminación de los perfiles.
