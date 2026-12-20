# Cómo se desarrolló PEC

[Repositorio del proyecto en GitHub](https://github.com/bryam-nunez/pec) · [Presentación en español](../README.es.md)

## Qué hace la herramienta

PEC reúne en un mapa las posiciones de los trenes que circulan por España, sus retrasos y los avisos de Renfe Cercanías. El [enunciado de la práctica](../assignment.md) plantea un centro de control de la red. La aplicación permite consultar esa visión general y pasar al detalle de un viaje concreto.

Por ejemplo, cuando varios trenes coinciden en una estación, el mapa los agrupa en un círculo. Al pulsarlo, la vista se amplía para facilitar la selección. La ficha del tren muestra el destino, la próxima parada y el recorrido disponible. El asistente de inteligencia artificial ocupa un espacio independiente para que el viajero pueda preguntar «¿Hay más trenes con retraso en esta zona?» sin perder de vista la ficha.

## Cómo se desarrolló

El desarrollo se organizó en etapas. Primero se preparó la cartografía y se grabaron posiciones reales de trenes. Después se incorporaron las actualizaciones en directo, la selección de trenes y la reconstrucción de trayectos. Sobre esas funciones se construyeron las consultas del asistente y el panel de monitorización.

Grabar las posiciones resolvió una dificultad práctica. Mientras se investigaba un error, el tren seguía avanzando y el problema podía desaparecer. Al reproducir una grabación se podían comparar dos versiones del programa en las mismas condiciones.

### Elección de tecnologías

- **TypeScript** permite distinguir en el código un retraso de cero minutos de un dato desconocido. Esa diferencia es fundamental al contar y filtrar los trenes puntuales.
- **Effect** separa la obtención de las posiciones de su validación y publicación. Esto permitió [alternar entre la fuente en directo y una grabación](../.backlog/tasks/task-047%20-%20Centralize-Effect-execution-and-organize-backend-operators-by-capability.md) sin duplicar el procesamiento.
- **React** mantiene la ficha, los recuentos y los filtros sincronizados con los datos que recibe el navegador. El servidor distribuye cada actualización de RadarDeTrenes a las pestañas conectadas mediante eventos enviados por el servidor (SSE).

### Desarrollo asistido por IA y controles de calidad

Utilicé asistentes de programación para explorar alternativas, escribir gran parte del código, preparar pruebas y redactar documentación. Mi responsabilidad fue definir el comportamiento esperado, revisar las propuestas y comprobar el resultado en la aplicación.

Tras una primera versión difícil de mantener, simplifiqué el entorno de desarrollo y trasladé varias reglas de calidad a comprobaciones automáticas. Oxlint controla las dependencias entre las partes del programa. La herramienta ast-grep analiza la estructura del código y detecta, por ejemplo, si una función intenta ejecutar una operación externa fuera del lugar previsto. Estas [comprobaciones se ejecutan antes de registrar los cambios en Git](../.backlog/tasks/task-048%20-%20Enforce-injected-external-capabilities-and-gate-commits-on-application-tests.md), junto con las pruebas de la aplicación.

Un fallo del asistente ilustra por qué también hizo falta comprobar el resultado en pantalla. Al pedirle que mostrara solo trenes puntuales, respondía que había aplicado el filtro, pero lo que hacía era eliminar todos los filtros. La corrección consistió en darle una acción específica que incluyera los trenes en hora y los adelantados, y excluyera los retrasados y los de retraso desconocido. Una [prueba con cuatro trenes ficticios](../.backlog/tasks/task-077%20-%20Show-only-on-time-trains-from-chat.md) permitió verificar en el navegador qué tren quedaba visible.

## Qué hacer cuando las fuentes discrepan

Una captura contenía 345 registros de trenes y solo 331 números distintos. El 71872 aparecía tres veces. Para abrir la ficha correcta, PEC conserva un identificador interno y muestra al viajero el número que reconoce.

El tren 75517 planteó un problema diferente. La información en directo indicaba que iba de Guadalajara a El Escorial, pero la lista de 19 paradas terminaba en Madrid-Chamartín. En los horarios de Renfe aparecía un segundo servicio que empezaba allí. Coincidían la estación, la hora y el vehículo asignado. Al unir las dos listas se obtenían 30 paradas y se llegaba a El Escorial.

Que dos servicios utilicen el mismo vehículo no garantiza que el pasajero pueda seguir a bordo. El [estudio de los trayectos](passenger-journeys.md) llevó a adoptar una regla para toda la aplicación. **La información en directo define el viaje. Las demás fuentes lo completan.** En este caso, la ficha conserva El Escorial como destino e indica que la lista de paradas es parcial.

## Cómo se evaluó el trazado de las rutas

Para dibujar las vías elegí MapLibre y un mapa que se descarga previamente en formato PMTiles. Así podía ampliar la imagen y examinar la red sin pedir un mapa nuevo a un servicio externo en cada consulta.

Al revisar capturas de pantalla veía casos en los que el recorrido parecía evidente y el programa dejaba un hueco. En una estación con varias vías paralelas, por ejemplo, elegir la más cercana podía llevar al tren en la dirección equivocada. Decidí [comparar los recorridos posibles](../.backlog/tasks/task-032%20-%20Rank-competing-tracks-for-commuter-and-long-distance-gaps.md) teniendo en cuenta el orden de las paradas, la distancia y los giros necesarios.

Para medir el efecto de cada cambio, repetimos las pruebas sobre los mismos 135 huecos interiores de una muestra de larga distancia.

| Qué cambiamos en cada prueba                           | Huecos que pudimos trazar siguiendo vías del mapa |
| ------------------------------------------------------ | ------------------------------------------------: |
| Punto de partida                                       |                                         87 de 135 |
| Comparamos recorridos alternativos                     |                                        102 de 135 |
| Comprobamos la secuencia completa de paradas           |                                        108 de 135 |
| Detectamos tramos que retrocedían sobre sí mismos      |                                        114 de 135 |
| Consultamos un mapa más detallado en los casos dudosos |                                        117 de 135 |

En otra muestra, de Cercanías, llegamos a 1.209 de 1.213 huecos, un 99,67 %. **Ese porcentaje mide la cobertura de los huecos de la muestra.** Para verificar la vía real habría que contrastar cada estimación con un registro independiente del recorrido. Además, el cálculo excluye los viajes para los que faltaba todo el trazado. En la muestra de larga distancia eran 25 de 108 trenes.

La [última revisión de larga distancia](../.backlog/tasks/task-033%20-%20Recover-long-distance-links-using-route-evidence-and-check-map-detail.md) dejó 18 huecos sin resolver. En la aplicación, los tramos estimados se distinguen con líneas discontinuas y la ficha avisa cuando el recorrido está incompleto.

## Funciones y límites del asistente

Ante la pregunta «¿Dónde se están acumulando los retrasos?», el asistente puede pedirle a PEC que busque estaciones que figuren como próxima parada de al menos dos trenes con más de quince minutos de retraso. El cálculo lo hace el programa. El asistente interpreta la pregunta y explica el resultado.

Esa coincidencia da una pista de dónde mirar. Para averiguar si hay una incidencia publicada, el asistente puede consultar los avisos oficiales de Renfe Cercanías. También puede consultar estimaciones de Trenalia. Es importante distinguir ambas fuentes porque varios retrasos simultáneos pueden tener causas diferentes.

Otras preguntas, como «¿Cómo reclamo un retraso?», requieren consultar documentación. Utilicé una técnica llamada generación aumentada por recuperación, conocida como RAG. El sistema recupera información pertinente antes de redactar la respuesta y muestra la referencia para que el viajero pueda contrastarla. La documentación disponible cubre reclamaciones, asistencia a viajeros y el funcionamiento de PEC. Queda pendiente incorporar manuales oficiales de operación ferroviaria.

La compatibilidad con los formatos de OpenAI y Anthropic permite cambiar de modelo sin rehacer la aplicación. PEC controla qué consultas puede hacer el modelo. Incluso para Trenalia, la única conexión mediante el protocolo MCP, [seleccioné las operaciones permitidas](../.backlog/tasks/task-105%20-%20Discover-and-call-approved-Trenalia-MCP-tools-in-chat.md). Una cola da prioridad a las consultas directas del viajero y una memoria temporal permite reutilizar respuestas recientes.

## Despliegue y monitorización

Diseñé PEC para una persona que puede abrir varias pestañas. Cada pestaña conserva su mapa y su conversación. El servidor de PEC no guarda el historial de mensajes, aunque el proveedor de IA recibe el contexto necesario para responder.

Para este uso decidí prescindir de una base de datos. A cambio, al reiniciar el servidor se pierden las mediciones acumuladas. Si alguien pregunta por la puntualidad del último mes, PEC recurre a estadísticas históricas publicadas por el proveedor.

El panel de monitorización permite distinguir cuánto tiempo pasó una consulta en la cola y cuánto tardó el proveedor en contestar. Muestra errores, interrupciones y consumo de IA cuando el modelo lo comunica. Las gráficas cubren hasta 24 horas. Con Docker pude empaquetar la aplicación para ejecutarla en otro equipo y mantener separados los mapas y horarios, que se actualizan a otro ritmo.
