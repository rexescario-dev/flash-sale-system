# #176 — Resource Forge Go/No-Go Evaluation Methodology (Design Spec)

**Document kind:** Evaluation methodology spec (governs how the #176 decision record is produced, not the decision itself)
**Status:** Accepted
**Date:** 2026-08-12
**Issue:** [#176](https://github.com/rexescario-dev/flash-sale-system/issues/176) — Evaluate Resource Forge Nest/GraphQL/Prisma DX and decide go/no-go
**Epic:** [#171](https://github.com/rexescario-dev/flash-sale-system/issues/171) (EPIC-11 — Resource Forge Consumer Integration Spike)
**Evaluates:** [#172](https://github.com/rexescario-dev/flash-sale-system/issues/172) (Accepted spec), [#173](https://github.com/rexescario-dev/flash-sale-system/issues/173)/[#174](https://github.com/rexescario-dev/flash-sale-system/issues/174) (delivered, merged via PR #177), [#175](https://github.com/rexescario-dev/flash-sale-system/issues/175) (optional, not a prerequisite)
**Produces:** `docs/superpowers/decisions/2026-08-12-issue-176-resource-forge-go-no-go.md` — a decision record, not a design doc. It answers "what did the experiment prove and what should we do next," not "what should we build."
**Repository:** `rexescario-dev/flash-sale-system`

## Primary question

Does the evidence from the EPIC-11 spike (#172–#175) support STOP, ITERATE VIA RFC, or EXPAND MIGRATION for broader Resource Forge adoption in Flash Sale System?

## Thesis

#176 evaluates the accepted #172 experiment; it does not invent a new evaluation methodology, re-run the spike, or implement anything. The decision must be demonstrated by scored evidence, not asserted — a no-go (or an "iterate" short of full adoption) is a legitimate, expected-quality outcome, not a failure of the spike.

## Goals

1. Define a fixed evidence-scoring structure so the #176 decision record is reproducible from artifacts that already exist (spec #172, plan #173-174, spike source, verification results).
2. Merge spec #172's 6 mandated evaluation questions with the broader go/no-go gates so neither the Accepted spec's requirements nor architectural-fit/DX/economics concerns are dropped.
3. Make the STOP / ITERATE VIA RFC / EXPAND decision deterministic from the evidence table, not a subjective judgment call made after the fact.
4. Keep #176 bounded to evaluation only — explicitly forbid it from becoming an implementation task.

## Non-goals

1. Re-running or re-verifying the spike (#173/#174 verification evidence is taken as given).
2. Implementing RF changes, RFCs, or additional Resources.
3. Migrating additional Flash Sale resources to Resource Forge.
4. Redesigning Resource Forge or Flash Sale architecture.
5. Treating #175 as a prerequisite — if not exercised before this decision record is finalized, it is scored N/A / "not exercised, optional per spec #172."

## Decision record structure

The produced document (`docs/superpowers/decisions/2026-08-12-issue-176-resource-forge-go-no-go.md`) MUST follow this shape:

```text
# #176 — Resource Forge Consumer Integration Go/No-Go Decision

## Objective
## Evidence Sources
## Decision Preconditions
## Evaluation Criteria
## Gate Analysis
  ### Gate A — Architectural Fit
  ### Gate B — Runtime Correctness
  ### Gate C — Developer Experience
  ### Gate D — Abstraction / Fence Integrity
  ### Gate E — Migration Economics
## Decision
## Rationale
## Follow-up
  ### If ITERATE VIA RFC
  ### If EXPAND
  ### If STOP
```

### Evidence sources

Artifact-based only, no new spike work:

- Spec #172 (Accepted) — success criterion and the 6 mandated evaluation questions
- Plan `2026-08-11-issue-173-174-rf-consumer-spike.md` — Task-by-task resolution notes, especially Task 2's registry-DX finding
- Spike source (`apps/api/src/resource-forge-spike/**`) — concrete before/after comparison points (e.g. Resource/handler code vs. equivalent manual Nest/GraphQL wiring)
- Verification results already on record (Jest unit + integration, rebuilt Docker production container) — evidence for Gate B
- #175, only if it lands before this record is finalized — otherwise scored N/A

### Decision preconditions

This decision is based only on evidence produced by the accepted EPIC-11 consumer integration spike.

#176 does not:

- implement additional RF functionality
- redesign Resource Forge
- re-run the spike
- migrate additional Flash Sale resources

It determines whether the evidence supports STOP, ITERATE VIA RFC, or EXPAND MIGRATION — nothing more.

The evaluator MUST NOT infer missing evidence from personal expectation or proposed future Resource Forge capabilities. Where the artifacts do not establish a criterion, score N/A or state "insufficient evidence" rather than speculate.

### Evaluation criteria

Merges spec #172's mandated questions (traceability column) with the broader gates. Each row scored **PASS / PARTIAL / FAIL / N/A** plus a concrete evidence line (not a restated verdict — see "Evidence quality bar" below).

| #   | Criterion                                                                                                                                                                                                                                                                                                 | Spec #172 traceability |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| 1   | Resource modeling (identity/fields vs. domain mental model)                                                                                                                                                                                                                                               | Q2                     |
| 2   | Nest discovery / `ResourceForgeModule` wiring                                                                                                                                                                                                                                                             | Q1                     |
| 3   | GraphQL translation + host-handler binding DX                                                                                                                                                                                                                                                             | Q3                     |
| 4   | Parallel-endpoint (`/rf-graphql` vs `/graphql`) friction                                                                                                                                                                                                                                                  | Q4                     |
| 5   | Registry dependency DX (spec #172 originally framed this as "local path/file" friction; packaging moved to registry mid-spike, so this criterion evaluates the registry-based mode actually shipped)                                                                                                      | Q5                     |
| 6   | Fence pressure (purchase, Redis, persistence authority, illegal schema wrappers)                                                                                                                                                                                                                          | Q6                     |
| 7   | Runtime correctness (full HTTP → resolver → host handler → data path, not just schema generation)                                                                                                                                                                                                         | —                      |
| 8   | Prisma correspondence (if #175 exercised; else N/A)                                                                                                                                                                                                                                                       | Informative            |
| 9   | Capability gaps — composite/Resource-typed Operation-result gap (mandatory finding per spec #172) and the ESM-only/no-`require`-condition DX risk. Score each PARTIAL/known-limitation on its own merits; do not treat their presence as automatically implying ITERATE — see Gate D/Decision precedence. | Q5 mandatory gap       |
| 10  | Migration economics — does moving more resources to RF pay for itself, independent of whether the vertical path merely worked                                                                                                                                                                             | —                      |

**Evidence quality bar:** the evidence column must be concrete enough to seed a follow-up RFC/issue on its own.

- Acceptable: "Registry requires explicit registration and package-local resolution; Task 2 notes this added setup compared with ordinary Nest discovery."
- Not acceptable: "Registry DX could be improved."

### Gate analysis

Five gates, each scored from the evaluation table above, feeding the decision precedence rule:

- **Gate A — Architectural Fit:** does Resource → RF integration → Flash Sale application compose cleanly without forcing premature reorganization?
- **Gate B — Runtime Correctness:** did the complete HTTP → `/rf-graphql` → translation → Operation → host handler → `FlashSaleService` → real data path work, per existing verification evidence?
- **Gate C — Developer Experience:** observed RF implementation friction compared with the established/manual Flash Sale integration pattern, using existing source and plan artifacts only — no new manual implementation is required or permitted to make this comparison.
- **Gate D — Abstraction / Fence Integrity:** did Flash Sale-specific hacks leak into Resource Forge, or vice versa (RF absorbing purchase/Redis/persistence/domain semantics)? This subsumes evaluation criterion #6 and is treated as the most serious warning sign of the five.
- **Gate E — Migration Economics:** independent of "it worked," does migrating more resources to RF plausibly pay for itself (e.g. cross-cutting value like generated schema/validation/CLI, not just line-count parity)?

### Decision precedence (deterministic)

Applied in order — first matching rule wins:

```text
1. Any fence pressured (Gate D fails)
     → STOP

2. No fence pressured, but vertical path does not work (Gate B fails)
     → STOP

3. Vertical path works, no fence pressured, and the RF path is
   materially worse than the manual path with no compensating
   architectural value (Gate C fails without Gate A/E offset)
     → STOP

4. Vertical path works, no fence pressured, not covered by rule 3,
   and material capability gaps exist (criterion #9 items scored
   as material, per their own evidence — not automatic from
   their mere presence)
     → ITERATE VIA RFC

5. Vertical path works, no material gaps, DX is net-positive,
   and migration economics are favorable
     → EXPAND MIGRATION
```

Rule 3 triggers STOP only when the RF path is materially worse than the manual path **and** neither architectural value (Gate A) nor migration value (Gate E) provides sufficient compensating benefit. When compensating benefit exists, evaluation falls through to rule 4 (ITERATE VIA RFC) instead of being forced into STOP or EXPAND.

The decision record MUST show its work: state which rule fired and why, referencing the specific evaluation-table rows that satisfied it.

### Follow-up (structure only, content produced by the decision record itself)

- **If ITERATE VIA RFC:** list RFC/issue candidates in Resource Forge, split into "required before next consumer migration" vs. "optional improvements." The composite/Resource-typed Operation-result gap and the ESM `require`-condition risk are candidates here only if scored material in criterion #9.
- **If EXPAND:** name the next resource candidate and restate migration boundaries (incremental, not wholesale — no deleting/rewriting the existing `/graphql` surface).
- **If STOP:** state the reason concretely and the conditions under which reconsideration would be warranted.

## Explicit deferrals

- Authoring or filing the actual RF RFCs/issues named under "Follow-up" — that is downstream work triggered by the decision, not part of producing the decision record itself.
- Any change to purchase mutations, rate limiting, cache semantics, or existing public GraphQL contracts (inherited fence from #171/#172).
