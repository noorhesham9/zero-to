// Motion property ownership (Phase 02.4). Two motion sources may never write the same property
// of the same target at the same time. A source claims (target, property) with a priority; a
// higher priority preempts the current holder (which is told through onPreempt and must stop
// writing), an equal or lower priority is denied. Claims are released explicitly or with their
// owner. Unrelated targets and properties are never affected (no global lock).
//
// Priority policy (refined for the Scene Director, MOTION-OWNERSHIP-AND-CONFLICT-POLICY.md):
//   SAFETY 100 (context loss / fallback) > SCENE_EXIT 80 (route exit, scene cancellation)
//   > INTERRUPTION 70 (modal / menu, within its scope) > TRANSITION 60 > HOLD 50 > SCROLL 30
//   > AMBIENT 10 (pointer response, ambient decoration).

export const MOTION_PRIORITY = Object.freeze({
  AMBIENT: 10,
  SCROLL: 30,
  HOLD: 50,
  TRANSITION: 60,
  INTERRUPTION: 70,
  SCENE_EXIT: 80,
  SAFETY: 100,
});

export type PreemptReason = { by: string; priority: number };

export interface MotionClaim {
  readonly target: object;
  readonly property: string;
  readonly owner: string;
  readonly priority: number;
  readonly active: boolean;
  release(): void;
}

interface ClaimRecord {
  target: object;
  property: string;
  owner: string;
  priority: number;
  active: boolean;
  onPreempt?: (reason: PreemptReason) => void;
}

export interface ClaimRequest {
  target: object;
  property: string;
  owner: string;
  priority: number;
  onPreempt?: (reason: PreemptReason) => void;
}

export class MotionOwnership {
  private readonly byTarget = new WeakMap<object, Map<string, ClaimRecord>>();
  private readonly live = new Set<ClaimRecord>();
  preemptions = 0;
  denials = 0;

  /** Returns the claim, or null when a holder with equal or higher priority owns the property. */
  claim(request: ClaimRequest): MotionClaim | null {
    let properties = this.byTarget.get(request.target);
    if (!properties) {
      properties = new Map();
      this.byTarget.set(request.target, properties);
    }
    const holder = properties.get(request.property);
    if (holder && holder.owner === request.owner) {
      holder.priority = Math.max(holder.priority, request.priority);
      holder.onPreempt = request.onPreempt ?? holder.onPreempt;
      return this.view(holder);
    }
    if (holder && holder.priority >= request.priority) {
      this.denials += 1;
      return null;
    }
    if (holder) {
      this.preemptions += 1;
      this.drop(holder);
      try {
        holder.onPreempt?.({ by: request.owner, priority: request.priority });
      } catch {
        /* a holder's callback must not block the new owner */
      }
    }
    const record: ClaimRecord = { ...request, active: true };
    properties.set(request.property, record);
    this.live.add(record);
    return this.view(record);
  }

  /** Hand a held claim to another owner (for example a transition taking over a scene's camera). */
  transfer(claim: MotionClaim, owner: string, priority = claim.priority): MotionClaim | null {
    const record = this.byTarget.get(claim.target)?.get(claim.property);
    if (!record || !record.active || record.owner !== claim.owner) return null;
    record.owner = owner;
    record.priority = priority;
    record.onPreempt = undefined;
    return this.view(record);
  }

  ownerOf(target: object, property: string): string | null {
    return this.byTarget.get(target)?.get(property)?.owner ?? null;
  }

  /** Release every claim of an owner (scene exit, control unmount). */
  releaseOwner(owner: string): number {
    let released = 0;
    for (const record of [...this.live]) {
      if (record.owner === owner) {
        this.drop(record);
        released += 1;
      }
    }
    return released;
  }

  get size() {
    return this.live.size;
  }

  private drop(record: ClaimRecord) {
    if (!record.active) return;
    record.active = false;
    this.live.delete(record);
    const properties = this.byTarget.get(record.target);
    if (properties?.get(record.property) === record) properties.delete(record.property);
  }

  private view(record: ClaimRecord): MotionClaim {
    const drop = () => this.drop(record);
    return {
      target: record.target,
      property: record.property,
      get owner() {
        return record.owner;
      },
      get priority() {
        return record.priority;
      },
      get active() {
        return record.active;
      },
      release: drop,
    };
  }
}

/** The application's ownership registry. Tests create their own. */
export const motionOwnership = new MotionOwnership();
