# Engineering rules

## What happens when you commit

Follow the [checkout and commit guide](development.md) to install the hooks in [.pre-commit-config.yaml](../.pre-commit-config.yaml).

1. `pre-commit` runs `vp check --fix` on staged files. The `require_serial` setting keeps pre-commit from launching several Vite+ processes in parallel. Vite+ still uses multiple threads. Review and stage any automatic fixes before retrying.
2. The same stage runs `ast-grep scan` on staged TypeScript files. Editing the YAML rules, examples or configuration also runs the rule examples.
3. `commit-msg` runs Commitlint with the Conventional Commits preset. For example, `fix: handle an empty input` describes the change and its type.

Pre-commit downloads and caches Node 24.15.0 for Commitlint on first use. We pinned this version because it started Commitlint faster than the system Node 22 in our local comparison. Run `pre-commit install-hooks` to prepare the environment before your first commit.

If the pre-commit launcher itself starts slowly, compare `time pre-commit --version` with a regular Python installation of the same version. Running `pre-commit install` from the faster environment updates both Git hooks. Keep that environment available for future commits.

### Effect checks

In [the lint configuration](../rules/oxlint.ts), `effecttsgo` enables the plugin and `...effect.rules` includes its recommended rules. In [tsconfig.json](../tsconfig.json), `diagnostics: false` disables the duplicate Effect reports from the TypeScript plugin. Standard TypeScript checking stays enabled.

For example, `Effect.log("ready")` describes work. Discarding it does nothing and triggers `effecttsgo/floating-effect`. Inside `Effect.gen`, use `yield* Effect.log("ready")` to include that work in the program.

### Reading a lint rule

```ts
rules: {
  "max-depth": ["error", 3],
  "no-duplicate-imports": "error",
}
```

The name before the colon selects an Oxlint rule. The value after it sets the severity and any options. In `["error", 3]`, the first item makes violations errors and the second sets the maximum. Three nested blocks pass. A fourth fails. A single `"error"` uses the rule's default options.

TypeScript allows unquoted names like `complexity`. Names containing a hyphen or slash need quotes. In `"typescript/no-explicit-any"`, the slash separates the plugin name from the rule name.

### How to check your work

- Run `vp check` to check formatting, lint and types across the project.
- Run `vp check --fix` to apply available fixes. Review the diff before staging.
- Run `vp lint --print-config` to inspect the full rule set. Oxlint prints `error` as `deny`.
- Run `vp test --run` to execute the tests. The commit hooks do not run the test suite.

## How the configuration works

[vite.config.ts](../vite.config.ts) imports the lint policy from [rules/oxlint.ts](../rules/oxlint.ts). [sgconfig.yaml](../sgconfig.yaml) points ast-grep to [its rules](../rules/ast-grep/) and [their examples](../tests/rules/).

In Oxlint, `plugins` makes groups of rules available. We enable Oxlint's `correctness` category at error severity. The sections below cover the rules we also name explicitly in `rules` and file-specific `overrides`. The category can include additional rules as Oxlint evolves.

`typeAware` lets rules use inferred types, for example to spot a discarded promise. `typeCheck` also reports TypeScript compiler errors. An override selects files with a pattern. In `src/**/domain/**`, each `**` matches zero or more directory levels. A later override can turn a rule `off` for a narrower set of files.

## Size and complexity

| Rule                      | Limit                                                                            |
| ------------------------- | -------------------------------------------------------------------------------- |
| `complexity`              | 10 per function. Start at 1 and add a point for each decision such as an `if`.   |
| `max-depth`               | 3 nested control-flow blocks.                                                    |
| `max-lines-per-function`  | 50 lines including comments and blank lines.                                     |
| `max-params`              | 4 declared parameters per function.                                              |
| `max-lines`               | 300 lines per file including comments and blank lines.                           |
| `max-statements`          | 20 statements per function. A statement can span several lines.                  |
| `max-nested-callbacks`    | 3 levels of callbacks inside callbacks.                                          |
| `import/max-dependencies` | 10 distinct imported modules per file. Several names from one module count once. |

Four separate `if` statements give a simple function a complexity of 5 and a depth of 1. Nest each inside the previous one and complexity stays at 5, but depth reaches 4 and blocks the commit. Try returning early when a condition rules out further work.

## Imports and boundaries

| Rule                       | What to do                                                                                                                    |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `no-duplicate-imports`     | Combine compatible imports from the same module.                                                                              |
| `import/no-cycle`          | Break circular imports such as A importing B while B imports A.                                                               |
| `no-restricted-properties` | In `src/`, return or throw an error so the caller can decide whether to exit. Calling `process.exit()` ends the host process. |
| `node/no-process-env`      | Read `process.env` only in `src/config/` within the source tree. Even there, keep it out of `domain/`.                        |
| `no-restricted-imports`    | Keep UI, infrastructure, I/O clients and named random generators out of domain imports. See the list in `rules/oxlint.ts`.    |

## Deterministic domain logic

A folder called `domain/` under `src/` opts into these boundaries. The same decision should give the same result for the same inputs. Keep the clock, ID generation, network, filesystem and database in the caller.

```ts
// src/orders/domain/is-expired.ts
export function isExpired(expiresAt: number, now: number) {
  return now >= expiresAt;
}
```

The caller can pass `Date.now()`. A test can pass the exact expiration time to exercise the boundary without waiting.

Oxlint checks imports, including Node filesystem and network modules, common HTTP clients, SQLite, PostgreSQL, MySQL, MongoDB and Prisma packages listed in [rules/oxlint.ts](../rules/oxlint.ts). It restricts named random generators from Node crypto while allowing `createHash`. The domain override also enables `typescript/no-require-imports` so CommonJS calls cannot bypass those import checks.

