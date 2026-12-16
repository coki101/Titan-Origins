# TITAN ORIGINS · Verificación técnica del 16 de diciembre de 2026

**Decisión provisional** · Preparar una ronda local moderada. No ampliar ni abrir acceso remoto. La evidencia procede de pruebas técnicas. No se han observado usuarios reales.

## Qué está publicado

Render identificó el despliegue activo dep-dchcftk9v7es73f36s80 con el commit 19b44a5 de main. /app, /roadmap y /deck.mjs devolvieron HTTP 200. El módulo publicado coincidió con el original al normalizar los saltos de línea. La base compilaba y pasaba sus 14 pruebas unitarias. La primera ejecución de smoke esperaba 17 hitos y cinco entradas por fase. El roadmap contiene 13 marcas y seis entradas en la fase 3. Se corrigieron esas expectativas en la prueba sin editar el roadmap. Las nuevas funciones solo están en la rama de trabajo.

## Hitos y evidencia

V = verificado en local. I = incompleto. B = bloqueado o sin verificación externa. La columna inicial describe la inspección de la base y las pruebas heredadas. No acredita interacciones en producción.

| Fase | Hitos de la base | Resultado técnico de la rama |
| --- | --- | --- |
| 1 · Génesis | Web, motor WebGL, sistema solar y semillas presentes. Acceso Phantom implementado. | V en Chrome para navegación y animación de mallas. V en unitarias para semillas y evolución. V con proveedor simulado, firma Ed25519 y rechazo de reutilización. B verificación con extensión real. |
| 2 · Exploración | Seis vistas, Titán y lagos, vuelo y órbita, registro, exportación de imagen presentes. | V en ocho vistas, pestañas de Titán, navegación, marcadores y PNG de 3840 × 2160. La representación de lagos es ilustrativa. I evaluación humana de legibilidad y vuelo libre. |
| 3 · Ciencia | Catálogo NASA, química y balance presentes. Comparación y CSV ausentes. | V con catálogo y laboratorio, cálculo A/B, teclado, descarga y lectura de ambas filas. B lanzamiento Pump.fun, sin operación financiera ni verificación de lanzamiento. |
| 4 · Constructor | Planetas, estrellas, lunas y galería en el código. Faltaban ediciones individuales e historial. | V con generación, ajustes de estrella y lunas, guardado de mundo, galería, cambios de órbitas, cancelación, restauración y separación por propietario. |
| 5 · Expansión | Panel de misiones existente. I ampliación del catálogo, guía, enlaces y grupo. | V apertura de misiones, dos estrellas y cinco planetas nuevos, misión completa, enlace compartido, dos sesiones, seguimiento, reconexión y revocación. I prueba de los cinco objetivos antiguos en una sola sesión y uso remoto prolongado. |

## Reproducción

Ver [BETA.md](BETA.md) para el arranque. Se usaron Node 22.13.1, SQLite, Chrome con SwiftShader y Playwright. npm run build validó 16 módulos. npm test pasó 21 de 21. npm run smoke recorrió los ocho sistemas, probó cambios de vista, controles de simulación, firma con claves desechables, guardado, galería, HUD móvil y exportación. No se detectaron errores de página, compilación de shaders ni pérdidas de contexto en las ejecuciones satisfactorias.

- **Ciencia** · Simulations → Compare A / B. Con 1361 W/m² y 33 K, A al 30 % produce 287,58 K (14,43 °C) y B al 60 % produce 254,34 K (−18,81 °C). B − A = −33,24 K. La descarga conserva los valores sin redondear. test/research.test.mjs recalcula cada fila y cubre igualdad, extremos, entradas inválidas y escape de texto. El flujo elegido para la prueba es hipotético.
- **Órbitas** · Orbit history abre una copia privada o un proyecto propio. Elige un planeta, cambia AU y comprueba la previsualización. El test duplica la distancia del planeta 3 de Legacy, generación 2, y obtiene una razón de períodos √8. Verifica fase, resto de cuerpos y rechazo de intersecciones. En el navegador se cancela una edición de Saturno, se guardan 12 y 13 AU, se recarga y se restaura v0 como v3. Quedan cuatro versiones. Para localizar proyectos tras recargar, abre Orbit history → My systems. También se generó un sistema propio, se duplicó una distancia y se comprobó su recuperación desde My systems tras recargar. La galería de mundos sigue separada de las versiones orbitales.
- **Grupo** · Expeditions → Share snapshot → Join. Abrir la URL desde el segundo perfil autorizado. El guía propone la segunda parada. El otro perfil puede seguirlo o visitar una parada por su cuenta. scripts/beta-smoke.mjs compara notas distintas, pone la segunda sesión sin conexión cinco segundos, la recupera y verifica que la revocación cierra el enlace. Las pruebas unitarias cubren permisos, relevo del guía, caducidad y destino retirado.
- **Evidencia** · Para guardar artefactos, fija EVIDENCE a una carpeta local antes de ejecutar node scripts/beta-smoke.mjs. Para vídeo instala FFmpeg con node node_modules/playwright-core/cli.js install ffmpeg y define RECORD=1. GROUP_ONLY=1 omite las pruebas de órbita y clima. La grabación adjunta reúne dos perfiles con datos ficticios en una ejecución dedicada al grupo. Otra ejecución verificó el envío consentido de un informe con datos ficticios. Las capturas muestran 1200 × 800 y 390 × 844 con entrada táctil emulada.

## Persistencia y límites

research.mjs crea orbit_history, fieldbooks e itineraries al iniciar. Se añaden tablas y se conserva la estructura de worlds. Cada proyecto se identifica por propietario, semilla y generación. La combinación proyecto y versión evita sobrescrituras concurrentes. Una restauración crea otra fila. El modelo circular comprueba radios físicos de estrella y planetas hasta 100 AU. El tamaño visual, la separación comprimida y la superficie son ilustrativos. No hay integración gravitatoria ni recálculo del clima base al mover un planeta. El laboratorio sí usa la distancia activa.

## Riesgos antes de ampliar

| Prioridad | Reproducción y alcance | Frecuencia e impacto | Acción |
| --- | --- | --- | --- |
| Alta | Abrir la beta desde otro dispositivo. El servidor escucha en 127.0.0.1. | Por diseño, impide una ronda remota. | Preparar alojamiento aislado y control de acceso antes de invitar. |
| Alta | Reiniciar el proceso durante una sala activa. La presencia y el índice común residen en memoria. | Se aplica a cada reinicio por diseño. Las notas y versiones siguen en SQLite. | Persistir el estado de sala antes de escalar o usar varios procesos. |
| Media | Repetir la carga inicial con WebGL por software. En una ejecución se midieron 8,2 s y 14,7 s hasta retirar la pantalla inicial. | Una medición por tamaño, con dos pruebas en paralelo. No estima el rendimiento de usuarios reales. | Medir en dispositivos físicos y redes representativas. |

Quedan sin probar la migración en PostgreSQL, una cartera Phantom real, la accesibilidad con lector de pantalla y la carga concurrente de una ronda externa. No se cambió la configuración de Render, no se contrataron recursos y no se enviaron invitaciones.
