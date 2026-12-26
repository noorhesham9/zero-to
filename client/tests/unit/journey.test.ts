import { describe, expect, it } from "vitest";
import { SPAN, STOPS } from "../../src/experience/journey/route.js";
import { JOURNEY_SPAN } from "../../src/experience/journey/length";

describe("opening journey", () => {
  // length.ts sizes the page before the scene chunk loads, so it carries its own copy of the number.
  it("reserves exactly the scroll length the route needs", () => {
    expect(JOURNEY_SPAN).toBeCloseTo(SPAN, 10);
  });
  it("has stops in the order of the journey, ending with it", () => {
    const stops = Object.values(STOPS) as number[];
    expect(stops).toEqual([...stops].sort((a, b) => a - b));
    expect(stops.at(-1)).toBe(SPAN);
  });
});
