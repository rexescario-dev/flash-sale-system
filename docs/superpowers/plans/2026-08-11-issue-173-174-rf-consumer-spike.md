# #173–#174 Resource Forge Consumer Spike Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Consume **published** Resource Forge packages as normal registry semver dependencies in Flash Sale `apps/api` (#173) and prove the Accepted vertical path through **shipped RF Operation binding/invocation** (#174): hand-authored `fs`/`FlashSale` → Nest discovery/registry → `translateResources` → `/rf-graphql` → `createOperationResolver` / `invokeOperation` → Flash Sale-owned find-by-id → application-level JSON `String!`. Flash Sale System and Resource Forge are independent repositories; Flash Sale's dependency resolution MUST NOT depend on any developer's filesystem/worktree layout or on a Resource Forge checkout existing in CI/deployment.

**Architecture:** Spike module under `apps/api/src/resource-forge-spike/`. Nest hosts RF via `ResourceForgeModule.forRoot()` + `@DiscoverableResource`. GraphQL surface is a second Apollo Server on Express path `/rf-graphql` (existing `/graphql` Nest GraphQLModule untouched). Query execution **must** go through RF `OperationBinding` + `createOperationResolver` (or equivalent `binding.invoke` + `mapSemanticResult`). Direct “replace field resolve and return JSON” is **forbidden**. (Unchanged by this revision — packaging mode only.)

**Tech Stack:** NestJS 11 (CJS), Apollo Server 5 + `@as-integrations/express5` (already in `apps/api/package.json`), GraphQL.js 16, registry-published `@resource-forge/{core,nest,graphql}` (`^0.x.y`), existing `@flash-sale/domain` `FLASH_SALE_REPOSITORY` / `FlashSaleRepository.findById` / `FlashSaleNotFoundError`, Jest.

**Authoritative specification:** [`docs/superpowers/specs/2026-08-11-issue-172-resource-forge-consumer-integration-design.md`](../specs/2026-08-11-issue-172-resource-forge-consumer-integration-design.md) (**Accepted**; re-Accepted 2026-08-11 after packaging-mode revision — see spec header). Where this plan and the specification disagree, the specification wins.

