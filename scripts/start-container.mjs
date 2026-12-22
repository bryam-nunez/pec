import { startProdServer } from "vinext/server/prod-server";

// Listen on Docker's network, then advertise only the host's published URL.
await startProdServer({ outDir: ".vinext/build", host: "0.0.0.0", port: 3000, silent: true });
console.log(`[PEC] Open http://localhost:${process.env.PEC_PORT || "3000"}`);
