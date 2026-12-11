# Phase 02.0 — Delivery report: Preservation, Selective Cleanup & Baseline Preparation

| Field | Value |
|---|---|
| Date | 2026-12-11 |
| Repository / workspace | `C:\workspace\zero-to`, branch `main` |
| Initial HEAD | `518bc6898e04b1297e01b6b9b53155fce294c52f` |
| Local commits | 1. `436f3384430e1b001fb366ffd2cefb1dd717f12c`: baseline cleanup. 2. Documentation commit: the commit that adds this file (its SHA is in the final chat report). |
| Remote `main` | `518bc68…`, unchanged; **nothing pushed** |
| Backup | `C:\workspace\zero-to-backups\phase-02.0\20261211-204223\`, verified (checksums and two restoration tests) |
| Recommendation | **READY WITH DOCUMENTED CONDITIONS** for Phase 02.1 approval |

## 1. What was done

1. **Captured the initial state.** It matched Phase 01 exactly. See `INITIAL-REPOSITORY-STATE.md`.
2. **Created and verified the external backup** before touching anything. See `BACKUP-AND-RECOVERY-REPORT.md`.
3. **Classified every changed file.** That covered 13 modified, 8 deleted and 50 untracked files. Option C was applied with targeted, per-file operations. See `SELECTIVE-CLEANUP-INVENTORY.md`.
   - **Kept** the redesign's lean semantic shell and its improvements:
     - accessible menu and skip link
     - lazy WebP campaign thumbnails
     - on-demand showreel
     - guarded native contact form
     - real footer links
     - service disclosures
   - **Removed:**
     - the AI sculpture
     - "From zero to impact."
     - the CSS-only cinematic scroll scene
     - the DM Sans / Instrument Serif fonts and their licences
     - the duplicate agent-pack zip
   - **Restored** the original copy:
     - "THIS IS OUR WORLD" as the temporary hero title
     - the About text
     - "Our Customers Are Our Partners"
     - the six services
     - the campaign names and descriptions, without the unsupported outcome claims
   - **Restored** `client/README.md` to the original. The redesign README is preserved as history.
   - **Kept the deletion** of the legacy loading screen, intro and bubbles.
4. **Kept the agent reference pack local.** It is ignored by Git and preserved in the backup.
5. **Validated the baseline:** static checks, build, lint, a bundle comparison and a local runtime check on desktop and 375 px. The form was not submitted. See `BASELINE-VERIFICATION.md`.
6. **Wrote the documentation:**
   - the repository-strategy amendment
   - the Phase 01 owner acceptance, with the 28 PASS / 4 PARTIAL recount
   - the Phase 02 roadmap
   - the updated `AGENTS.md`
   - a history note
   - these ten reports
7. **Committed locally** with explicit path lists. No push.
8. **Re-verified the final state:**
   - legacy fingerprint identical
   - refs and worktrees unchanged apart from `main` advancing
   - spec and Phase 01 report hashes unchanged
   - backup checksums OK

## 2. Key figures

| Measure | Before (redesign) | After (baseline) |
|---|---|---|
| Diff vs 518bc68 (source) | 21 files, uncommitted | Committed in `436f338`: 27 files, +420 / −2802 |
| JS gzip (Vite) | 50.91 kB | 50.21 kB |
| CSS gzip (Vite) | 4.34 kB | 2.99 kB |
| Fonts / hero images emitted | 59.06 kB / 98.46 kB | 0 / 0 |
| Build / lint | exit 0 / exit 0 | exit 0 / exit 0 |

## 3. Not done (by design or not possible)

- No tests exist, and none were added because dependencies are frozen.
- No real-device or cross-browser testing.
- No Lighthouse, LCP or INP measurement.
- No Vercel or backend investigation.
- No V3 foundation work.

## 4. Conditions for proceeding

These are tracked in `REMAINING-RISKS-AND-DEFERRED-WORK.md`. The main ones:

- **R01:** pushing `main` may deploy to production. Do not push until the owner decides deployment isolation.
- **R13:** the dependency versions and the GSAP licence must be verified before Phase 02.1 installs anything.
- **Owner input needed:**
  - whether to keep pricing
  - canonical campaign names
  - the flagged copy
  - licences for the existing media

Phase 02.0 stops here. Phase 02.1 has not been started.
