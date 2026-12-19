import { recommended as effect } from "@effect/tsgo/oxlint-presets";
import type { OxlintConfig } from "vite-plus/lint";

const pureImports = {
  // Allow deterministic crypto helpers such as createHash.
  paths: ["crypto", "node:crypto"].map((name) => ({
    name,
    importNames: [
      "randomUUID",
      "randomInt",
      "randomBytes",
      "randomFill",
      "randomFillSync",
      "getRandomValues",
    ],
    message: "Generate randomness outside the domain and pass it in.",
  })),
  // Load files, network responses and database records in adapters.
  patterns: [
    "fs",
    "fs/*",
    "node:fs",
    "node:fs/*",
    "http",
    "node:http",
    "https",
    "node:https",
    "http2",
    "node:http2",
    "net",
    "node:net",
    "tls",
    "node:tls",
    "dgram",
    "node:dgram",
    "dns",
    "dns/*",
    "node:dns",
    "node:dns/*",
    "node:sqlite",
    "sqlite3",
    "better-sqlite3",
    "pg",
    "mysql2",
    "mysql2/*",
    "mongodb",
    "@prisma/client",
    "@prisma/client/*",
    "axios",
    "node-fetch",
    "undici",
    "react",
    "react/*",
    "react-dom",
    "react-dom/*",
    // Pure steps receive data as arguments, including configuration.
    { regex: "^(?:@/app/|/app/|[.]{1,2}/)(?:.*/)?(?:config|ingestion|pipelines|effectful)(?:/|$)" },
    "**/ui",
    "**/ui/**",
    "**/infrastructure",
    "**/infrastructure/**",
  ],
};

const pureRules = {
  "node/no-process-env": "error",
  "typescript/no-require-imports": "error",
  "no-restricted-imports": ["error", pureImports],
} satisfies NonNullable<OxlintConfig["rules"]>;

// Match local import paths, including the repository's @/app alias.
// Keep package names such as @vendor/ui out of this check.
function area(name: string, ...forbidden: string[]): NonNullable<OxlintConfig["overrides"]> {
  const boundary = {
    regex: `^(?:@/app/|/app/|(?:[.][.]/)+(?:app/)?)(?:${forbidden.join("|")})(?:/|$)`,
    message: `Keep app/${name} independent of ${forbidden.join(", ")}. Share data through app/interfaces.`,
  };
  return [
    {
      files: [`app/${name}/**`],
      rules: {
        "typescript/no-require-imports": "error",
        "no-restricted-imports": ["error", { patterns: [boundary] }],
      },
    },
    {
      files: [
        `app/${name}/**/domain/**`,
        ...(name === "backend" ? ["app/backend/operators/pure/**"] : []),
      ],
      rules: {
        ...pureRules,
        "no-restricted-imports": [
          "error",
          {
            ...pureImports,
            patterns: [...pureImports.patterns, boundary],
          },
        ],
      },
    },
  ];
}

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
      files: ["app/**/*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}"],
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
      // Keep environment reads at one boundary.
      files: ["app/config/**"],
      rules: { "node/no-process-env": "off" },
    },
    // A later no-restricted-imports override replaces the entire previous rule.
    // Combine restrictions for nested domain files so both policies survive.
    { files: ["app/**/domain/**"], rules: pureRules },
    ...area("api", "ui"),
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
