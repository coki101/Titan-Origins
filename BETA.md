# TITAN ORIGINS · Protocolo de beta cerrada

## Preparación local

Usar Node 22.13 o superior, npm y Chrome. En una copia de la rama ejecutar desde la raíz en terminal privada.

```sh
npm ci
npm run build
npm test
npm run smoke
npx playwright-core install ffmpeg
npm run expedition
npm run beta -- serve
```

La última orden crea data/titan-beta.sqlite en el equipo, fuerza SQLite sin DATABASE_URL y escucha solo en http://127.0.0.1:39752/app. No usar la base de producción. En otra terminal, desde la misma carpeta, ejecutar las órdenes siguientes por separado cuando corresponda.

| Acción | Comando |
|---|---|
| Permitir canjes | npm run beta -- open |
| Crear un código individual de 48 horas | npm run beta -- invite 48 |
| Cerrar nuevos canjes sin expulsar sesiones | npm run beta -- closed |
| Revocar participante y sesión | npm run beta -- revoke ID |
| Desactivar toda la beta | npm run beta -- off |
| Consultar informes | npm run beta -- reports |
| Eliminar datos de una persona | npm run beta -- erase ID |

El modo inicial es cerrado y se conserva entre reinicios. Para detener el proceso usar Ctrl+C. Usar ID del campo owner, nunca el código. Cada código admite un canje y vence como máximo a los siete días. Entregarlo individualmente solo con autorización y guardar el identificador separado de los resultados. Para probar en pareja usar perfiles de navegador independientes. Acceder primero a la beta y después abrir el enlace de ruta. En la beta no hace falta Phantom. Para terminar en un ordenador compartido revocar la sesión, cerrar el perfil temporal y eliminar sus datos locales. La revocación impide futuras peticiones, no borra lo ya mostrado.

Para una ronda remota falta un entorno privado autorizado con HTTPS, origen y cookies seguros, almacenamiento aislado y persistente, revisión de registros y copias, protección de acceso y pruebas en dispositivos físicos. El proceso de beta actual solo admite uso local. No exponerlo por un túnel. Las salas realizan consultas cada tres segundos y consideran ausente a quien no responde durante 15 segundos. La presencia requiere un único proceso. La ruta y las notas persisten. Un enlace permite entrar a cualquier participante autenticado que lo posea hasta revocación o siete días. El guía puede transferir al siguiente participante conectado. Si se marcha sin transferir, cada persona puede visitar las paradas en solitario.

## Guía de comprobación para el equipo

- Simulations abre la comparación. El flujo procede de la distancia al astro del planeta o del padre de la luna. El catálogo no especifica albedo ni calentamiento para todos los mundos. Se usan valores iniciales ilustrativos de 30 % y 33 K. Ajustar el flujo a 1361 y B a 60 %. Export CSV conserva la precisión.
- Build → Generate world → Edit orbits. En un sistema de catálogo usar Missions → Orbit editor. El editor siempre trabaja sobre una copia privada. Cada guardado crea una versión. Cancel cierra la vista previa y devuelve el sistema de referencia. Para recuperar las copias usar Missions → My simulated systems. Las versiones son independientes por participante, semilla y generación. Se guarda un planeta por operación. Se admiten hasta 100 AU. Las líneas usan una escala visual comprimida. El control de colisiones incluye el radio de las lunas y sus trayectorias, sin simular estabilidad dinámica.
- Missions → Guided expedition permite guardar una observación privada y reanudar la misión. Star Systems busca por destino o por sistema. Missions → Plan route permite modificar la lista, visitar paradas y compartir una instantánea. Follow group sigue la parada propuesta, Free camera permite separarse. Missions → Return to room permite volver. Los borradores de itinerario no compartidos se conservan solo hasta recargar. Los apuntes de misión y sala son independientes. Guardar antes de salir.
- Report issue solicita un consentimiento adicional. Solo admite opciones cerradas y duración. Ningún texto de notas, archivo, clave o dirección se incluye en el informe. La persona moderadora recoge las dos respuestas abiertas por separado y sin información personal. El equipo autorizado del estudio conserva los informes locales y las hojas seudonimizadas durante un máximo de 30 días. Programar la eliminación manual al cerrar la ronda, incluyendo copias y grabaciones. Para retirar el consentimiento, contactar con la persona que facilitó el código, borrar por ID y retirar la fila de la hoja de estudio. No registrar cuentas reales ni usar transacciones.

