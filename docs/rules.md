# Engineering rules

## What happens when you commit

Running PEC with Docker or `vp dev` does not install Git hooks. Follow the [checkout and commit guide](development.md#set-up-a-checkout) to install the hooks in [.pre-commit-config.yaml](../.pre-commit-config.yaml).

1. `pre-commit` runs `vp check --fix` on staged files. The `require_serial` setting keeps pre-commit from launching several Vite+ processes in parallel. Vite+ still uses multiple threads. Review and stage any automatic fixes before retrying.
2. The same stage runs `ast-grep scan` on staged TypeScript and TSX files. Editing the YAML rules, examples or configuration also runs the rule examples.
3. The `application-tests` hook runs `vp test --run` once for every commit, including documentation changes. It receives no list of filenames. A failing suite blocks the commit.
4. The `gitmessage-exists` hook checks that the Git directory contains `.gitmessage`. It only checks for the file. The author still reviews the proposed message and takes ownership.
5. `commit-msg` checks the actual message with Commitlint and the Conventional Commits preset. For example, `fix: handle an empty input` describes the change and its type.

Pre-commit provisions Node 24.15.0 for Commitlint on first use. Run `pre-commit install-hooks` to prepare its cache before your first commit. A local hook can be bypassed or missing in a fresh checkout. Run the checks directly when reviewing a change.

### Explicit return types

Give named functions an explicit output, including local helpers, methods, components and functions assigned to variables. Anonymous callbacks passed directly to another function can use inference.

```ts
function countLate(delays: readonly number[]): number {
  return delays.filter((minutes) => minutes > 0).length;
}
```

The `: number` after the parameter list tells the caller what `countLate` returns. The inline filter needs no annotation. If you give the callback its own name, write `function late(minutes: number): boolean`. Use `void` for a function with no result and `Promise<void>` for its async equivalent.

The [Oxlint configuration](../rules/oxlint.ts) enables `typescript/explicit-function-return-type`. A declared function type can supply the output for an arrow. Functions returning another function and arrows returning `as const` values still need explicit types. Oxlint also allows callbacks and methods to inherit a type from their context. The [ast-grep rule](../rules/ast-grep/types/named-return.yaml) checks named function expressions and object methods in those contexts, with [examples for both parsers](../tests/rules/named-return.yaml). Constructors and setters have no return annotation.

Run `vp check` and `ast-grep scan` to check both parts. The commit hook runs both. Choose the return type yourself when a check fails. Formatting cannot decide which contract callers should rely on.

### Effect checks

In [the lint configuration](../rules/oxlint.ts), `effecttsgo` enables the plugin and `...effect.rules` includes its recommended rules. In [tsconfig.json](../tsconfig.json), `diagnostics: false` disables the duplicate Effect reports from the TypeScript plugin. Standard TypeScript checking stays enabled.

For example, `Effect.log("ready")` describes work. Discarding it does nothing and triggers `effecttsgo/floating-effect`. Inside `Effect.gen`, use `yield* Effect.log("ready")` to include that work in the program.

### Effect pipelines

Read a pipeline from its input down to the Effect it returns. In [the fleet publisher](../app/backend/operators/ingestion/effectful/current-fleet/implementations/memory.ts), `Effect.succeed` introduces the raw input. The first step validates it. If validation fails, this function leaves the store unchanged. A source disconnect separately clears the report and its delay history.

```ts
function publish(input: unknown): Effect.Effect<void, Schema.SchemaError> {
  const publication = Effect.succeed(input).pipe(
    Effect.flatMap(decodeFleetSnapshot), // Run the decoder and pass its result forward on success.
    Effect.flatMap(updateFleet), // Run the update only if decoding succeeded and return its result.
  );
  return publication;
}
```

The publisher illustrates the convention. The [ast-grep rule](../rules/ast-grep/effect/pipeline.yaml) checks the function shape only in `app/backend/pipelines/`. See [checkModel](../app/backend/pipelines/check-model.ts) for an enforced example. The repeated `$INPUT` must be the same parameter, and `$PROGRAM` must be the constant returned. `$$$OPS` stands for the steps. When the input is already typed as `Effect.Effect<…>`, call `input.pipe(...)` directly to avoid nesting Effects.

The rule recognizes `Effect.succeed(...).pipe(...)` and direct `Effect.*(...)` steps in `.pipe(...)` or `pipe(...)`. Tests, standalone Stream and Schema pipelines, and aliases of `Effect` are outside this check. See the [rule examples](../tests/rules/effect.yaml).

Use one named transformation per line with a short inline explanation. Explain how `map` transforms a value, `flatMap` chains another Effect, or `tap` preserves the input when its Effect succeeds. Reviewers check those explanations. Blank lines are optional.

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
- Run `vp test --run` to execute the same application suite as the pre-commit hook.
- Run `ast-grep scan` for the whole tree and `ast-grep test --skip-snapshot-tests` to validate the rule examples.

## How the configuration works

[vite.config.ts](../vite.config.ts) imports the lint policy from [rules/oxlint.ts](../rules/oxlint.ts). [sgconfig.yaml](../sgconfig.yaml) points ast-grep to [its rules](../rules/ast-grep/) and [their examples](../tests/rules/).

In Oxlint, `plugins` makes groups of rules available. We enable Oxlint's `correctness` category at error severity. The sections below cover the rules we also name explicitly in `rules` and file-specific `overrides`. The category can include additional rules as Oxlint evolves.

`typeAware` lets rules use inferred types, for example to spot a discarded promise. `typeCheck` also reports TypeScript compiler errors. An override selects files with a pattern. In `app/**/domain/**`, each `**` matches zero or more directory levels. A later override can turn a rule `off` for a narrower set of files.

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
| `no-restricted-properties` | In `app/`, return or throw an error so the caller can decide whether to exit. Calling `process.exit()` ends the host process. |
| `node/no-process-env`      | Only the fleet and model settings environment implementations read `process.env` in the application.                          |
| `no-restricted-imports`    | Check imports between application areas and restrict dependencies of pure operators and domain code.                          |

## Application boundaries

The [architecture table](architecture.md#keep-the-interface-stable) lists allowed imports. Each `area(...)` in the [Oxlint boundary configuration](../rules/boundaries.ts) names the importing directory first, then the directories it must avoid. For example, `area("ui", "api", "backend", "config")` keeps a map component from importing the server pipeline or environment configuration. Import the shared definition from `@/app/interfaces/...` and request the data over HTTP.

- `no-restricted-imports` checks conventional parent-relative paths such as `../../backend/fleet` and aliases such as `@/app/backend/fleet`. The restrictions include type imports, re-exports and literal dynamic imports. `typescript/no-require-imports` rejects CommonJS calls in the four areas.
- `import/no-nodejs-modules` flags Node built-ins in `app/ui/` and `app/interfaces/`. Read server configuration through [runtime settings](../app/backend/runtime/settings.ts).
- Oxlint replaces a rule when overrides overlap. The configuration combines area and purity restrictions for nested files so one cannot replace the other.

These checks match the written path. A nested folder with a reserved area name can also match. Computed paths, alternative aliases or a re-export through a file outside the four areas can escape detection. Review the browser dependency chain before introducing a server integration.

### Runtime and dependency injection

In application code, [the execution rules](../rules/ast-grep/effect/execution.yaml) reserve Effect runners, dependency provisioning and stream conversion to a web response for `app/backend/runtime/`. Tests and standalone scripts can run isolated programs. The rules cover TypeScript and TSX in `app/` plus `instrumentation.ts`.

- In a pipeline, return an Effect with its requirements visible in the third type parameter. For example, [readJourney](../app/backend/pipelines/read-journey.ts) needs `JourneyReader`. TypeScript catches a missing service when [the runtime](../app/backend/runtime/railway.ts) tries to run it.
- `Stream.runForEach` builds an Effect. `Effect.runPromise` executes it. The first belongs in a workflow and the second belongs in the runtime.
- Oxlint blocks direct operator and pipeline imports in HTTP routes, the page and startup. Pipelines and operators cannot import runtime, configuration or paths through `implementations/`. Operators cannot import pipelines. Keep a service contract independent of its implementations.
- Keep external access in `operators/<category>/effectful/<capability>/implementations/`. [Import rules](../rules/boundaries.ts) restrict filesystem, networking, timers and Effect resource imports. The runtime can import `effect/http` to supply a transport layer.
- [Structural rules](../rules/ast-grep/effect/capabilities.yaml) check server code for common resource operations such as `fetch`, `Date.now`, `Math.random`, `Ref.make`, timers and module-level maps. [Examples](../tests/rules/capabilities.yaml) show which forms match. The browser still uses HTTP and EventSource to reach the application.
- TypeScript checks the methods supplied to a service. Removing a required Layer from [the railway runtime](../app/backend/runtime/railway-services.ts) leaves a service in the Effect requirement type and fails type checking. Tests can supply their own implementations and CLI entry points can assemble isolated programs.

The [examples](../tests/rules/execution.yaml) cover member access, aliases of named imports and destructuring. These are syntax checks. An unrelated method with the same reserved name can match, and a dynamically computed property can escape detection. Review new adapters and indirect dependencies.

### What still needs review

The rules catch common syntax and dependency mistakes. They cannot establish that an implementation respects the intended product boundaries.

- **Assistant tools.** Keep tab-specific selections and approvals scoped to a request. For example, [Trenalia handlers](../app/backend/runtime/trenalia.ts) create a fresh approval set for each answer. Review the [registry](../app/backend/operators/railway/pure/trenalia.ts), outbound parameters, queue and cache policy, and attribution together. Never forward a prompt or model credential to the railway provider.
- **Monitoring.** Record counts and timings through the [monitoring runtime](../app/backend/runtime/monitoring.ts). Keep chat text, tool arguments, model credentials and provider bodies out of telemetry. Verify that long-lived streams measure time to headers separately from any completion metrics.
- **UI.** Use the [language provider](../app/ui/language.tsx) for English and Spanish copy, including accessible names and errors. Keep protocol keys, map commands and train identifiers stable when language changes. Check narrow layouts in both languages.

## Deterministic domain logic

Use `app/backend/operators/<category>/pure/` for deterministic calculations. The same checks also target paths under `app/**/domain/`. Keep configuration, runtime, pipelines and effectful operators out of these calculations. Pass in their results instead.

Use `app/backend/operators/<category>/effectful/` for a fallible decoder or for composing services. An operator that writes an observation requests a storage service. Its implementation owns the actual write.

For a pure step, the same decision should give the same result for the same inputs. Read clocks and external resources through injected services and pass the values into the calculation.

```ts
// app/backend/operators/railway/pure/is-expired.ts
export function isExpired(expiresAt: number, now: number): boolean {
  return now >= expiresAt;
}
```

An injected clock can supply the current time. A test can pass the exact expiration time to exercise the boundary without waiting.

Oxlint checks imports, including Node filesystem and network modules, common HTTP clients, SQLite, PostgreSQL, MySQL, MongoDB and Prisma packages listed in [rules/boundaries.ts](../rules/boundaries.ts). It restricts named random generators from Node crypto while allowing `createHash`. The same import restrictions apply to pure operators.

[ast-grep](../sgconfig.yaml) checks call patterns in `.ts`, `.mts` and `.cts` files. The three domain rules cover both deterministic locations above. The testing rules apply under `tests/` and in `*.test.*` and `*.spec.*` files.

| YAML rule                                                             | What it catches                                                                                                 |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| [no-domain-clock](../rules/ast-grep/domain/no-domain-clock.yaml)      | Direct clock reads such as `new Date()` or `Date.now()`. A supplied timestamp is allowed.                       |
| [no-domain-random](../rules/ast-grep/domain/no-domain-random.yaml)    | Calls such as `Math.random()` and `crypto.randomUUID()`.                                                        |
| [no-domain-network](../rules/ast-grep/domain/no-domain-network.yaml)  | Direct fetch calls and construction of WebSocket or XMLHttpRequest clients.                                     |
| [no-self-assertion](../rules/ast-grep/testing/no-self-assertion.yaml) | Comparing a simple identifier, boolean, null or integer with itself using `toBe`, `toEqual` or `toStrictEqual`. |
| [no-fixed-sleep](../rules/ast-grep/testing/no-fixed-sleep.yaml)       | An awaited Promise that resolves via a literal timeout. Wait for the result or use fake timers.                 |

Run `ast-grep scan` for the whole tree. Run `ast-grep test --skip-snapshot-tests` to check the [valid and invalid examples](../tests/rules/) without storing diagnostic snapshots. The examples describe which snippets should match. File paths determine where those rules apply during a scan.

These checks cover specific syntax. Local functions named `fetch` can match, and indirect calls through other names can escape detection. TSX and JavaScript files still get the applicable Oxlint rules. Review new dependencies and side effects when choosing a project stack.

For example, `app/orders/domain/price.ts` can accept a tax rate as a parameter. Code outside the domain reads the rate from configuration and renders the result. Import restrictions match the written import path, so an alias or re-export can hide a dependency.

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
