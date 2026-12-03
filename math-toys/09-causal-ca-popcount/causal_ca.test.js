// math-toys/09-causal-ca-popcount/causal_ca.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { POPCOUNT_8, CausalCAField } from "./causal_ca.js";

function makeMulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
}

test("POPCOUNT_8 exhaustively matches Hamming weight across all 256 byte values", () => {
  for (let b = 0; b < 256; b++) {
    const expected = b.toString(2).split("1").length - 1;
    assert.equal(POPCOUNT_8[b], expected);
  }
});

test("CausalCAField maintains quiescent vacuum stability even under strobe-inverting rules", () => {
  // Rule 0x3ffff flips 0 -> 1 and 1 -> 0 globally; deviationRule18 must keep quiescent vacuum at 0
  const ca = new CausalCAField(32, 32, 0x3ffff, 0x3ffff, { toroidal: true });
  for (let t = 0; t < 16; t++) ca.step();

  for (let i = 0; i < ca.cells; i++) {
    assert.equal(ca.field[i], 0);
    assert.equal(ca.history[i], 0);
  }
});

test("CausalCAField produces bit-exact replay and bounded [1.0, 1.5] Q16.16 bucket entropy", () => {
  const ca1 = new CausalCAField(128, 68, 0x036c0, 0x05a30, { toroidal: true });
  const ca2 = new CausalCAField(128, 68, 0x036c0, 0x05a30, { toroidal: true });
  ca1.seedDeterministic(makeMulberry32(0x1942), 30);
  ca2.seedDeterministic(makeMulberry32(0x1942), 30);

  for (let t = 0; t < 64; t++) {
    ca1.step();
    ca2.step();
  }

  assert.deepEqual(ca1.history, ca2.history);
  const entropyQ16 = ca1.computeBucketEntropyQ16(16);
  assert.equal(entropyQ16.length, 16);
  for (let b = 0; b < 16; b++) {
    assert.ok(entropyQ16[b] >= 65536 && entropyQ16[b] <= 98304);
  }
});
