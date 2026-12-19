// Server-only settings. Pass only the source label to the browser.
export const recording = process.env.PEC_FLEET_RECORDING;
export const serving = process.env.PEC_SERVE === "1";
export const skipFleet = Boolean(process.env.VITEST) || process.env.VINEXT_PRERENDER === "1";