## Primera ronda propuesta

Objetivo de 8 a 12 personas. Para 8, dos por combinación de principiante o habitual y móvil o escritorio. Hasta cuatro más manteniendo el equilibrio. Formar 4 a 6 parejas y alternar quién guía. Ensayar primero con dos perfiles locales. No hay personas reclutadas.

**Invitación ES** — Te invitamos a probar TITAN ORIGINS durante unos 25 minutos. Queremos saber dónde cuesta avanzar. Una parte se hace en pareja. Puedes parar en cualquier momento. No necesitas fondos ni wallet. Si te interesa, responde a quien te invitó para acordar fecha y recibir tu acceso personal.

**Invitation EN** — Join a 25-minute TITAN ORIGINS study to help us find where exploration gets confusing. One task is paired. You can stop at any point. No wallet or funds are needed. Reply to your facilitator to arrange a time and receive your individual invitation.

**Consentimiento ES** — Participo voluntariamente. El equipo de estudio puede guardar mis resultados, duración, dispositivo, ayuda y comentarios sin identificarme durante 30 días. Usaré observaciones ficticias. Puedo retirarme y solicitar el borrado a quien me invitó. Autorizo por separado capturas [ ] sí [ ] no y grabación [ ] sí [ ] no.

**Consent EN** — Participation is voluntary. The study team may retain my pseudonymous results, timing, device, assistance and comments for up to 30 days. I will use fictional observations. I can stop or request deletion through my facilitator. Separate permission for screenshots [ ] yes [ ] no and recording [ ] yes [ ] no.

## Guion de 25 minutos

1. Minutos 0–3. Confirmar consentimiento y permisos de captura por separado. Leer «Estamos probando el producto. Cuéntame qué intentas hacer». No señalar controles. Cronometrar desde cada consigna hasta éxito, bloqueo o abandono. Esperar al primer intento antes de intervenir y registrar toda ayuda.
2. Minutos 3–7, A. «Encuentra Titán, consulta su atmósfera y guarda una observación. Identifica un dato de referencia y otro simulado».
3. Minutos 7–12, B. «Compara dos escenarios del mismo mundo cambiando solo el albedo. Explica qué pasó y comprueba que el CSV coincide con la pantalla». No pedir el archivo.
4. Minutos 12–18, C. «Crea un sistema, cambia una órbita y guarda una versión. Recarga, recupera el original y localiza la versión modificada».
5. Minutos 18–24, D. «Comparte en pareja una expedición de Titán a TRAPPIST-1e. Explora por tu cuenta, vuelve al grupo y reconecta una sesión. Comprobad que cada persona conserva solo sus propias notas». No leer ni copiar las notas.
6. Tras cada tarea preguntar «¿Qué te resultó confuso?» y «¿Qué esperabas que ocurriera?». Minuto 24–25. Recoger el principal obstáculo y recordar cómo solicitar borrado.

## Decisión

Usar resultados.csv. Para D registrar una fila por pareja. Para A–C una fila por persona y tarea. Contar los abandonos como intentos válidos sin éxito salvo fallo documentado del protocolo. Registrar aparte cada exclusión y motivo. Informar por tarea de éxitos sin ayuda / intentos válidos, abandonos y ayudas. Ordenar incidencias por gravedad, frecuencia e impacto y anotar pasos, resultado esperado y observado. Detener ante pérdida de datos, acceso indebido o bloqueo esencial abierto. Con evidencia suficiente, considerar ampliar solo con al menos el 80 % sin ayuda en cada tarea. Si no se alcanza, corregir y repetir. No extrapolar a toda la población. Tras la ronda seleccionar tres correcciones por sus resultados reales.
