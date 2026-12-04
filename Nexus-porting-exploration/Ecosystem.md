# ECOSYSTEM.md — Cross-Language & Engine Rosetta Stone
**Purpose:** Translate `ndh-game-dev-kit` zero-dependency JavaScript ESM math kernels,
formal invariants, and accessibility bridges into production libraries across **Rust/WASM**,
**C# / Unity**, **C++ / Unreal**, **Godot**, and **Formal Verification / DST ecosystems**.
> **Design Rule:** Keep simulations dependency-free. When porting blueprints into production
engines, use target libraries to maintain bit-exact determinism, overflow safety, and strict state
isolation.
---
## 1. Core Architecture & Governance Overview
| NDH Kit Concept | Rust / WASM | C# / Unity (.NET) | C++ / Unreal Engine | Formal / Systems
Equivalent |
| :--- | :--- | :--- | :--- | :--- |
| **Ledger 1 vs. Ledger 2 Split** | Headless `no_std` core + `wgpu` / `web-sys` view shell | Pure
C# simulation assembly + Unity `MonoBehaviour` view | Pure C++ simulation struct + `UObject`
presentation layer | Functional Core, Imperative Shell / Elm Architecture |
| **Q16.16 Fixed-Point & `BigInt`** | [`fixed`](https://github.com) | [`FixedMathSharp`](https://
github.com) | [`mas-bandwidth/fixed`](https://github.com) / [`DeterministicMath`](https://
github.com) | [`Q16Saturation.lean`](lean4/Q16Saturation.lean) / [`Verus`](https://github.com) |
| **Seeded PRNG (`Mulberry32`)** | [`rand_pcg`](https://github.com) / [`fastrand`](https://
github.com) | Custom `Mulberry32` / `Xoshiro256**` struct | [`DeterministicMath`](https://
github.com) seeded RNG | Deterministic Simulation Testing (DST) ([`awesome-dst`](https://
github.com)) |
| **SHA-256 State Receipts** | [`sha2`](https://github.com) |
`System.Security.Cryptography.SHA256` / `Chronicler` | `FSHA256` (UE5) / [`PicoSHA2`]
(https://github.com) | Merkle/Event-Sourced Ledger Receipts |
| **60 Hz Fixed Timestep & Rollback** | [`ggrs`](https://github.com) | [`Backroll`](https://
github.com) / Photon Quantum | [`ggpo`](https://github.com) | Discrete-Time State Machine |
| **Agent Guardrails** | [`agentic-gamedev-skills`](https://github.com) | [`EternitiesAi/ai-game-
dev-kit`](https://github.com) | Custom `.cursorrules` / `AGENTS.md` boundaries |
[`PersonaZero.lean`](lean4/PersonaZero.lean) / [`EnneractSantaV2.lean`](lean4/
EnneractSantaV2.lean) |
---
## 2. Math-Toy Translation Matrix Highlights
The full mapping of math-toy modules (`00` through `12`) to target systems—covering discrete
Laplacians, cellular sheaves, Lie commutators, symplectic ballistics, Verlet ribbons, and sensory regulation—can be explored directly in the reference repository documentation. Key equivalents
include:
* **00–03 Core & Spatial Grids:** Fixed-point math engines, `ndarray`/`sprs` sparse matrix
structures in Rust, and Math.NET/Burst native arrays in C#.
* **04–08 Physics & Accessibility:** Integer Verlet integrators, AccessKit/liblouis bridge
integrations, and WebAudio/Fundsp low-pass filters enforcing accessibility thresholds ([Game
Accessibility Guidelines](https://gameaccessibilityguidelines.com)).
* **09–12 Cellular Automata & Palettes:** Bitboard popcount engines, bank-clamped CLUT8
palettes, and precomputed sine lookup tables.
---
## 3. Porting Checklist
1. **Replace Engine Math Types:** Substitute floating-point types (`float`, `double`, `Vector3`,
`Mathf`, `FMath`) with fixed-point integers (`Q16.16`, `Q32.32`, or `Q48.16`).
2. **Isolate the Update Loop:** Run simulation logic inside a fixed `60 Hz` accumulator (`dt =
1/60s`) decoupled from variable frame render loops.
3. **Verify Cross-Platform Receipts:** Assert that seed and input sequences yield identical **64-
character SHA-256 state receipts** across target architectures.
4. **Keep Ledger 2 Read-Only:** Prevent rendering shaders, audio filters, or accessibility tools
from writing back into Ledger 1 simulation state.
5. **Run Formal Bounds Checks:** Validate modifications against formal verification proofs
(`lake build PersonaZero FlopGovernance Q16Saturation CausalCaInvariants