[ast-grep](../sgconfig.yaml) checks call patterns in `.ts`, `.mts` and `.cts` files. The domain rules apply to `src/**/domain/**`. The testing rules apply under `tests/` and in `*.test.*` and `*.spec.*` files.

| YAML rule                                                             | What it catches                                                                                                 |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| [no-domain-clock](../rules/ast-grep/domain/no-domain-clock.yaml)      | Direct clock reads such as `new Date()` or `Date.now()`. A supplied timestamp is allowed.                       |
| [no-domain-random](../rules/ast-grep/domain/no-domain-random.yaml)    | Calls such as `Math.random()` and `crypto.randomUUID()`.                                                        |
| [no-domain-network](../rules/ast-grep/domain/no-domain-network.yaml)  | Direct fetch calls and construction of WebSocket or XMLHttpRequest clients.                                     |
| [no-self-assertion](../rules/ast-grep/testing/no-self-assertion.yaml) | Comparing a simple identifier, boolean, null or integer with itself using `toBe`, `toEqual` or `toStrictEqual`. |
| [no-fixed-sleep](../rules/ast-grep/testing/no-fixed-sleep.yaml)       | An awaited Promise that resolves via a literal timeout. Wait for the result or use fake timers.                 |

Run `ast-grep scan` for the whole tree. Run `ast-grep test --skip-snapshot-tests` to check the [valid and invalid examples](../tests/rules/) without storing diagnostic snapshots. The examples describe which snippets should match. File paths determine where those rules apply during a scan.

These checks cover specific syntax. Local functions named `fetch` can match, and indirect calls through other names can escape detection. TSX and JavaScript files still get the applicable Oxlint rules. Review new dependencies and side effects when choosing a project stack.

For example, `src/orders/domain/price.ts` can accept a tax rate as a parameter. Code outside the domain reads the rate from configuration and renders the result. Import restrictions match the written import path, so an alias or re-export can hide a dependency.

## Empty blocks and suppressions

`no-empty` flags empty blocks such as a catch that silently drops an error. Handle the failure or explain an intentional empty block inside it. `unicorn/no-abusive-eslint-disable` flags blanket ESLint suppressions. `reportUnusedDisableDirectives` rejects unnecessary disable comments.

## Redundant code

| Rule                                       | What to do                                                              |
| ------------------------------------------ | ----------------------------------------------------------------------- |
| `no-else-return`                           | Drop the `else` when the preceding branch already returns.              |
| `no-useless-return`                        | Remove bare returns that leave control flow unchanged.                  |
| `no-useless-catch`                         | Let errors propagate when a catch only rethrows the same error.         |
| `no-empty-function`                        | Remove empty functions or explain an intentional no-op inside the body. |
| `typescript/no-extraneous-class`           | Use module exports for a class that only groups static helpers.         |
| `typescript/no-unnecessary-condition`      | Remove checks that types prove always true or always false.             |
| `typescript/no-unnecessary-type-assertion` | Remove assertions that leave the inferred type unchanged.               |

## Type safety

| Rule                                  | What to do                                                                                            |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `typescript/ban-ts-comment`           | Avoid `@ts-ignore` and `@ts-nocheck`. Explain why an error is expected when using `@ts-expect-error`. |
| `typescript/no-explicit-any`          | Use a known type or narrow an `unknown` value before use.                                             |
| `typescript/no-unsafe-assignment`     | Check values typed as `any` before assigning them to typed variables.                                 |
| `typescript/no-unsafe-return`         | Validate untyped results before returning them.                                                       |
| `typescript/no-unsafe-call`           | Establish a callable type before invoking a value typed as `any`.                                     |
| `typescript/no-non-null-assertion`    | Handle missing values explicitly instead of using a trailing `!`.                                     |
| `typescript/no-unsafe-type-assertion` | Narrow a type with a runtime check instead of forcing a narrower type with `as`.                      |

## Control flow and promises

| Rule                                     | What to do                                                                                                            |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `typescript/no-floating-promises`        | Await, return or handle a promise. Explicit `void` marks an intentional discard and leaves rejection handling to you. |
| `typescript/no-misused-promises`         | Avoid promises where synchronous values are expected, such as an `if` condition.                                      |
| `typescript/switch-exhaustiveness-check` | Cover each member of a union or enum in a switch.                                                                     |
| `no-unreachable`                         | Remove code execution can never reach, for example after a return.                                                    |
| `array-callback-return`                  | Return a value on each required path in callbacks such as `map` and `filter`.                                         |
| `no-debugger`                            | Remove `debugger` statements before committing.                                                                       |

## Tests

These overrides select files under `tests/` and files named `*.test.*` or `*.spec.*` with supported JavaScript or TypeScript extensions. They check test structure. Reviewers still need to decide whether the assertions cover the intended behavior.

| Rule                           | What to do                                                             |
| ------------------------------ | ---------------------------------------------------------------------- |
| `vitest/expect-expect`         | Include an assertion in each test.                                     |
| `vitest/no-disabled-tests`     | Resolve skipped or disabled tests.                                     |
| `vitest/no-focused-tests`      | Remove `.only` so the rest of the suite runs.                          |
| `vitest/valid-expect`          | Use a valid assertion with a matcher, such as `expect(total).toBe(5)`. |
| `vitest/no-conditional-expect` | Keep assertions outside conditional branches so they always run.       |
| `vitest/no-identical-title`    | Give tests distinct names within the same suite.                       |
