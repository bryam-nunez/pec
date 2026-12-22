**Español** | [English](README.en.md)

# PEC

PEC es un mapa de los trenes que circulan por España que puedes alojar en tu propio equipo. Busca una estación, sigue un tren y consulta su retraso. El asistente de IA opcional responde a preguntas sobre la red y puede modificar el mapa de la pestaña actual.

<table>
  <tr>
    <td><a href="docs/images/pec-es-map-dark.webp"><img src="docs/images/pec-es-map-dark.webp" width="320" alt="Mapa ferroviario en modo oscuro"></a></td>
    <td><a href="docs/images/pec-es-map-light.webp"><img src="docs/images/pec-es-map-light.webp" width="320" alt="Mapa ferroviario en modo claro"></a></td>
  </tr>
  <tr>
    <td><a href="docs/images/pec-es-dark.webp"><img src="docs/images/pec-es-dark.webp" width="320" alt="Mapa ferroviario en modo oscuro con el asistente de IA y los cinco trenes con mayor retraso"></a></td>
    <td><a href="docs/images/pec-es-light.webp"><img src="docs/images/pec-es-light.webp" width="320" alt="Mapa ferroviario en modo claro con el asistente de IA y los cinco trenes con mayor retraso"></a></td>
  </tr>
</table>

**[Memoria del proyecto](docs/memoria.md)** · Cómo se desarrolló PEC, qué decisiones se tomaron y qué revelaron las pruebas.

**Cada instalación está pensada para una persona que usa una o varias pestañas.** Mantén el acceso privado. PEC no tiene inicio de sesión ni aísla a los usuarios entre sí. El mapa funciona sin cuenta de IA ni base de datos.

## Instalación

Elige **una** de estas dos opciones. Ambas preparan el mapa y los horarios de Renfe.

| Opción                                       | Cuándo elegirla                                                             | Dónde abrir PEC                          |
| -------------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------- |
| [1. Docker Compose](#1-docker-compose)       | **Recomendada para probar PEC** sin instalar las herramientas de desarrollo | [localhost:3000](http://localhost:3000/) |
| [2. Instalación local](#2-instalación-local) | Para modificar el código y ver los cambios al guardar                       | [localhost:5173](http://localhost:5173/) |

Necesitas Git, conexión a Internet y un navegador con WebGL. Reserva unos **5 GB libres** para extraer el mapa, además del espacio para las imágenes o las dependencias. El archivo final ocupa unos 2,2 GB. Los siguientes arranques reutilizan los datos válidos.

### 1. Docker Compose

Instala Docker con Compose v2 y ejecuta estos comandos en una terminal nueva.

```sh
git clone https://github.com/bryam-nunez/pec.git
cd pec
docker compose up
```

La primera vez, espera a que `setup` termine con código 0 y aparezca `[PEC] Open http://localhost:3000`. Abre [PEC](http://localhost:3000/). Para volver a arrancar, ejecuta `docker compose up` desde la carpeta `pec`. Consulta la [guía de Docker](docs/containers.md) para cambiar el puerto o [actualizar PEC](docs/containers.md#updates-and-releases).

### 2. Instalación local

En Linux con herramientas GNU, instala Node.js 24, [Vite+](https://viteplus.dev/guide/) (`vp`), [PMTiles CLI 1.31.2](https://github.com/protomaps/go-pmtiles/releases/tag/v1.31.2), Python 3.11 o posterior, `tzdata`, `curl`, `jq` y `sha256sum`.

```sh
git clone https://github.com/bryam-nunez/pec.git
cd pec
vp install --frozen-lockfile
sh scripts/setup-data.sh
vp dev
```

Abre la dirección que muestra `vp dev`, normalmente [localhost:5173](http://localhost:5173/). Para volver a arrancar basta con `vp dev`. Cuando caduquen los siete días de horarios, repite `sh scripts/setup-data.sh`. La [guía de desarrollo](docs/development.md#local-installation) explica cómo comprobar los datos y configurar las pruebas.

## Primeros pasos

- Pulsa **ES** junto al botón del tema para cambiar al español. El icono del pulso abre la [monitorización de la aplicación](docs/monitoring.md).
- Abre [**Filtros → Paradas**](docs/development.md#passenger-walkthrough), escribe el nombre de una estación y pulsa Intro. La ficha muestra los [horarios disponibles](docs/railway-data.md#station-boards).
- Pulsa un círculo numerado para ampliar el mapa y elige un tren. La ficha muestra datos en directo. Los [tramos con líneas discontinuas](docs/railway-data.md#selected-train-path) son estimaciones.
- Abre [**Avisos**](docs/railway-data.md#official-alerts-on-the-map) para consultar los comunicados oficiales de Renfe Cercanías. La cobertura es limitada. PEC ofrece información al viajero y no permite determinar si una ruta es segura.
- En **Ajustes del modelo** (⚙), introduce la [API del proveedor](docs/assistant.md#configure-a-provider), la URL HTTPS pública, el ID del modelo, el nombre visible y el token. Pulsa **Probar conexión**. No necesitas configurar variables de entorno. Prueba «¿Cuántos trenes con retraso hay en Madrid?» y [edita la pregunta](docs/assistant.md#revisit-a-message) para cambiar Madrid por Barcelona.

## Documentación técnica en inglés

| Guía                                                                                            | Contenido                                                                 |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [Datos ferroviarios](docs/railway-data.md) · [Estudio de trayectos](docs/passenger-journeys.md) | Datos en directo, horarios, precisión y cobertura de las rutas            |
| [Asistente de IA](docs/assistant.md)                                                            | Compatibilidad con OpenAI y Anthropic, privacidad, fuentes y herramientas |
| [Arquitectura](docs/architecture.md)                                                            | Cómo se conectan React, MapLibre y Effect                                 |
| [Desarrollo](docs/development.md) · [Reglas de ingeniería](docs/rules.md)                       | Configuración, grabaciones, pruebas y controles para contribuir           |

PEC se distribuye bajo la [licencia MIT](LICENSE). El software de terceros, los mapas y los datos ferroviarios conservan sus propias condiciones y requisitos de atribución.
