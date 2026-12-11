# Decision 2026-12-11 — Pricing removed from the V3 scope

| Field | Value |
|---|---|
| Date | 2026-12-11 |
| Decided by | Owner, in the Phase 02.1 authorization prompt ("Pricing: REMOVE.") |
| Status | APPROVED |
| Implemented in | Phase 02.1, commit `e24566877f25d030f10bd1fd859aac4c01483614` |
| Does not amend | The Master Specification. Pricing was never part of the approved V3 scope (spec §1: "pricing is not in approved V3 scope"). This record closes the open owner question from `docs/phases/phase-01/CONTENT-INVENTORY.md` §5 item 10. |

## Decision

1. **Pricing is excluded from ZERO-TO V3.**
2. **The original Pricing implementation is removed** from the active repository:
   - `client/src/components/Pricing/Pricing.jsx`
   - `client/src/components/Pricing/pricing.css`
3. **The original Pricing assets are archived and removed from the active repository:**
   - `client/public/MoonPricing.png`, `marsPricing.png`, `jubiterpricing.png`, `PricingbackG.jpg`
   - `client/src/assets/Zero-To Plans.pdf`
4. **The optional project-budget field of the future contact form stays in scope** as approved in Phase 00 (spec §7, Contact form table: "Project budget | Optional"). It belongs to Phase 09 and does not depend on the removed Pricing.
5. **No new Pricing experience** (packages, price tables, plans, offers) may be introduced without a new owner decision.

## Recovery

The material is not lost. It is available from:

- Git history: every file is in commit `301cf6feffc9b5b93f1745052894fac9cd8d2f32` and in the original base `518bc6898e04b1297e01b6b9b53155fce294c52f`.
- The Phase 02.0 external backup bundle: `C:\workspace\zero-to-backups\phase-02.0\20261211-204223\bundle\zero-to-all-refs.bundle`.
- The Phase 02.1 external backup: `C:\workspace\zero-to-backups\phase-02.1\20261211-221712\files\`, with checksums.

Paths and checksums are in `docs/phases/phase-02/02.1-dependencies-and-build-foundation/PRICING-REMOVAL-REPORT.md`.
