import vinext from "vinext";
import { defineConfig } from "vite-plus";
import lint from "./rules/oxlint.ts";

export default defineConfig({
  plugins: [vinext()],
  // Let Node load the CommonJS HTTP client used by provider routes.
  environments: { rsc: { resolve: { external: ["undici"] } } },
  // Vite also sees the guide without its ?raw query during hot updates.
  assetsInclude: ["**/docs/railway-data.md"],
  build: { outDir: ".vinext/build" },
  lint,
  // Backlog owns task front matter and section markers.
  fmt: { ignorePatterns: [".backlog/tasks/*.md"] },
});
