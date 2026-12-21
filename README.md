**Español** | [English](README.en.md)

# PEC

PEC es un mapa de los trenes que circulan por España que puedes alojar en tu propio equipo. Busca una estación, sigue un tren y consulta su retraso. El asistente de IA opcional responde a preguntas sobre la red y puede modificar el mapa de la pestaña actual.

**[Memoria del proyecto](docs/memoria.md)** · Cómo se desarrolló PEC, qué decisiones se tomaron y qué revelaron las pruebas.

**Cada instalación está pensada para una persona que usa una o varias pestañas.** Mantén el acceso privado. PEC no tiene inicio de sesión ni aísla a los usuarios entre sí. El mapa funciona sin cuenta de IA ni base de datos.

## Instalación local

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

**Docker Compose** utiliza los mismos archivos del mapa. Sustituye `vp dev` por `docker compose up --build --wait` y abre [127.0.0.1:3000](http://127.0.0.1:3000/). La [guía de contenedores](docs/containers.md) explica cómo configurar el almacenamiento, los puertos y las credenciales.

## Primeros pasos

- Pulsa **ES** junto al botón del tema para cambiar al español. El icono del pulso abre la [monitorización de la aplicación](docs/monitoring.md).
- Abre [**Filtros → Paradas**](docs/development.md#passenger-walkthrough), escribe el nombre de una estación y pulsa Intro. Añade los [horarios de Renfe](docs/railway-data.md#prepare-a-local-timetable) para consultar las paradas previstas y los horarios por estación.
- Pulsa un círculo numerado para ampliar el mapa y elige un tren. La ficha muestra datos en directo. Los [tramos con líneas discontinuas](docs/railway-data.md#selected-train-path) son estimaciones.
- Abre [**Avisos**](docs/railway-data.md#official-alerts-on-the-map) para consultar los comunicados oficiales de Renfe Cercanías. La cobertura es limitada. PEC ofrece información al viajero y no permite determinar si una ruta es segura.
- [Configura un proveedor de IA](docs/assistant.md#configure-a-provider) y prueba «Muéstrame los trenes con más de 30 minutos de retraso» o «¿Qué tren está más lejos de Madrid?».

## Documentación técnica en inglés

| Guía                                                                                            | Contenido                                                                 |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [Datos ferroviarios](docs/railway-data.md) · [Estudio de trayectos](docs/passenger-journeys.md) | Datos en directo, horarios, precisión y cobertura de las rutas            |
| [Asistente de IA](docs/assistant.md)                                                            | Compatibilidad con OpenAI y Anthropic, privacidad, fuentes y herramientas |
| [Arquitectura](docs/architecture.md)                                                            | Cómo se conectan React, MapLibre y Effect                                 |
| [Desarrollo](docs/development.md) · [Reglas de ingeniería](docs/rules.md)                       | Configuración, grabaciones, pruebas y controles para contribuir           |

PEC se distribuye bajo la [licencia MIT](LICENSE). El software de terceros, los mapas y los datos ferroviarios conservan sus propias condiciones y requisitos de atribución.
