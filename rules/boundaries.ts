import type { OxlintConfig } from "vite-plus/lint";

// Apply these restrictions to ordinary server modules. The runtime may import
// effect/http to supply a transport layer, while HTTP requests belong in adapters.
export const externalIO = [
  {
    regex:
      "^(?:node:)?(?:fs|https?|http2|net|tls|dgram|dns|sqlite|timers|child_process|process|worker_threads|os|perf_hooks)(?:/|$)",
  },
  {
    regex:
      "^(?:sqlite3|better-sqlite3|pg|mysql2|mongodb|@prisma/client|axios|node-fetch|undici|effect/(?:Platform|FileSystem|unstable/http))(?:/|$)",
  },
];

const resources = [
  "Clock",
  "Random",
  "Ref",
  "SubscriptionRef",
  "SynchronizedRef",
  "Deferred",
  "PubSub",
  "Queue",
  "Cache",
  "Config",
  "FileSystem",
];
const resourceImports = {
  name: "effect",
  importNames: resources,
  message: "Use external resources inside an injected capability implementation.",
};
const resourceModules = { regex: `^effect/(?:${resources.join("|")})(?:/|$)` };

const pureImports = {
  // Allow deterministic crypto helpers such as createHash.
  paths: [
    resourceImports,
    ...["crypto", "node:crypto"].map((name) => ({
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
  ],
  // Load files, network responses and database records in adapters.
  patterns: [
    ...externalIO,
    resourceModules,
    "effect/http",
    "react",
    "react/*",
    "react-dom",
    "react-dom/*",
    // Pure steps receive data as arguments, including configuration.
    {
      regex:
        "^(?:@/app/|/app/|[.]{1,2}/)(?:.*/)?(?:config|runtime|pipelines|effectful|implementations)(?:/|$)",
    },
    "**/ui",
    "**/ui/**",
    "**/infrastructure",
    "**/infrastructure/**",
  ],
};

export const pureRules = {
  "node/no-process-env": "error",
  "typescript/no-require-imports": "error",
  "no-restricted-imports": ["error", pureImports],
} satisfies NonNullable<OxlintConfig["rules"]>;

// Match local import paths, including the repository's @/app alias.
// Keep package names such as @vendor/ui out of this check.
export function area(name: string, ...forbidden: string[]): NonNullable<OxlintConfig["overrides"]> {
  const boundary = {
    regex: `^(?:@/app/|/app/|(?:[.][.]/)+(?:app/)?)(?:${forbidden.join("|")})(?:/|$)`,
    message: `Keep app/${name} independent of ${forbidden.join(", ")}. Share data through app/interfaces.`,
  };
  return [
    {
      files: [`app/${name}/**`],
      rules: {
        "typescript/no-require-imports": "error",
        "no-restricted-imports": [
          "error",
          { patterns: [boundary, ...(["api", "interfaces"].includes(name) ? externalIO : [])] },
        ],
      },
    },
    ...(name === "backend" ? backendFiles() : []),
    {
      files: [
        `app/${name}/**/domain/**`,
        ...(name === "backend" ? ["app/backend/operators/*/pure/**"] : []),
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

const internal = (names: string): { regex: string; message: string } => ({
  regex: `^(?:@/app/|/app/|[.]{1,2}/)(?:.*/)?(?:api|ui|${names})(?:/|$)`,
  message: "Use a service contract. Only the runtime selects implementations.",
});

// More specific overrides replace the whole import rule. Repeat the common boundary.
function backendFiles(): NonNullable<OxlintConfig["overrides"]> {
  const blocked = ["effect/http", resourceModules, ...externalIO];
  const ordinary = "config|runtime|implementations|infrastructure";
  return [
    {
      files: ["app/backend/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          { paths: [resourceImports], patterns: [internal(ordinary), ...blocked] },
        ],
      },
    },
    {
      files: ["app/backend/operators/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          { paths: [resourceImports], patterns: [internal(ordinary + "|pipelines"), ...blocked] },
        ],
      },
    },
    {
      files: ["app/backend/operators/*/effectful/*/implementations/**"],
      rules: {
        "no-restricted-imports": ["error", { patterns: [internal(ordinary + "|pipelines")] }],
      },
    },
    {
      files: ["app/backend/runtime/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            paths: [resourceImports],
            patterns: [internal("infrastructure"), resourceModules, ...externalIO],
          },
        ],
      },
    },
    {
      // Isolated tests can assemble services and use local fixtures directly.
      files: ["app/backend/**/*.{test,spec}.{ts,tsx,mts,cts}"],
      rules: { "no-restricted-imports": ["error", { patterns: [internal("infrastructure")] }] },
    },
  ];
}
