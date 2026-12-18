# TITAN Origins · expediciones cooperativas

Rama de desarrollo. La entrega V2.0 completa sigue pendiente.

## Cómo jugar

Con Node 22.13 o posterior, ejecuta `npm ci` y `npm start`. Abre http://localhost:3000 y pulsa **Launch App**. Para limitar el servidor a la máquina local configura TITAN_LOCAL=1 y APP_ORIGIN=http://127.0.0.1:3000 y abre esa dirección. Con otra URL, APP_ORIGIN debe coincidir con el origen exacto del navegador. La base local predeterminada es SQLite. En Render se conserva el requisito de DATABASE_URL para PostgreSQL.

1. En Mission Control selecciona Titán y **Expedition**. **Explore** mantiene la vista anterior. Los gigantes gaseosos y estrellas se excluyen del descenso.
2. Mantén W para acelerar o pulsa **Autopilot**. En órbita puedes acoplarte para repostar, desacoplarte y pulsar **Land**. Al aterrizar usa **Disembark**.
3. Pulsa **Extract** cerca de los cristales. Las reservas se regeneran cada 40 turnos. Acércate a un traje naranja y usa **Assist crew** con mineral disponible.
4. En **Console**, selecciona **Solar array** y pulsa **Place 4 m ahead**. Busca suelo libre fuera de la zona de aterrizaje. Tras un turno de 15 segundos, verifica el estado ON. Usa **Analyse sample** para avanzar en la investigación. Con 10 puntos el taladro obtiene más mineral.
5. Conduce junto al marcador amarillo mediante **Drive**. WASD controla la marcha y el giro. Shift permite correr, espacio salta, C alterna la cámara y H oculta la interfaz. También hay botones táctiles. Usa **Recover to ship** si pierdes la ruta.
6. Abre la misma dirección de expedición en otro perfil de navegador. Comprueba el chat y las instalaciones compartidas. **Save** espera confirmación de la base. Al recargar se recupera el estado. Regresa a menos de 5 m de la nave, pulsa **Board ship** y **Lift off**.

La identidad de invitado depende de una cookie HttpOnly independiente de Phantom. Borrar las cookies pierde el acceso a esa partida. Otra pestaña con la misma identidad sustituye la conexión anterior. No hay migración de partidas entre dispositivos. No se crean transacciones Web3.

## Arquitectura

- public/field.mjs reutiliza system.mjs y genera recursos y relieve en función del destino. Las dos vistas de Titán apuntan a la misma sala. La geometría, los depósitos, los índices ambientales, las muestras y las escalas de vuelo son aproximaciones de juego. No indican presencia de vida.
- public/scene.mjs dibuja con Three.js. Sectores de 40 m, cuadrícula móvil de 9 × 9, tres bandas de detalle y liberación de geometría al salir. El perfil ajusta resolución, malla cercana y sombras. Las rocas y la vegetación usan instancias.
- living.mjs recibe órdenes por WebSocket en /live. Valida origen, tamaño y frecuencia. El servidor calcula movimiento a 20 Hz y envía estados a 10 Hz. Los controles caducan tras 350 ms. El chat no se guarda. La beta aislada no habilita estas salas.
- simulation.mjs valida costes y distancias. Los edificios producen o consumen energía. Comida, camas y reservas condicionan población y obras. Los agentes eligen tareas mediante reglas. Al reabrir una sala se recuperan hasta 5760 turnos de economía, sin reconstruir cada desplazamiento.
- Una instancia Node mantiene las salas. La tabla adicional living_rooms guarda un documento por destino. Las escrituras se serializan dentro de la instancia cada cinco segundos, al desconectar y al solicitar guardado. Un fallo brusco puede perder avances aún sin confirmar. No ejecutar varias réplicas escritoras. Límites actuales de 128 conexiones totales, 64 salas cargadas y 256 identidades guardadas por destino. Sin rotación de identidades ni cuota global de almacenamiento. Requiere protección contra creación masiva de invitados antes de abrir al público.
- crew.mjs admite un servicio HTTPS compatible con Chat Completions mediante CREW_URL, CREW_MODEL, CREW_KEY y CREW_CALLS_PER_HOUR de 1 a 1000. Sin esas cuatro variables se desactiva. Límite por proceso, una petición simultánea, 160 tokens de salida, 10 s de espera. El proveedor recibe la pregunta y datos de simulación. Solo puede sugerir cuatro tareas durante dos turnos. La prueba usa un proveedor simulado. No se comprobó ningún modelo remoto.

## Verificación local

- `npm run build` valida 25 módulos. `npm test` ejecuta 24 pruebas. `npm audit --omit=dev` informó de cero vulnerabilidades conocidas en dependencias de ejecución.
- `npm run smoke` cubre catálogo, navegación, simulación, firmas Ed25519, rechazo de reutilización, galería, descarga 4K e interfaz móvil. `npm run expedition` cubre la beta anterior, privacidad, invitaciones, reconexión y revocación.
- `node scripts/living-check.mjs` usa SQLite aislado o TEST_DATABASE_URL con una base PostgreSQL de pruebas dedicada. Crea una sala aleatoria. Dos clientes verifican entrada manipulada, chat, vuelo, atraque, rover, extracción, ayuda, construcción, investigación, guardado, reinicio y regreso a órbita. Se probó con SQLite y PostgreSQL 19 local.
- `node scripts/living-browser.mjs` requiere Chrome. Comprueba la interfaz en dos contextos con SQLite, recarga y retorno a órbita. Comprueba límites del HUD en 390×844, 844×390, 1024×768, 2560×1440, 3440×1440 y 3840×2160. Las capturas locales quedan en data/. No equivale a probar dispositivos físicos.
- En Chrome 143, Windows, Ryzen 5 5500U con Radeon integrada y ANGLE D3D11, a 1280×800 en Medium, se midieron 301 callbacks de animación en 5,006 segundos en superficie estática. Objetivo de referencia de 60 Hz en escritorio. La medición no garantiza rendimiento sostenido, tiempos de GPU ni 4K a 60 Hz.

## Alcance pendiente

El sector explorable tiene radio de 100 m. El vuelo sigue una aproximación simplificada con acelerador y orientación. Faltan navegación interplanetaria libre con carga persistente, galaxias completas, cuevas y física avanzada. Los modelos procedurales articulados, el audio básico y la atmósfera no alcanzan la calidad AAA solicitada. Faltan animación esquelética completa, producción de recursos artísticos, misiones avanzadas, redes entre civilizaciones y validación de IA real. Quedan pendientes pruebas de carga, endurecimiento de acceso, recuperación entre dispositivos, comprobación en hardware móvil y despliegue. Mantener la rama separada de main hasta completar la validación de lanzamiento.

