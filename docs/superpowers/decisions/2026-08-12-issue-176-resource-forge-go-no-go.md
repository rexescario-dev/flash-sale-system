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

| #   | Criterion                                                                        | Spec #172 Q    | Score                                                     | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --- | -------------------------------------------------------------------------------- | -------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Resource modeling (identity/fields vs. domain mental model)                      | Q2             | PASS                                                      | Spec #172's Candidate Resource table locks `fs`/`FlashSale` identity and all six fields against existing RF field types cleanly; the one friction point is manual `Date` → ISO-8601 string mapping since RF has no datetime `FieldType` (spec #172, "Date mapping" row). Minor, non-blocking.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 2   | Nest discovery / `ResourceForgeModule` wiring                                    | Q1             | PARTIAL                                                   | Discovery/registration itself succeeded (`RESOURCE_REGISTRY.lookup()` after `moduleRef.init()` proves registration and lookup worked — runtime hosting correctness is established separately by row 7), but `translateResources()` is always called against the provider's own `Resource` instance, never against anything read back out of the registry — the registry layer is metadata-only and isn't functionally exercised by translation (plan, Task 8 note 2).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 3   | GraphQL translation + host-handler binding DX                                    | Q3             | PARTIAL                                                   | Shipped RF `OperationHandler`/`invokeOperation`/`createOperationResolver` are synchronous-only, so the host GraphQL resolve must be `async`, await the FS repository itself, then close a **sync** `OperationHandlerProvider` over the already-loaded (or not-found) result before handing off to `createOperationResolver` (plan, M5 return closure + Task 8 note 3). This is a repeatable but real per-resource adapter shape RF does not provide.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 4   | Parallel-endpoint (`/rf-graphql` vs `/graphql`) friction                         | Q4             | PARTIAL                                                   | Spec #172 explicitly forbids schema merge/composition for this spike and defers unified-endpoint DX beyond EPIC-11 ("No schema merge or composition of RF types into the existing GraphQL module for this spike... explicitly deferred beyond EPIC-11"). Correct posture for a spike, but it means two independent, unmerged GraphQL surfaces exist with no production-viable unification story evaluated.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 5   | Registry dependency DX                                                           | Q5             | PARTIAL                                                   | Three distinct issues surfaced standing up the registry-based dependency, all fixed host-side: (a) a `transformIgnorePatterns` false-negative under pnpm's nested store that silently broke every RF import under Jest until the regex was corrected; (b) RF's ESM-only dist needed a dedicated babel transform + `{loose: true}` interop to load under Jest's CJS `require()` at all; (c) RF's own first `0.1.0` publish shipped an unresolvable `workspace:*` specifier, requiring a `pnpm publish` republish on RF's side (plan, Task 2 resolution findings 1–3).                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 6   | Fence pressure (purchase, Redis, persistence authority, illegal schema wrappers) | Q6             | PASS                                                      | Diff review confirmed no edits to purchase/Redis/existing `GraphQLModule` factory beyond importing the spike module (plan, Task 8 Step 2).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 7   | Runtime correctness (full HTTP → resolver → host handler → data path)            | —              | PASS                                                      | Jest: 212/212 unit, `rf-graphql-vertical` 3/3, `graphql-api` sample 14/14, lint clean (plan, Task 2 resolution verification table). Docker production container rebuild: `ResourceForgeModule`/`ResourceForgeSpikeModule` initialized cleanly; both `/rf-graphql` and `/graphql` returned correct data against seeded Postgres (session verification record, 2026-08-12).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 8   | Prisma correspondence                                                            | Informative    | N/A                                                       | #175 not exercised as of this record. Optional per spec #172; not a prerequisite for #176.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 9a  | Capability gap: composite/Resource-typed Operation-result                        | Q5 (mandatory) | PARTIAL — **material**                                    | RF's shipped Operation `result` is scalar or `void` only, never Resource/composite (spec #172, "Depends on" line). The spike's only workaround is serializing all six fields into one `String!` for the client to `JSON.parse` — recorded as "a real ergonomics cost callers will notice versus the existing code-first `/graphql` `flashSale` query" (plan, Task 8 note 4). Material because it removes per-field typing and partial selection — a core GraphQL capability — for every future Resource, not just this one.                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 9b  | Capability gap: ESM-only dist, no `require` export condition                     | —              | PARTIAL — **non-material**                                | **Repository evidence:** confirmed unloadable via Jest's CJS `require()` without a custom babel transform; the plan itself flags that a compiled `nest build`/`node dist/main.js` runtime would hit the same `ERR_REQUIRE_ESM` error and that a `require` condition "becomes a real, non-optional prerequisite, not just a DX nice-to-have" once that path is actually exercised (plan, Task 2 resolution finding 2). **Session verification (not a repository artifact — recorded here per the methodology's evidence-sourcing rule, not treated as equivalent to the repository evidence above):** the compiled production path was subsequently exercised and worked via Node 20.19+'s native `require(esm)` support (session verification record, 2026-08-12). **Conclusion:** non-material for this decision because the production path is proven working today, but it remains an implicit Node-version dependency, not a guaranteed package contract — worth tracking regardless. |
| 10  | Migration economics (does moving more resources to RF pay for itself)            | —              | PARTIAL — **insufficient evidence of compensating value** | Per-resource costs are demonstrated (rows 2, 3, 5, 9a: registry indirection, sync-adapt glue, packaging DX friction, scalar/JSON ergonomics cost). The mechanisms that would plausibly offset those costs at scale — Prisma-driven correspondence/codegen, CLI generation — were explicitly out of scope or not exercised (#175 not run; spec #172 Non-goals #5 excludes CLI/`from-prisma` as a spike prerequisite). This record does not conclude economics are unfavorable, only that no compensating value was demonstrated by this spike.                                                                                                                                                                                                                                                                                                                                                                                                                                             |

## Gate Analysis

### Gate A — Architectural Fit

**PASS.** No reorganization of existing Flash Sale architecture was forced (row 6: fence held, only an import added). The friction found (rows 2, 3) is a repeatable, generalizable adapter shape — the plan itself documents it as a pattern any future host with async I/O would reuse ("Any future host with heavier or multi-step async I/O will need the same shape") — not ad hoc rework per resource.

### Gate B — Runtime Correctness

**PASS.** Full HTTP → `/rf-graphql` → translation → Operation → host handler → data path verified in both Jest (unit + integration) and a rebuilt Docker production container against seeded Postgres (row 7).

### Gate C — Developer Experience

**FAIL.** At the shipped capability level, the RF path is materially worse than the established Flash Sale `/graphql` integration pattern — this finding is about the current shipped API surface, not a claim that RF is fundamentally unusable. Comparing the RF path against the existing established Flash Sale integration pattern (the code-first `/graphql` `flashSale` query), using only existing source/plan artifacts — no new manual implementation was written to make this comparison. The RF path requires: a sync/async adapter shim per resource (row 3), a hand-written JSON encoder plus client-side `JSON.parse` in place of native per-field typing (row 9a), and one-time registry/packaging DX friction (row 5). The plan explicitly records the JSON-string result as a caller-facing ergonomics regression versus the existing pattern. No RF-side reduction in effort was demonstrated to offset this at the shipped capability level.

### Gate D — Abstraction / Fence Integrity

**PASS.** Diff review found no Flash Sale-specific hacks leaked into Resource Forge and no RF logic absorbed Flash Sale domain/purchase/Redis/persistence behavior (row 6). The friction found elsewhere is generic RF-consumer friction, not evidence of fence pressure in either direction.

### Gate E — Migration Economics

**PARTIAL.** Per-resource costs are demonstrated (rows 2, 3, 5, 9a). The mechanisms that would plausibly justify them at scale (Prisma correspondence/codegen, CLI generation) were not exercised in this spike (row 10). Scored as insufficient evidence of compensating value, not as proven unfavorable.

## Decision

**ITERATE VIA RFC.**

Rule 4 of the Decision Precedence fired: the vertical path works end-to-end (Gate B, row 7), no architectural fence was pressured (Gate D, row 6), Rule 3's STOP condition did not apply because the fence-clean result and the reusable, generalizable adapter shape (row 6, plan's Task 8 note 3) together demonstrate sufficient compensating architectural value against Gate C's FAIL, and a material capability gap exists — the composite/Resource-typed Operation-result gap (row 9a).

