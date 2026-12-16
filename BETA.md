# TITAN ORIGINS · Protocolo de beta cerrada

**Estado al 16 de diciembre de 2026** · Preparación técnica local. Sin participantes ni invitaciones enviadas. No ampliar hasta obtener evidencia de uso real. El roadmap y producción permanecen en la versión anterior.

## Acceso de prueba

Usa Node 22.13 o superior, Chrome y dos perfiles de navegador independientes. En la raíz de la rama feature/expeditions-beta, abre PowerShell sin DATABASE_URL ni RENDER. La beta escucha solo en la interfaz local. Usa un directorio nuevo por ronda y nunca apuntes al almacenamiento de producción.

```powershell
npm ci
npm run build
npm test
npm run smoke
node scripts/beta-smoke.mjs
$env:BETA_DIR='data/ronda-01'
$env:PORT='39801'
$env:APP_ORIGIN='http://127.0.0.1:39801'
node server.mjs
```

En otra terminal, desde la misma carpeta, ejecuta las dos primeras líneas siguientes. Repite la segunda por participante. Guarda el ID seudónimo para revocación y entrega solo el código individual por canal privado autorizado. Abre http://127.0.0.1:39801/app en cada perfil. Cada código se canjea una vez y la sesión caduca al vencer la invitación, en este ejemplo a las dos horas de emitirla. Conservar las cookies permite recargar. Las acciones restantes son independientes.

```powershell
$env:BETA_DIR='data/ronda-01'
node beta.mjs invite 120
node beta.mjs close
node beta.mjs open
node beta.mjs revoke ID
node beta.mjs reports
node beta.mjs erase ID
node beta.mjs off
node beta.mjs on
```

**close** detiene nuevas altas y mantiene las sesiones. **revoke** impide nuevas solicitudes del ID. **off** bloquea todas las solicitudes y persiste al reiniciar. Cierra las pestañas para descartar lo ya cargado. Al terminar, usa off, detén el proceso con Ctrl+C y elimina los perfiles temporales. No reutilices el mismo perfil entre personas. Los marcadores y visitas locales pertenecen al perfil.

Los informes de access.sqlite solo incluyen el ID, la fecha y categorías consentidas. Se depuran al inicio, cada hora en ejecución y al consultar. **erase** retira informes por ID. Los datos funcionales, incluidas las observaciones, residen aparte en beta.sqlite. El moderador no debe leer las notas. Si alguien solicita retirada completa, revoca el ID y elimina también sus filas de fieldbooks, orbit_history, worlds e itineraries por owner igual a beta:ID en la base aislada. El responsable destruye las bases de la ronda, las plantillas cumplimentadas y cualquier grabación autorizada como máximo a los 30 días. No guardar datos personales en notas ni informes. No sincronizar el directorio con Git.

**Acceso remoto pendiente.** Hace falta autorizar un entorno HTTPS independiente con almacenamiento privado persistente, credenciales separadas y control de acceso. El modo local rechaza Render y DATABASE_URL. No exponer este puerto a Internet. Para varias instancias se necesitaría coordinar la presencia y el guía. La sala consulta el servidor cada cuatro segundos, vence la presencia tras 18 segundos y pierde la posición común al reiniciar el proceso. Los enlaces duran siete días, identifican una copia fija y se revocan por autor. Los lectores pueden visitar las paradas sin editar la copia.

## Ronda propuesta

Reclutar 8–12 personas en 4–6 parejas. Repartir por igual principiantes y personas con experiencia, con al menos dos por combinación de experiencia y dispositivo. Probar móviles físicos además de escritorio. Alternar el rol de guía y los dispositivos. Una persona modera y recoge resultados. Usar cuentas de ensayo y datos ficticios. Sin fondos, firmas, archivos personales ni direcciones de wallet.

### Invitación ES

¿Te apetece probar TITAN ORIGINS durante 25 minutos? Explorarás dos mundos y harás una parte en pareja. Estamos evaluando la aplicación. No necesitas conocimientos previos ni cartera. Participar es voluntario y puedes parar cuando quieras. Si te interesa, responde con tu disponibilidad y si usarás móvil u ordenador. Te enviaremos un acceso temporal por separado.

