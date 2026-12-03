# 11. Finite Light-Oil Economy & Orbital Photophobic Swarms

**Math Toy:** `math-toys/11-light-oil-orbital-swarms/orbital_swarms.js`  
**Formal Verification:** `lean4/CausalCaInvariants.lean` (`sanctuary_radius_bounds`)  
**Core Rule:** Coupled `Q16.16` decay counters + integer tangential-radial boid steering (zero square roots or floats).

---

## 1. The Plain-Language Idea (Altitude A7)

In classic survival horror (*Zork*, *Amnesia: The Dark Descent*, *Gears of War*), darkness is not just dark paint on the screen—it is a **physical territory** that pushes inward whenever your light runs low. Instead of giving the player an infinite flashlight, we pair two simple integer counters with a swarm of light-fearing creatures:

1. **Finite Lantern Oil (`oilQ16`):** Starts at `1.0` (`65536`) and drains every frame. Turning the wick to **HIGH** casts a wide safe sanctuary circle (`165 px`) but burns fuel nearly `4×` faster than **LOW** wick (`68 px`).
2. **Darkness Sanity Drain (`sanityQ16`):** Whenever your safe light circle shrinks below `52 px` (or burns dry at `14 px`), darkness exposure drains your sanity counter—triggering read-only Ledger 2 hallucinations like crimson wall-bleed and detuned cello drones without breaking Ledger 1 physics.

---

## 2. How Photophobic Swarms Circle Instead of Passing Through

To make shadow creatures ("Kryll") visibly **boil and orbit** around the edge of your lantern beam rather than moving in boring straight lines, each boid combines **three integer steering forces** every frame:

* **Inward Homing:** A gentle pull toward the player's `(x, y)` coordinates so the swarm always stalks your footsteps.
* **Tangential Swirl (`(-dy, +dx) × spinDir`):** Rotating the vector from the lantern to the boid by $90^\circ$ pushes half the swarm clockwise (`+1`) and half counter-clockwise (`-1`), creating predatory figure-eight orbits around the light dome.
* **Squared-Radius Repulsion ($dx^2 + dy^2 \le (R_{\text{oil}} + 6)^2$):** The instant a boid touches the outer edge of your lantern radius, a strong outward integer push deflects it back into the dark—so the swarm physically parts when you raise your wick or ignite a flare, and surges inward the moment your oil runs low.

---

## 3. Genres & Simulations Unlocked

* **Survival Horror & Stealth:** Torch/battery/oxygen timers paired with light-averse monsters or searchlight avoidance.
* **Action RPG & Bullet-Hell:** Energy shields that deflect projectiles tangentially around a protective aura.
* **Swarm Robotics & Crowd Modeling:** Potential-field obstacle avoidance and perimeter patrolling using pure integer arithmetic.
