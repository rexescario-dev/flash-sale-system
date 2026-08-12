# #172 — Resource Forge Consumer Integration Spike (Design Spec)

**Document kind:** Architecture RFC (consumer integration boundary)
**Status:** Accepted
**Date:** 2026-08-11
**Accepted:** 2026-08-11 (M3 Design Review — re-Accept after packaging-mode revision)
**Revision:** 2026-08-11 (later) — M2 reopened during M5 Plan Review; **Packaging (#173) mode changed from local `file:`/checkout-path dependency to registry-resolved semver dependency** on published `@resource-forge/{core,nest,graphql}` packages (`^0.x.y`). Rationale: Flash Sale System and Resource Forge are independent repositories — Resource Forge is not a workspace member of Flash Sale System, and consumer dependency resolution MUST NOT depend on a developer's filesystem/worktree layout or on `/home/rex/Project/resource-forge` existing in CI/deployment. npm publish of RF packages changes from "deferred, not a prerequisite" to a **required prerequisite for #173**; publishing itself remains Resource Forge repository work, out of scope for #172–#174 (see Explicit deferrals). No other #172 semantics changed. Supersedes only the Packaging (#173) section, Rationale row for packaging, and related Acceptance Criteria/Deferrals rows below.
**Revision (prior):** 2026-08-11 — M2 reopened after M4 stop; locks scalar/`string` Operation result with application-level JSON encoding under shipped RF Operation IO (option 1); one `id` input. Prior same-day Accept superseded by this re-Accept.
**Issue:** [#172](https://github.com/rexescario-dev/flash-sale-system/issues/172) — Write Resource Forge consumer integration design (FlashSale candidate)
**Epic:** [#171](https://github.com/rexescario-dev/flash-sale-system/issues/171) (EPIC-11 — Resource Forge Consumer Integration Spike)
**Followed by:** [#173](https://github.com/rexescario-dev/flash-sale-system/issues/173) (package wiring), [#174](https://github.com/rexescario-dev/flash-sale-system/issues/174) (vertical path), [#175](https://github.com/rexescario-dev/flash-sale-system/issues/175) (optional Prisma correspondence), [#176](https://github.com/rexescario-dev/flash-sale-system/issues/176) (DX / go-no-go)
**Repository:** `rexescario-dev/flash-sale-system`
**Depends on (authoritative elsewhere):** Resource Forge Accepted contracts for `@resource-forge/core`, Nest discovery host, and GraphQL translation (RF RFCs governing those packages; cite by package surface — do not restate or redefine RF product contracts in this repo). Notably: Operation `result` is scalar or `void` only (no Resource/composite Operation results in shipped RF).

## Primary question

Can Flash Sale System act as a **controlled integration consumer / testbed** for Resource Forge — exposing one existing domain resource through RF Nest/GraphQL — **without** rewriting Flash Sale architecture around Resource Forge?

## Thesis

Flash Sale remains the host and source of business/persistence authority. Resource Forge remains authoritative for Resource identity/metadata, registry, Nest hosting, and GraphQL translation contracts. The spike’s outcome is a **go / no-go** decision (#176), not an assumed wholesale adoption. Awkward consumer APIs discovered here feed **Resource Forge’s RFC process**, not Flash-Sale-specific escape hatches.

The vertical GraphQL read MUST stay within **shipped** RF Operation IO: a single Operation with `result: "string"` whose handler returns an application-level JSON encoding of the six candidate scalars as GraphQL `String!` — not a Resource-typed GraphQL Operation result (unsupported today).

## Goals

1. Lock the **consumer-side integration boundary** before any package wiring or application changes (#172).
2. Define a single candidate Resource — **`FlashSale`** under identity `fs` / `FlashSale` — suitable for a boring read-oriented vertical proof.
3. Specify the vertical chain that #174 must prove end-to-end with a **real host-owned read** under shipped RF Operation result rules.
4. Keep existing Flash Sale GraphQL (`/graphql`), purchase/concurrency, Redis, and persistence authority **unchanged**.
5. Define evaluation questions and the #176 success criterion so **no-go is legitimate**, including the known gap that RF cannot return Resource/composite values from Operation results.

## Non-goals

1. Replacing or merging schemas with the existing GraphQL API.
2. Mutations, CRUD, or RF-owned writes on the parallel surface.
3. Making Resource Forge authoritative for purchase, concurrency, Redis, or domain rules.
4. Replacing Prisma schema, domain models, or repositories because RF can generate from Prisma.
5. CLI Resource artifacts, `generate resource`, or `from-prisma` as prerequisites for the vertical path.
6. Wholesale migration of `Product`, `Purchase`, or other models.
7. Authoring or amending Resource Forge product RFCs inside this repository (reference only).
8. npm publication readiness as a spike prerequisite.
9. Implementation sequencing, task breakdown, or production code (M4–M6).
10. Flash Sale–owned GraphQL schema wrappers or custom composition layers that invent object-valued Operation results beyond RF `translateResources`.
11. Blocking #173–#174 on unfinished RF composite/Resource-typed Operation result work.

## Terminology

| Term                    | Meaning in this document                                                                                                                                                                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Resource Forge (RF)** | External product whose Accepted RFCs define Resource, registry, Nest discovery, and GraphQL translation contracts                                                                                                                                          |
| **Consumer / host**     | Flash Sale System `apps/api` Nest application integrating RF packages                                                                                                                                                                                      |
| **Candidate Resource**  | The hand-authored `fs` / `FlashSale` Resource used for the spike                                                                                                                                                                                           |
| **Parallel RF path**    | Additive GraphQL surface at `/rf-graphql`, independent of existing `/graphql`                                                                                                                                                                              |
| **Host-owned handler**  | Flash Sale adapter that satisfies RF Operation bindings by calling existing Flash Sale-owned read paths                                                                                                                                                    |
| **Scalar/JSON query**   | The spike’s single `query` Operation with `result: "string"` whose handler returns an application-level JSON encoding of the six candidate scalar values as a GraphQL `String!` (RF sees only a `string` result — JSON is not an RF composite result type) |
| **Vertical path**       | Resource → registry → Nest → RF GraphQL translation → `/rf-graphql` → scalar/JSON query → host handler → existing FS data-access path                                                                                                                      |
| **Go / no-go**          | #176 decision whether broader RF adoption is warranted given DX and boundary respect                                                                                                                                                                       |

## Scope

### In scope (normative for EPIC-11)

- Responsibility split between RF and Flash Sale
- Integration topology: `/graphql` vs `/rf-graphql`
- Candidate Resource identity, field set (with RF field types), authoring mode, and one `query` with `id` in / `string` out (application-level JSON encoding)
- Packaging mode: local path/file dependencies on RF packages
- Vertical-path success meaning for #174 under shipped RF Operation IO
- Evaluation / go-no-go criterion for #176, including the composite Operation-result product gap
- Hard fences inherited from #171

### Informative

- Optional #175 Prisma correspondence (verification only; not a vertical-path prerequisite)
- Notes that schema-merge / unified-endpoint DX is a separate follow-up if go
- Notes that Resource/composite Operation results are a separate RF product RFC track

### Out of scope

Everything listed under **Non-goals**, plus any change to purchase mutations, rate limiting, cache semantics, or existing public GraphQL contracts.

## Responsibility fence

```text
Resource Forge
  Resource identity / metadata
  Registry
  Nest discovery / hosting integration
  GraphQL translation and bindings

Flash Sale System
  Business rules
  Purchase / concurrency flow
  Persistence and existing data-access paths
  Redis caching / rate limiting
  Existing application behavior (/graphql and domain)
  Host-owned Operation handlers / adapters
```

**Fence test for #174 review:** if the vertical path requires changing business logic, purchase flow, Redis behavior, or replacing persistence authority, the spike has crossed its fence.

**Composition fence:** if the vertical path requires a Flash Sale schema wrapper or custom GraphQL composition to fake Resource-typed Operation results, the spike has crossed its fence (and must stop for RF RFC work instead).

## Topology

Same Nest API process:

| Endpoint      | Role                                                                   |
| ------------- | ---------------------------------------------------------------------- |
| `/graphql`    | Existing Flash Sale GraphQL API — **MUST remain completely unchanged** |
| `/rf-graphql` | Parallel RF proof surface — RF-translated schema + host-owned handlers |

Constraints:

- No schema merge or composition of RF types into the existing GraphQL module for this spike
- No feature-flag bootstrap that replaces the existing schema
- No Flash Sale–owned GraphQL schema wrapper around or beyond RF translation for object-valued Operation results
- Schema merging / unified endpoint DX is **explicitly deferred** beyond EPIC-11

## Candidate Resource

| Aspect                            | Locked decision                                                                                                                                            |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Identity                          | `namespace: "fs"`, `name: "FlashSale"`                                                                                                                     |
| Expected GraphQL object type name | `FsFlashSale` (RF naming: `capitalizeFirst(namespace) + name`)                                                                                             |
| Authoring                         | Hand-authored in Nest via `@resource-forge/core` APIs inside a `@DiscoverableResource` provider                                                            |
| Fields (all declared)             | `id`, `productId`, `startsAt`, `endsAt`, `totalStock`, `remainingStock`                                                                                    |
| RF Field types                    | `id`: `string`; `productId`: `string`; `startsAt`: `string` (ISO-8601); `endsAt`: `string` (ISO-8601); `totalStock`: `number`; `remainingStock`: `number`  |
| Date mapping                      | Host maps domain `Date` → ISO-8601 strings for `startsAt` / `endsAt` (RF has no datetime FieldType)                                                        |
| Excluded                          | `status` (derived presentation), `product` Relation (multi-resource complexity)                                                                            |
| Operations                        | Exactly one `query` Operation with `result: "string"`; **no** command/mutation Operations                                                                  |
| Operation input                   | One `id` input corresponding to the candidate Resource identity; exact RF param declaration/name follows the shipped RF Operation contract                 |
| Query payload                     | Host handler returns an application-level **JSON encoding** (as RF `string` / GraphQL `String!`) of the six candidate scalar values                        |
| Object selection                  | `FsFlashSale` MAY appear in the translated schema from Field translation; **GraphQL object selection of `FsFlashSale` is not part of vertical acceptance** |
| Data                              | Host-owned handler maps from an **existing Flash Sale-owned repository/data-access path**                                                                  |
| Persistence abstractions          | MUST NOT invent new persistence layers solely for the spike                                                                                                |

Rationale for identity `fs` / `FlashSale`: avoids awkward `FlashSaleFlashSale`, keeps domain name `FlashSale`, and marks the spike surface as distinct from the product API without inventing a `demo` namespace.

Rationale for persistence scalars only: proves a real domain read without pulling clock-derived `status` or Product relation translation into the first vertical proof.

Rationale for scalar/JSON query: shipped RF Operation `result` is only `"string" | "number" | "boolean" | "void"`. Resource-typed / composite Operation results are not supported; the spike MUST NOT invent them in Flash Sale.

## Vertical path (#174)

“Vertical path proven” means an actual end-to-end **scalar/JSON** read:

```text
id
  → RF query Operation (result: "string")
  → Flash Sale-owned handler
  → existing find-by-id data-access path
  → application-level JSON encoding as GraphQL String!

Full chain:
Hand-authored Resource (fs / FlashSale)
  → Nest discovery / Resource Forge registry
  → RF GraphQL translation (schema + bindings)
  → Nest GraphQL at /rf-graphql
  → RF query Operation (id in → string out)
  → Flash Sale-owned handler
  → existing Flash Sale-owned repository/data-access path (find-by-id)
  → JSON encoding of the six candidate scalars as GraphQL String!
```

Acceptance shape for the vertical path (product AC for #174; not this document’s M3 AC):

1. Resource is discovered and registered through RF Nest integration (including all six Fields).
2. RF GraphQL translation succeeds for the candidate (fail-closed RF rules apply).
3. `/rf-graphql` serves the translated schema.
4. At least one real RF query Operation (`result: "string"`, one `id` input) returns an application-level JSON encoding of the locked candidate scalars via the host-owned handler over an existing Flash Sale-owned find-by-id data-access path.
5. `/graphql`, purchase paths, and Redis behavior are unchanged.
6. Vertical acceptance does **not** require selecting fields on `FsFlashSale` as a GraphQL object return type.
7. #174 MUST NOT wait on unfinished RF composite/Resource-typed Operation result work.

Fixtures/stubs are acceptable **only** for isolated translation unit tests. Vertical acceptance MUST exercise the host-owned read path.

## Packaging (#173)

| Decision                 | Lock                                                                                                                                                                                                                                                                                                                              |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mode                     | Normal **registry-resolved semver package dependencies** (`^0.x.y`) on published `@resource-forge/{core,nest,graphql}`. Flash Sale System `apps/api/package.json` MUST NOT encode any local filesystem/checkout path (no `file:`, no `workspace:*` pointed outside this repo's own workspace, no `link:` to an external checkout) |
| Packages                 | `@resource-forge/core`, `@resource-forge/nest`, `@resource-forge/graphql`                                                                                                                                                                                                                                                         |
| Vendoring                | MUST NOT copy RF source into Flash Sale                                                                                                                                                                                                                                                                                           |
| RF revision              | The consumer contract is whatever `0.x` version Resource Forge has published; the local RF checkout MAY still be built/run to determine or validate that version, but is **not** the dependency resolution mechanism                                                                                                              |
| Feedback                 | Awkward APIs → RF RFC work; no local RF forks in Flash Sale                                                                                                                                                                                                                                                                       |
| Publication prerequisite | **Required.** #173 dependency wiring MUST NOT begin against unpublished RF packages. If RF packages are not currently registry-consumable, that is a blocker to resolve (in the Resource Forge repository) before #173 proceeds — not a reason to fall back to a filesystem path                                                  |
| Version/API drift        | Any mismatch between the published `0.x` package surface and what #172 assumes is captured by #176 as a consumer finding                                                                                                                                                                                                          |
| npm publish              | **Required prerequisite for #173** (changed from prior "deferred" lock). Performing the publication (release automation, versioning architecture, registry setup) is Resource Forge repository work — out of scope for #172–#174; Flash Sale only consumes the result                                                             |

`@resource-forge/prisma` and CLI packages are **not** required for the vertical path. Optional #175 may consult Prisma correspondence without making Prisma packages a wiring prerequisite.

## Evaluation / go-no-go (#176)

### Success criterion (normative)

Not: “Can we make Resource Forge work with Flash Sale System?”

But:

> **Can an existing Flash Sale domain resource be exposed through Resource Forge’s Nest/GraphQL integration with acceptable consumer DX and without violating the existing application’s architectural boundaries?**

**No-go is a legitimate outcome.**

### Evaluation questions (minimum)

1. Nest discovery / `ResourceForgeModule` wiring cost and clarity
2. Hand-authoring a Resource (identity, fields, query Operation) vs mental model of the domain
3. GraphQL translation + binding/host-handler DX on `/rf-graphql`
4. Parallel-endpoint friction vs deferred unified-schema DX
5. Local path/file dependency friction
6. Whether any fence was pressured (purchase, Redis, persistence authority, illegal schema wrappers)
7. Whether gaps should become Resource Forge RFCs (and which)
8. **Required product-gap finding:** RF cannot currently return Resource/composite values from Operation results — consumer DX impact of the scalar/JSON workaround, and whether this should become an RF RFC (do not patch in Flash Sale)

If #174 exposes awkward RF APIs, the response is **improve Resource Forge through its RFC process**, not add Flash-Sale-specific escape hatches.

## Optional Prisma correspondence (#175)

#175 MAY verify whether the hand-authored Resource fields correspond to the existing Prisma `FlashSale` model for learning only.

#175 MUST NOT:

- Become a prerequisite for #174
- Trigger Prisma schema migration or replacement
- Make `from-prisma` the authoring path for this spike

## Invariants

1. Resource Forge RFCs remain authoritative for RF contracts; this document MUST NOT redefine them.
2. Flash Sale remains authoritative for business rules, persistence, Redis, and existing `/graphql` behavior.
3. Existing `/graphql` MUST NOT be modified to satisfy the spike.
4. The spike GraphQL surface MUST be the parallel `/rf-graphql` endpoint.
5. The candidate Resource MUST use identity `fs` / `FlashSale` and the locked field set with RF Field types above (ISO-8601 strings for dates).
6. The candidate Resource MUST be hand-authored in Nest for #174; CLI/`from-prisma` MUST NOT block the vertical path.
7. The single query Operation MUST declare `result: "string"`, accept one `id` input, and return an application-level JSON encoding of the six candidate scalars (as GraphQL `String!`) via a Flash Sale-owned handler over an existing find-by-id data-access path.
8. Vertical acceptance MUST NOT require GraphQL object selection of `FsFlashSale` as the Operation return type.
9. Flash Sale MUST NOT add a schema wrapper or custom composition layer to invent Resource-typed Operation results.
10. #174 MUST NOT wait for unfinished RF composite/Resource-typed Operation result work.
11. No RF-owned writes, purchase takeover, Redis redesign, or Prisma schema replace.
12. Consumer findings that imply RF product change MUST be routed to Resource Forge RFCs, not patched as Flash-Sale forks of RF — including the composite Operation-result gap for #176.

## Relationships / dependencies

| Dependency                                                                     | Relationship                                                                                                                   |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| [#171](https://github.com/rexescario-dev/flash-sale-system/issues/171) EPIC-11 | Parent; this design is the Accepted-boundary artifact the epic requires before wiring                                          |
| Resource Forge `@resource-forge/core`                                          | Relied upon for Resource construction / identity / Operation IO (RF Accepted contracts — scalar/`void` Operation results only) |
| Resource Forge `@resource-forge/nest`                                          | Relied upon for discovery host / registry exposure (RF Accepted Nest RFC)                                                      |
| Resource Forge `@resource-forge/graphql`                                       | Relied upon for `translateResources` schema + bindings (RF Accepted GraphQL RFC)                                               |
| Existing Flash Sale domain + API                                               | Relied upon as host; not redesigned                                                                                            |

This document **constrains** Flash Sale spike work (#173–#176). It **does not** extend or amend Resource Forge RFCs.

## Rationale (material choices)

| Choice                                                 | Why                                                                                                                                                                                                                                                                                         |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Parallel `/rf-graphql`                                 | Cleanest fence; existing API untouched; merge DX deferred                                                                                                                                                                                                                                   |
| Host-owned real read                                   | #176 needs exposure of an **existing** domain resource, not schema generation alone                                                                                                                                                                                                         |
| Hand-authored Resource                                 | Proves runtime vertical integration; authoring tooling (#175 / CLI) stays optional                                                                                                                                                                                                          |
| `fs` / `FlashSale`                                     | Distinct spike surface; avoids doubled type name; keeps domain name                                                                                                                                                                                                                         |
| Persistence scalars only                               | Avoids derived status and relation translation in the first proof                                                                                                                                                                                                                           |
| Scalar/JSON query (`result: "string"`, one `id` input) | Matches shipped RF Operation IO; JSON is host encoding inside `string`, not an RF composite type; avoids inventing unsupported Resource-typed GraphQL returns                                                                                                                               |
| ISO-8601 string dates                                  | RF FieldType has no datetime; host maps domain `Date`                                                                                                                                                                                                                                       |
| Registry-resolved semver deps (not local RF path deps) | Keeps consumer dependency resolution independent of any developer's filesystem/worktree layout; CI/deployment MUST NOT depend on `/home/rex/Project/resource-forge` (or any local checkout) existing; makes RF publication a stated prerequisite rather than a silent filesystem assumption |
| Explicit no-go + composite-result finding              | Prevents “make it work at any cost” and routes the real product gap to RF RFCs                                                                                                                                                                                                              |
| Do not wait on RF composite results                    | Keeps EPIC-11 as a consumer spike against shipped contracts                                                                                                                                                                                                                                 |

## Worked example (informative)

A successful #174 query against `/rf-graphql` uses a **scalar-returning** Operation (exact root-field name follows RF GraphQL naming of `ResourceIdentity` + Operation name):

```graphql
# illustrative — root field name is RF-determined (e.g. fsFlashSale_<operationName>)
{
  fsFlashSale_byId(id: "sale-1")
}
```

Example successful GraphQL data shape (values illustrative):

```json
{
  "data": {
    "fsFlashSale_byId": "{\"id\":\"sale-1\",\"productId\":\"prod-1\",\"startsAt\":\"2026-08-11T00:00:00.000Z\",\"endsAt\":\"2026-08-11T12:00:00.000Z\",\"totalStock\":100,\"remainingStock\":42}"
  }
}
```

The returned `String!` value MUST be application-level JSON including the six locked keys: `id`, `productId`, `startsAt`, `endsAt`, `totalStock`, `remainingStock` (`startsAt` / `endsAt` as ISO-8601 strings). RF validates only that the Operation result is a `string`.

**Not accepted as the vertical GraphQL shape** (unsupported under shipped RF Operation results — do not implement via Flash Sale wrappers):

```graphql
# INVALID for this spike — Resource/object Operation result not supported by shipped RF
{
  fsFlashSale_byId(id: "…") {
    id
    productId
    startsAt
    endsAt
    totalStock
    remainingStock
  }
}
```

Exact Operation name and root-field spelling remain implementation details constrained by RF GraphQL naming rules. This document locks **identity, fields + RF types, one `query` with one `id` input and `result: "string"`, application-level JSON encoding of six scalars, host-owned find-by-id read** — not the Operation’s literal name string.

## Acceptance criteria (for this specification — M3)

This document may move from **Draft** to **Accepted** when reviewers confirm:

1. Document kind is architecture (consumer boundary), Status gates are clear, and tracking links (#171/#172/#173–#176) are present.
2. Responsibility fence is explicit and strong enough to reject purchase/Redis/persistence takeover and illegal GraphQL wrappers in later stages.
3. Topology (`/graphql` untouched, `/rf-graphql` parallel) is locked.
4. Candidate Resource identity, fields, RF Field types (incl. ISO-8601 string dates), authoring mode, and scalar/JSON query shape (one `id` input; `result: "string"`; application-level JSON encoding) are locked.
5. Vertical-path meaning for #174 is a real host-owned find-by-id read returning GraphQL `String!` (JSON encoding inside RF `string`) over an existing Flash Sale-owned data-access path; object selection of `FsFlashSale` is explicitly excluded from vertical acceptance.
6. Packaging mode (registry-resolved semver dependency on published RF packages; no vendoring; no local filesystem/checkout path encoded in Flash Sale) is locked.
7. #176 success criterion allows no-go; composite/Resource Operation-result gap is a required evaluation finding routed to RF RFCs.
8. Non-goals / deferrals stop CLI, `from-prisma`, schema merge, npm publish, Flash Sale schema wrappers, and waiting on RF composite results from becoming silent scope.
9. Worked example demonstrates scalar/`String!` JSON return and explicitly rejects the unsupported object-selection query.
10. No implementation plan or code is prescribed beyond normative boundary language.

## Explicit deferrals / follow-ons

| Item                                                                                     | Owner                                                                                                             |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Package wiring                                                                           | #173                                                                                                              |
| Vertical path implementation                                                             | #174                                                                                                              |
| Prisma correspondence verify-only                                                        | #175 (optional)                                                                                                   |
| DX evaluation / go-no-go (incl. composite Operation-result gap)                          | #176                                                                                                              |
| Schema merge / unified GraphQL endpoint                                                  | Beyond EPIC-11 if go                                                                                              |
| RF Resource/composite Operation results                                                  | Resource Forge RFC track (not a #174 prerequisite)                                                                |
| npm publish implementation (release automation, versioning architecture, registry setup) | Resource Forge repository — **required prerequisite for #173**, but the work of publishing is not #172–#174 scope |
| Other RF product RFC changes                                                             | Resource Forge repository                                                                                         |

## Gate

**Specification accepted** — Authoritative for EPIC-11 downstream work (#173–#176). Proceed to Implementation Planning (M4) for packaging/vertical-path slices; do not expand architecture in #172.
