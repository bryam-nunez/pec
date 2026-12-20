import type { useLanguage } from "../language";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vite-plus/test";
import { OverviewPanel } from "./overview";

vi.mock("../language", () => ({
  useLanguage: (): Pick<ReturnType<typeof useLanguage>, "language" | "t"> => ({
    language: "es",
    t: (_english: string, spanish: string): string => spanish,
  }),
}));

test("the dashboard uses Spanish even while awaiting its first metrics", () => {
  const view = renderToStaticMarkup(<OverviewPanel />);
  expect(view).toContain("Monitorización");
  expect(view).toContain("Esperando datos");
  expect(view).toContain("Actualización cada 30 s");
  expect(view).not.toContain("Waiting for data");
});
