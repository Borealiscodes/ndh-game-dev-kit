# 09. Causal Cellular Automata & 8-Tap Popcount Trails

**Math Toy:** `math-toys/09-causal-ca-popcount/causal_ca.js`  
**Formal Verification:** `lean4/CausalCaInvariants.lean` (`popcount8_le_eight`, `dread_bounds`)  
**Core Rule:** Zero floating-point numbers; pure integer bitwise transitions and shift-register memory.

---

## 1. The Plain-Language Idea (Altitude A7)

Imagine a grid of tiny square tiles where every tile only looks at its **8 immediate neighbors** to decide whether to switch **ON (`1`)** or **OFF (`0`)** on the next tick. Because information can never jump across the screen faster than **1 tile per frame**, ripples, mist tendrils, and magic sigils spread with realistic, causal physical timing—just like waves in water or smoke rising from a lantern.

To keep raw cellular automata from looking like harsh, flickering TV static, each tile also keeps a **tiny 8-bit memory diary** (`Uint8`) of its last 8 frames:

1. Every frame, the tile shifts its diary left by 1 bit and records its newest state (`0` or `1`) at the end.
2. Instead of drawing a binary `ON/OFF` pixel, the renderer counts how many `1`s are in that 8-frame diary (`POPCOUNT_8`, a number from `0` to `8`).
3. A cell that has been `ON` for 7 of the last 8 frames glows brightly, while a cell that flickered `ON` for just 1 frame fades into a soft, wispy trail.

---

## 2. Why It Never Strobes or Desyncs

* **Background Deviation Anti-Strobe (`deviationRule18`):** Some 18-bit cellular automata rules flip the entire empty background from `0` to `1` and back every frame—which would flash the whole screen violently. Our engine tracks the background state separately and flips the rule lookup table relative to the background (`bg` $\rightarrow$ `nextBg`), guaranteeing that empty space stays completely calm and dark.
* **Sentinel Wall Boundaries (`toroidal = false`):** For rising sparks or chimney smoke, we disable wrap-around edges and point out-of-bounds neighbor lookups to a single trailing zero-sentinel cell (`this.cells`), so embers dissipate cleanly at the top instead of teleporting back to the bottom.
* **Trajectory Entropy Multiplier ($\Omega_b \in [1.0_{Q16}, 1.5_{Q16}]$):** By counting how many distinct 8-bit history patterns appear inside each spatial strip of the map, the simulation measures local atmospheric chaos as an exact `Q16.16` integer multiplier (`65536` to `98304`) that can amplify faction tension or enemy alertness without a single float.

---

## 3. Genres & Simulations Unlocked

* **2.5D Atmospheric Horror & Platformers:** Drifting coastal fog wisps, rising lantern embers, and photophobic shadow swarms that part around light cones.
* **Bullet-Hell & Boss Arenas:** Self-evolving symmetrical magic sigils (`32×32`) with predictable, parryable gaps.
* **Scientific & Environmental Modeling:** Discrete reaction-diffusion, wildfire front propagation, and bounded entropy telemetry.
