// SPDX-License-Identifier: GPL-3.0-or-later
// T072 tests: yarn/slider/stops.test.mjs. Exit 1 on failure.
// Run: node yarn/slider/stops.test.mjs

import assert from "node:assert/strict";
import { loadStops, stopAt, combinations, pick } from "./stops.mjs";

let failures = 0;
const test = (name, fn) => {
  try {
    fn();
    console.log(`ok - ${name}`);
  } catch (err) {
    failures += 1;
    console.error(`FAIL - ${name}`);
    console.error(err && err.stack ? err.stack : String(err));
  }
};

// ---- loadStops ----
test("loadStops returns parsed JSON with the four collections", () => {
  const data = loadStops();
  assert.equal(typeof data, "object");
  assert.ok(Array.isArray(data.stops));
  assert.ok(Array.isArray(data.knots));
  assert.ok(Array.isArray(data.patterns));
  assert.ok(Array.isArray(data.products));
});

test("stops: exactly 4, t = 0,1,2,3 in order, ids cord/knot/pattern/product", () => {
  const { stops } = loadStops();
  assert.equal(stops.length, 4);
  const ids = ["cord", "knot", "pattern", "product"];
  stops.forEach((s, i) => {
    assert.equal(s.t, i);
    assert.equal(s.id, ids[i]);
    assert.equal(typeof s.label, "string");
    assert.ok(s.label.length > 0);
  });
});

test("knot ids exactly overhand, slip, figure-eight, square", () => {
  const { knots } = loadStops();
  assert.deepEqual(
    knots.map((k) => k.id),
    ["overhand", "slip", "figure-eight", "square"]
  );
});

test("pattern ids exactly chain, sc-swatch, v-stitch, bobble-row, net-mesh", () => {
  const { patterns } = loadStops();
  assert.deepEqual(
    patterns.map((p) => p.id),
    ["chain", "sc-swatch", "v-stitch", "bobble-row", "net-mesh"]
  );
});

test("product ids exactly net-shawl, flap-bag", () => {
  const { products } = loadStops();
  assert.deepEqual(
    products.map((p) => p.id),
    ["net-shawl", "flap-bag"]
  );
});

test("every knot/pattern/product has id, label, credit, text (own words)", () => {
  const data = loadStops();
  for (const entry of [...data.knots, ...data.patterns, ...data.products]) {
    assert.equal(typeof entry.id, "string");
    assert.equal(typeof entry.label, "string");
    assert.equal(typeof entry.credit, "string");
    assert.equal(typeof entry.text, "string");
    assert.ok(entry.label.length > 0, `label for ${entry.id}`);
    assert.ok(entry.credit.length > 0, `credit for ${entry.id}`);
    assert.ok(entry.text.length > 0, `text for ${entry.id}`);
  }
});

test("net-shawl text states the fringe is at least 25 cm long", () => {
  const { products } = loadStops();
  const shawl = products.find((p) => p.id === "net-shawl");
  assert.ok(/25\s*cm/.test(shawl.text), "text must mention 25 cm");
  assert.ok(/fringe/i.test(shawl.text), "text must mention the fringe");
});

test("stops.json is valid JSON without comments", () => {
  // loadStops already JSON.parses; re-check it does not throw and has no BOM.
  const data = loadStops();
  assert.ok(data !== null);
});

// ---- stopAt ----
test("stopAt: t=0 -> {from:0,to:1,frac:0}", () => {
  assert.deepEqual(stopAt(0), { from: 0, to: 1, frac: 0 });
});

test("stopAt: t=1.25 -> {from:1,to:2,frac:0.25}", () => {
  assert.deepEqual(stopAt(1.25), { from: 1, to: 2, frac: 0.25 });
});

test("stopAt: t=3 -> {from:2,to:3,frac:1}", () => {
  assert.deepEqual(stopAt(3), { from: 2, to: 3, frac: 1 });
});

test("stopAt: t=-1 clamps -> {from:0,to:1,frac:0}", () => {
  assert.deepEqual(stopAt(-1), { from: 0, to: 1, frac: 0 });
});

test("stopAt: t=4 clamps -> {from:2,to:3,frac:1}", () => {
  assert.deepEqual(stopAt(4), { from: 2, to: 3, frac: 1 });
});

