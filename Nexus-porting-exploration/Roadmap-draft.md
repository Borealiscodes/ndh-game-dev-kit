# ROADMAP.md — Multi-Engine Deployment Strategy (Rust Core → WASM → Unity)
**Objective:** Establish a single, bit-exact **Ledger 1** deterministic core in Rust (`#![no_std]`)
that compiles cleanly to both **WebAssembly (WASM)** and **Native FFI (`cdylib`)**, allowing
**Unity** (and other engines) to operate purely as read-only **Ledger 2** presentation shells.
**Core Principle:** Write the `Q16.16` math and formal invariants once in Rust; never duplicate
simulation physics across C#, C++, or GDScript.
---
## Architecture Overview
```text
+-------------------------------------------------------------------+
| ndh-game-dev-kit (JS + Lean 4) |
| Golden-Vector Test Receipts & Formal Invariants |
+---------------------------------+---------------------------------+
|
v (Bit-Exact Parity Verified)
+-------------------------------------------------------------------+
| Rust Ledger 1 Kernel (#![no_std]) |
| Q16.16 Fixed-Point • Mulberry32 • SHA-256 • Zero-Float Lints |
+-----------------+-------------------------------+-----------------+
| |
v (wasm32-unknown-unknown) v (cdylib: .dll / .so / .dylib)
+---------------------------------+ +-------------------------------+
| Web / Browser Shell | | Unity Engine Shell |
| HTML5 Canvas • WebAudio • | | C# [DllImport] • 3D/2D |
| WAI-ARIA / Braille Ledger 2 | | Rendering • Audio Ledger 2 |
+---------------------------------+ +-------------------------------+
```
---
## Phase 1: Rust `Ledger 1` Foundation (`crates/ndh-core`)
**Goal:** Translate the core JavaScript math toys into a `#![no_std]` Rust library with compile-
time float bans and bit-exact SHA-256 test parity. * **1.1 Workspace & Compiler Guardrails**
* Initialize a `#![no_std]` Cargo workspace (`ndh-core`).
* Enforce `#![deny(clippy::float_arithmetic)]` and `#![forbid(unsafe_code)]` inside all simulation
modules to mirror `AGENTS.md` Ledger 1 rules.
* **1.2 Core Primitives (`00-core-q16`)**
* Implement `Q16` (`i32`) and `Q32` (`i64`) saturating math, `256-brad` sine/cosine lookup
tables (`SIN_LUT_Q16`), `Mulberry32` seeded PRNG, and synchronous SHA-256 state
hashing.
* **1.3 First Gameplay Kernels (`04` & `09`–`12`)**
* Port `04-symplectic-ballistics` (Störmer–Verlet motion + `i64` squared-distance hitboxes) as
the baseline physics testbed.
* Port `07-sensory-regulation-envelope` and `08-nonvisual-spatial-bridge` state emitters.
* **1.4 Golden-Vector Receipt Verification (`cargo test`)**
* Export 3,600-tick (`60 Hz`) simulation snapshots from `ndh-game-dev-kit` (`npm test`) and
assert identical 64-character SHA-256 hashes in `cargo test`.
---
## Phase 2: WebAssembly Vertical Slice (`crates/ndh-wasm`)
**Goal:** Validate a playable `P0` vertical slice (Law 1) in the browser with zero install friction
and full accessibility compliance.
* **2.1 `wasm-bindgen` Read-Only Bridge**
* Wrap `ndh-core` in a thin `ndh-wasm` crate exposing `step(input_mask)` and read-only slice
pointers (`*const Body`, `*const u8` CLUT8 framebuffers).
* **2.2 Browser `Ledger 2` Renderer & Accessibility**
* Render snapshots via HTML5 Canvas (`CLUT8` palette lookup) and WebAudio (`<= 850 Hz`
low-pass sensory limiter).
* Wire `08-nonvisual-spatial-bridge` outputs directly to DOM `aria-live="polite"` status regions
and Unicode Braille radar bars.
* **2.3 Rollback & Replay Validation**
* Implement state serialization (`save_snapshot` / `load_snapshot`) and verify deterministic
replay playback from seed + input logs.
---
## Phase 3: Unity Engine Integration (`crates/ndh-ffi` + Unity)
**Goal:** Drop the compiled Rust core into Unity (`Assets/Plugins/`) so Unity handles 3D/2D
rendering, shaders, and platform exports without touching simulation math.
* **3.1 C-ABI Dynamic Library (`cdylib`)** * Build `ndh-ffi` exposing `#[repr(C)]` structs and `extern "C"` functions (`ndh_world_create`,
`ndh_world_step`, `ndh_world_get_bodies`, `ndh_world_free`) compiled to `.dll` (Windows),
`.dylib` (macOS), and `.so` (Linux/Android).
* **3.2 Unity C# `Ledger 2` Wrapper (`NDHKernelBridge.cs`)**
* Create a thin `[DllImport("ndh_ffi")]` C# wrapper inside Unity.
* Run `ndh_world_step` inside Unity's `FixedUpdate()` configured strictly to
`Time.fixedDeltaTime = 1f / 60f` (`60 Hz`).
* Convert `Q16.16` integer coordinates (`val / 65536f`) to Unity `Vector3` transforms strictly
inside `LateUpdate()` for read-only rendering.
* **3.3 Cross-Platform Replay Parity Check**
* Load an input recording generated in the Phase 2 WebAssembly build inside Unity and
confirm identical gameplay outcomes and SHA-256 end-of-level receipts.
---
## Phase 4: Expansion & Ecosystem Scaling
* **4.1 Additional Engine Adapters:** Reuse the exact same `ndh-ffi` C-ABI binary for **Godot 4
(GDExtension)** and **Unreal Engine 5**.
* **4.2 Rollback Multiplayer (`GGRS`):** Connect `ndh-core` snapshot functions to `gschup/
ggrs` for peer-to-peer rollback netcode across Web and Unity clients.
* **4.3 Formal Rust Verification:** Annotate critical `Q16.16` overflow and `CLUT8` bank bounds
with `Verus` or `Kani` proofs mirroring `lean4/*.lean`.
---
## Milestone Checklist
- [ ] **M1:** `ndh-core` passes `cargo test` with bit-identical SHA-256 receipts against JS `00`
and `04` modules.
- [ ] **M2:** `ndh-wasm` runs a playable `60 Hz` browser `P0` slice with zero-float lints and `aria-
live` support.
- [ ] **M3:** `ndh-ffi` runs inside Unity `FixedUpdate()` at `60 Hz` with `Vector3` float conversion
isolated to rendering.
- [ ] **M4:** A single replay file executes identically across JS (`node`), Browser (`WASM`), and
`Unity`.
