# 10. `CLUT8` Material Banks, Bayer Dithering & Normal-Map Relief

**Math Toy:** `math-toys/10-clut8-bayer-relief/clut8_bayer.js`  
**Formal Verification:** `lean4/CausalCaInvariants.lean` (`clut8_bank_containment`)  
**Core Rule:** 1 byte (`0..255`) per pixel; zero alpha-blending floats and strict palette-bank isolation.

---

## 1. The Plain-Language Idea (Altitude A7)

Instead of storing 4 separate RGBA bytes for every pixel and doing slow floating-point transparency math, a **`CLUT8` (Color Look-Up Table 8-bit)** framebuffer stores a single integer `0–255` at each pixel—like a numbered paint-by-numbers canvas. At the very end of the frame, a single fast table lookup translates all `130,560` pixels (`480 × 272`) into 32-bit colors in one pass.

To keep materials from bleeding into each other's colors, the 256 numbers are divided into **contiguous material banks** (either **4 banks of 64 shades** or **8 banks of 32 shades**):

* **4-Bank Gothic Layout (`64 × 4`):** Bank 0 (`0–63`) = Deep Atlantic Teal, Bank 1 (`64–127`) = Lantern Amber, Bank 2 (`128–191`) = Crimson, Bank 3 (`192–255`) = Silver Mist.
* **8-Bank Township Layout (`32 × 8`):** Dedicated 32-shade ramps for Slate, Teal, Timber, Cobblestone, Sea-Glass, Amber, Crimson, and Astral Amethyst.

Because our quantization math (`clut8_bank_containment`) clamps every shade strictly inside `[bankOffset, bankOffset + bankSize - 1]`, a foggy mist pixel can never accidentally overflow into a blood-red or neon-purple palette entry.

---

## 2. Three Visual Tricks With Pure Integers

* **$4 \times 4$ Ordered Bayer Dithering (`BAYER_4X4`):** With only 32 or 64 shades per bank, smooth gradients can look like flat bands. By adding a tiny repeating $4 \times 4$ checkerboard threshold (`(x & 3)` and `(y & 3)`) before clamping the shade index, two neighboring shades weave together into crisp retro shading at zero runtime cost.
* **Height-Map Normal Relief ($\nabla H \cdot \vec{L}$):** To make flat 2D brick walls look carved in 3D relief under a swinging lantern, we store a `Uint8` height map (`mortar = 24`, `brick face = 180..195`). Taking the integer slope between neighboring height pixels (`nx = H[left] - H[right]`, `ny = H[up] - H[down]`) and dotting it with the lantern direction `(dx, dy)` lights top/left brick edges facing the flame while casting dark shadows inside mortar grooves.
* **Volumetric Light-Cone Promotion:** Anything drawn inside the lantern's squared radius ($dx^2 + dy^2 \le R_{\text{oil}}^2$) simply switches its bank selector from cold mist/teal (`Bank 0` / `Bank 3`) to warm lantern amber (`Bank 1` / `Bank 5`), creating instant volumetric light shafts without multi-pass shaders.

---

## 3. Genres & Simulations Unlocked

* **2.5D Horror & Stealth Platformers:** Dynamic swinging lanterns, brick/stone relief facades, and sanity-coupled crimson wall-bleed (`injectSanityWallBleed`).
* **Retro Console & Handheld Runtimes:** Deterministic software rendering on low-power ARM64 devices, WASM canvases, and embedded displays.
* **Scientific False-Color Visualization:** Strict out-of-range clamping for thermal grids, elevation maps, and sensor telemetry.
