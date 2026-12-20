const railway = "app/backend/operators/railway/effectful/";
const map = "app/ui/control-center/railway-map/";
export const mapSection = "How PEC implements maps";
export const guideSections = [
  {
    title: mapSection,
    files: [map + "railway-map.tsx", map + "create-map.ts", map + "train-interactions.ts"],
  },
  {
    title: "Resolve scheduled stops locally",
    files: [railway + "timetable.ts", "scripts/timetables.py"],
  },
  { title: "Station boards", files: ["app/api/stations/route.ts", "scripts/timetables.py"] },
  {
    title: "Selected train path",
    files: [railway + "railway-path.ts", railway + "timetable-path.ts"],
  },
  {
    title: "Estimated railway links",
    files: [railway + "railway-links.ts", "app/backend/operators/railway/pure/railway-graph.ts"],
  },
  {
    title: "How old is a provider answer?",
    files: [railway + "cache/implementations/memory.ts", railway + "cache/service.ts"],
  },
];
export function guideSource(title: string): string {
  return "docs/railway-data.md — " + title;
}
