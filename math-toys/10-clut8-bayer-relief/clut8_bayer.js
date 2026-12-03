// math-toys/10-clut8-bayer-relief/clut8_bayer.js
// Zero-float 256-Color Indexed Framebuffer (CLUT8), 4x4 Bayer Ordered Dithering,
// Discrete Height-Field Normal Relief, Light-Cone Promotion & Ledger 2 Sanity Bleed.

export const BAYER_4X4 = Uint8Array.from([
  0,  8,  2, 10,
  12, 4, 14,  6,
  3, 11,  1,  9,
  15, 7, 13,  5,
]);

export class CLUT8Framebuffer {
  constructor(width = 480, height = 272, bankCount = 4) {
    this.width = width | 0;
    this.height = height | 0;
    this.bankCount = bankCount === 8 ? 8 : 4;
    this.bankSize = (256 / this.bankCount) | 0;
    this.pixels = new Uint8Array(this.width * this.height);
    this.palette = new Uint32Array(256);

    if (this.bankCount === 8) {
      this._buildEightBankPalette();
    } else {
      this._buildFourBankGothicPalette();
    }
  }

  _packRGBA(r, g, b) {
    return (255 << 24) | ((b & 0xff) << 16) | ((g & 0xff) << 8) | (r & 0xff);
  }

  _buildFourBankGothicPalette() {
    for (let i = 0; i < 64; i++) {
      // Bank 0 (0..63): Deep Atlantic Teal / Night Sky
      this.palette[i] = this._packRGBA(8 + ((i * 22) / 63) | 0, 12 + ((i * 30) / 63) | 0, 22 + ((i * 48) / 63) | 0);
      // Bank 1 (64..127): Lantern Amber / Warm Masonry
      this.palette[64 + i] = this._packRGBA(45 + ((i * 210) / 63) | 0, 24 + ((i * 155) / 63) | 0, 12 + ((i * 65) / 63) | 0);
      // Bank 2 (128..191): Crimson / Scar / Blood Bleed
      this.palette[128 + i] = this._packRGBA(80 + ((i * 175) / 63) | 0, 10 + ((i * 45) / 63) | 0, 18 + ((i * 55) / 63) | 0);
      // Bank 3 (192..255): Silver Mist / Bone
      const v = (60 + ((i * 195) / 63)) | 0;
      this.palette[192 + i] = this._packRGBA(v, v, v);
    }
  }

  _buildEightBankPalette() {
    const anchors = [,     // Bank 0: Abyssal Slate,   // Bank 1: Stormy Atlantic Teal,     // Bank 2: Weathered Timber,  // Bank 3: Harbor Cobblestone,   // Bank 4: Sea-Glass / Xel'lotath,   // Bank 5: Lantern Amber,    // Bank 6: Crimson / Chattur'gha,  // Bank 7: Astral Amethyst / Mantorok
    ];
    for (let b = 0; b < 8; b++) {
      const [r0, g0, b0, r1, g1, b1] = anchors[b];
      const base = b << 5;
      for (let i = 0; i < 32; i++) {
        const r = r0 + (((r1 - r0) * i) / 31) | 0;
        const g = g0 + (((g1 - g0) * i) / 31) | 0;
        const bl = b0 + (((b1 - b0) * i) / 31) | 0;
        this.palette[base + i] = this._packRGBA(r, g, bl);
      }
    }
  }

  clear(colorIndex = 4) {
    this.pixels.fill(colorIndex & 0xff);
  }

  pset(x, y, colorIndex) {
    if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
      this.pixels[y * this.width + x] = colorIndex & 0xff;
    }
  }

  quantizeDithered(bankIndex, intensity0to8, x, y) {
    const b = bankIndex < 0 ? 0 : bankIndex >= this.bankCount ? this.bankCount - 1 : bankIndex;
    const bankOffset = b * this.bankSize;
    const clamped = intensity0to8 < 0 ? 0 : intensity0to8 > 8 ? 8 : intensity0to8;
    const baseShade = ((this.bankSize >> 3) * clamped) - (this.bankSize >> 3);
    const dither = (BAYER_4X4[((y & 3) << 2) | (x & 3)] * this.bankSize) >> 7;
    const shade = Math.max(0, Math.min(this.bankSize - 1, baseShade + dither));
    return bankOffset + shade;
  }

  injectSanityWallBleed(frame, bleedCount = 18, crimsonBank = 2) {
    const bankOffset = (crimsonBank % this.bankCount) * this.bankSize;
    const color = bankOffset + ((this.bankSize * 3) >> 2);
    for (let d = 0; d < bleedCount; d++) {
      const dx = (d * 29 + (frame >> 2)) % this.width;
      const dy = 44 + ((frame + d * 17) % Math.max(1, this.height - 92));
      this.pset(dx, dy, color);
    }
  }

  presentToRGBA32(targetUint32) {
    const px = this.pixels;
    const pal = this.palette;
    for (let i = 0; i < px.length; i++) {
      targetUint32[i] = pal[px[i]];
    }
  }
}

export class NormalLitHeightSurface {
  constructor(width, height) {
    this.width = width | 0;
    this.height = height | 0;
    this.heightMap = new Uint8Array(this.width * this.height);
  }

  generateBrickRelief(brickW = 16, brickH = 8) {
    for (let y = 0; y < this.height; y++) {
      const row = (y / brickH) | 0;
      const offset = (row & 1) * (brickW >> 1);
      const localY = y % brickH;
      for (let x = 0; x < this.width; x++) {
        const localX = (x + offset) % brickW;
        const isMortar = localX === 0 || localY === 0;
        const grain = ((x * 73856093) ^ (y * 19349663)) & 15;
        this.heightMap[y * this.width + x] = isMortar ? 24 : 180 + grain;
      }
    }
  }

  renderLit(fb, offsetX, offsetY, lightX, lightY, radius = 155, litBank = 1) {
    const rSqMax = radius * radius;
    const hm = this.heightMap;
    const w = this.width;
    const h = this.height;
    const fbPx = fb.pixels;
    const fbW = fb.width;
    const fbH = fb.height;
    const bankSize = fb.bankSize;
    const bankOffset = (litBank % fb.bankCount) * bankSize;
    const maxShade = bankSize - 1;

    for (let y = 1; y < h - 1; y++) {
      const screenY = offsetY + y;
      if (screenY < 0 || screenY >= fbH) continue;
      const dy = lightY - screenY;
      const dySq = dy * dy;
      if (dySq > rSqMax) continue;
      const rowOff = y * w;
      const fbRowOff = screenY * fbW;

      for (let x = 1; x < w - 1; x++) {
        const screenX = offsetX + x;
        if (screenX < 0 || screenX >= fbW) continue;
        const dx = lightX - screenX;
        const distSq = dx * dx + dySq;
        if (distSq >= rSqMax) continue;

        const idx = rowOff + x;
        const nx = hm[idx - 1] - hm[idx + 1];
        const ny = hm[idx - w] - hm[idx + w];
        const atten = (((rSqMax - distSq) * (maxShade - 11)) / rSqMax) | 0;
        const bump = (nx * dx + ny * dy) >> 10;
        const shade = atten + bump;
        fbPx[fbRowOff + screenX] = bankOffset + (shade < 0 ? 0 : shade > maxShade ? maxShade : shade);
      }
    }
  }
}
