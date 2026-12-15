# Phase 02.6 — Initial State and Baseline

## 1. Repository at the start

| Item | Value |
|---|---|
| Workspace, branch | `C:\workspace\zero-to`, `main` |
| Starting commit | `1070995ed9811c0845912ddc43d55c331796ecfa` (final Phase 02.5 commit) |
| Tracked changes | none |
| Untracked | `docs.rar` (an archive that belongs to the owner; never touched, staged or deleted) |
| Master Specification | LF blob SHA-256 `093d1c73622f673219ac7db0466c0a85f178f6198bacefe751261c4f742a7d61` |
| Toolchain | Node 22.20.0, npm 10.9.3, Windows 11 |

The Phase 02.5 checkpoint was verified again (102 checksums). The owner's acceptance of Phase 02.5 is recorded in `../02.5-asset-and-adaptive-quality-foundation/PHASE-02.5-OWNER-ACCEPTANCE.md`; the historical reports were not rewritten.

## 2. Baseline before any change

| Check | Result |
|---|---|
| `npm ci` (fresh) | exit 0, 373 packages, 0 vulnerabilities, lockfile unchanged |
| Lint, typecheck, production build | exit 0 |
| Unit tests | 277 / 277 |
| Browser suite | 209 passed, 15 skipped, 0 failed |
| Initial bundle (JS + CSS, gzip-9) | 93.70 kB |
| Renderer chunk (gzip-9) | 189.02 kB |

## 3. Conditions inherited from Phase 02.5 and their outcome

| Condition | Outcome | Report |
|---|---|---|
| Automatic upgrade impossible at ordinary refresh rates | reproduced, corrected | AUTOMATIC-QUALITY-UPGRADE-AND-REFRESH-RATE.md |
| Active demand-rendered motion not sampled | reproduced, corrected; a second defect was found | ACTIVE-DEMAND-RENDERING-AND-SAMPLING.md |
| Quality change during a transition unverified | verified; one defect found and corrected | ACTIVE-SCENE-TRANSITION-QUALITY-VERIFICATION.md |
| `INVALID_OPERATION` warning after restoration | the earlier "harmless" classification was wrong; cause corrected | WEBGL-CONTEXT-RESTORATION-WARNING-INVESTIGATION.md |
| Intermittent hold failure | explained and corrected in the tests | HOLD-STABILITY-ROOT-CAUSE-AND-CORRECTION.md |
