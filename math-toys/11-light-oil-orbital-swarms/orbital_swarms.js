// math-toys/11-light-oil-orbital-swarms/orbital_swarms.js
// Zero-float Q16.16 Finite Light-Oil Economy, Sanity Decay & Orbital Photophobic Boids

const ONE = 1 << 16;

function mulQ16(a, b) {
  return Number((BigInt(a) * BigInt(b)) >> 16n) | 0;
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export class LanternResourceModel {
  constructor({
    highDrainQ16 = 22,
    lowDrainQ16 = 6,
    sanityDrainQ16 = 18,
    minSafeRadius = 52,
  } = {}) {
    this.oilQ16 = ONE;
    this.sanityQ16 = ONE;
    this.wickHigh = true;
    this.highDrainQ16 = highDrainQ16 | 0;
    this.lowDrainQ16 = lowDrainQ16 | 0;
    this.sanityDrainQ16 = sanityDrainQ16 | 0;
    this.minSafeRadius = minSafeRadius | 0;
  }

  toggleWick() {
    this.wickHigh = !this.wickHigh;
    return this.wickHigh;
  }

  refillOil(amountQ16 = ONE, sanityBoostQ16 = 16384) {
    this.oilQ16 = clamp((this.oilQ16 + amountQ16) | 0, 0, ONE);
    this.sanityQ16 = clamp((this.sanityQ16 + sanityBoostQ16) | 0, 0, ONE);
  }

  spendOil(costQ16) {
    if (this.oilQ16 < costQ16) return false;
    this.oilQ16 = (this.oilQ16 - costQ16) | 0;
    return true;
  }

  spendSanity(costQ16) {
    if (this.sanityQ16 < costQ16) return false;
    this.sanityQ16 = (this.sanityQ16 - costQ16) | 0;
    return true;
  }

  getSanctuaryRadiusPx(flareBonusPx = 0) {
    if (flareBonusPx > 0) return flareBonusPx | 0;
    if (this.oilQ16 <= 0) return 14;
    const base = this.wickHigh ? 38 : 26;
    const span = this.wickHigh ? 127 : 44;
    return (base + (((this.oilQ16 >> 8) * span) >> 8)) | 0;
  }

  step(flareBonusPx = 0) {
    const drain = this.wickHigh ? this.highDrainQ16 : this.lowDrainQ16;
    this.oilQ16 = Math.max(0, (this.oilQ16 - drain) | 0);
    const radiusPx = this.getSanctuaryRadiusPx(flareBonusPx);
    if (radiusPx < this.minSafeRadius) {
      const darkPenalty = this.oilQ16 === 0 ? (this.sanityDrainQ16 << 1) : this.sanityDrainQ16;
      this.sanityQ16 = Math.max(0, (this.sanityQ16 - darkPenalty) | 0);
    }
    return {
      oilQ16: this.oilQ16,
      sanityQ16: this.sanityQ16,
      radiusPx,
      abyssTriggered: this.oilQ16 === 0 && this.sanityQ16 === 0,
    };
  }
}

export class OrbitalKryllSwarm {
  constructor(count = 16, worldW = 480, worldH = 272) {
    this.count = count | 0;
    this.worldW = worldW | 0;
    this.worldH = worldH | 0;
    this.xQ16 = new Int32Array(this.count);
    this.yQ16 = new Int32Array(this.count);
    this.vxQ16 = new Int32Array(this.count);
    this.vyQ16 = new Int32Array(this.count);
    this.spinDir = new Int8Array(this.count);
  }

  seed(rngUint32) {
    for (let i = 0; i < this.count; i++) {
      this.xQ16[i] = ((this.worldW - 40 + (rngUint32() & 31)) << 16) | 0;
      this.yQ16[i] = ((40 + (rngUint32() % (this.worldH - 80))) << 16) | 0;
      this.vxQ16[i] = 0;
      this.vyQ16[i] = 0;
      this.spinDir[i] = (i & 1) === 0 ? 1 : -1;
    }
  }

  step(targetXQ16, targetYQ16, lanternXQ16, lanternYQ16, sanctuaryRadiusPx) {
    const maxSpeedQ16 = 163840; // 2.5 px/frame
    const rSafe = sanctuaryRadiusPx + 6;
    const rSafeSq = BigInt(rSafe) * BigInt(rSafe);
    let strikes = 0;

    for (let i = 0; i < this.count; i++) {
      const px = this.xQ16[i];
      const py = this.yQ16[i];

      // Vector from lantern to boid (in integer pixels for overflow-safe geometry)
      const lxPx = (px - lanternXQ16) >> 16;
      const lyPx = (py - lanternYQ16) >> 16;
      const distSq = BigInt(lxPx) * BigInt(lxPx) + BigInt(lyPx) * BigInt(lyPx);

      // Gentle inward homing toward Evelyn
      const txPx = (targetXQ16 - px) >> 16;
      const tyPx = (targetYQ16 - py) >> 16;
      let ax = clamp(txPx * 24, -1800, 1800);
      let ay = clamp(tyPx * 24, -1800, 1800);

      // Tangential orbital swirl (-ly, +lx) * spinDir so Kryll circle the light dome
      const s = this.spinDir[i];
      ax += clamp(-lyPx * s * 42, -3200, 3200);
      ay += clamp(lxPx * s * 42, -3200, 3200);

      // Photophobic radial repulsion when touching or inside sanctuary radius
      if (distSq <= rSafeSq) {
        ax += clamp(lxPx * 220, -14000, 14000);
        ay += clamp(lyPx * 220, -14000, 14000);
      }

      let vx = mulQ16((this.vxQ16[i] + ax) | 0, 62259); // 0.95 damping
      let vy = mulQ16((this.vyQ16[i] + ay) | 0, 62259);
      vx = clamp(vx, -maxSpeedQ16, maxSpeedQ16);
      vy = clamp(vy, -maxSpeedQ16, maxSpeedQ16);

      const nx = clamp((px + vx) | 0, 8 << 16, (this.worldW - 8) << 16);
      const ny = clamp((py + vy) | 0, 16 << 16, (this.worldH - 24) << 16);

      this.xQ16[i] = nx;
      this.yQ16[i] = ny;
      this.vxQ16[i] = vx;
      this.vyQ16[i] = vy;

      if (Math.abs((nx - targetXQ16) >> 16) < 8 && Math.abs((ny - targetYQ16) >> 16) < 10) {
        strikes++;
      }
    }

    return strikes;
  }
}
