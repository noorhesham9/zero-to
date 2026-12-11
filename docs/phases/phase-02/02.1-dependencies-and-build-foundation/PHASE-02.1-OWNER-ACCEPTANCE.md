# Phase 02.1 — Owner acceptance record

| Field | Value |
|---|---|
| Phase | 02.1 — Dependencies & Build Foundation |
| Decision | **ACCEPTED WITH DOCUMENTED CONDITIONS** |
| Recorded | 2026-12-11, from the owner's Phase 02.2 authorization prompt |
| Accepted commits | `e24566877f25d030f10bd1fd859aac4c01483614` (removal), `36815e20a6d0443c16924f777eb3c8937358aa16` (foundation), `6775b556731b59f76f6a4bf4cc28781469549577` (tests), `e78c8406253c84c61f3c9a4263a27b40428ae0cf` (documentation) |
| Reports accepted | The thirteen reports in this folder, unchanged |
| Remote `main` | `518bc6898e04b1297e01b6b9b53155fce294c52f`, unchanged; nothing was pushed |

## 1. What the owner accepted

- Phase 02.1 as delivered, with the conditions below.
- The four local commits on `main` listed above.
- The [Pricing scope decision](../../../decisions/2026-12-11-PRICING-SCOPE-DECISION.md): Pricing stays excluded from V3.

## 2. Owner decisions recorded with this acceptance

| Topic | Decision |
|---|---|
| GSAP licence | **GSAP Standard License accepted** by the owner for ZERO-TO V3 (closes checklist item 21 and risk N6 as an owner decision) |
| ESLint | **Update within ESLint 9.x approved** (to clear the two low `@eslint/plugin-kit` advisories). No major migration. |
| TypeScript linting | **TypeScript-aware ESLint (typescript-eslint) approved** |
| Obsolete preview processes | **Approved:** stopping only confirmed obsolete ZERO-TO main-project preview processes and their children (the processes that blocked in-place `npm ci`). Processes of other projects, `old-zeroto`, active owner sessions and unidentified processes stay untouched. |
| In-place `npm ci` | **Approved** after those processes are stopped |
| WebGL / 3D runtime | Still **unverified** (no Canvas authorized before 02.3) |
| Backend (R02 HTTP 500, B1–B9) | **Remains open**; separately authorized remediation or Phase 09 |
| Deployment (R01, SPA rewrite on hosting) | **Remains open**; separately authorized deployment phase |
| Asset licensing (R16) | **Future work** (Phase 03 / owner) |
| Pricing | **Excluded** from V3 |

## 3. Acceptance-checklist totals (verified)

Recounted on 2026-12-11 with `awk` from the Result column of the 49 numbered rows in [`PHASE-02.1-ACCEPTANCE-CHECKLIST.md`](PHASE-02.1-ACCEPTANCE-CHECKLIST.md):

| Result | Count |
|---|---|
| PASS | 42 |
| PARTIAL | 2 (item 20 low advisories; item 25 in-place `npm ci`) |
| FAIL | 0 |
| NOT VERIFIED | 5 (items 16, 21, 30, 37, 41) |
| **Total** | **49** |

These match the totals stated in the checklist itself. The checklist file is not edited; item 21 is resolved by the owner decision in §2, and items 20 and 25 are carried into Phase 02.2A (tooling hardening).

## 4. Next phase

Phase 02.2 (Application Shell & Design System) is authorized by the same prompt. Phases 02.3–02.6 remain pending their own authorization.