**Tracking:** [#173](https://github.com/rexescario-dev/flash-sale-system/issues/173), [#174](https://github.com/rexescario-dev/flash-sale-system/issues/174) (parent [#171](https://github.com/rexescario-dev/flash-sale-system/issues/171); design [#172](https://github.com/rexescario-dev/flash-sale-system/issues/172))

**Base:** `flash-sale-system` `main`. The Resource Forge checkout at `/home/rex/Project/resource-forge` is **not** part of the Flash Sale dependency graph; it MAY be built/run locally only to determine or validate the published `0.x` version being consumed.

**Status:** **M5 blocker cleared (2026-08-12) — M6 resumed and re-verified end-to-end.** `@resource-forge/core@0.1.0`, `@resource-forge/nest@0.1.1`, `@resource-forge/graphql@0.1.1` are published to the public npm registry. Task 2 is complete against real registry dependencies (see **Task 2 resolution** below); Tasks 3–8 are re-verified end-to-end on top of it (typecheck clean, 212/212 unit tests, targeted `rf-graphql-vertical` 3/3, sampled `graphql-api` 14/14, lint clean). See prior **M5 blocker** section below for historical record of the block itself.

**Commits / PR:** Only when the user asks. Prefer one delivery PR for #173+#174.

---

## M5 blocker (2026-08-11, later revision)

**M5 blocker: #173 requires published semver-addressable RF packages, but the required RF packages are not currently registry-consumable.**

Evidence:

- `@resource-forge/{core,nest,graphql}` `package.json` all declare `"version": "0.0.0"`.
- No `.npmrc` in either `flash-sale-system` or `resource-forge` configures a registry publish target beyond pnpm defaults (`resource-forge/.npmrc` only sets `auto-install-peers`/`strict-peer-dependencies`).
- `npm view @resource-forge/core versions` (and `nest`, `graphql`) → `404 Not Found` against the public npm registry. No private registry is configured in `workflow.yaml` or elsewhere in this repo.

**Smallest prerequisite before #173 can proceed:** Resource Forge publishes `@resource-forge/core`, `@resource-forge/nest`, and `@resource-forge/graphql` at a real `0.x` version to a registry this repo's package manager can resolve (public npm, or a private registry configured via this repo's own `.npmrc`/CI). That publication work belongs to the Resource Forge repository and is explicitly **not** part of #172–#174 (no release automation, versioning architecture, or registry setup is to be designed here).

**Do not work around this blocker with:**

- `file:` or `workspace:*` dependencies pointing outside this repo
- Vendoring RF source into Flash Sale
- Changing #172 semantics (Resource shape, Operation contract, topology) to avoid the packaging problem

**Until the prerequisite clears:** #173 dependency wiring (Task 2) stays blocked. Tasks 3–8 describe RF-contract-shape work that does not itself reference a filesystem path and remains valid once real registry dependencies are in place, but cannot be re-verified end-to-end (typecheck/build/tests against the actual consumer dependency) until Task 2 is redone.

---

## Task 2 resolution (2026-08-12) — prerequisite cleared, Task 2 executed

Resource Forge published `@resource-forge/core@0.1.0`, `@resource-forge/nest@0.1.1`, `@resource-forge/graphql@0.1.1` to the public npm registry (org: `resource-forge`). Task 2 was executed against these real registry dependencies:

- `apps/api/package.json`: `@resource-forge/{core,nest,graphql}` changed from `workspace:*` to `^0.1.0` (registry semver ranges).
- `pnpm-workspace.yaml`: removed the three RF relative-path entries — Resource Forge is no longer part of the Flash Sale workspace.
- `pnpm-lock.yaml`: now records real registry tarball resolutions for all three packages, not `link:` entries.
- `apps/api/jest.config.cjs` / `jest.integration.config.cjs`: removed the `moduleNameMapper` entries pointing at the local RF checkout's TypeScript source (that mode no longer exists — see Packaging note).

**Two new consumer findings for #176, both fixed on the host side (jest config only — no RF source changes needed beyond what's noted):**

1. **`transformIgnorePatterns` false-negative under pnpm's nested store.** The original pattern `/node_modules/(?!(@resource-forge)/)` only inspects the segment immediately after the _first_ `node_modules/` in the path. Under pnpm, the real path is `node_modules/.pnpm/@resource-forge+core@0.1.0/node_modules/@resource-forge/core/...` — two `node_modules/` segments — so the pattern matched (and excluded) the file at the _first_ segment, before ever reaching the real `@resource-forge/` segment. Every RF import failed with `SyntaxError: Unexpected token 'export'` even though `@resource-forge` was supposedly excluded from ignore. Fixed by checking the rest of the path for `@resource-forge` anywhere ahead (`/node_modules/(?!.*@resource-forge)`), not just the adjacent segment.
2. **ESM-only RF dist is genuinely unloadable via Jest/ts-jest under CJS `require()`**, confirming the risk this plan's Risks table already flagged. `@resource-forge/{core,nest,graphql}` ship `"type": "module"` with no `require` condition in `exports` — Node's CJS `require()` (which Jest's `testEnvironment: 'node'` uses) cannot load that at all, and ts-jest doesn't transform files outside its TS project (`node_modules` is excluded from `include`). Fixed with a second `transform` entry routing `node_modules/@resource-forge/**/*.js` through `babel-jest` + `@babel/plugin-transform-modules-commonjs` (new file: `apps/api/babel-node-modules.config.cjs`), before ts-jest ever sees app source. Required `{ loose: true }` on the babel plugin — default (spec-compliant) CJS interop defines named exports as non-configurable getters, which broke `jest.spyOn(core, 'invokeOperation')` in the M6 hard-rule test (`Cannot redefine property`); loose mode uses plain mutable assignment instead.
   - **Not yet exercised:** this fix only proves the Jest/ts-jest test path. A compiled `nest build` / `node dist/main.js` production runtime would hit the _same_ `ERR_REQUIRE_ESM` Node error on `require('@resource-forge/core')`, and nothing here fixes that path — Nest's CLI build is CJS-only in this app. If/when this spike (or any real adoption) needs to actually run the compiled server, RF shipping a `require` condition (dual CJS/ESM build) becomes a real, non-optional prerequisite, not just a DX nice-to-have. Recorded as a #176 finding, not fixed here (out of #172–#174 scope: no RF source changes).
3. **Also confirmed and fixed in Resource Forge itself (not a Flash Sale finding, recorded for completeness):** the first `0.1.0` publish used raw `npm publish`, which does not rewrite pnpm's `workspace:*` protocol specifiers — `@resource-forge/nest`/`graphql`'s published `dependencies["@resource-forge/core"]` literally said `workspace:*`, unresolvable outside a pnpm workspace. Caught by this exact `pnpm install` (`ERR_PNPM_WORKSPACE_PKG_NOT_FOUND`). Fixed by republishing `nest`/`graphql` as `0.1.1` via `pnpm publish` (which performs the rewrite to a resolved version) instead of `npm publish`.

**Verification (2026-08-12, against real registry deps):**

| Check                                                                               | Result                                       |
| ----------------------------------------------------------------------------------- | -------------------------------------------- |
| `pnpm install`                                                                      | Registry resolutions in lockfile; no `link:` |
| `pnpm --filter api typecheck`                                                       | Passed                                       |
| `npx jest` (full unit suite)                                                        | 32 suites / 212 tests passed                 |
| `jest --config jest.integration.config.cjs --testPathPatterns=rf-graphql-vertical`  | 3/3 passed                                   |
| `jest --config jest.integration.config.cjs --testPathPatterns=graphql-api` (sample) | 14/14 passed                                 |
| `eslint "{src,test}/**/*.ts"`                                                       | Clean                                        |

---

## M5 return closure (why this revision exists)

Prior Draft Task 6 attached a custom GraphQL `resolve` that called `findById` and returned JSON **without** RF Operation invocation. That violated Accepted #172’s vertical contract and is rejected.

### Settled question: async repository vs shipped RF OperationHandler

**Verified against RF `main` (packages rebuilt):**

| Fact                                       | Evidence                                                                                                                        |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `OperationHandler` is synchronous          | `@resource-forge/core` type: `(args) => SemanticResultReport` (no `Promise`)                                                    |
| `invokeOperation` is synchronous           | core `invoke-operation.ts`                                                                                                      |
| `createOperationResolver` is synchronous   | graphql `resolvers.ts` — calls `binding.invoke` then `mapSemanticResult`                                                        |
| Intended host wiring                       | graphql public exports: `translateResources`, `createOperationResolver`, `OperationBinding`, context `operationHandlerProvider` |
| Schema has no baked-in Operation resolvers | `buildGraphqlSchema` field configs are type/args only; host must attach resolvers from bindings                                 |

**Answer:** A host **cannot** register an async `OperationHandler` with shipped RF. A host **can** still use the shipped Operation binding path if async I/O happens **outside** the handler, then a **sync** `OperationHandlerProvider` closes over the loaded value (or throws) and **`createOperationResolver(binding)`** performs invocation.

**Allowed async adaptation (host GraphQL glue — not an FS schema wrapper):**

```text
GraphQL resolve (async, host)
  → await FlashSaleRepository.findById(id)   // existing FS data-access
  → build sync OperationHandlerProvider closing over sale | throw FlashSaleNotFoundError
  → return createOperationResolver(binding)(parent, args, { operationHandlerProvider }, info)
       → binding.invoke → invokeOperation → mapSemanticResult → String!
```

**Forbidden:**

```text
GraphQL resolve → findById → return JSON.stringify(...)   // bypasses RF Operation binding
```

**Hard rule for M6:** The implementation MUST use the shipped RF Operation binding/invocation contract for `byId`. A direct GraphQL resolver override that returns the JSON payload without `createOperationResolver` / `binding.invoke` is not an acceptable substitute. If during M6 it is discovered that even the allowed adaptation cannot be made to work with shipped RF exports, **stop** and return to #172/#176 — do not invent a Flash-Sale-side execution path.

Record for #176: sync-only OperationHandler forces host async preload/adapt glue around Nest repositories.

---

## Verified RF + Flash Sale contracts (do not re-discover as “maybe”)

Verified 2026-08-11 against rebuilt RF `dist` and flash-sale domain sources:

### `@resource-forge/nest`

- `ResourceForgeModule.forRoot()` / `forRootAsync`
- `@DiscoverableResource()`, `ResourceDeclarationProvider.provideResource(): Resource | Promise<Resource>`
- `RESOURCE_REGISTRY` (Symbol) → `ResourceRegistry` (metadata projection only after `projectResourceMetadata`)
- Hosting: validate → project → register (full Resource is **not** stored in registry)

### `@resource-forge/graphql`

- `translateResources(resources) → Result<{ schema, resolverBindings }, …>`
- `resolverBindings.operations: ReadonlyMap<rootFieldName, OperationBinding>`
- `createOperationResolver(binding)`
- `rootFieldNameForOperation(identity, operationName)` **is exported**
- For `fs`/`FlashSale` + op `byId` → root field **`fsFlashSale_byId`**, GraphQL type **`String!`**

### `@resource-forge/core`

- `createResourceIdentity`, `validateResource`, `emptyAnnotations`, `invokeOperation`
- Field types: `string` \| `number` \| `boolean` only

### Flash Sale host (existing)

- `FLASH_SALE_REPOSITORY` Symbol + `FlashSaleRepository.findById(id): Promise<FlashSale | null>` from `@flash-sale/domain`
- `FlashSaleNotFoundError` from `@flash-sale/domain` (reuse; do not invent a new error type)
- Wired today in `FlashSaleModule` via `PrismaFlashSaleRepository`
- Apollo: `@apollo/server` ^5.5.1 and `@as-integrations/express5` ^1.1.2 already direct deps of `apps/api`

---

## Delivery intent

1. Registry-resolved semver dependencies on RF core/nest/graphql (#173)
2. Hand-authored Resource + Nest discovery/registry (#173/#174)
3. `/rf-graphql` serving RF-translated schema with Operation resolvers from bindings (#174)
4. Real find-by-id → sync handler → RF invoke → JSON `String!` (#174)
5. Targeted proof `/graphql` remains usable for the same seeded sale (#174)
6. DX notes for #176 (no full #176 write-up in this plan)

**Out of plan:** #175, #176 decision doc, CLI/`from-prisma`, schema merge, npm publish _implementation_ (release automation, versioning architecture, registry setup — Resource Forge repo work), RF product changes, purchase/Redis changes. (Publication _availability_ is in scope as the M5 blocker — Flash Sale consumes the result but does not build the release pipeline.)

---

## Constraints (from Accepted #172 + this revision)

| SHALL                                                                                                                                    | SHALL NOT                                                                                              |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Use registry-resolved `^0.x.y` RF dependencies; Resource Forge checkout may only be used independently to validate the published release | Use `file:`, `workspace:*`, `link:`, vendored source, or any filesystem path to consume Resource Forge |
| Keep Nest `/graphql` GraphQLModule untouched                                                                                             | Merge RF into code-first schema                                                                        |
| Mount parallel `/rf-graphql`                                                                                                             | Feature-flag replace existing schema                                                                   |
| Execute `byId` via RF Operation binding (`createOperationResolver` / `binding.invoke`)                                                   | Return JSON from a custom resolve that skips RF invocation                                             |
| Use existing `FLASH_SALE_REPOSITORY.findById`                                                                                            | New persistence abstractions                                                                           |
| Identity/fields/op shape per #172; dates ISO-8601 strings                                                                                | `status` / `product` Relation; object Operation results                                                |
| Record sync-handler async glue as #176 finding                                                                                           | Wait on unfinished RF async OperationHandler / composite results                                       |

---

## Ownership boundaries

| Area                                                                   | Role                                                                                                    |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `apps/api/src/resource-forge-spike/**`                                 | Owns spike Resource, RF Nest wiring, `/rf-graphql` Apollo mount, JSON encode, Operation handler factory |
| `apps/api/src/app.module.ts`                                           | Import spike module only                                                                                |
| `apps/api/package.json`                                                | Registry-resolved `^0.x.y` RF deps only — no `file:`/`workspace:*`/`link:`                              |
| `flash-sale/**`, `purchase/**`, `redis/**`, existing GraphQL resolvers | Untouched                                                                                               |
| Resource Forge repo                                                    | Publish + build/validate only (not a Flash Sale workspace member)                                       |

---

## Planning decisions (non-normative)

1. Operation name **`byId`** → root field **`fsFlashSale_byId`** (verified naming function).
2. `/rf-graphql` via Express-mounted Apollo Server 5 (avoids Nest dual code-first collisions); still Nest-process GraphQL.
3. Async adaptation pattern as settled above.
4. Provider retains Resource instance for `translateResources`; registry lookup asserts hosting hit (metadata only) — #176 DX note, not a Flash-Sale invention.
5. Not-found: throw existing `FlashSaleNotFoundError` before/instead of successful invoke when `findById` returns null.
6. Suggested module file split (implementer may rename if clearer; must preserve Operation-binding rule):
   - Resource builder + provider
   - JSON encoder
   - RF schema + binding attach helper
   - Apollo bootstrap (`OnModuleInit` + `OnModuleDestroy` → `server.stop()`)
   - Spike Nest module

---

## Packaging note

Flash Sale consumes Resource Forge exclusively through registry-resolved semver dependencies (`^0.x.y`). The Resource Forge repository is **not** part of the Flash Sale workspace and MUST NOT be added to `pnpm-workspace.yaml`. Local Resource Forge checkouts may be used independently to validate a release, but must never participate in Flash Sale dependency resolution.

**Superseded (historical, 2026-08-11 earlier revision):** M6 initially added the three RF package paths to `pnpm-workspace.yaml` and consumed them via `workspace:*` from `apps/api` — a local checkout link, not npm publish and not vendored source. That approach is no longer the plan (see M5 blocker) and MUST NOT be reintroduced to work around unpublished packages.

---

## Slice sequence

| Slice | Issue | Outcome                                                                 |
| ----- | ----- | ----------------------------------------------------------------------- |
| A     | #173  | RF linked; Nest discovery registers `fs`/`FlashSale` metadata           |
| B     | #174  | Operation-bound `/rf-graphql` vertical read + targeted `/graphql` check |

A before B.

---

## TDD / verification

- Unit: Resource + `translateResources` → `fsFlashSale_byId: String!`; JSON encoder via real `FlashSale.create` (domain API); Operation path unit test that mocks repository then asserts `createOperationResolver` return equals encoder output (and that invoke is used — e.g. spy `invokeOperation` or assert provider called).
- Integration: introspection asserts `fsFlashSale_byId` → non-null `String`; query returns JSON of six scalars from seeded DB via repository; targeted `/graphql` `flashSale(id:)` still returns for same id.
- **Do not** gate #174 Accept on the entire `graphql-api.integration` suite. Run a **targeted** existing `/graphql` assertion in the spike integration spec (and optionally sample the suite). Document any unrelated pre-existing suite failures separately.

---

### Task 1: Branch + establish RF version

**Revised:** Flash Sale does **not** consume Resource Forge through a local `file:`/checkout-path dependency. The RF checkout below is used only to determine/validate the published version; it is not the dependency resolution mechanism.

- [x] **Step 1: Branch / worktree from flash-sale `main`**

```bash
cd /home/rex/Project/test/flash-sale-system
git fetch origin && git checkout main && git pull --ff-only origin main
git worktree add .worktrees/173-174-rf-consumer-spike -b feat/173-174-rf-consumer-spike main
cd .worktrees/173-174-rf-consumer-spike
```

Fallback: branch in place if worktree blocked.

- [x] **Step 2 (informative only — does not establish the consumer dependency): Build/inspect the RF checkout** to confirm exports and to determine what `0.x` version corresponds to the current Accepted RF contracts.

```bash
cd /home/rex/Project/resource-forge
git checkout main && git pull --ff-only origin main
pnpm --filter @resource-forge/core --filter @resource-forge/nest --filter @resource-forge/graphql build
node --input-type=module -e "import {ResourceForgeModule} from './packages/nest/dist/index.js'; import {translateResources,createOperationResolver,rootFieldNameForOperation} from './packages/graphql/dist/index.js'; console.log(typeof ResourceForgeModule.forRoot, typeof translateResources, typeof createOperationResolver, typeof rootFieldNameForOperation)"
```

Expected: all `function`. Result (2026-08-11): confirmed — but `package.json` versions are `0.0.0` in the checkout, i.e. **not yet an actual published `0.x` release**. See M5 blocker.

- [x] **Step 3: Confirm a real published `0.x` version exists** for `@resource-forge/{core,nest,graphql}` on a registry this repo can resolve. Result (2026-08-12): `0.1.0`/`0.1.1` published to public npm — see **Task 2 resolution**.

---

### Task 2: #173 — Registry dependency wiring

- [x] **Step 1: Determine the actual released/available `0.x` versions** of `@resource-forge/core`, `@resource-forge/graphql`, `@resource-forge/nest` from the configured registry. Resolved: `core@0.1.0`, `nest@0.1.1`, `graphql@0.1.1` (patch bump for nest/graphql to fix a `workspace:*` publish defect — see Task 2 resolution).

- [x] **Step 2: Add normal semver dependencies** to `apps/api/package.json` — `"@resource-forge/{core,graphql,nest}": "^0.1.0"`. No `file:`, `workspace:*`, or `link:` entries.

- [x] **Step 3: `pnpm install`** from the flash-sale root.

- [x] **Step 4: Verify the packages resolve from the configured package registry** (not a local path) — `apps/api/node_modules/@resource-forge/*` symlinks resolve into `node_modules/.pnpm/@resource-forge+*` (pnpm store from the registry download), not the local checkout.

- [x] **Step 5: Verify TypeScript/runtime imports** against the registry-resolved packages — typecheck clean; unit/integration tests pass through the real ESM `dist` (required a Jest transform fix, see Task 2 resolution).

- [x] **Step 6: Verify `pnpm-lock.yaml` contains registry package resolutions** rather than `link:` entries — confirmed (tarball/registry resolution entries for all three).

- [x] **Step 7: Record any package-version/API mismatch** between the published `0.x` package and what #172/this plan assumes as a consumer finding for #176 — see Task 2 resolution findings 1–3.

---

### Task 3: Resource builder (TDD)

- [x] **Step 1: Failing unit test** for `buildFsFlashSaleResource()`:
  - identity `{ namespace:'fs', name:'FlashSale' }`
  - six fields with types per #172 (`startsAt`/`endsAt` = `string`)
  - one operation `{ name:'byId', kind:'query', params:[{name:'id', type:'string', optional:false, nullable:false}], result:'string' }`
  - `translateResources([resource]).ok === true`
  - Query field `fsFlashSale_byId` type `String!`
  - `rootFieldNameForOperation(resource.identity, 'byId') === 'fsFlashSale_byId'`

- [x] **Step 2: Implement** with `createResourceIdentity` + `validateResource` + `emptyAnnotations` + `constraints: []` (match RF validateResource requirements).

- [x] **Step 3: Tests pass.**

---

### Task 4: JSON encoder (TDD)

Use the **real** domain type via `FlashSale.create` (verified API). For unit purposes `remainingStock === totalStock` is fine; the integration test proves repository-loaded `remainingStock`.

- [x] **Step 1: Failing test** — `FlashSale.create({ id, productId, startsAt, endsAt, totalStock })` → `flashSaleToFsJsonString(sale)` parses to six keys with ISO-8601 `startsAt`/`endsAt`.

- [x] **Step 2: Implement encoder** mapping `getId`, `getProductId`, `getStartsAt().toISOString()`, `getEndsAt().toISOString()`, `getTotalStock`, `getRemainingStock`.

- [x] **Step 3: Tests pass.** Do not use `reconstitute` in the plan/tests unless needed for a specific remainingStock case; prefer integration for non-full remaining stock.

---

### Task 5: Nest discovery provider + module (#173)

- [x] **Step 1: `@DiscoverableResource` provider** implementing `ResourceDeclarationProvider`, holding `buildFsFlashSaleResource()` instance.

- [x] **Step 2: Spike module** imports `ResourceForgeModule.forRoot()` + `FlashSaleModule` (for repository token later); registers provider.

- [x] **Step 3: `AppModule` imports spike module** without editing existing `GraphQLModule.forRootAsync`.

- [x] **Step 4: Hosting test** — after `moduleRef.init()`, `RESOURCE_REGISTRY.lookup(fs/FlashSale).status === 'hit'`. Document in test comment: hit proves metadata registration, not that registry stores the Resource used for translation; translation uses provider instance.

- [x] **Step 5: `pnpm --filter api typecheck`.**

---

### Task 6: Operation-bound executable schema + `/rf-graphql` bootstrap (#174)

**This task is the heart of the M5 fix.**

- [x] **Step 1: Unit test — Operation binding path (fail first)**

With a fake `FlashSaleRepository` returning a known `FlashSale`:

1. `translateResources([resource])`
2. `binding = translated.value.resolverBindings.operations.get('fsFlashSale_byId')`
3. Expect `binding` defined
4. Call host helper `resolveFsFlashSaleById(binding, repo)(null, { id }, {}, info)` (name flexible)
5. Assert result string equals `flashSaleToFsJsonString(sale)`
6. Assert the path used RF invocation — e.g. spy on `invokeOperation` from `@resource-forge/core` **or** assert `binding.invoke` was exercised via provider call count

Forbidden assertion pattern: helper that never touches `createOperationResolver` / `binding.invoke`.

- [x] **Step 2: Implement host helper (required shape)**

```ts
import { createOperationResolver, type OperationBinding } from '@resource-forge/graphql';
import type { OperationHandlerProvider } from '@resource-forge/core';
import {
  FlashSaleNotFoundError,
  type FlashSaleId,
  type FlashSaleRepository,
} from '@flash-sale/domain';
import { flashSaleToFsJsonString } from './fs-flash-sale-json';

export function createFsFlashSaleByIdResolve(
  binding: OperationBinding,
  flashSales: FlashSaleRepository,
) {
  const rfResolve = createOperationResolver(binding);
  return async (
    parent: unknown,
    args: { id?: unknown },
    _context: unknown,
    info: unknown,
  ): Promise<unknown> => {
    const id = String(args.id ?? '');
    const sale = await flashSales.findById(id as FlashSaleId);
    if (sale === null) {
      throw new FlashSaleNotFoundError();
    }
    const operationHandlerProvider: OperationHandlerProvider = (_resource, operationName) => {
      if (operationName !== 'byId') return undefined;
      return () => ({
        outcome: 'value' as const,
        value: flashSaleToFsJsonString(sale),
      });
    };
    return rfResolve(parent, args, { operationHandlerProvider }, info as never);
  };
}
```

- [x] **Step 3: Build executable schema from translation**

- `translateResources([providerResource])`
- For each `resolverBindings.operations` entry, set Query field resolve to the helper above for `fsFlashSale_byId` (only Operation in this spike)
- Rebuild `GraphQLSchema` Query type with those resolves (RF schema ships without Operation resolves — attaching **binding-backed** resolves is required host wiring, not a custom schema)

- [x] **Step 4: Apollo bootstrap**

- `OnModuleInit`: assert registry hit; `new ApolloServer({ schema })`; `await server.start()`; mount at `/rf-graphql` with `@as-integrations/express5` `expressMiddleware`
- `OnModuleDestroy`: `await server.stop()` (own the lifecycle; mirror `PrismaService` style)
- Body parsing: verify against Nest Express adapter — prefer Apollo/expressMiddleware defaults; add `express.json()` **only if** required after a failing smoke request. Do not double-parse blindly.

- [x] **Step 5: Smoke** `POST /rf-graphql` `{ "__typename" }` returns GraphQL JSON (not 404).

---

### Task 7: Vertical integration test (#174)

- [x] **Step 1: Integration spec** using `AppModule` + Prisma seed (unique ids), patterned after existing graphql integration helpers.

Assertions (all required):

1. **Introspection / schema contract:** `fsFlashSale_byId` exists and returns non-null `String` (via `__type` / `__schema` query or `schema.getQueryType()` in-process). Protects against “custom schema that happens to return JSON.”
2. **Vertical query:** `{ fsFlashSale_byId(id: "<seeded>") }` → `JSON.parse` has six locked keys matching DB/domain values (ISO dates).
3. **Targeted `/graphql` regression:** same app, `{ flashSale(id: "<seeded>") { id remainingStock } }` still returns data (existing product API untouched).

- [x] **Step 2: Run**

```bash
pnpm --filter api test:integration -- --testPathPattern='rf-graphql-vertical'
```

- [x] **Step 3: Optional suite sample** — may run `graphql-api.integration` for confidence; **#174 acceptance does not require the full suite green**. If the suite fails for unrelated reasons, document separately; do not block the spike on them.

---

### Task 8: Fence + #176 notes

- [x] **Step 1:** `typecheck` + spike unit + `rf-graphql-vertical` integration green.

- [x] **Step 2:** Diff review — no edits to purchase/Redis/existing GraphQLModule factory beyond importing spike module.

- [x] **Step 3:** PR/#176 notes minimum:
  1. **[Superseded by the 2026-08-11 packaging-mode revision — kept as historical record, not current guidance]** `file:` path + ESM(RF)/CJS(Nest) friction — pure `file:` deps failed under pnpm (RF packages declare `@resource-forge/core` as `workspace:*`); resolved by adding the three RF package paths to `pnpm-workspace.yaml` and consuming via `workspace:*` (still a local checkout link, not vendored/published — see Packaging note above). Separately, `ts-jest` runs RF's compiled ESM `dist` through Jest's CJS-oriented transform; both `apps/api/jest.config.cjs` and `jest.integration.config.cjs` needed `moduleNameMapper` entries pointing `@resource-forge/{core,nest,graphql}` at RF's **TypeScript source** (not `dist`) plus a `transformIgnorePatterns` carve-out, so ts-jest compiles RF alongside host code instead of hitting raw ESM `import`/`export` under CJS. This is a test-runner-only fix; it does not touch a compiled `nest build` / `node dist/main.js` runtime path, which was not exercised by this spike. **This local-checkout consumption mode itself is no longer the plan** (see M5 blocker); the ESM/CJS interop question resurfaces once real registry packages are wired in Task 2 and should be re-verified then, not assumed solved.
  2. Registry = metadata only; translation uses provider Resource — `RESOURCE_REGISTRY.lookup()` after `moduleRef.init()` proves hosting/discovery succeeded, but `translateResources()` is always called against the `FsFlashSaleResourceProvider`'s own `Resource` instance, not anything read back out of the registry.
  3. Sync-only OperationHandler → async host adapt glue around `createOperationResolver` — shipped RF `OperationHandler`/`invokeOperation`/`createOperationResolver` are synchronous, so the host GraphQL resolve is `async`, awaits `FlashSaleRepository.findById` itself, then closes a **sync** `OperationHandlerProvider` over the already-loaded (or not-found) result before handing off to `createOperationResolver(binding)`. Any future host with heavier or multi-step async I/O will need the same shape.
  4. Scalar/JSON Operation result awkwardness (Accepted #172) — the only way to expose six typed fields through one RF Operation today is to serialize them into a single `String!` (`flashSaleToFsJsonString`) and have the GraphQL client `JSON.parse` it; there is no per-field typing or partial-selection on the wire, which is a real ergonomics cost callers will notice versus the existing code-first `/graphql` `flashSale` query.

---

## Traceability

| Spec / return item                                                                    | Tasks                         |
| ------------------------------------------------------------------------------------- | ----------------------------- |
| Packaging #173 (registry-resolved semver dep; blocked on RF publication — M5 blocker) | 1–2, 5                        |
| Candidate Resource                                                                    | 3                             |
| Scalar/JSON + dates                                                                   | 4, 6–7                        |
| Operation binding vertical path                                                       | 6–7 (hard rule)               |
| Topology `/rf-graphql`                                                                | 6–7                           |
| Fences                                                                                | 8                             |
| M5 return: no resolver bypass                                                         | 6 hard rule + unit spy/assert |

---

## Risks (execution only)

| Risk                                                                                                                                            | Mitigation                                                                                                                                                  | Outcome (2026-08-12)                                                                                                                                               |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| RF package publication/version availability — packages are not currently published (`0.0.0`, 404 on public npm, no private registry configured) | Treat as **M5 blocker**; resolve in the Resource Forge repository before Task 2 proceeds; do not fall back to a filesystem path                             | **Resolved** — `core@0.1.0`, `nest`/`graphql@0.1.1` published to public npm                                                                                        |
| Consumer compatibility with the published `0.x` contracts                                                                                       | Task 2 Step 7: record any mismatch between the published package surface and what #172/this plan assumes as a #176 finding                                  | **Materialized, fixed, recorded** — see Task 2 resolution findings 1–3                                                                                             |
| Semver compatibility across the three RF packages (`core`/`nest`/`graphql` must be mutually compatible published versions)                      | Pin/verify compatible `^0.x.y` ranges together at Task 2 Step 1; do not mix an unpublished local build of one package with published versions of the others | Resolved — all three under `^0.1.0`, verified compatible via passing tests                                                                                         |
| Potential API/runtime differences between the published package and the RF checkout used for Task 1 validation                                  | Task 2 Step 5 (import verification) must run against the actual registry-resolved package, not the checkout                                                 | Verified — typecheck/tests run against the real registry install                                                                                                   |
| CJS/ESM load (Nest CJS consuming RF's ESM build) — still relevant once real packages are wired                                                  | Smallest host load fix once Task 2 is unblocked; record as #176 note if it recurs                                                                           | **Materialized for Jest, fixed** (babel transform); **compiled `nest build` runtime path NOT exercised** — open #176 finding, RF has no `require` export condition |
| Body parser conflict                                                                                                                            | Smoke first; add json middleware only if needed                                                                                                             | Did not recur                                                                                                                                                      |
| Apollo lifecycle leaks in tests                                                                                                                 | `OnModuleDestroy` + `app.close()` in integration                                                                                                            | Did not recur                                                                                                                                                      |

---

## Gate

**M5 blocker cleared; M6 resumed and re-verified end-to-end — 2026-08-12.** Resource Forge published `@resource-forge/core@0.1.0`, `@resource-forge/nest@0.1.1`, `@resource-forge/graphql@0.1.1` to the public npm registry. Task 2 (#173 dependency wiring) is complete against real registry dependencies (see **Task 2 resolution**). Tasks 3–8's prior verification, previously superseded pending this prerequisite, is now re-run end-to-end on top of the real registry install: typecheck clean, 212/212 unit tests, targeted `rf-graphql-vertical` 3/3, sampled `graphql-api` 14/14, lint clean.

**Implementation plan (Tasks 1–8) complete for #173–#174.** No unresolved invent-semantics gaps; no scope expansion. Ready for **M7 Code Review** — see the M7 outcome recorded separately (session Slice Completion Report), not restated here per M7's own no-fix-during-review rule.
