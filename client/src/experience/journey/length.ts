// Kept apart from the three.js modules, so the page can reserve the journey's
// height before any of them is loaded. tests/unit/journey.test.ts checks the number.
export const JOURNEY_SPAN = 4.21;

/** The book leads to the street. The earlier blue hall is kept: /?ending=hall. */
export const ending: "street" | "hall" =
  typeof location !== "undefined" && new URLSearchParams(location.search).get("ending") === "hall" ? "hall" : "street";

export const journeyHeight = `${100 + 540 * (ending === "hall" ? 1 : JOURNEY_SPAN)}svh`;
