import type { StorybookConfig } from "@storybook/react-vite";
import type { UserConfig } from "vite";

const config: StorybookConfig = {
  stories: ["../app/**/*.stories.tsx"],
  framework: {
    name: "@storybook/react-vite",
    // The preview runs in the browser without Vinext's server plugins.
    options: { builder: { viteConfigPath: null } },
  },
  // Only the prop reader needs the compiler API missing from TypeScript 7.0.
  typescript: { docgenSpecifier: "@typescript/typescript6" },
  core: { disableTelemetry: true },
  viteFinal(config): UserConfig {
    return { ...config, resolve: { ...config.resolve, tsconfigPaths: true } };
  },
};

export default config;
