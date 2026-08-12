# #176 — Resource Forge Consumer Integration Go/No-Go Decision

**Status:** Draft
**Date:** 2026-08-12
**Issue:** [#176](https://github.com/rexescario-dev/flash-sale-system/issues/176)
**Epic:** [#171](https://github.com/rexescario-dev/flash-sale-system/issues/171) (EPIC-11)
**Methodology:** `docs/superpowers/specs/2026-08-12-issue-176-resource-forge-go-no-go-evaluation-design.md` (Accepted)

## Objective

Determine whether the evidence from the EPIC-11 spike (#172–#175) supports **STOP**, **ITERATE VIA RFC**, or **EXPAND MIGRATION** for broader Resource Forge adoption in Flash Sale System. This record evaluates the accepted #172 experiment; it does not implement anything, redesign Resource Forge, re-run the spike, or migrate additional resources.

## Evidence Sources

- Spec [#172](https://github.com/rexescario-dev/flash-sale-system/issues/172) (Accepted) — `docs/superpowers/specs/2026-08-11-issue-172-resource-forge-consumer-integration-design.md`
- Plan `docs/superpowers/plans/2026-08-11-issue-173-174-rf-consumer-spike.md` — Task 2 resolution notes, Task 8 fence/#176 notes, M5 return closure, Risks table
- Spike source: `apps/api/src/resource-forge-spike/**`
- Verification on record: Jest unit (212/212), `rf-graphql-vertical` integration (3/3), `graphql-api` sample integration (14/14), lint clean, and the rebuilt Docker production container (`ResourceForgeModule`/`ResourceForgeSpikeModule` init clean, both `/rf-graphql` and `/graphql` returned correct data against seeded Postgres)
- #175 (Prisma correspondence) — **not exercised** as of this record; scored N/A per spec #172 (optional, not a prerequisite)

## Decision Preconditions

This decision is based only on evidence produced by the accepted EPIC-11 consumer integration spike.

#176 does not:

- implement additional RF functionality
- redesign Resource Forge
- re-run the spike
- migrate additional Flash Sale resources

It determines whether the evidence supports STOP, ITERATE VIA RFC, or EXPAND MIGRATION — nothing more. Where evidence is missing, this record states "insufficient evidence" rather than speculating.

## Evaluation Criteria

| #   | Criterion                                                                        | Spec #172 Q | Score   | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --- | -------------------------------------------------------------------------------- | ----------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Resource modeling (identity/fields vs. domain mental model)                      | Q2          | PASS    | Spec #172's Candidate Resource table locks `fs`/`FlashSale` identity and all six fields against existing RF field types cleanly; the one friction point is manual `Date` → ISO-8601 string mapping since RF has no datetime `FieldType` (spec #172, "Date mapping" row). Minor, non-blocking.                                                                                                                                                                                                                                                                        |
| 2   | Nest discovery / `ResourceForgeModule` wiring                                    | Q1          | PARTIAL | Discovery/registration itself succeeded (`RESOURCE_REGISTRY.lookup()` after `moduleRef.init()` proves hosting worked), but `translateResources()` is always called against the provider's own `Resource` instance, never against anything read back out of the registry — the registry layer is metadata-only and isn't functionally exercised by translation (plan, Task 8 note 2).                                                                                                                                                                                 |
| 3   | GraphQL translation + host-handler binding DX                                    | Q3          | PARTIAL | Shipped RF `OperationHandler`/`invokeOperation`/`createOperationResolver` are synchronous-only, so the host GraphQL resolve must be `async`, await the FS repository itself, then close a **sync** `OperationHandlerProvider` over the already-loaded (or not-found) result before handing off to `createOperationResolver` (plan, M5 return closure + Task 8 note 3). This is a repeatable but real per-resource adapter shape RF does not provide.                                                                                                                 |
| 4   | Parallel-endpoint (`/rf-graphql` vs `/graphql`) friction                         | Q4          | PARTIAL | Spec #172 explicitly forbids schema merge/composition for this spike and defers unified-endpoint DX beyond EPIC-11 ("No schema merge or composition of RF types into the existing GraphQL module for this spike... explicitly deferred beyond EPIC-11"). Correct posture for a spike, but it means two independent, unmerged GraphQL surfaces exist with no production-viable unification story evaluated.                                                                                                                                                           |
| 5   | Registry dependency DX                                                           | Q5          | PARTIAL | Three distinct issues surfaced standing up the registry-based dependency, all fixed host-side: (a) a `transformIgnorePatterns` false-negative under pnpm's nested store that silently broke every RF import under Jest until the regex was corrected; (b) RF's ESM-only dist needed a dedicated babel transform + `{loose: true}` interop to load under Jest's CJS `require()` at all; (c) RF's own first `0.1.0` publish shipped an unresolvable `workspace:*` specifier, requiring a `pnpm publish` republish on RF's side (plan, Task 2 resolution findings 1–3). |
| 6   | Fence pressure (purchase, Redis, persistence authority, illegal schema wrappers) | Q6          | PASS    | Diff review confirmed no edits to purchase/Redis/existing `GraphQLModule` factory beyond importing the spike module (plan, Task 8 Step 2).                                                                                                                                                                                                                                                                                                                                                                                                                           |
