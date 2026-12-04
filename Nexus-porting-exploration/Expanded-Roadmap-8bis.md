# ROADMAP.md — Multi-Engine Deployment Strategy (Rust Core → WASM → Unity)

**Objective:** Establish a single, bit-exact **Ledger 1** deterministic core in Rust (`#![no_std]`) that compiles cleanly to both **WebAssembly (WASM)** and **Native FFI (`cdylib`)**, allowing **Unity** (and other engines) to operate purely as read-only **Ledger 2** presentation shells.

**Core Principle:** Write the `Q16.16` math and formal invariants once in Rust; never duplicate simulation physics across C#, C++, or GDScript.

**Ecosystem Acceleration (`8b-is` Integration):** Leverage proven `#![no_std]`, zero-float (`FP_OPS=0`) Rust primitives from [`8b-is`](https://github.com) (`g8t-plugin`, `spherepop-kernel`, `wupz`, `aurora`, `phx`) to eliminate boilerplate in fixed-point math, replay attestation, and C-ABI dynamic linking.

---

## Architecture Overview

```text
+-------------------------------------------------------------------+

| ndh-game-dev-kit (JS + Lean 4) & g8t.is Verified Capsules         |
| Golden-Vector Test Receipts • Formal Invariants • Zero-Float LUTs |
+---------------------------------+---------------------------------+
                                  |
                                  v  (Bit-Exact Parity Verified)
+-------------------------------------------------------------------+

| Rust Ledger 1 Kernel (#![no_std] • #![forbid(unsafe_code)])        |
| Q16.16 Fixed-Point • Mulberry32 • Witness Receipts (spherepop)    |
+-----------------+-------------------------------+-----------------+

                  |                               |
                  v  (wasm32-unknown-unknown)     v  (cdylib: .dll / .so / .dylib)
+---------------------------------+ +-------------------------------+

| Web / Browser Shell             | | Unity Engine Shell            |
| HTML5 Canvas • WebAudio •       | | C# [DllImport] (ABI v1) •     |
| WAI-ARIA / Braille Ledger 2     | | 3D/2D Rendering & Audio       |
+---------------------------------+ +-------------------------------+
```

---

## Phase 1: Rust `Ledger 1` Foundation (`crates/ndh-core`)

**Goal:** Translate the core JavaScript math toys (`00–12`) into a `#![no_std]` Rust library with compile-time float bans and bit-exact SHA-256 / BLAKE3 test parity.

* **1.1 Workspace & Compiler Guardrails (`8b-is/phx` & `8b-is/aurora` Pattern)**
  * Initialize a `#![no_std]` Cargo workspace (`crates/ndh-core`).
  * Enforce `#![deny(clippy::float_arithmetic)]` and `#![forbid(unsafe_code)]` across all simulation crates, adopting `8b-is/aurora`'s `FP_OPS=0` static CI audit rule so floating-point instructions never enter Ledger 1.
* **1.2 Core Primitives via `8b-is/g8t-plugin` (`https://g8t.is`)**
  * Query `g8t_search_capsules` (zero-auth MCP) for exhaustively verified (`u8` 256/256, `u16` 65,536/65,536) pure-Rust routines—specifically integer `isqrt`, `popcount`, bit-reversal, and `Q16.16` `SIN_LUT_Q16` lookup tables—so `Q16` (`i32`) and `Q32` (`i64`) arithmetic starts from cycle-benchmarked, counterexample-free primitives.
* **1.3 Gameplay & Accessibility Kernels (`04` & `07`–`12`)**
  * Port `04-symplectic-ballistics` (Störmer–Verlet motion + `i64` squared-distance hitboxes) and `09–12` (`CausalCAField`, `CLUT8Framebuffer`, `OrbitalKryllSwarm`, `ChainFlailCombo`, `AbyssalRealmAndChimes`).
  * Port `07-sensory-regulation-envelope` and `08-nonvisual-spatial-bridge` deterministic state emitters.
* **1.4 Golden-Vector Receipt Verification (`8b-is/spherepop-kernel` Pattern)**
  * Adopt `spherepop-kernel`'s event-sourced witness model (`#Commit = #ValidWitness`) and `XORFold` / `Popcount` / `SHA-256` frame digests to verify 3,600-tick (`60 Hz`) simulation snapshots in `cargo test` against `ndh-game-dev-kit` (`npm test`).

---

## Phase 2: WebAssembly Vertical Slice (`crates/ndh-wasm`)

**Goal:** Validate a playable `P0` vertical slice (Law 1) in the browser with zero install friction and full accessibility compliance.

* **2.1 `wasm-bindgen` Read-Only Bridge**
  * Wrap `ndh-core` in a thin `ndh-wasm` crate exposing `step(input_mask: u16)` and read-only zero-copy slice pointers (`*const Body`, `*const u8` `CLUT8` pixel buffer).
* **2.2 Browser `Ledger 2` Renderer & Accessibility**
  * Render snapshots via HTML5 Canvas (`CLUT8` 256-entry palette lookup) and WebAudio (`<= 850 Hz` low-pass sensory limiter).
  * Wire `08-nonvisual-spatial-bridge` outputs directly to DOM `aria-live="polite"` status regions and Unicode Braille radar bars (`U+2800–U+28FF`).
* **2.3 Rollback & Replay Validation**
  * Implement deterministic state serialization (`save_snapshot` / `load_snapshot`) modeled on `spherepop-kernel`'s compact state frames and verify bit-identical replay playback from seed + input logs.

---

## Phase 3: Unity Engine Integration (`crates/ndh-ffi` + Unity)

**Goal:** Drop the compiled Rust core into Unity (`Assets/Plugins/`) so Unity handles 3D/2D rendering, shaders, and platform exports without touching simulation math.

* **3.1 Versioned C-ABI Dynamic Library (`8b-is/wupz` `ABI v1` Pattern)**
  * Build `ndh-ffi` following `8b-is/wupz`'s versioned C11 ABI (`ABI v1`) with 64-byte cache-aligned `#[repr(C)]` POD frame structs (`ndh_world_create`, `ndh_world_step`, `ndh_world_get_bodies`, `ndh_world_get_clut8_ptr`, `ndh_world_free`) compiled to `.dll` (Windows), `.dylib` (macOS), and `.so` (Linux/Android).
* **3.2 Unity C# `Ledger 2` Wrapper (`NDHKernelBridge.cs`)**
  * Create a thin `[DllImport("ndh_ffi")]` C# wrapper inside Unity that checks the `ABI v1` magic/version header on initialization.
  * Run `ndh_world_step` inside Unity's `FixedUpdate()` configured strictly to `Time.fixedDeltaTime = 1f / 60f` (`60 Hz`).
  * Convert `Q16.16` integer coordinates (`val / 65536f`) to Unity `Vector3` transforms strictly inside `LateUpdate()` for read-only rendering.
* **3.3 Cross-Platform Replay Parity Check**
  * Load an input recording generated in the Phase 2 WebAssembly build inside Unity and confirm identical gameplay outcomes and end-of-level cryptographic receipts.

---

## Phase 4: Expansion & Ecosystem Scaling

* **4.1 Additional Engine Adapters:** Reuse the exact same `ndh-ffi` `ABI v1` C-ABI binary for **Godot 4 (GDExtension)** and **Unreal Engine 5**.
* **4.2 Rollback Multiplayer (`GGRS`):** Connect `ndh-core` snapshot functions to `gschup/ggrs` for peer-to-peer rollback netcode across Web and Unity clients.
* **4.3 Formal Rust Verification (`8b-is/phx` Dual-Proof Mirroring):** Annotate critical `Q16.16` overflow and `CLUT8` bank containment functions with `Kani` or `Verus` proofs mirroring `lean4/CausalCaInvariants.lean` and `lean4/Q16Saturation.lean`.

---

## Milestone Checklist

- [ ] **M1:** `ndh-core` passes `cargo test` (`FP_OPS=0`) with bit-identical receipts against JS `00` and `04`–`12` modules using `g8t.is`-verified primitives.
- [ ] **M2:** `ndh-wasm` runs a playable `60 Hz` browser `P0` slice with zero-float lints and `aria-live` / Braille support.
- [ ] **M3:** `ndh-ffi` (`ABI v1`) runs inside Unity `FixedUpdate()` at `60 Hz` with `Vector3` float conversion isolated to `LateUpdate()`.
- [ ] **M4:** A single replay file executes identically across JS (`node`), Browser (`WASM`), and `Unity`.
