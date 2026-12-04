# PORTING_GUIDE.md — Porting `04-symplectic-ballistics` to Rust / WASM
**Target Module:** `math-toys/04-symplectic-ballistics`
**Target Stack:** Rust (`no_std`-compatible Ledger 1 kernel) + `wasm-bindgen` (Ledger 2
boundary)
**Invariants Preserved:** Zero-float `Q16.16` fixed-point math, `60 Hz` Störmer–Verlet kick-drift-
kick integration, `i64` (`BigInt`) squared-distance hitboxes, and bit-exact parity with the JS
reference kernel.
---
## 1. Architectural Mapping
When porting any `ndh-game-dev-kit` module to Rust, preserve the **Dual-Ledger boundary**
at the crate level:
* **Ledger 1 (`src/kernel.rs`):** Pure integer structs and deterministic step functions. Zero `f32`/
`f64`, zero heap allocations per tick, and zero Web/OS calls.
* **Ledger 2 (`src/lib.rs`):** Thin `wasm-bindgen` wrapper exposing read-only state slices
(`&[i32]`) to HTML5 Canvas, WebGL, WebAudio, or screen readers (`aria-live`).
---
## 2. Step-by-Step Code Translation
### Step A: `Q16.16` Fixed-Point Primitives (`src/q16.rs`)
In JavaScript, `ndh-game-dev-kit` uses `Number` (signed 32-bit range) with `BigInt`
intermediates to avoid overflow. In Rust, map this directly to `i32` with `i64` intermediates and
explicit saturation:
```rust
pub type Q16 = i32;
pub const ONE: Q16 = 1 << 16; // 65536
pub const HALF: Q16 = 1 << 15; // 32768
#[inline]
pub fn q16_mul(a: Q16, b: Q16) -> Q16 {
let prod = (a as i64) * (b as i64);
let shifted = prod >> 16;
shifted.clamp(i32::MIN as i64, i32::MAX as i64) as Q16
}
#[inline] pub fn dist_sq_i64(x1: Q16, y1: Q16, x2: Q16, y2: Q16) -> i64 {
let dx = (x2 as i64) - (x1 as i64);
let dy = (y2 as i64) - (y1 as i64);
(dx * dx) + (dy * dy)
}
```
### Step B: Symplectic Kick-Drift-Kick Step (`src/kernel.rs`)
Standard Euler integration adds energy over time, causing orbital bullets or arcs to drift outward.
Störmer–Verlet ("kick-drift-kick") preserves symplectic phase-space stability using integer half-
steps:
```rust
use crate::q16::{Q16, dist_sq_i64};
#[repr(C)]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Body {
pub x: Q16,
pub y: Q16,
pub vx: Q16,
pub vy: Q16,
pub radius: Q16,
pub active: u8,
}
impl Body {
/// Fixed 60 Hz Störmer–Verlet step (dt = 1 tick in Q16.16 velocity units)
pub fn step_verlet(&mut self, ax: Q16, ay: Q16) {
if self.active == 0 {
return;
}
// 1. Half-kick velocity: v(t + dt/2) = v(t) + a(t)/2
let half_vx = self.vx.saturating_add(ax >> 1);
let half_vy = self.vy.saturating_add(ay >> 1);
// 2. Full drift position: x(t + dt) = x(t) + v(t + dt/2)
self.x = self.x.saturating_add(half_vx);
self.y = self.y.saturating_add(half_vy);
// 3. Second half-kick (assuming constant/sampled field acceleration ax, ay)
self.vx = half_vx.saturating_add(ax >> 1);
self.vy = half_vy.saturating_add(ay >> 1); }
/// Zero-sqrt collision & graze check using i64 squared distances
pub fn check_hit_and_graze(&self, other: &Body, graze_margin: Q16) -> (bool, bool) {
if self.active == 0 || other.active == 0 {
return (false, false);
}
let d2 = dist_sq_i64(self.x, self.y, other.x, other.y);
let hit_r = (self.radius as i64) + (other.radius as i64);
let hit = d2 <= (hit_r * hit_r);
let graze_r = hit_r + (graze_margin as i64);
let graze = !hit && (d2 <= (graze_r * graze_r));
(hit, graze)
}
}
```
### Step C: Read-Only Ledger 2 Boundary (`src/lib.rs`)
Expose state to JavaScript/Canvas via a flat `i32` buffer so rendering never mutates simulation
state:
```rust
use wasm_bindgen::prelude::*;
mod q16;
mod kernel;
use kernel::Body;
#[wasm_bindgen]
pub struct BallisticsWorld {
bodies: Vec<Body>,
tick: u32,
}
#[wasm_bindgen]
impl BallisticsWorld {
#[wasm_bindgen(constructor)]
pub fn new(capacity: usize) -> Self {
Self {
bodies: Vec::with_capacity(capacity), tick: 0,
}
}
pub fn step(&mut self, gravity_y: i32) {
for b in &mut self.bodies {
b.step_verlet(0, gravity_y);
}
self.tick += 1;
}
/// Ledger 2 read-only snapshot pointer for WebGL / Canvas / Braille radar
pub fn snapshot_ptr(&self) -> *const Body {
self.bodies.as_ptr()
}
pub fn body_count(&self) -> usize {
self.bodies.len()
}
}
```
---
## 3. Cross-Language Parity Verification ("Receipts Over Claims")
Before shipping the Rust port, verify that it produces **bit-identical output** to the JavaScript
kernel in `math-toys/04-symplectic-ballistics`:
1. **Golden Vector Test (`cargo test`):** Initialize identical `(x, y, vx, vy)` Q16.16 values in both
the JS test suite and a Rust `#[test]` block, step for `3,600` ticks (60 seconds at 60 Hz), and
assert `rust_body == js_body` on every coordinate.
2. **SHA-256 Digest Match:** Serialize the `bodies` array as little-endian `i32` bytes in both JS
(`DataView`) and Rust (`to_le_bytes()`), compute SHA-256, and confirm the 64-character hex
receipts match identically.
3. **Compile-Time Float Ban:** Add `#![deny(clippy::float_arithmetic)]` to `src/kernel.rs` so the
Rust compiler rejects any accidental floating-point operations inside Ledger 1.