Rule walk (in order, first match wins):

1. Gate D fails? No (PASS). Does not fire.
2. Gate B fails? No (PASS). Does not fire.
3. Gate C fails **and** neither Gate A nor Gate E provides sufficient compensating benefit? Gate C = FAIL. Gate A = PASS, Gate E = PARTIAL. Row 6 (fence held, no reorganization forced) and the plan's own characterization of the async-adapter shape as a reusable pattern — not per-resource ad hoc rework — together establish that the architectural fit is clean enough to justify iterating on the shipped capability gap rather than abandoning the integration. On that basis, Rule 3 does not fire.
4. Vertical path works (Gate B PASS), no fence pressured (Gate D PASS), not covered by Rule 3, and material capability gaps exist? Row 9a is scored material. **Rule 4 fires.**

## Rationale

The spike proves Resource Forge can be wired into a Nest/GraphQL host and reach real Flash Sale data through the shipped Operation-binding contract, without forcing any reorganization of existing purchase, Redis, or persistence code (Gates A, B, D — rows 6, 7). That is real, positive evidence for continued investment.

At the same time, the shipped API surface imposes real per-resource cost that the existing manual `/graphql` pattern does not: a synchronous-only Operation contract that forces async adapter glue (row 3), and — most significantly — no way to return typed or partial-selection composite results, forcing a serialized JSON-string workaround with an explicitly recorded caller-facing ergonomics cost (row 9a). This is why Gate C fails outright rather than scoring PARTIAL.

