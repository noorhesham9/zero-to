# Phase 02.6 and Phase 02 Foundation — Owner acceptance record

| Field | Value |
|---|---|
| Phases | 02.6 — Foundation QA, Hardening & Acceptance; the complete Phase 02 Foundation (02.0 to 02.6, including 02.4A) |
| Decision | **ACCEPTED WITH DOCUMENTED CONDITIONS** |
| Recorded | 2026-12-16, from the owner's acceptance statement |
| Accepted Foundation HEAD | `0ad9ce5756d841076989ff9df444eb4cff0aa055` |
| Accepted commits of Phase 02.6 | `42afada`, `1b74004`, `711e107`, `e76bab7`, `1c3f945`, `0ad9ce5` |
| Reports accepted | The 34 reports in this folder, unchanged |
| Remote `main` | `518bc6898e04b1297e01b6b9b53155fce294c52f`, unchanged; nothing was pushed |

## 1. What the owner accepted

| Item | Decision |
|---|---|
| Phase 02.6 | Accepted with documented conditions |
| Complete Phase 02 Foundation | Accepted with documented conditions |
| Adaptive Quality Engine, as corrected in 02.6 | Accepted; thresholds stay **provisional** until calibrated with real cinematic scenes |
| Initial JS + CSS bundle baseline | Stays **93.56 kB** (the 93.72 kB measurement is not a new baseline) |

## 2. Conditions that stay open

| Condition | Reference |
|---|---|
| Two tests can fail rarely; kept as an open noncritical condition. No new test runs or corrections now | R34; AUTOMATED-REGRESSION-AND-STABILITY-REPORT.md section 6 |
| Complex Geometry Silhouette prototype: mandatory in Phase 03 | R19; PHASE-03-COMPLEX-GEOMETRY-SILHOUETTE-BRIEF.md |
| Safari, WebKit, iPhone, iPad | R14 |
| Physical Android and iOS devices | R15 |
| Screen readers; text contrast over images and final scenes | R16, R22 |
| Real data saver, other refresh rates, other GPUs, per-page GPU memory | R12, R17, R18 |
| Provisional quality thresholds; displays below 55 Hz; recovery limits; no automatic retry of failed code or asset downloads | R7 to R11 |
| Renderer chunk within the hero budget; no laboratory timing profile | R13, R33 |
| Production verification: deployment isolation, hosting rewrite, cache headers, field Web Vitals, live contact backend | R24 to R26 |
| Owner inputs: logo master, campaign material and rights, team photography, stock image licences, test devices | R27 to R31 |
| ETC1S, Draco, Meshopt, skinned and morph models: unsupported until added with real assets | R20 |

`Server/` and `old-zeroto` stay frozen. No push, Vercel operation or deployment. Phase 03 technical implementation needs a separate authorization.

## 3. Acceptance-checklist totals

**Historical checklist, unchanged:** counted from the Status column of the 92 rows of [`PHASE-02.6-ACCEPTANCE-CHECKLIST.md`](PHASE-02.6-ACCEPTANCE-CHECKLIST.md): **PASS 75 · PARTIAL 7 · FAIL 0 · NOT VERIFIED 10 · TOTAL 92.** The file is not edited.

**Later evidence:** item 4 (final checkpoint created and restored) was NOT VERIFIED at commit time, because the checkpoint is made after the commits. It was verified afterwards:

- Location: `C:\workspace\zero-to-backups\phase-02.6-final\20261215-223224\`.
- Checksums: `sha256sum -c SHA256SUMS`, all 328 OK. Rechecked on 2026-12-16.
- Restore test, recorded in `state/restore-test.txt`:
  - an independent clone of the bundle reached HEAD `0ad9ce5`
  - `git fsck` passed
  - history (56 commits) and tree (608 files) are identical
  - the Master Specification hash is `093d1c73…`
  - all 16 fixtures match
  - the restored install, lint, typecheck and build passed
  - files differ from the workspace only in line endings
- Result: **PASS**.

**Consolidated totals:** **PASS 76 · PARTIAL 7 · FAIL 0 · NOT VERIFIED 9 · TOTAL 92.**
