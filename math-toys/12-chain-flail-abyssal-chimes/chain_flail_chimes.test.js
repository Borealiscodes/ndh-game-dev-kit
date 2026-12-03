// math-toys/12-chain-flail-abyssal-chimes/chain_flail_chimes.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { ChainFlailCombo, AbyssalRealmAndChimes } from "./chain_flail_chimes.js";

test("ChainFlailCombo advances cleanly through 3-hit Belmont sequence (1 -> 2 -> 3)", () => {
  const combo = new ChainFlailCombo();
  const ox = 100 << 16;
  const oy = 200 << 16;

  const h1 = combo.trigger(1);
  assert.equal(h1.stage, 1);

  // Advance to final 4 frames of Hit 1 so Hit 2 can chain
  for (let i = 0; i < 9; i++) combo.step(ox, oy);
  const h2 = combo.trigger(1);
  assert.equal(h2.stage, 2);
  assert.ok(h2.liftVyQ16 < 0);

  // Advance to final 4 frames of Hit 2 so Hit 3 finisher can chain
  for (let i = 0; i < 11; i++) combo.step(ox, oy);
  const h3 = combo.trigger(1);
  assert.equal(h3.stage, 3);
  assert.equal(h3.oilCostQ16, 1024);
});

test("AbyssalRealmAndChimes transitions to ABYSS and resurrects to HARBOR when all 3 bells ring", () => {
  const abyss = new AbyssalRealmAndChimes();
  assert.equal(abyss.realm, "HARBOR");

  assert.equal(abyss.enterAbyss(), true);
  assert.equal(abyss.realm, "ABYSS");

  const r1 = abyss.strikeAt(92 << 16, 170 << 16, 18);
  assert.equal(r1.hitChime.id, "CHIME_WEST");
  assert.equal(r1.resurrected, false);

  const r2 = abyss.strikeAt(245 << 16, 132 << 16, 18);
  assert.equal(r2.hitChime.id, "CHIME_MID");
  assert.equal(r2.resurrected, false);

  const r3 = abyss.strikeAt(396 << 16, 98 << 16, 18);
  assert.equal(r3.hitChime.id, "CHIME_EAST");
  assert.equal(r3.resurrected, true);
  assert.equal(abyss.realm, "HARBOR");
});
