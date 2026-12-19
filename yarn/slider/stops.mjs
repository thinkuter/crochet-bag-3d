// SPDX-License-Identifier: GPL-3.0-or-later
// T072: slider stops and pickers (yarn/slider/stops.mjs).
// Loads yarn/slider/stops.json (single source of truth for the complexity
// slider stops S0..S3 and the knot/pattern/product pickers, FR-13, FR-14).
// Credits: stop/picker data credits live in stops.json (Knots Made Easy
// engine MIT, CrochetPARADE GPL-3.0, own patterns).

import { readFileSync } from "node:fs";

const STOPS_URL = new URL("./stops.json", import.meta.url);

/** Cached parsed stops.json. */
let cached = null;

/**
 * Load and parse stops.json, relative to this module file.
 * @returns {object} the parsed JSON: {stops, knots, patterns, products}
 */
export function loadStops() {
  if (cached === null) {
    cached = JSON.parse(readFileSync(STOPS_URL, "utf8"));
  }
  return cached;
}

/**
 * Map a slider value t in [0, 3] onto the baked frame span between stops.
 * t is clamped into [0, 3]; NaN or a non-number throws RangeError.
 * @param {number} t slider value
 * @returns {{from: number, to: number, frac: number}}
 *   from = min(floor(t), 2), to = from + 1, frac = t - from
 *   (t = 3 gives {from: 2, to: 3, frac: 1}; t = -1 gives {from: 0, to: 1, frac: 0})
 */
export function stopAt(t) {
  if (typeof t !== "number" || Number.isNaN(t)) {
    throw new RangeError(`stopAt: t must be a finite number, got ${String(t)}`);
  }
  const clamped = Math.min(3, Math.max(0, t));
  const from = Math.min(Math.floor(clamped), 2);
  const to = from + 1;
  const frac = clamped - from;
  return { from, to, frac };
}

/**
 * Every knot x pattern x product combination exactly once (4 x 5 x 2 = 40).
 * @returns {Array<{knot: string, pattern: string, product: string, key: string}>}
 *   key = "knot/pattern/product" using the ids
 */
export function combinations() {
  const data = loadStops();
  const out = [];
  for (const knot of data.knots) {
    for (const pattern of data.patterns) {
      for (const product of data.products) {
        out.push({
          knot: knot.id,
          pattern: pattern.id,
          product: product.id,
          key: `${knot.id}/${pattern.id}/${product.id}`,
        });
      }
    }
  }
  return out;
}

/**
 * Resolve picker ids to the full objects from stops.json.
 * Unknown ids throw an Error naming the bad id.
 * @param {{knot: string, pattern: string, product: string}} sel picker ids
 * @returns {{knot: object, pattern: object, product: object}} full objects
 */
export function pick(sel) {
  if (sel === null || typeof sel !== "object") {
    throw new Error(`pick: expected an object with knot/pattern/product ids, got ${String(sel)}`);
  }
  const data = loadStops();
  const find = (list, kind, id) => {
    const found = list.find((entry) => entry.id === id);
    if (found === undefined) {
      const known = list.map((entry) => entry.id).join(", ");
      throw new Error(`pick: unknown ${kind} id "${String(id)}" (known: ${known})`);
    }
    return found;
  };
  return {
    knot: find(data.knots, "knot", sel.knot),
    pattern: find(data.patterns, "pattern", sel.pattern),
    product: find(data.products, "product", sel.product),
  };
}
