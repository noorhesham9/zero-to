import { expect, it } from "vitest";
import { createProgress } from "../../src/experience/entrance/progress";
import { end, pathAt } from "../../src/experience/entrance/timing";

it("retains the approved standalone and combined clocks", () => {
  expect(end).toBe(5.5);
  expect(end - 2).toBe(3.5);
  expect(pathAt(end)).toBeCloseTo(6.6);
});
for (const hz of [24, 30, 60, 120]) {
  it(
    "tracks sudden and stalled readiness without skipping stages at " +
      hz +
      " Hz",
    () => {
      for (const milestones of [
        [1],
        [0.1, 0.7, 1],
        [0.13, 0.15, 0.5, 0.55, 0.55, 0.55, 0.55, 0.55, 1],
      ]) {
        const advance = createProgress();
        let last = 0,
          max = 0,
          overshoot = 0;
        const visited = new Set<number>();
        for (let i = 0; i < 16 * hz && last < 1; i++) {
          const target =
            milestones[Math.min(milestones.length - 1, Math.floor(i / hz))];
          const next = advance(target, 1 / hz);
          max = Math.max(max, (next - last) * hz);
          overshoot = Math.max(overshoot, next - target, last - next);
          last = next;
          visited.add(Math.floor(100 * next + 1e-8));
        }
        expect(overshoot).toBe(0);
        expect(max).toBeLessThanOrEqual(0.240001);
        expect(visited.size).toBe(101);
        expect(last).toBe(1);
      }
    },
  );
}