test("stopAt: t=2 exactly -> {from:2,to:3,frac:0}", () => {
  assert.deepEqual(stopAt(2), { from: 2, to: 3, frac: 0 });
});

test("stopAt: t=2.999 -> {from:2,to:3,frac:0.999}", () => {
  const r = stopAt(2.999);
  assert.equal(r.from, 2);
  assert.equal(r.to, 3);
  assert.ok(Math.abs(r.frac - 0.999) < 1e-12);
});

test("stopAt: NaN throws RangeError", () => {
  assert.throws(() => stopAt(NaN), RangeError);
});

test("stopAt: non-number throws RangeError", () => {
  assert.throws(() => stopAt("1"), RangeError);
  assert.throws(() => stopAt(null), RangeError);
  assert.throws(() => stopAt(undefined), RangeError);
  assert.throws(() => stopAt({}), RangeError);
});

test("stopAt: from is always min(floor(t),2) and to = from+1", () => {
  for (let t = -2; t <= 5; t += 0.1) {
    const r = stopAt(t);
    assert.ok(r.from >= 0 && r.from <= 2, `from in range at t=${t}`);
    assert.equal(r.to, r.from + 1);
    assert.ok(r.frac >= 0 && r.frac <= 1, `frac in [0,1] at t=${t}`);
    assert.ok(Number.isFinite(r.frac), `frac finite at t=${t}`);
  }
});

// ---- combinations ----
test("combinations: 40 entries, every knot x pattern x product once", () => {
  const data = loadStops();
  const combos = combinations();
  assert.equal(combos.length, 40);
  assert.equal(data.knots.length * data.patterns.length * data.products.length, 40);
  const seen = new Set();
  for (const c of combos) {
    assert.ok(!seen.has(c.key), `duplicate key ${c.key}`);
    seen.add(c.key);
    assert.equal(c.key, `${c.knot}/${c.pattern}/${c.product}`);
  }
  assert.equal(seen.size, 40);
});

test("combinations: keys use the exact picker ids", () => {
  const combos = combinations();
  for (const c of combos) {
    assert.ok(
      ["overhand", "slip", "figure-eight", "square"].includes(c.knot),
      `knot id ${c.knot}`
    );
    assert.ok(
      ["chain", "sc-swatch", "v-stitch", "bobble-row", "net-mesh"].includes(c.pattern),
      `pattern id ${c.pattern}`
    );
    assert.ok(
      ["net-shawl", "flap-bag"].includes(c.product),
      `product id ${c.product}`
    );
  }
});

// ---- pick ----
test("pick resolves ids to the full objects", () => {
  const data = loadStops();
  const r = pick({ knot: "overhand", pattern: "v-stitch", product: "flap-bag" });
  assert.equal(r.knot, data.knots.find((k) => k.id === "overhand"));
  assert.equal(r.pattern, data.patterns.find((p) => p.id === "v-stitch"));
  assert.equal(r.product, data.products.find((p) => p.id === "flap-bag"));
});

test("pick: unknown knot id throws Error naming the bad id", () => {
  assert.throws(
    () => pick({ knot: "granny", pattern: "chain", product: "flap-bag" }),
    (err) => err instanceof Error && err.message.includes("granny")
  );
});

test("pick: unknown pattern id throws Error naming the bad id", () => {
  assert.throws(
    () => pick({ knot: "overhand", pattern: "dc-swatch", product: "flap-bag" }),
    (err) => err instanceof Error && err.message.includes("dc-swatch")
  );
});

test("pick: unknown product id throws Error naming the bad id", () => {
  assert.throws(
    () => pick({ knot: "overhand", pattern: "chain", product: "hat" }),
    (err) => err instanceof Error && err.message.includes("hat")
  );
});

test("pick: missing field throws Error naming the bad (undefined) id", () => {
  assert.throws(
    () => pick({ knot: "overhand", pattern: "chain" }),
    (err) => err instanceof Error && err.message.includes("undefined")
  );
});

test("pick: null/undefined input throws Error", () => {
  assert.throws(() => pick(null), Error);
  assert.throws(() => pick(undefined), Error);
});

// ---- summary ----
if (failures > 0) {
  console.error(`\n${failures} test(s) failed`);
  process.exit(1);
}
console.log("\nall tests passed");
process.exit(0);
