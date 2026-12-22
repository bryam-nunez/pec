# Cómo se desarrolló PEC

[Repositorio del proyecto en GitHub](https://github.com/bryam-nunez/pec) · [Presentación en español](../README.md)

## Qué hace la herramienta

PEC reúne en un mapa las posiciones de los trenes que circulan por España, sus retrasos y los avisos de Renfe Cercanías. El [enunciado de la práctica](../assignment.md) plantea un centro de control de la red. La aplicación permite consultar esa visión general y pasar al detalle de un viaje concreto.

Por ejemplo, cuando varios trenes coinciden en una estación, el mapa los agrupa en un círculo. Al pulsarlo, la vista se amplía para facilitar la selección. La ficha del tren muestra el destino, la próxima parada y el recorrido disponible. El asistente de inteligencia artificial ocupa un espacio independiente para que el viajero pueda preguntar «¿Hay más trenes con retraso en esta zona?» sin perder de vista la ficha.

## Cómo se desarrolló

Vivo y trabajo en Alemania y estoy acostumbrado a tratar los temas técnicos en inglés. Por eso me resultó más natural utilizarlo para el código, la documentación técnica y el registro de decisiones del proyecto.

El desarrollo se organizó en etapas. Primero se preparó la cartografía y se grabaron posiciones reales de trenes. Después se incorporaron las actualizaciones en directo, la selección de trenes y la reconstrucción de trayectos. Sobre esas funciones se construyeron las consultas del asistente y el panel de monitorización.

### Qué necesitaba resolver para esta práctica

Una de las primeras decisiones fue definir quién iba a utilizar la aplicación. Para evaluar la práctica bastaba con que una persona pudiera abrir el mapa, explorar la red y hacer preguntas al asistente. Me interesaba que esa persona pudiera abrir dos pestañas, por ejemplo, para seguir un tren en Madrid mientras consultaba las incidencias de Barcelona. Las dos debían recibir las mismas posiciones en directo, pero una petición como «muéstrame solo los trenes con retraso» debía modificar únicamente el mapa desde el que se había hecho.

Esa distinción entre **compartir los datos y mantener separadas las acciones** marcó el diseño. Un único servidor mantiene la última información de la red. Cada pestaña conserva sus filtros, el tren seleccionado y la conversación. El servidor de PEC procesa los mensajes de cada petición y envía al proveedor de IA el contexto necesario para responder, pero no guarda un historial de conversaciones. Al recargar la pestaña se pierde el chat.

Tomé esa decisión también por privacidad. Al preguntar por una conexión, una persona puede revelar dónde vive o a qué hora suele viajar. Para responderle no necesito conservar esos datos en el servidor. Esta decisión favorece la minimización de datos y la limitación del plazo de conservación, dos principios del [artículo 5 del Reglamento General de Protección de Datos (RGPD)](https://boe.es/buscar/doc.php?id=DOUE-L-2016-80807&lang=es). El proveedor de IA recibe los mensajes y puede aplicar sus propios plazos de conservación.

Para la entrega opté por ejecutar PEC en el equipo de quien lo utiliza. Dejé [dos formas de instalarlo](../README.md#instalación). Con Docker Compose se puede probar la aplicación sin preparar el entorno de desarrollo. Para trabajar en el código utilicé Vite+, que me permitía ver los cambios al guardar. En ambos casos se utiliza el mismo proceso para preparar el mapa y los horarios. Si necesitara acceder desde fuera, una opción sería desplegar PEC en un clúster de Kubernetes (K8s) detrás de un controlador de entrada (_Ingress Controller_) como Traefik. Lo configuraría para exigir el inicio de sesión mediante un servicio de autenticación externo antes de permitir el acceso a PEC.

Si configurara una única credencial de acceso (_token_) en el servidor de PEC, todas las personas que iniciaran sesión consumirían la misma cuota. En una empresa, conectaría PEC a la API corporativa de acceso a modelos de lenguaje (_LLM Gateway_) para que la empresa pudiera autorizar modelos y fijar límites de consumo por equipo. Si cada persona tuviera su propio _token_, podría introducirlo en su pestaña, indicando también la dirección HTTPS pública de la API. Si la empresa quisiera limitar las opciones, podría configurar en el servidor las direcciones autorizadas.

Para ofrecer PEC al público habría que definir, entre otras cosas, qué puede consultar cada persona y cómo repartir y limitar ese consumo.

### Qué tenía sentido guardar

Antes de añadir una base de datos me pregunté qué información tendría que recuperar al volver a abrir la aplicación al día siguiente. El mapa y los horarios sí merecían conservarse en disco. Como PEC ya dependía de varias fuentes externas, quería evitar tener que suscribirme a otra API solo para mostrar el mapa. Por eso opté por descargar la cartografía de España una vez y consultarla desde el propio equipo. Preparar los horarios de antemano también permite buscar las paradas de un tren en local. Ambos se pueden actualizar por separado cuando cambia la fuente.

La pregunta que guía el diseño de PEC es «¿qué está pasando ahora en la red?». Si apago el servidor y lo vuelvo a encender una hora después, recuperar la última posición que guardé de un tren podría dar al viajero una impresión equivocada. Al arrancar, PEC se suscribe al flujo de datos en directo de RadarDeTrenes mediante eventos enviados por el servidor (SSE). En mis pruebas, la primera actualización tardó como máximo 20 segundos en llegar. Con ella, PEC ya podía volver a mostrar las posiciones de los trenes en el mapa.

¿Y si alguien pregunta por el pasado? Depende del detalle que necesite. Para responder a «¿qué tal fue la puntualidad el último mes?», PEC consulta las estadísticas que RadarDeTrenes ofrece a través de su interfaz de programación (API). Puede hacerlo incluso el primer día de uso, sin haber observado un solo tren durante ese mes. En cambio, para saber si los retrasos han aumentado en los últimos quince minutos, PEC compara muestras que acumula en memoria. Tras un reinicio hay que esperar a reunir de nuevo ese intervalo.

Por eso decidí **prescindir de una base de datos propia**. PEC mantiene información temporal mientras funciona, pero sus funciones principales pueden recuperarse al reconectar con las fuentes externas. Para esta práctica, conservar un historial propio habría supuesto duplicar parte de los datos que ya ofrece el proveedor y asumir la tarea de mantenerlos al día. A cambio, las consultas históricas dependen de la disponibilidad y del nivel de detalle de su API.

Si mañana quisiera reconstruir lo que mostraba el mapa a las ocho de esta mañana, las estadísticas mensuales serían insuficientes. Para ofrecer esa función tendría que decidir con qué frecuencia guardar posiciones, cuánto tiempo conservarlas y cómo señalar los periodos en los que se perdió la conexión.

### Cómo evitar que una pregunta genere decenas de peticiones

Antes de integrar el asistente de IA, ya me preocupaba el volumen de peticiones que iba a generar. A las consultas habituales del mapa y de las fichas de los trenes se sumarían las que el asistente hiciera a las API ferroviarias y a servicios como Trenalia mediante el protocolo MCP. Una sola pregunta podía desencadenar varias llamadas seguidas. Quería evitar que, al superar el límite de peticiones de un proveedor, este empezara a rechazar también las consultas de quien estaba usando el mapa.

Por eso diseñé desde el principio una cola y una caché compartidas para las consultas ferroviarias del mapa y del asistente. Así podía reutilizar respuestas, regular el ritmo de las llamadas y dar prioridad a las acciones directas del viajero.

Una pregunta breve como «¿qué trenes llevan más retraso?» puede referirse a cientos de trenes. Si el asistente consultara la ficha de cada uno, una sola pregunta podría agotar la cuota del proveedor y dejar esperando a quien acaba de pulsar sobre un tren. Por eso decidí que el modelo pudiera pedir una operación concreta y que **PEC decidiera qué datos utilizar y cuándo salir a la red**.

Para ordenar los trenes por retraso basta con leer las posiciones y los retrasos que ya alimentan el mapa. PEC mantiene una conexión abierta con RadarDeTrenes y recibe las actualizaciones a medida que se producen. Si abro diez pestañas, cada una se conecta a PEC y las diez comparten una sola suscripción al proveedor. Responder a la pregunta sobre retrasos requiere comunicarse con el modelo de IA, pero no genera ninguna petición adicional al servicio ferroviario.

Con los [avisos de Cercanías](../.backlog/tasks/task-101%20-%20Share-official-alerts-across-live-tabs-and-AI-using-SSE.md) encontré una limitación distinta. Renfe publica un archivo que hay que consultar periódicamente. Mientras hay pestañas escuchando, PEC se encarga de consultarlo y distribuye el resultado mediante SSE. Así, abrir otra pestaña no pone en marcha otro ciclo de consultas a Renfe. El asistente también puede aprovechar los avisos ya recibidos.

Para conocer las paradas previstas de un tren, PEC busca primero en los horarios descargados. En una de las [pruebas con datos reales](passenger-journeys.md), tras excluir seis servicios de autobús y tres trayectos mixtos, quedaron 336 registros. Pudimos resolver **320 de los 336 casos en el propio equipo**. Solo 16 necesitaron una consulta al proveedor. Este resultado corresponde a las paradas de esa muestra. Dibujar la vía entre ellas planteó un problema diferente, que explico más adelante.

Cuando hace falta salir a la red, PEC aplica dos medidas complementarias.

- **Reutilizar respuestas recientes.** Si abro una ficha a las 14:00 y medio minuto después pregunto al asistente por las mismas paradas, ambos pueden utilizar la [misma copia temporal](../.backlog/tasks/task-021%20-%20Share-cached-journeys-with-bounded-stale-fallback.md). Al cumplirse un minuto, la siguiente consulta intenta actualizarla. Si falla la conexión, PEC puede mostrar la copia anterior con una advertencia hasta que cumpla cinco minutos.
- **Regular el ritmo de las consultas.** Si la ficha y el asistente piden las mismas paradas antes de recibir respuesta, la [cola de peticiones](../.backlog/tasks/task-020%20-%20Share-queued-railway-data-requests-across-passengers-and-AI-tools.md) reúne ambas solicitudes en una. Cuando hay varias pendientes, da preferencia a las acciones directas del viajero y reserva turnos para el asistente. Entre dos consultas de paradas deja al menos 200 milisegundos. Si el proveedor pide una pausa por exceso de peticiones, PEC respeta el tiempo indicado antes de volver a intentarlo.

Estos límites se aplican dentro de cada servidor de PEC. Si se desplegaran varias copias detrás de una misma dirección de red, cada una llevaría su propia cuenta y entre todas podrían superar la cuota del proveedor. Ese sería otro aspecto que habría que revisar antes de ampliar el servicio.

### Cómo influyó el trabajo con agentes de IA en la elección de tecnologías

Desde el principio quise que los agentes de IA participaran en el desarrollo de PEC. Los utilicé para explorar alternativas, escribir gran parte del código, preparar pruebas y redactar documentación. Yo definía el comportamiento esperado, discutía las propuestas con el agente y comprobaba el resultado en la aplicación.

Me preocupaba que, a medida que avanzara la práctica, se acumulara código generado que pareciera correcto al probar cada función por separado, pero que hiciera cada vez más difícil entender y modificar el conjunto. Por ejemplo, un agente podría conseguir que la ficha de un tren mostrara las paradas añadiendo una llamada directa a Renfe. En pantalla vería exactamente lo que había pedido. Para descubrir que esa llamada se saltaba la cola y la caché que acababa de diseñar, tendría que revisar cómo se había obtenido el dato.

Esa posibilidad influyó tanto en la elección de las tecnologías como en la organización del proyecto. **Quería que el propio entorno de desarrollo detectara los errores que yo ya sabía describir con precisión.** Así, el agente podría corregirlos antes de entregarme el cambio y yo podría dedicar más tiempo a comprobar si habíamos resuelto el problema del viajero.

#### Un mismo lenguaje para el mapa y el servidor

Elegí **TypeScript** porque quería que la comprobación estática de tipos formara parte habitual de cada cambio. En Python también podía utilizar anotaciones y un verificador de tipos, pero prefería trabajar con el modo estricto de TypeScript desde el principio. También consideré Rust. Para esta práctica quería dedicar el tiempo a la lógica ferroviaria y a la interfaz, sin tener que razonar además sobre las reglas de propiedad y préstamo de memoria de Rust.

La interfaz web que pedía el enunciado terminó de decidir la elección. Con TypeScript podía utilizar el mismo lenguaje en el navegador y en el servidor y compartir entre ambos la [definición de los datos de un tren](../app/interfaces/fleet.ts). Por ejemplo, el retraso puede ser un número entero o un valor desconocido. Si una función espera un número, el verificador me obliga a resolver qué hacer cuando falta el dato. Decidir si ese tren debe aparecer al pedir «solo trenes puntuales» sigue siendo una decisión mía.

Para la interfaz elegí **React** por la amplitud de su comunidad, la documentación y la cantidad de ejemplos e integraciones disponibles. Eso me facilitaba encontrar referencias con las que contrastar las propuestas de los agentes. En PEC, al seleccionar un tren, la ficha y el mapa tienen que seguir mostrando el mismo tren aunque llegue una nueva actualización. React me permitió expresar ambas vistas a partir de una selección común.

#### Hacer explícitos los pasos con Effect

Quería probar **Effect** para aplicar la programación funcional de forma más sistemática. Me interesaba poder leer una función de arriba abajo y reconocer qué recibe, qué transformaciones aplica, dónde puede fallar y qué servicios necesita para ejecutarse.

La [consulta de un trayecto](../app/backend/pipelines/read-journey.ts) muestra por qué me resultó útil. Primero se busca el tren y se solicitan los detalles de su recorrido. Mientras la petición espera en la cola, puede llegar otra actualización de la red. Antes de devolver la ficha, el programa vuelve a comprobar que los detalles corresponden al viaje actual. Si el viaje ha cambiado, conserva la información en directo y descarta los detalles anteriores.

El código que describe esos pasos declara que necesita un servicio capaz de consultar el viaje. Otra parte del programa le proporciona ese servicio al ejecutarlo. Esta técnica se llama **inyección de dependencias**. También la utilicé para [alternar entre la fuente en directo y una grabación](../.backlog/tasks/task-047%20-%20Centralize-Effect-execution-and-organize-backend-operators-by-capability.md). Así pude repetir una prueba con los mismos trenes y comparar dos versiones del programa sin esperar a que volviera a darse la misma situación en la red.

#### Un entorno común para el agente y para mí

Después de una primera versión difícil de mantener, preferí aprovechar herramientas existentes y configurar sus reglas antes de escribir comprobaciones propias. Elegí **Vite+** porque reúne bajo un mismo comando, `vp`, el servidor de desarrollo, el formateador, el análisis del código, la comprobación de tipos y las pruebas. En el editor, la integración con los servidores de lenguaje (LSP) permite recibir indicaciones mientras se escribe. Tanto el agente como yo podíamos ejecutar `vp check` para comprobar el resultado con la configuración del proyecto, independientemente del editor utilizado.

### Cómo convertí las decisiones de diseño en comprobaciones automáticas

Volvamos al ejemplo de la ficha que consultaba directamente a Renfe. ¿Cómo podía impedir que un agente introdujera ese atajo en una sesión nueva, aunque desconociera la conversación en la que habíamos acordado utilizar una cola?

El primer paso fue dar un significado concreto a la ubicación de cada archivo. Esta es una selección de las [carpetas del servidor](../app/backend/) que intervienen en una consulta ferroviaria.

```text
app/backend/
├── pipelines/                   Orden de los pasos de una consulta
├── operators/railway/
│   ├── pure/                    Cálculos con los datos recibidos
│   └── effectful/
│       ├── provider/            Acceso a los proveedores
│       ├── queue/               Turnos y límites de las peticiones
│       └── cache/               Reutilización de respuestas
└── runtime/                     Conexión de los servicios y ejecución
```

La ruta del archivo determina qué reglas se le aplican. Por ejemplo, una función de `pure/` que calcula una distancia debe poder repetir el cálculo con las mismas coordenadas y obtener el mismo resultado. Si necesita la hora, debe recibirla como dato. Leer el reloj por su cuenta introduciría una dependencia que quien revisa la función podría pasar por alto.

Para comprobar esas reglas combiné dos herramientas.

- **Oxlint** analiza el código sin ejecutarlo. Configuré [qué módulos puede importar cada carpeta](../rules/boundaries.ts). Si el agente intenta importar en la consulta del trayecto el módulo que se conecta al proveedor, el análisis señala el error. También fijé [límites de tamaño y complejidad](rules.md#size-and-complexity), entre ellos 50 líneas por función y tres niveles de bloques anidados. Son criterios prácticos para detectar cuándo conviene revisar una función que está creciendo.
- **ast-grep** permite buscar patrones en la estructura del programa. La restricción anterior dejaba una posibilidad abierta. En JavaScript se puede hacer una petición con `fetch` sin importar ningún módulo. Por eso añadí una [regla que reconoce esa llamada](../rules/ast-grep/effect/capabilities.yaml) y la rechaza si aparece directamente en la consulta del trayecto. El acceso a la red corresponde a una implementación como la que está en `provider/implementations/`.

También usé ast-grep para dar continuidad al estilo funcional que estaba aprendiendo. Una [regla de composición](../rules/ast-grep/effect/pipeline.yaml) comprueba que las cadenas de operaciones de Effect que reconoce en `pipelines/` partan de la entrada declarada y devuelvan el resultado que se ha construido. [Otra regla](../rules/ast-grep/effect/execution.yaml) reserva para `runtime/` la ejecución de esos programas y la asignación de sus dependencias en la aplicación. Las pruebas pueden ejecutarlos por separado. Para comprobar las propias reglas guardé [ejemplos de código que deben aceptar y rechazar](../tests/rules/).

### Cómo convertí los controles de calidad en una condición para hacer un _commit_

Una vez definidas las reglas, quedaba un problema práctico. Si para aplicarlas tenía que acordarme de ejecutar varios comandos o pedirle a cada agente que lo hiciera, el resultado seguía dependiendo de la disciplina de quien estuviera trabajando ese día. Elegí un punto por el que pasaban todos los cambios que quería conservar en el historial del proyecto, el momento de hacer un _commit_ en Git.

Git permite ejecutar programas automáticamente en momentos concretos de ese proceso. Se conocen como _hooks_ y pueden interrumpir la operación si detectan un problema. Para gestionarlos elegí la herramienta **pre-commit**. En [un único archivo de configuración](../.pre-commit-config.yaml) se puede leer qué se comprueba, sobre qué archivos y en qué momento. Así pude aplicar las mismas reglas desde la terminal y desde mi cliente de Git, LazyGit, independientemente de qué agente hubiera escrito el código.

#### Primer control · Qué cambio entra en el historial

Cuando selecciono los archivos e intento registrar el cambio, Git activa el _hook_ `pre-commit`. En PEC lo configuré para que hiciera cuatro comprobaciones.

1. **Formato, análisis y tipos.** Vite+ revisa los archivos seleccionados y aplica las correcciones automáticas disponibles. Si modifica un archivo, el intento se detiene para que pueda revisar la corrección y decidir si la incluyo.
2. **Arquitectura.** ast-grep comprueba la estructura del código TypeScript. Si cambio las propias reglas o sus ejemplos, también se ejecutan las pruebas de esas reglas. Así puedo detectar si una modificación deja pasar un caso que antes se rechazaba.
3. **Comportamiento.** Se ejecutan [todas las pruebas de la aplicación](../.backlog/tasks/task-048%20-%20Enforce-injected-external-capabilities-and-gate-commits-on-application-tests.md), incluso cuando solo cambia la documentación. Acepté ese tiempo de espera porque un cambio pequeño en una función compartida puede afectar tanto al mapa como al asistente.
4. **Preparación del mensaje.** Se comprueba que exista el archivo local donde el agente prepara el borrador del mensaje. El contenido se revisa en el siguiente paso.

En el ejemplo de la ficha, la comprobación de arquitectura detectaría la llamada directa al proveedor. Las pruebas permiten comprobar qué ocurre cuando dos peticiones coinciden. Una [prueba de comportamiento](../app/backend/operators/railway/effectful/railway-data.test.ts) simula que el asistente pide el recorrido de un tren y el viajero lo solicita 100 milisegundos después. Comprueba que ambos reciben el resultado y que el proveedor simulado recibe una sola petición.

#### Segundo control · Cómo queda explicado el cambio

Quise aplicar la misma disciplina al historial. Al revisar semanas después una lista de cambios, mensajes como «arreglos» me obligarían a abrir cada uno para averiguar qué había ocurrido. Por eso, una vez que termino de editar el mensaje, Git activa otro _hook_, `commit-msg`. Este ejecuta **Commitlint** con las reglas de **Conventional Commits**. Aunque el código haya superado todas las pruebas, el mensaje todavía puede bloquear el _commit_.

Por ejemplo, Git rechazaría «arreglos» con esta configuración. En cambio, aceptaría `fix: evitar consultas duplicadas al abrir la ficha de un tren`. El prefijo identifica una corrección y el resto explica qué problema resuelve. Para una función nueva utilizaría `feat` y para un cambio de documentación, `docs`.

El límite de esta comprobación se ve con un ejemplo sencillo. `fix: arreglos` también cumple el formato y sigue diciendo muy poco. Por eso pido al agente que explique en el borrador qué problema resolvimos y por qué tomamos esa decisión. A mí me corresponde contrastarlo con los cambios, corregirlo y asumir la responsabilidad de lo que registro. Los controles son locales y dependen de que estén instalados y activos en cada copia del repositorio.

### Cómo enseñé a los agentes a trabajar conmigo

Los controles de Git entran en juego al final de un cambio. Mucho antes de llegar a ese punto, me encontré con otra dificultad. El agente podía escribir código más deprisa de lo que yo conseguía entenderlo. Me ocurrió al aprender Effect mientras desarrollaba PEC. Si dejaba que el agente completara varias funciones de una vez, después tenía que reconstruir todas las decisiones que había tomado para poder seguir trabajando.

Para evitar tener que explicar en cada sesión cómo quería colaborar, guardé en el repositorio tres guías breves de trabajo, conocidas como _skills_. Son archivos de texto que puedo leer, modificar y versionar junto al código. El archivo [AGENTS.md](../AGENTS.md) indica al agente de programación cuándo utilizar cada una.

- [Programación en pareja](../.agents/skills/pair-programming/SKILL.md). Primero acordamos un comportamiento observable. El agente prepara una prueba, implementa el cambio y me muestra el resultado con el mismo ejemplo. Cuando ya entiendo esa parte del programa, puedo autorizar que agrupe varios pasos para ese cambio concreto.
- [Explicaciones visuales](../.agents/skills/show-me/SKILL.md). Cuando me costaba seguir cómo llegaba la posición de un tren hasta el mapa, me resultaba más útil ver el recorrido de un solo dato en la terminal que leer varios archivos completos. Esta guía recoge cómo combinar esquemas pequeños con frases que expliquen qué ocurre en cada paso.
- [Preparación del mensaje de cambio](../.agents/skills/prepare-commit/SKILL.md). El agente examina las diferencias y prepara un borrador que explica qué problema se ha resuelto. Al abrir el mensaje en LazyGit puedo revisarlo y editarlo sin empezar de cero.

Esta distinción me resultó especialmente útil al decidir dónde escribir cada regla. Pedir al agente que explique por qué se hizo un cambio pertenece a una guía de trabajo. Exigir que el mensaje tenga un formato concreto es algo que puedo comprobar automáticamente con un _hook_.

### Cómo mantuve el seguimiento de las tareas con Backlog.md

Al retomar el trabajo después de una pausa, necesitaba saber qué habíamos acordado, qué se había probado y qué seguía pendiente. Elegí **Backlog.md** porque guarda [las tareas en el propio repositorio](../.backlog/tasks/) como archivos de texto. Puedo consultarlas en un tablero y el agente puede leerlas y actualizarlas desde la terminal. Así, al cambiar de sesión o de agente, ambos podemos partir del mismo registro.

La [tarea 77 sobre los trenes puntuales](../.backlog/tasks/task-077%20-%20Show-only-on-time-trains-from-chat.md) ilustra cómo lo utilicé. Al pedirle al asistente de PEC que mostrara solo los trenes puntuales, respondía que había aplicado el filtro, pero en el mapa aparecían todos. Para corregirlo, primero hubo que precisar qué significaba «puntual». Decidí incluir los trenes en hora y los adelantados, y excluir tanto los retrasados como aquellos cuyo retraso se desconocía.

Ese acuerdo quedó escrito en la tarea como criterio de aceptación. En la misma ficha se pueden consultar los archivos modificados y el resultado de la prueba en el navegador con cuatro trenes ficticios. Quien revise el proyecto puede seguir el recorrido desde la petición original hasta la comprobación en pantalla sin tener que reconstruir nuestra conversación.

### Pruebas unitarias

Con Vitest comprobé cada comportamiento por separado, con datos controlados y casos límite. Guardé las pruebas junto al código que verifican, por ejemplo, `stations.test.ts` junto a `stations.ts`. Así, al modificar una función, tanto el agente como yo podíamos localizar enseguida los ejemplos de uso y comprobar qué comportamiento debíamos preservar.

### Los últimos retoques de la interfaz

Cuando ya funcionaban todas las piezas, dediqué las últimas iteraciones a pulir el aspecto de la aplicación. Quería que el mapa siguiera siendo el protagonista. Probé varios diseños, ajusté el grosor de la letra y el tamaño de los botones y di a los paneles un acabado de cristal translúcido.

## Principales dificultades

**Resolver contradicciones entre las fuentes.** El tren 75517 figuraba en directo con destino a El Escorial, pero la lista de paradas terminaba en Madrid-Chamartín. Allí empezaba otro servicio con el mismo vehículo. Unir ambos trayectos habría dado por hecho que el viajero podía seguir a bordo. Tras [estudiar estos casos](passenger-journeys.md), decidí conservar el destino anunciado en directo y marcar la lista de paradas como parcial.

**Reconstruir el recorrido entre estaciones.** Al ver varias vías paralelas en MapLibre, entendí por qué elegir la más cercana podía llevar al tren en sentido contrario. Al comparar recorridos, comprobar el orden de las paradas y consultar mapas más detallados, [pasamos de cubrir 87 a 117 de los 135 huecos](../.backlog/tasks/task-033%20-%20Recover-long-distance-links-using-route-evidence-and-check-map-detail.md) en una muestra de larga distancia. Encontrar un trazado posible no demuestra que el tren circulara por esa vía. Por eso el mapa distingue las estimaciones con líneas discontinuas.

**Conseguir que el mapa cargara con varias pestañas abiertas.** Al abrir una tercera pestaña, el mapa se quedaba cargando. Cada pestaña mantenía dos conexiones abiertas, una para los trenes y otra para los avisos. En el navegador de la prueba, las seis conexiones ocupadas dejaban las peticiones del mapa en espera. Al cerrar dos pestañas, el mapa apareció. Esa prueba me dio la pista para cambiar el comportamiento. Ahora, cuando una pestaña queda oculta, libera ambas conexiones. Al volver a ella recibe las posiciones y los avisos actuales, y conserva sus filtros y su conversación.

**Evitar que el asistente confundiera una coincidencia con una causa.** Que varios trenes se retrasen al acercarse a una estación puede indicar dónde investigar. Para saber si hay una incidencia confirmada, el asistente puede consultar los avisos oficiales de Renfe Cercanías. Las estimaciones de Trenalia se identifican por separado. Aprendí que mostrar de dónde sale una respuesta es tan importante como darla, sobre todo cuando el viajero tiene que decidir si cambia de plan.
