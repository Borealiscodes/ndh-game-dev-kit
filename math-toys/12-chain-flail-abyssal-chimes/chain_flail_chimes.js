// math-toys/12-chain-flail-abyssal-chimes/chain_flail_chimes.js
// Zero-float Q16.16 3-Hit Chain-Lantern Combo Kinematics & Zero-Light Abyssal Underworld
// with 3 Harmonic Belfry Chime Resurrection Mechanics.

const ONE = 1 << 16;

// 256-brad integer sine table (256 brads = 2*PI rad), zero runtime floats
export const SIN_LUT_Q16 = Int32Array.from({ length: 256 }, (_, a) =>
  Math.round(Math.sin((a * Math.PI * 2) / 256) * 65536)
);

export function sinQ16(brad256) {
  return SIN_LUT_Q16[brad256 & 255];
}

export function cosQ16(brad256) {
  return SIN_LUT_Q16[(brad256 + 64) & 255];
}

function mulQ16(a, b) {
  return Number((BigInt(a) * BigInt(b)) >> 16n) | 0;
}

const COMBO_SPECS = Object.freeze([
  null,
  // Hit 1: Horizontal Chain Lash (12 frames, forward snap)
  { frames: 12, reachPx: 36, radiusPx: 14, startBrad: 248, sweepBrad: 16, lungeQ16: 393216, oilCostQ16: 0 },
  // Hit 2: Rising Crescent Uppercut (14 frames, upward 96-brad arc)
  { frames: 14, reachPx: 40, radiusPx: 16, startBrad: 16,  sweepBrad: -80, lungeQ16: 262144, oilCostQ16: 0 },
  // Hit 3: Overhead Flail Slam & Ember Nova (18 frames, heavy downward slam + wide shockwave)
  { frames: 18, reachPx: 46, radiusPx: 28, startBrad: 192, sweepBrad: 72,  lungeQ16: 524288, oilCostQ16: 1024 },
]);

export class ChainFlailCombo {
  constructor() {
    this.stage = 0;         // 0 = idle, 1..3 = active combo stage
    this.timer = 0;         // remaining active frames in current stage
    this.windowTimer = 0;   // remaining frames to chain into next stage
    this.facingDir = 1;     // -1 = left, +1 = right
  }

  trigger(facingDir = 1) {
    this.facingDir = facingDir < 0 ? -1 : 1;

    // Allow chaining into next hit during the final 6 frames of current swing or during chain window
    if (this.stage > 0 && this.stage < 3 && this.timer <= 6) {
      this.stage++;
    } else if (this.stage === 0 && this.windowTimer > 0 && this._lastStage < 3) {
      this.stage = this._lastStage + 1;
    } else if (this.timer === 0) {
      this.stage = 1;
    } else {
      return null;
    }

    const spec = COMBO_SPECS[this.stage];
    this.timer = spec.frames;
    this.windowTimer = 0;
    this._lastStage = this.stage;
    return {
      stage: this.stage,
      lungeXQ16: (this.facingDir * spec.lungeQ16) | 0,
      oilCostQ16: spec.oilCostQ16,
      liftVyQ16: this.stage === 2 ? -144179 : 0, // -2.2 px/frame upward hang on Hit 2
    };
  }

  step(originXQ16, originYQ16) {
    if (this.timer > 0) {
      this.timer--;
      const spec = COMBO_SPECS[this.stage];
      const elapsed = spec.frames - this.timer;
      const fracBrad = ((elapsed * spec.sweepBrad) / spec.frames) | 0;
      const angleBrad = (spec.startBrad + fracBrad) & 255;

      const dxQ16 = mulQ16(cosQ16(angleBrad), spec.reachPx << 16) * this.facingDir;
      const dyQ16 = mulQ16(sinQ16(angleBrad), spec.reachPx << 16);

      const tipXQ16 = (originXQ16 + dxQ16) | 0;
      const tipYQ16 = (originYQ16 + dyQ16) | 0;
      const activeStage = this.stage;

      if (this.timer === 0) {
        this.stage = 0;
        this.windowTimer = 18; // 18-frame input window to continue combo
      }

      return {
        active: true,
        stage: activeStage,
        tipXQ16,
        tipYQ16,
        radiusPx: spec.radiusPx,
      };
    }

    if (this.windowTimer > 0) {
      this.windowTimer--;
      if (this.windowTimer === 0) this._lastStage = 0;
    }

    return {
      active: false,
      stage: 0,
      tipXQ16: originXQ16,
      tipYQ16: originYQ16,
      radiusPx: 0,
    };
  }

  hitsTarget(tipXQ16, tipYQ16, radiusPx, targetXQ16, targetYQ16, targetRadiusPx = 10) {
    const dx = BigInt((tipXQ16 - targetXQ16) >> 16);
    const dy = BigInt((tipYQ16 - targetYQ16) >> 16);
    const rSum = BigInt((radiusPx + targetRadiusPx) | 0);
    return dx * dx + dy * dy <= rSum * rSum;
  }
}

export class AbyssalRealmAndChimes {
  constructor() {
    this.realm = "HARBOR"; // "HARBOR" | "ABYSS"
    this.chimes = [
      { id: "CHIME_WEST",  xPx: 92,  yPx: 170, freqHz: 440, rung: false },
      { id: "CHIME_MID",   xPx: 245, yPx: 132, freqHz: 554, rung: false },
      { id: "CHIME_EAST",  xPx: 396, yPx: 98,  freqHz: 659, rung: false },
    ];
    this.resonanceCount = 0;
  }

  enterAbyss() {
    if (this.realm === "ABYSS") return false;
    this.realm = "ABYSS";
    this.resonanceCount = 0;
    for (const c of this.chimes) c.rung = false;
    return true;
  }

  strikeAt(tipXQ16, tipYQ16, radiusPx = 18) {
    if (this.realm !== "ABYSS") return { hitChime: null, resurrected: false };

    const tx = tipXQ16 >> 16;
    const ty = tipYQ16 >> 16;
    const rMax = (radiusPx + 14) | 0;
    const rMaxSq = rMax * rMax;

    for (const c of this.chimes) {
      if (c.rung) continue;
      const dx = tx - c.xPx;
      const dy = ty - c.yPx;
      if (dx * dx + dy * dy <= rMaxSq) {
        c.rung = true;
        this.resonanceCount++;
        const resurrected = this.resonanceCount >= this.chimes.length;
        if (resurrected) {
          this.realm = "HARBOR";
        }
        return { hitChime: c, resurrected };
      }
    }

    return { hitChime: null, resurrected: false };
  }
}
