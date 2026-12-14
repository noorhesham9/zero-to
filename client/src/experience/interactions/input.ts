// Input ownership (Phase 02.4). See INTERACTION-AND-INPUT-FOUNDATION.md.
// One interaction (for example one hold control) has at most one owning input at a time:
// a pointer (identified by pointerId, any pointerType: mouse, touch, pen) or a key (identified by
// KeyboardEvent.code). Policy:
//   - the first input to start owns the interaction; any other input is rejected until release
//     (a second finger, the keyboard while a pointer holds, a pointer while a key holds)
//   - only the owner can release; a stale release from another input is ignored
//   - cancellation (blur, hidden document, navigation, …) clears ownership regardless of the owner
// Capabilities are never inferred from viewport width; Pointer Events cover mouse, touch and pen.

export type InputSource =
  | { kind: "pointer"; id: number; pointerType: string }
  | { kind: "keyboard"; code: string };

export const sameInput = (a: InputSource | null, b: InputSource | null) =>
  a !== null &&
  b !== null &&
  a.kind === b.kind &&
  (a.kind === "pointer" ? a.id === (b as { id: number }).id : a.code === (b as { code: string }).code);

export const describeInput = (source: InputSource) =>
  source.kind === "pointer" ? `${source.pointerType}#${source.id}` : `key:${source.code}`;

export class InputOwnership {
  private current: InputSource | null = null;
  rejected = 0;

  get owner() {
    return this.current;
  }

  acquire(source: InputSource): boolean {
    if (this.current === null) {
      this.current = source;
      return true;
    }
    if (sameInput(this.current, source)) return true;
    this.rejected += 1;
    return false;
  }

  /** Release only when `source` is the owner. Returns whether ownership was released. */
  release(source: InputSource): boolean {
    if (!sameInput(this.current, source)) return false;
    this.current = null;
    return true;
  }

  clear() {
    this.current = null;
  }
}
