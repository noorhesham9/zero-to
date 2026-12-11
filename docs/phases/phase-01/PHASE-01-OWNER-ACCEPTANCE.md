# Phase 01 — Owner acceptance record

| Field | Value |
|---|---|
| Phase | 01 — Repository & Asset Audit |
| Decision | **ACCEPTED WITH DOCUMENTED CONDITIONS** |
| Recorded | 2026-12-11, from the owner's Phase 02.0 authorization prompt |
| Reports accepted | The nine files in this folder, unchanged (SHA-256 values in `docs/phases/phase-02/02.0-preservation-and-baseline/INITIAL-REPOSITORY-STATE.md`) |

The nine Phase 01 reports are kept as written. This record adds the owner's decisions and one correction without rewriting them.

## 1. Owner decisions

| Topic | Decision |
|---|---|
| Starting strategy | **Option C — clean baseline + selective migration**: keep the useful improvements from the previous uncommitted redesign, remove conflicting or unnecessary changes, and neither retain nor discard the redesign blindly |
| Base | `main` at `518bc6898e04b1297e01b6b9b53155fce294c52f` |
| Preservation | A verified external recovery backup replaces the archive branch proposed in `V3-STARTING-STRATEGY.md` §4 |
| Repository | `main` is the primary V3 development branch in `C:\workspace\zero-to`; no V3 branch, archive branch or extra worktree ([amendment](../../decisions/2026-12-11-REPOSITORY-STRATEGY-AMENDMENT.md)) |
| Development mode | Local only. Local commits within authorized phases; no GitHub push without separate authorization |
| Content | Preserve authentic original agency content. Exclude unsupported marketing claims from publishable content. Do not reuse the redesign's rewritten campaign and service descriptions automatically. |
| Campaign assets | Hybrid: use original campaign source material when available, otherwise artistic visual deconstruction of the existing original artwork. Never fabricate strategies, deliverables, metrics, results or client information. |
| Team and About | Adaptive: authentic team or studio photography if available; otherwise creative editorial compositions with no fake employee representations |
| Deployment issues | Deferred (R01 previews in the inaccessible team, SPA fallback, cache headers, staging) |
| Backend issues | Deferred (contact API HTTP 500, unconfirmed MongoDB root cause, defects B1–B9) |
| Phase 02 | Subdivided into 02.0–02.6; only 02.0 authorized ([roadmap](../phase-02/PHASE-02-IMPLEMENTATION-ROADMAP.md)) |

## 2. Conditions that remain open

1. Asset licences: backgrounds, stock photos, pricing art, `home_video.mp4`, candidate V3 fonts (R16).
2. Dependency compatibility and the GSAP licence must be verified against official sources before any installation (Phase 02.1).
3. Live performance (LCP, INP, CLS, FPS) was never measured; only transfer sizes were measured (Phase 13; the baseline build sizes are recorded in Phase 02.0).
4. Vector logo master file and brand colours unconfirmed (Phase 03).
5. Campaign source material, canonical campaign names, proof for outcome claims, service definitions, team imagery and contact details are still owner inputs (`CONTENT-INVENTORY.md` §5).
6. The production contact API returns HTTP 500 and its root cause is unconfirmed (R02).
7. Deployment isolation (R01) is unresolved and deferred.

## 3. Acceptance-checklist counting correction

`PHASE-01-ACCEPTANCE-CHECKLIST.md` states: "Summary: 27 PASS, 5 PARTIAL, 0 FAIL, 0 NOT VERIFIED."

Recount on 2026-12-11, taken directly from the "Result" column of the 32 rows in that file's table:

| Result | Count | Items |
|---|---|---|
| PASS | **28** | 1–8, 10, 12–17, 20–32 |
| PARTIAL | **4** | 9 (dependency compatibility), 11 (original brand assets), 18 (deployment architecture), 19 (performance baseline) |
| FAIL | 0 | — |
| NOT VERIFIED | 0 | — |
| **Total** | **32** | |

**Corrected totals: 28 PASS, 4 PARTIAL, 0 FAIL, 0 NOT VERIFIED.** The original summary line overstated PARTIAL by one. No individual item's result changes. The original report is left unmodified, so the discrepancy remains visible there.
