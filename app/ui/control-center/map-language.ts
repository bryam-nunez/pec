import type { Language } from "../language";
const labels: Readonly<Record<string, string>> = {
  "Train stops": "Paradas",
  Service: "Servicio",
  Line: "Línea",
  Delay: "Retraso",
  "Map visibility": "Capas del mapa",
  "On time or early": "Puntual o adelantado",
  "Over 30 min": "Más de 30 min",
  Unknown: "Sin datos",
  Trains: "Trenes",
  Stations: "Estaciones",
  "Station names": "Nombres de estaciones",
  "Railway lines": "Líneas ferroviarias",
  Status: "Estado",
  "Running late": "Con retraso",
  Origin: "Origen",
  Destination: "Destino",
  Station: "Estación",
  Nearby: "Cerca de",
  "Checking local timetables…": "Consultando horarios locales…",
  "Some timetables unavailable. Using live stops where needed.":
    "Faltan algunos horarios. Se usarán las paradas en directo cuando sea necesario.",
  "Feed interrupted · Reconnecting…": "Conexión interrumpida · Reconectando…",
  "Invalid fleet update": "Actualización de la flota no válida",
  "Reconnecting…": "Reconectando…",
  Offline: "Sin conexión",
  Reconnecting: "Reconectando",
  Connecting: "Conectando",
  "Live feed": "En directo",
  Recording: "Grabación",
  Preview: "Vista previa",
};
export function mapLabel(value: string, language?: Language): string {
  if (language !== "es") return value;
  return Object.hasOwn(labels, value)
    ? labels[value]
    : value.replace(/^(\d+) km around /, "$1 km alrededor de ");
}
