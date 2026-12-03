// math-toys/09-causal-ca-popcount/causal_ca.js
// Zero-float 18-Bit Alternating Outer-Totalistic CA with Background Deviation Invariance,
// Uint16Array Neighbor Topology, Boundary Sentinels & 8-Tap Popcount FIR Filtering.

export const POPCOUNT_8 = Uint8Array.from({ length: 256 }, (_, i) => {
  let c = 0;
  let v = i;
  while (v) {
    v &= v - 1;
    c++;
  }
  return c;
});

export function reverseBits18(x) {
  let t = x & 0x3ffff;
  let rev = 0;
  for (let i = 0; i < 18; i++) {
    rev |= ((t >>> i) & 1) << (17 - i);
  }
  return rev;
}

export function deviationRule18(rule, bg, nextBg) {
  const t = bg ? reverseBits18(rule) : (rule & 0x3ffff);
  return nextBg ? (t ^ 0x3ffff) : t;
}

export class CausalCAField {
  constructor(w, h, ruleA = 0x036c0, ruleB = 0x05a30, { toroidal = true } = {}) {
    this.w = w | 0;
    this.h = h | 0;
    this.cells = this.w * this.h;
    this.toroidal = Boolean(toroidal);
    this.ruleA = ruleA & 0x3ffff;
    this.ruleB = ruleB & 0x3ffff;

    // +1 trailing zero-sentinel cell for non-toroidal boundary clamping
    this.field = new Uint8Array(this.cells + 1);
    this.next = new Uint8Array(this.cells + 1);
    this.history = new Uint8Array(this.cells);
    this.bg = 0;
    this.tick = 0;

    const IndexArray = (this.cells + 1) <= 65536 ? Uint16Array : Uint32Array;
    this.nbrs = Array.from({ length: 8 }, () => new IndexArray(this.cells));
    const dead = this.cells;

    for (let y = 0; y < this.h; y++) {
      const ym = y > 0 ? y - 1 : (this.toroidal ? this.h - 1 : -1);
      const yp = y + 1 < this.h ? y + 1 : (this.toroidal ? 0 : -1);

      for (let x = 0; x < this.w; x++) {
        const xm = x > 0 ? x - 1 : (this.toroidal ? this.w - 1 : -1);
        const xp = x + 1 < this.w ? x + 1 : (this.toroidal ? 0 : -1);
        const i = y * this.w + x;

        this.nbrs[0][i] = (ym >= 0 && xm >= 0) ? ym * this.w + xm : dead;
        this.nbrs[1][i] = (ym >= 0)            ? ym * this.w + x  : dead;
        this.nbrs[2][i] = (ym >= 0 && xp >= 0) ? ym * this.w + xp : dead;
        this.nbrs[3][i] = (xm >= 0)            ? y * this.w + xm  : dead;
        this.nbrs[4][i] = (xp >= 0)            ? y * this.w + xp  : dead;
        this.nbrs[5][i] = (yp >= 0 && xm >= 0) ? yp * this.w + xm : dead;
        this.nbrs[6][i] = (yp >= 0)            ? yp * this.w + x  : dead;
        this.nbrs[7][i] = (yp >= 0 && xp >= 0) ? yp * this.w + xp : dead;
      }
    }
  }

  seedDeterministic(rngUint32, thresholdShift = 30) {
    for (let i = 0; i < this.cells; i++) {
      const bit = ((rngUint32() >>> thresholdShift) === 0) ? 1 : 0;
      this.field[i] = bit;
      this.history[i] = bit;
    }
    this.field[this.cells] = 0;
  }

  quenchCircle(centerX, centerY, radiusPx) {
    const rSq = (radiusPx | 0) * (radiusPx | 0);
    for (let y = 0; y < this.h; y++) {
      const dy = y - (centerY | 0);
      const dySq = dy * dy;
      if (dySq > rSq) continue;
      const row = y * this.w;
      for (let x = 0; x < this.w; x++) {
        const dx = x - (centerX | 0);
        if (dx * dx + dySq <= rSq) {
          this.field[row + x] = 0;
          this.history[row + x] = 0;
        }
      }
    }
  }

  step() {
    this.tick++;
    const rule = (this.tick & 1) ? this.ruleA : this.ruleB;
    const nextBg = this.toroidal ? ((rule >>> (this.bg ? 17 : 0)) & 1) : 0;
    const dev = deviationRule18(rule, this.bg, nextBg);
    const [N0, N1, N2, N3, N4, N5, N6, N7] = this.nbrs;
    const f = this.field;
    const nxt = this.next;
    const hist = this.history;

    for (let i = 0; i < this.cells; i++) {
      const n =
        f[N0[i]] + f[N1[i]] + f[N2[i]] + f[N3[i]] +
        f[N4[i]] + f[N5[i]] + f[N6[i]] + f[N7[i]];
      const s = (dev >>> (n + 9 * f[i])) & 1;
      nxt[i] = s;
      hist[i] = ((hist[i] << 1) & 0xff) | s;
    }

    nxt[this.cells] = 0;
    this.bg = nextBg;
    [this.field, this.next] = [this.next, this.field];
  }

  computeBucketEntropyQ16(bucketCount = 16) {
    const outQ16 = new Int32Array(bucketCount);
    const seen = new Uint8Array(256);

    for (let b = 0; b < bucketCount; b++) {
      seen.fill(0);
      let unique = 0;
      const xStart = ((b * this.w) / bucketCount) | 0;
      const xEnd = (((b + 1) * this.w) / bucketCount) | 0;

      for (let y = 0; y < this.h; y++) {
        const row = y * this.w;
        for (let x = xStart; x < xEnd; x++) {
          const sig = this.history[row + x];
          if (sig !== 0 && seen[sig] === 0) {
            seen[sig] = 1;
            unique++;
          }
        }
      }
      // Maps 0..255 unique 8-bit micro-histories -> [1.0, 1.5] Q16.16
      outQ16[b] = 65536 + (((unique << 15) / 255) | 0);
    }
    return outQ16;
  }
}
