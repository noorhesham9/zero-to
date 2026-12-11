# Amendment 2026-12-11 — Repository strategy

| Field | Value |
|---|---|
| Date | 2026-12-11 |
| Decided by | Owner, in the Phase 02.0 authorization prompt |
| Status | APPROVED |
| Amends | Repository and deployment-management rules of `docs/design/ZERO-TO-V3-PHASE-00-MASTER-SPEC.md` (the specification file itself is unchanged) |
| Does not amend | Any of the 17 locked creative and technical decisions, the three hold-interaction contracts, the content-truthfulness rules or any design requirement |

## 1. Decision

1. **`main` is the primary ZERO-TO V3 development branch.**
2. **Development continues directly in `C:\workspace\zero-to`.**
3. **No new V3 branch.** The proposed `v3-cinematic-experience` branch will not be created.
4. **No archive branch** for the previous redesign.
5. **No additional Git worktrees** and no unnecessary parallel development copies.
6. **Verified external backups replace archive-branch preservation.** Backups live under `C:\workspace\zero-to-backups\<phase>\<timestamp>\`, outside the repository and the legacy workspace. They are verified by checksum and by a restoration test. The first one is `C:\workspace\zero-to-backups\phase-02.0\20261211-204223\`.
7. **`old-zeroto` stays permanently frozen** at `75a01185d89369e7a32775ce41647000bf38261e`, together with its workspace `C:\workspace\old zeroto` and the legacy website `https://zeroto-eg.vercel.app/`.
8. **All Vercel work is deferred.** This covers investigating, configuring, connecting or disconnecting Vercel projects, deployment isolation, and the Git integration of the inaccessible `zero-tos-projects` team. Deployment issues must not block local development.
9. **Local commits on `main` are allowed within an authorized phase.**
10. **GitHub pushes require separate, explicit owner authorization.**
11. **Existing production deployments must remain unchanged.**
12. **All 17 Phase 00 creative and technical decisions remain locked.**

## 2. Superseded rules

| Source | Previous rule | Replaced by |
|---|---|---|
| Spec §0, bullet 4 | "Never modify `main` … Do not create the proposed V3 branch until Phase 02 is authorized" | `main` is the V3 development branch; no V3 branch |
| Spec §0, bullet 3 | Phase 01 read-only rules | Phase 01 is closed; each later phase prompt grants its own scope |
| Spec §11, "Hosting" row of the stack table | "Isolated Git branch and separate Vercel staging" | No isolated branch. Staging and deployment are deferred until the owner authorizes them separately. |
| Spec §12, Phase 02 row | "Create isolated V3 branch from approved SHA" | Develop on `main` from base `518bc6898e04b1297e01b6b9b53155fce294c52f`. Phase 02 is subdivided (see `docs/phases/phase-02/PHASE-02-IMPLEMENTATION-ROADMAP.md`). |
| Spec §13, table rows `main` and `v3-cinematic-experience` | `main` "protected from V3 changes"; V3 branch "create only after …" | `main` is the V3 branch; `v3-cinematic-experience` will not exist |
| Spec §13, `phase/*` row | Optional temporary branches | Not used; work on `main` only |
| Spec §13, "Separate Vercel staging" row | Proposed staging | Deferred; no Vercel work until authorized |
| `docs/phases/phase-01/V3-STARTING-STRATEGY.md` §4, steps 3, 5, 6 | New worktree, optional archive branch, no push until R01 is decided | External backup on `main`; no archive branch; no push until authorized. R01 stays an open risk. |
| Previous `AGENTS.md` rule "Protected branches and deployments" | "Never modify `main` … Create the V3 branch only once …" | Rewritten in `AGENTS.md` to match this amendment |

The spec's other governance rules still apply in full:

- no force push or rewriting of protected history
- record initial and final SHAs
- keep a release tag and a rollback plan
- production sends only with authorization
- secrets never committed

## 3. Consequences

- The production frontend `zero-too` and API `zero-to` are Git-linked to this repository's `main` in the inaccessible team `zero-tos-projects` (Phase 01, risk R01). **Pushing `main` could trigger a production deployment of V3 work.** This is why pushes need separate authorization. The risk stays open until the owner decides deployment isolation.
- Each phase that changes the working tree must first create and verify its own external backup.
