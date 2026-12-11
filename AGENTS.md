# Agent instructions — ZERO-TO

## Required reading before any change

Before planning, editing, generating, installing or deploying anything in this repository, every coding agent must read the documents below. Read each one in full in the current session, not from memory or a summary.

1. [`docs/design/ZERO-TO-V3-PHASE-00-MASTER-SPEC.md`](docs/design/ZERO-TO-V3-PHASE-00-MASTER-SPEC.md): the permanent design and engineering contract.
2. Every approved amendment in [`docs/decisions/`](docs/decisions/), starting with [`2026-12-11-REPOSITORY-STRATEGY-AMENDMENT.md`](docs/decisions/2026-12-11-REPOSITORY-STRATEGY-AMENDMENT.md).
3. The relevant phase roadmap, currently [`docs/phases/phase-02/PHASE-02-IMPLEMENTATION-ROADMAP.md`](docs/phases/phase-02/PHASE-02-IMPLEMENTATION-ROADMAP.md).
4. The latest accepted phase documentation in `docs/phases/<phase>/`, including its owner-acceptance record.
5. The owner's current phase authorization prompt.

If you cannot read any of these, stop and tell the owner.

The specification describes the whole future experience, but it does **not** authorize implementation on its own. Scope comes from the owner's latest explicit instruction and the current phase prompt. An approved amendment in `docs/decisions/` may change a repository-management rule of the specification. It takes precedence only for the rules it names.

## Rules that follow from it

- **Phase scope.**
  - Execute only the phase the owner has explicitly authorized.
  - Stop after that phase's report and wait for acceptance.
  - No automatic progression, merge or production release.
- **Repository and branches.** Amended 2026-12-11; see the repository-strategy amendment.
  - `main` is the primary ZERO-TO V3 development branch. Work directly in `C:\workspace\zero-to` on `main`, and only within the authorized phase.
  - Do not create a V3 branch, a permanent development branch, an archive branch or additional Git worktrees. Recovery relies on verified external backups under `C:\workspace\zero-to-backups\`.
  - Local commits on `main` are allowed only when the current phase authorizes them.
  - Never amend, rebase or rewrite existing history. Never force-push.
  - **No GitHub push** without the owner's separate, explicit authorization.
- **Legacy freeze.** `old-zeroto` (`75a01185d89369e7a32775ce41647000bf38261e`) and its workspace `C:\workspace\old zeroto` are permanently frozen.
  - Not allowed: edits, commits, merges, resets, rebases, pushes, deletions or redeployments.
  - Allowed: read-only verification.
- **Deployments.**
  - Without explicit owner authorization: no deployment, and no Vercel, domain, DNS, integration or environment-variable change.
  - Existing production deployments (`zero-too.vercel.app`, `zero-to.vercel.app`, `zeroto-eg.vercel.app`) must stay unchanged.
- **Locked decisions.**
  - Preserve all 17 approved Phase 00 decisions.
  - Never simplify or downgrade the approved creative experience without the owner's explicit approval.
  - If something is infeasible or in conflict, report it and ask for a change decision.
- **The three hold interactions are different. Never make them behave the same way:**
  - *Hold to Create* (Hero): the completed transformation **persists** after release.
  - *Hold to Decode* (Projects): the reveal is **temporary**, shown only while pressing, and restored on release.
  - *Hold to Transform* (Services): the transformation is **temporary**, shown only while pressing, and restored on release.
- **Truthful content.**
  - Never invent campaign content, assets, client claims, services, team members, metrics, functionality or test results.
  - Unsupported claims identified in Phase 01 stay out of publishable content until the owner supplies evidence.
- **Asset licensing.**
  - Record the source, licence and owner of every asset before it ships.
  - Never present stock or AI-generated imagery as agency, client or team material.
- **Honest reporting.**
  - Report conflicts, missing requirements, blockers, untested cases and limitations before proceeding.
  - A passing build is not visual acceptance.
- **Secrets.** Never commit, print or expose secrets.

## Changing the specification

Do not edit `docs/design/ZERO-TO-V3-PHASE-00-MASTER-SPEC.md`. Record each owner-approved amendment, with its decision, in a separate dated file in `docs/decisions/`. Never silently rewrite the specification's history.

## Visual references

The KPR screenshots and the historical review that go with the specification are in `ZERO-TO-V3-PHASE-00-AGENT-PACK/references/`.

- The folder is kept locally and is ignored by Git.
- It is preserved in the external backup at `C:\workspace\zero-to-backups\phase-02.0\20261211-204223\untracked\ZERO-TO-V3-PHASE-00-AGENT-PACK\`.
- The references are inspiration only. Never copy KPR assets, code, audio or patterns, and never add them to the application or the repository.
