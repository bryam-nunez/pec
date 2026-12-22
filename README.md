**Español** | [English](README.en.md)

# PEC

PEC es un mapa de los trenes que circulan por España que puedes alojar en tu propio equipo. Busca una estación, sigue un tren y consulta su retraso. El asistente de IA opcional responde a preguntas sobre la red y puede modificar el mapa de la pestaña actual.

**[Memoria del proyecto](docs/memoria.md)** · Cómo se desarrolló PEC, qué decisiones se tomaron y qué revelaron las pruebas.

**Cada instalación está pensada para una persona que usa una o varias pestañas.** Mantén el acceso privado. PEC no tiene inicio de sesión ni aísla a los usuarios entre sí. El mapa funciona sin cuenta de IA ni base de datos.

## Inicio rápido con Docker

Desde la carpeta del proyecto, con Docker y Compose v2 instalados, ejecuta

```sh
docker compose up
```

Abre [PEC](http://127.0.0.1:3000/) cuando termine la preparación. La primera vez se descarga el mapa de España (unos 2,2 GB), se generan las capas ferroviarias y se preparan los horarios de Renfe. Reserva unos 5 GB libres para el mapa, además del espacio para las imágenes de Docker. Los siguientes arranques reutilizan los datos válidos. Consulta la [guía de contenedores](docs/containers.md) para configurar los puertos y las credenciales.

Para actualizar PEC, ejecuta `git pull --ff-only` y después `docker compose up`. Compose vuelve a construir las imágenes de PEC con la caché de Docker y reutiliza los datos válidos. Consulta la [guía de versiones](docs/containers.md#updates-and-releases).

## Desarrollo local sin Docker

Necesitas Git, Node.js 24, [Vite+](https://viteplus.dev/guide/) (`vp`), [PMTiles CLI 1.31.2](https://github.com/protomaps/go-pmtiles/releases/tag/v1.31.2), `jq` y `sha256sum`. Reserva unos 5 GB de espacio libre para extraer el mapa, además del espacio para las dependencias del proyecto.

```sh
git clone https://github.com/bryam-nunez/pec.git
cd pec
vp install --frozen-lockfile
sh scripts/basemap.sh download
sh scripts/basemap.sh verify
vp dev
```

Abre la dirección que muestra `vp dev`, normalmente [localhost:5173](http://localhost:5173/), en un navegador con WebGL activado. Solo tienes que descargar el mapa una vez. Si la versión indicada ya no está disponible, consulta cómo [recuperar o actualizar el mapa](docs/development.md#provision-the-spain-basemap).

## Primeros pasos

- Pulsa **ES** junto al botón del tema para cambiar al español. El icono del pulso abre la [monitorización de la aplicación](docs/monitoring.md).
- Abre [**Filtros → Paradas**](docs/development.md#passenger-walkthrough), escribe el nombre de una estación y pulsa Intro. Si trabajas sin Docker, añade los [horarios de Renfe](docs/railway-data.md#prepare-a-local-timetable) para consultar las paradas previstas y los horarios por estación.
- Pulsa un círculo numerado para ampliar el mapa y elige un tren. La ficha muestra datos en directo. Los [tramos con líneas discontinuas](docs/railway-data.md#selected-train-path) son estimaciones.
- Abre [**Avisos**](docs/railway-data.md#official-alerts-on-the-map) para consultar los comunicados oficiales de Renfe Cercanías. La cobertura es limitada. PEC ofrece información al viajero y no permite determinar si una ruta es segura.
- En **Ajustes del modelo** (⚙), introduce la [API del proveedor](docs/assistant.md#configure-a-provider), la URL HTTPS pública, el ID del modelo, el nombre visible y el token. Pulsa **Probar conexión**. No necesitas configurar variables de entorno. Prueba «Muéstrame los trenes con más de 30 minutos de retraso» o «¿Qué tren está más lejos de Madrid?».

## Documentación técnica en inglés

| Guía                                                                                            | Contenido                                                                 |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [Datos ferroviarios](docs/railway-data.md) · [Estudio de trayectos](docs/passenger-journeys.md) | Datos en directo, horarios, precisión y cobertura de las rutas            |
| [Asistente de IA](docs/assistant.md)                                                            | Compatibilidad con OpenAI y Anthropic, privacidad, fuentes y herramientas |
| [Arquitectura](docs/architecture.md)                                                            | Cómo se conectan React, MapLibre y Effect                                 |
| [Desarrollo](docs/development.md) · [Reglas de ingeniería](docs/rules.md)                       | Configuración, grabaciones, pruebas y controles para contribuir           |

PEC se distribuye bajo la [licencia MIT](LICENSE). El software de terceros, los mapas y los datos ferroviarios conservan sus propias condiciones y requisitos de atribución.