### Invitation EN

Would you like to try TITAN ORIGINS for 25 minutes? You’ll explore two worlds and work with a partner for part of the session. We’re testing the app. No experience or wallet is needed. You can stop at any time. If interested, reply with your availability and whether you’ll use a phone or computer. We’ll send individual access separately.

### Consentimiento previo / Before starting

ES · Acepto voluntariamente que el moderador registre con un código mis resultados, tiempos, dispositivo, ayudas y comentarios sin identificar durante 30 días. Puedo omitir tareas, detenerme o pedir el borrado respondiendo al moderador con mi código. La pareja verá mi presencia y la ruta compartida. Las notas son privadas. Autorizo participar ☐ Sí ☐ No. Autorizo además capturas ☐ Sí ☐ No y grabación ☐ Sí ☐ No.

EN · I agree that the moderator may keep my coded results, times, device type, help and anonymous feedback for 30 days. I may skip tasks, stop or request deletion by replying to the moderator with my ID. My partner can see my presence and the shared route. Notes are private. I agree to participate ☐ Yes ☐ No. Separate permission for screenshots ☐ Yes ☐ No and recording ☐ Yes ☐ No.

Solo empezar tras aceptación. Sin autorización adicional no capturar ni grabar. Para sesiones conjuntas exigir permiso de ambos para cada medio. Mantener fuera de las capturas códigos, enlaces y notas.

## Guion de 25 minutos

- **0–3 min** · Confirmar consentimiento y dispositivo. “Cuéntame lo que piensas mientras exploras. Puedes parar en cualquier momento”. Observar el primer intento sin explicar controles. Cronometrar cada tarea. Si se solicita ayuda, anotar cuándo y qué se dijo.
- **A · 3–7 min** · “Encuentra Titán, consulta su atmósfera y guarda una observación. Identifica un dato de referencia y otro simulado”. Verificar persistencia sin leer el texto.
- **B · 7–12 min** · “Compara dos escenarios del mismo mundo cambiando solo el albedo. Explica la diferencia de temperatura. Descarga los datos y comprueba si coinciden”. No recoger el archivo.
- **C · 12–18 min** · “Crea un sistema, modifica la órbita de un planeta y guarda una versión. Recarga, recupera el original y localiza la versión modificada”. Verificar que se conserva el historial.
- **D · 18–24 min** · “Comparte en pareja un viaje de Titán a TRAPPIST-1e. Explora por tu cuenta, vuelve al grupo y reconecta una sesión. Comprueba que cada persona conserva sus propias notas y no ve las de la otra”. Registrar un único resultado por pareja.
- **Tras cada tarea** · “¿Qué te resultó confuso? ¿Qué esperabas que ocurriera?”. Registrar únicamente una paráfrasis anónima. Ante pérdida o acceso indebido, detener la prueba y cerrar la beta.
- **24–25 min** · Preguntar cuál sería el primer cambio deseado, ofrecer el formulario Report issue y recordar el canal de retirada.

## Decisión

Usar resultados.csv e incidencias.csv sin nombres. Un intento válido empieza al presentar la tarea tras el consentimiento. Un abandono después de empezar cuenta en el denominador. Excluir únicamente incidencias externas justificadas o retiradas del consentimiento. Informar por tarea de éxitos sin ayuda / intentos válidos y abandonos. Para D contar parejas únicas. Ordenar incidencias por gravedad, frecuencia e impacto y adjuntar pasos con datos ficticios.

Detener ante pérdida, acceso indebido o bloqueo esencial abierto. Con evidencia suficiente, proponer ampliación solo si cada tarea alcanza al menos 80 % sin ayuda y no quedan bloqueos. Si falla una tarea, corregir y repetir. Si faltan participantes o pruebas, declarar evidencia insuficiente. Tras la ronda, seleccionar tres correcciones por impacto observado. Sin resultados humanos no hay tasas, testimonios ni prioridades de usuarios que comunicar. No extrapolar a toda la población.
