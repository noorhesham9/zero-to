import { describe, expect, it } from "vitest";
import { BoxGeometry, MeshBasicMaterial, DataTexture, RGBAFormat } from "three";
import { ResourceLedger, ResourceScope, SharedResourceRegistry } from "../../src/experience/resources/ResourceScope";

class Tracked {
  disposed = 0;
  constructor(
    readonly name: string,
    private readonly log: string[] = [],
  ) {}
  dispose() {
    this.disposed += 1;
    this.log.push(this.name);
  }
}

describe("ResourceScope", () => {
  it("owns resources and disposes them once, in reverse order", () => {
    const log: string[] = [];
    const ledger = new ResourceLedger();
    const scope = new ResourceScope("test", ledger);
    const first = scope.own(new Tracked("geometry", log), "geometry");
    const second = scope.own(new Tracked("material", log), "material");
    expect(scope.size).toBe(2);
    expect(ledger.live()).toBe(2);
    scope.dispose();
    expect(log).toEqual(["material", "geometry"]);
    expect(first.disposed).toBe(1);
    expect(second.disposed).toBe(1);
    expect(ledger.live()).toBe(0);
  });

  it("is safe to dispose repeatedly", () => {
    const ledger = new ResourceLedger();
    const scope = new ResourceScope("test", ledger);
    const resource = scope.own(new Tracked("r"), "geometry");
    scope.dispose();
    scope.dispose();
    scope.dispose();
    expect(resource.disposed).toBe(1);
    expect(scope.disposed).toBe(true);
    expect(ledger.repeatedDisposals).toBe(2);
  });

  it("disposes resources registered after the scope was closed (late results of cancelled work)", () => {
    const ledger = new ResourceLedger();
    const scope = new ResourceScope("cancelled", ledger);
    scope.dispose();
    const late = scope.own(new Tracked("late"), "texture");
    expect(late.disposed).toBe(1);
    expect(ledger.lateRegistrations).toBe(1);
    expect(ledger.live()).toBe(0);
  });

  it("releases listeners, timers and subscriptions registered with onDispose", () => {
    const ledger = new ResourceLedger();
    const scope = new ResourceScope("callbacks", ledger);
    const calls: string[] = [];
    scope.onDispose(() => calls.push("listener"), "listener");
    scope.onDispose(() => calls.push("timer"), "timer");
    expect(ledger.snapshot().kinds.listener.live).toBe(1);
    scope.dispose();
    expect(calls).toEqual(["timer", "listener"]);
    expect(ledger.live()).toBe(0);
  });

  it("collects disposal errors without stopping the remaining disposals", () => {
    const ledger = new ResourceLedger();
    const scope = new ResourceScope("errors", ledger);
    const after = scope.own(new Tracked("after"), "geometry");
    scope.own({ dispose: () => { throw new Error("boom"); } }, "material");
    expect(() => scope.dispose()).not.toThrow();
    expect(after.disposed).toBe(1);
    expect(ledger.disposalErrors).toBe(1);
  });

  it("disposes real three.js resources (dispose events fire once)", () => {
    const scope = new ResourceScope("three", new ResourceLedger());
    const geometry = scope.own(new BoxGeometry(), "geometry");
    const material = scope.own(new MeshBasicMaterial(), "material");
    const texture = scope.own(new DataTexture(new Uint8Array(4), 1, 1, RGBAFormat), "texture");
    const fired: string[] = [];
    geometry.addEventListener("dispose", () => fired.push("geometry"));
    material.addEventListener("dispose", () => fired.push("material"));
    texture.addEventListener("dispose", () => fired.push("texture"));
    scope.dispose();
    scope.dispose();
    expect(fired.sort()).toEqual(["geometry", "material", "texture"]);
  });
});

describe("SharedResourceRegistry", () => {
  it("creates once, counts leases and disposes only when the last lease is released", () => {
    const ledger = new ResourceLedger();
    const shared = new SharedResourceRegistry(ledger);
    let created = 0;
    const create = () => {
      created += 1;
      return new Tracked("ring");
    };
    const sceneA = new ResourceScope("a", ledger);
    const sceneB = new ResourceScope("b", ledger);
    const ringA = sceneA.lease(shared.acquire("ring", create, "geometry"));
    const ringB = sceneB.lease(shared.acquire("ring", create, "geometry"));
    expect(ringA).toBe(ringB);
    expect(created).toBe(1);
    expect(shared.references("ring")).toBe(2);
    sceneA.dispose(); // A exits while B still uses the ring
    expect(ringA.disposed).toBe(0);
    expect(shared.references("ring")).toBe(1);
    sceneB.dispose();
    expect(ringA.disposed).toBe(1);
    expect(shared.size).toBe(0);
    expect(ledger.live()).toBe(0);
  });

  it("ignores a repeated release of the same lease", () => {
    const ledger = new ResourceLedger();
    const shared = new SharedResourceRegistry(ledger);
    const first = shared.acquire("m", () => new Tracked("m"));
    const second = shared.acquire("m", () => new Tracked("other"));
    first.release();
    first.release();
    expect(first.resource.disposed).toBe(0);
    expect(shared.references("m")).toBe(1);
    second.release();
    expect(first.resource.disposed).toBe(1);
    expect(ledger.repeatedDisposals).toBe(1);
  });

  it("a cancelled scope releases its lease immediately", () => {
    const ledger = new ResourceLedger();
    const shared = new SharedResourceRegistry(ledger);
    const scope = new ResourceScope("cancelled", ledger);
    scope.dispose();
    const resource = scope.lease(shared.acquire("late", () => new Tracked("late")));
    expect(resource.disposed).toBe(1);
    expect(shared.size).toBe(0);
  });
});
