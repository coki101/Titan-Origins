# Verificación técnica · 16 de diciembre de 2026

Render mostraba la revisión 19b44a5cd8a899978e04cecf8f0cf378166a9bfc activa. Respondieron con HTTP 200 /healthz, /, /app y /roadmap. El HTML público de las tres páginas y los módulos roadmap, deck, system, app, engine, archive y model coincidían con esa revisión tras normalizar saltos de línea. La inspección pública fue de lectura. Todas las pruebas con escrituras se realizaron en local. Ninguna marca del roadmap cambia con esta entrega.

## Hitos

En la columna inicial «verificado» indica que se comprobó la página o que el flujo existe en los archivos publicados y tiene una prueba local. No implica una sesión autenticada en producción. La segunda columna precisa las pruebas y límites.

| Hito | Inicial | Evidencia y estado de la rama |
|---|---|---|
| Web del proyecto | Verificado | HTTP 200, navegación web → roadmap → app y cambio de idioma en smoke |
| WebGL | Verificado | Motores y materiales, recorrido en Chrome con detección de errores de shaders |
| Sistema Solar | Verificado | 14 cuerpos en SOL, comprobación de posiciones y rotación |
| Semillas | Verificado | test/system.test.mjs y model.test.mjs, generación determinista |
| Phantom | Incompleto | Interfaz presente. Firma Ed25519 de prueba, rechazo de repetición y sesión local. Falta extensión real |
| Vistas del catálogo | Verificado | Seis originales y dos nuevas en smoke, sin reasignar identificadores |
| Titán y lagos | Verificado | Fichas y atmósfera en deck, superficie ilustrativa. Sin validación cartográfica independiente |
| Órbita y vuelo libre | Verificado | Controles de cámara, pausa y velocidad en smoke |
| Registro de descubrimientos | Verificado | Registro local de visitas y marcadores. Las observaciones privadas se añaden en la rama |
| Exportación 4K | Verificado | PNG descargado y comprobado a 3840 × 2160 |
| NASA | Verificado | Catálogo anterior y nuevas filas PSCompPars con incertidumbres en SOURCES.md |
| Química de Titán | Verificado | Apertura del laboratorio molecular. La prueba no valida resultados de investigación |
| Balance energético | Verificado | Control con teclado y reproducción de la ecuación |
| Lanzamiento Pump.fun | Bloqueado | token.mjs sin CA ni enlace oficial. Fuera de las operaciones autorizadas. No se emitieron activos |
| Comparación A/B | Incompleto | Implementado y probado localmente. 1361 W/m², 33 K, 30 % y 60 % dan 287,58 K y 254,34 K. B − A = −33,24 K |
| CSV | Incompleto | Descarga real y reproducción numérica con test/science.test.mjs |
| Planetas personalizados | Verificado | Presets y generación de planeta en smoke |
| Estrellas y lunas | Verificado | Masa, escala global, satélites y compatibilidad de semillas antiguas en system.test |
| Galería | Verificado | Guardado, colección y publicación explícita en SQLite temporal |
| Edición orbital | Incompleto | Duplicar el radio multiplica el período por √8. Pruebas de fase, colisiones y cuerpos intactos. Vista previa y cancelación móvil |
| Historial | Incompleto | Dos ediciones, recarga y restauración en V3 conservando V0–V2. Conflicto simultáneo rechazado. Aislamiento por propietario |
| Misiones originales | Incompleto | Menú y acciones disponibles. No se certificó el desbloqueo de todas las insignias en una sola sesión |
| Sistemas adicionales | Incompleto | GJ 1214 y K2-18 animados y búsqueda de K2-18 b en navegador |
| Expedición guiada | Incompleto | Observación de Titán, período y comparación final en TRAPPIST-1e |
| Itinerarios compartidos | Incompleto | Instantánea de ruta, lectura de invitado, caducidad y revocación verificadas localmente |
| Grupo | Incompleto | Dos contextos Chrome, presencia, seguimiento, desconexión, recarga, notas distintas y transferencia |

## Reproducción y límites

Seguir BETA.md. El esquema se crea de forma aditiva al arrancar. Las tablas flight_log, journeys y journals no modifican worlds ni weekly_scores. Las tablas invites, settings y reports se crean exclusivamente en la base de beta. No se ha ejecutado la migración en PostgreSQL. Revisar una copia de pruebas antes del despliegue. El entorno de prueba crea una base efímera y utiliza identidades y notas ficticias. Los enlaces de las grabaciones no sirven para participar.

Las pruebas de navegador cubren Chrome de escritorio y emulación táctil de 390 × 844. El primer render se mide hasta que aparece el título del destino. En la ejecución local de cuatro contextos consecutivos, el título apareció a los 5,89 s, 2,60 s, 2,49 s y 17,24 s respectivamente. El último contexto compartía recursos con la sesión del guía y la grabación. Investigar esta variación antes de ampliar. Los tiempos dependen de la compilación WebGL y la carga del equipo. No constituyen una prueba de rendimiento en móviles reales. Los datos orbitales, la escala visual y las estimaciones de temperatura tienen las limitaciones indicadas en la interfaz.

## Incidencias y decisión

| Prioridad | Frecuencia y efecto | Reproducción y resolución |
|---|---|---|
| Alta | Un bloqueo técnico observado al abrir la invitación en la misma pestaña | Con /app abierto, navegar al fragmento de la ruta. Faltaba la sala. Corregido con escucha de hashchange y cubierto por la prueba de dos sesiones |
| Media | Una discrepancia de la prueba de regresión | Abrir roadmap y contar las marcas. El test esperaba 17 y la revisión pública contiene 13. Se ajustó la prueba y se coteja la lista del diálogo con cada tarjeta |
| Media | Pendiente de comprobación en infraestructura externa | No hay un entorno remoto aislado habilitado en esta entrega. Antes de invitar, verificar PostgreSQL, HTTPS, revocación, capacidad, navegación móvil física y extensión Phantom en un entorno autorizado |

No se dispone de observaciones humanas. A, B y C tienen 0 éxitos de 0 intentos y 0 abandonos cada una. D tiene 0 parejas de 0 intentos y 0 abandonos. No hay porcentajes calculables ni prioridades basadas en usuarios. Recomendación provisional de mantener cerrada la convocatoria externa.
