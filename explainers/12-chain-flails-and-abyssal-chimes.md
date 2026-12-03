# 12. 3-Hit Chain-Flail Arcs & Zero-Light Abyssal Chime Resurrection

**Math Toy:** `math-toys/12-chain-flail-abyssal-chimes/chain_flail_chimes.js`  
**Core Rule:** 256-brad integer trigonometry (`SIN_LUT_Q16`) + `BigInt` squared-distance hitboxes + deterministic realm state machine.

---

## 1. The Plain-Language Idea (Altitude A7)

A single-button attack with a static 2-pixel flash feels weightless, and an instant "Game Over" screen when your lantern runs dry breaks immersion. Module 12 replaces both with **choreographed physical motion** and a **playable underworld comeback loop**:

1. **256-Brad Integer Trigonometry (`SIN_LUT_Q16`):** Instead of using `Math.sin` and `Math.cos` with floating-point radians (which can drift slightly across CPUs), we divide a full circle into **256 binary angle steps ("brads")**. Computing `(angleBrad + 64) & 255` turns sine into cosine with a single integer addition and bitmask—zero floats required.
2. **3-Hit Chain-Lantern Combo (*Castlevania* Whip-Flail Style):** Tapping Strike within an 18-frame input window chains three distinct swept arcs (`Hit 1: Horizontal Snap` $\rightarrow$ `Hit 2: Rising Crescent Uppercut` $\rightarrow$ `Hit 3: Overhead Flail Slam`), lunging the player forward, extending mid-air hang time on Hit 2, and unleashing a wide `28 px` shockwave on the finisher.
3. **Squared-Distance Hitboxes (`BigInt`):** To check if the swinging lantern tip hits an enemy or sunken bell, we compare `dx² + dy² <= (r1 + r2)²` using 64-bit `BigInt` integers—avoiding slow square roots and 32-bit overflow.

---

## 2. The Abyssal Underworld ("Zero-Light / Zero-Sanity" Descent)

When both `oilQ16` and `sanityQ16` hit `0`, instead of halting the game with a menu modal, `AbyssalRealmAndChimes` shifts the world state from `"HARBOR"` to `"ABYSS"`:

* **Submerged Shadow Realm:** Three sunken belfry bells (`CHIME_WEST`, `CHIME_MID`, `CHIME_EAST`) appear across the stage while shadow tendrils close in.
* **Harmonic Triad Resurrection:** Striking all three bells with the Chain-Lantern Combo rings an ascending harmonic triad (`440 Hz` $\rightarrow$ `554 Hz` $\rightarrow$ `659 Hz`), shattering the curse, refilling `50% Oil` and `50% Sanity`, and returning the player seamlessly to `"HARBOR"`.

---

## 3. Genres & Simulations Unlocked

* **2.5D Action-Platformers & Metroidvanias:** Multi-hit whip/flail/sword combos, mid-air attack stalling, and dual-world (*Soul Reaver* / Upside-Down) death-recovery realms.
* **Rhythm-Action & Puzzle Games:** Harmonic bell/chime resonance puzzles and spatial trigger sequences.
* **Robotics & Kinematics:** Fixed-point rotary arm trajectories and overflow-safe collision envelopes.
