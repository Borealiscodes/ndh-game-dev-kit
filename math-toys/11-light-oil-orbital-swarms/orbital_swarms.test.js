// math-toys/11-light-oil-orbital-swarms/orbital_swarms.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { LanternResourceModel, OrbitalKryllSwarm } from "./orbital_swarms.js";

function makeMulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
}

test("LanternResourceModel drains oil, shrinks radius, and triggers abyss at zero oil + sanity", () => {
  const model = new LanternResourceModel({ highDrainQ16: 4096, sanityDrainQ16: 8192 });
  assert.equal(model.getSanctuaryRadiusPx(), 165);

  let state = null;
  for (let t = 0; t < 30; t++) {
    state = model.step();
  }
  assert.equal(state.oilQ16, 0);
  assert.equal(state.sanityQ16, 0);
  assert.equal(state.abyssTriggered, true);
});

test("OrbitalKryllSwarm is photophobically repelled outside sanctuary radius R_oil", () => {
  const swarm = new OrbitalKryllSwarm(12, 480, 272);
  swarm.seed(makeMulberry32(0x2026));

  const lx = 240 << 16;
  const ly = 160 << 16;
  const rOil = 95;

  for (let t = 0; t < 180; t++) {
    swarm.step(lx, ly, lx, ly, rOil);
  }

  for (let i = 0; i < swarm.count; i++) {
    const dx = (swarm.xQ16[i] - lx) >> 16;
    const dy = (swarm.yQ16[i] - ly) >> 16;
    const dist = Math.hypot(dx, dy);
    assert.ok(dist >= rOil - 12, `Boid ${i} penetrated sanctuary radius (${dist.toFixed(1)} < ${rOil})`);
  }
});
