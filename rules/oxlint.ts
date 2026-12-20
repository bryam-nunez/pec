import { recommended as effect } from "@effect/tsgo/oxlint-presets";
import type { OxlintConfig } from "vite-plus/lint";

import { area, pureRules, externalIO } from "./boundaries.ts";

const lint: OxlintConfig = {
  // Listing plugins replaces the defaults. Keep the original three.
  plugins: ["unicorn", "typescript", "oxc", "import", "node", "vitest", "effecttsgo"],
  categories: { correctness: "error" },
  options: {
    // Let lint rules use TypeScript's knowledge of types.
    typeAware: true,
    // Also report compiler type errors.
    typeCheck: true,
    // Remove suppressions once the underlying issue is fixed.
    reportUnusedDisableDirectives: "error",
  },
  rules: {
    // Report Effect mistakes through Oxlint so each issue appears once.
    ...effect.rules,
    // Require named functions to show their output. Inline callbacks can infer it.
    "typescript/explicit-function-return-type": [
      "error",
      {
        allowTypedFunctionExpressions: true,
        allowHigherOrderFunctions: false,
        allowDirectConstAssertionInArrowFunctions: false,
      },
    ],
    // Start at 1 per function. Decisions such as if statements add to the score.
    complexity: ["error", 10],
    // Allow up to three control-flow blocks inside one another.
    "max-depth": ["error", 3],
    // Count blank lines and comments toward the 50-line limit.
    "max-lines-per-function": ["error", 50],
    // A function can declare up to four parameters.
    "max-params": ["error", 4],
    // Keep modules focused and callbacks readable.
    "max-lines": ["error", 300],
    "max-statements": ["error", 20],
    "max-nested-callbacks": ["error", 3],
    "import/max-dependencies": ["error", 10],
    "import/no-cycle": "error",

    // Combine imports from the same module when they can be merged.
    "no-duplicate-imports": "error",
    // Remove redundant control flow and empty abstractions.
    "no-else-return": "error",
    "no-useless-return": "error",
    "no-useless-catch": "error",
    // Explain intentionally empty blocks and name any suppressed rule.
    "no-empty": "error",
    "unicorn/no-abusive-eslint-disable": "error",
    "no-empty-function": "error",
    "typescript/no-extraneous-class": "error",
    "typescript/no-unnecessary-condition": "error",
    "typescript/no-unnecessary-type-assertion": "error",

    // Reject silent suppressions. Expected errors need an explanation.
    "typescript/ban-ts-comment": [
      "error",
      {
        "ts-ignore": true,
        "ts-nocheck": true,
        "ts-expect-error": "allow-with-description",
      },
    ],
    // Avoid explicit any. Use unknown for values that still need checking.
    "typescript/no-explicit-any": "error",
    "typescript/no-unsafe-assignment": "error",
    "typescript/no-unsafe-return": "error",
    "typescript/no-unsafe-call": "error",
    "typescript/no-non-null-assertion": "error",
    "typescript/no-unsafe-type-assertion": "error",

    // Catch lost promises, missing cases and incomplete callbacks.
    "typescript/no-floating-promises": "error",
    "typescript/no-misused-promises": "error",
    "typescript/switch-exhaustiveness-check": "error",
    "no-unreachable": "error",
    "array-callback-return": "error",
    "no-debugger": "error",
  },
  overrides: [
    {
      files: ["app/**/*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}", "instrumentation.ts"],
      rules: {
        // Application code should let its caller decide when to exit.
        "no-restricted-properties": [
          "error",
          {
            object: "process",
            property: "exit",
            message: "Return an error to the caller.",
          },
        ],
        "node/no-process-env": "error",
      },
    },
    {
      // Keep environment reads inside the two settings adapters.
      files: [
        "app/backend/operators/ingestion/effectful/settings/implementations/environment.ts",
        "app/backend/operators/intelligence/effectful/settings/implementations/environment.ts",
      ],
      rules: { "node/no-process-env": "off" },
    },
    // A later no-restricted-imports override replaces the entire previous rule.
    // Combine restrictions for nested domain files so both policies survive.
    { files: ["app/**/domain/**"], rules: pureRules },
    ...area("api", "ui", "backend/(?:operators|pipelines)"),
    {
      files: ["app/page.tsx", "instrumentation.ts"],
      rules: {
        "no-restricted-imports": [
          "error",
          { patterns: [...externalIO, "**/backend/operators/**", "**/backend/pipelines/**"] },
        ],
      },
    },
    ...area("backend", "api", "ui"),
    ...area("ui", "api", "backend", "config"),
    ...area("interfaces", "api", "backend", "ui", "config"),
    {
      // Browser-facing files must not import Node built-ins.
      files: ["app/ui/**", "app/interfaces/**"],
      rules: { "import/no-nodejs-modules": "error" },
    },
    {
      files: ["**/*.{test,spec}.{js,jsx,ts,tsx,mjs,cjs,mts,cts}", "tests/**"],
      rules: {
        // Keep the full suite runnable and assertions visible.
        "vitest/expect-expect": "error",
        "vitest/no-disabled-tests": "error",
        "vitest/no-focused-tests": "error",
        "vitest/valid-expect": "error",
        "vitest/no-conditional-expect": "error",
        "vitest/no-identical-title": "error",
      },
    },
  ],
};

export default lint;
