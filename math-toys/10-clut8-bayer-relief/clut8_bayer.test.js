// math-toys/10-clut8-bayer-relief/clut8_bayer.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { CLUT8Framebuffer, NormalLitHeightSurface } from "./clut8_bayer.js";

test("CLUT8Framebuffer quantizeDithered enforces strict bank boundary containment in 4-bank and 8-bank modes", () => {
  for (const bankCount of) {
    const fb = new CLUT8Framebuffer(64, 64, bankCount);
    const bankSize = 256 / bankCount;

    for (let bank = 0; bank < bankCount; bank++) {
      const lo = bank * bankSize;
      const hi = lo + bankSize - 1;
      for (let intensity = 0; intensity <= 8; intensity++) {
        for (let y = 0; y < 8; y++) {
          for (let x = 0; x < 8; x++) {
            const idx = fb.quantizeDithered(bank, intensity, x, y);
            assert.ok(idx >= lo && idx <= hi, `Bank ${bank} (${lo}..${hi}) overflowed: ${idx}`);
          }
        }
      }
    }
  }
});

test("NormalLitHeightSurface renders brick relief strictly within target CLUT8 bank", () => {
  const fb = new CLUT8Framebuffer(160, 120, 4);
  fb.clear(0);
  const wall = new NormalLitHeightSurface(120, 80);
  wall.generateBrickRelief(16, 8);
  wall.renderLit(fb, 20, 20, 80, 60, 50, 1);

  let litPixels = 0;
  for (let i = 0; i < fb.pixels.length; i++) {
    const c = fb.pixels[i];
    if (c === 0) continue;
    litPixels++;
    assert.ok(c >= 64 && c <= 127, `Expected Bank 1 (64..127), got ${c}`);
  }
  assert.ok(litPixels > 100, "Expected illuminated brick pixels inside lantern radius");
});