The composite-result gap is scored material (row 9a) because it is structural, not incidental — it affects every future Resource exposed through RF, not just this one, and it is the direct cause of Gate C's failure. The ESM/`require`-condition risk (row 9b) is scored non-material for this decision specifically because the production path was independently verified working; it is real but does not currently block anything.

Migration economics (Gate E, row 10) neither support nor rule out EXPAND — the mechanisms that would demonstrate compensating value (Prisma-driven correspondence, codegen) were out of scope for this spike, so this record does not speculate about them.

STOP is not supported: no fence was pressured, and Gate A's PASS means the DX cost found is a fixable, bounded shape rather than evidence the integration is architecturally unsound. EXPAND is not supported: the composite-result gap and its ergonomics cost are unresolved, and migration economics are unproven, not favorable.

## Follow-up

### If ITERATE VIA RFC

**Observed follow-up candidates.** These are findings from this evaluation, not a prescribed Resource Forge roadmap — filing and prioritizing the actual RFCs/issues remains Resource Forge's own decision.

**Required before next consumer migration:**

1. RFC/issue for Resource/composite-typed (or per-field/partial-selection) Operation results. This directly addresses row 9a and is the primary driver of Gate C's FAIL — without it, every future Resource exposed through RF repeats the same serialized-JSON ergonomics cost.

**Non-blocking candidates for separate triage:**

2. Dual CJS/ESM build (`require` export condition), so the production `require(esm)` path stops depending implicitly on Node 20.19+/22.12+ (row 9b).
3. Registry lookup / provider-translation indirection (row 2) — `translateResources()` never actually consumes anything read back from `RESOURCE_REGISTRY.lookup()`, which makes the registry layer harder to reason about than it needs to be.
4. `transformIgnorePatterns` pnpm nested-store documentation (row 5, finding 1) — worth documenting in RF's own consumer-facing docs or a starter template so future consumers don't have to rediscover it.

### If EXPAND

Not applicable — Decision was ITERATE VIA RFC.

### If STOP

Not applicable — Decision was ITERATE VIA RFC.
