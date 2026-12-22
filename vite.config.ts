import vinext from "vinext";
import { defineConfig } from "vite-plus";
import lint from "./rules/oxlint.ts";

export default defineConfig({
  plugins: [
    vinext(),
    {
      name: "pec-map-ranges",
      configureServer(server): void {
        // Vite serves local files before Vinext applies the production cache policy.
        server.middlewares.use((request, response, next) => {
          if (request.url?.split("?")[0] === "/maps/spain.pmtiles") {
            response.setHeader("Cache-Control", "no-store");
            response.setHeader("Content-Type", "application/octet-stream");
            // Discard validators left by older tabs so each range gets its own bytes.
            if (request.headers.range) delete request.headers["if-none-match"];
          }
          next();
        });
      },
    },
  ],
  // Let Node load the CommonJS HTTP client used by provider routes.
  environments: { rsc: { resolve: { external: ["undici"] } } },
  // Vite also sees the guide without its ?raw query during hot updates.
  assetsInclude: ["**/docs/railway-data.md"],
  build: { outDir: ".vinext/build" },
  lint,
  // Backlog owns task front matter and section markers.
  fmt: { ignorePatterns: [".backlog/tasks/*.md"] },
});
