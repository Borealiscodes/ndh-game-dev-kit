-- lean4/CausalCaInvariants.lean
-- Zero-Mathlib Formal Verification for Modules 09–12 (ARM64 Termux Compatible)

namespace NDHCausalCA

/-- 8-bit Hamming weight (POPCOUNT_8) -/
def popcount8 (x : UInt8) : Nat :=
  (List.range 8).foldl (fun acc k => acc + ((x.toNat >>> k) &&& 1)) 0

/-- Exhaustively proven across all 256 UInt8 values -/
theorem popcount8_le_eight (x : UInt8) : popcount8 x ≤ 8 := by
  revert x
  decide

/-- Q16.16 atmospheric trajectory-entropy multiplier Ω_b ∈ [1.0, 1.5] -/
def dreadMultiplierQ16 (unique : Nat) : Nat :=
  65536 + ((unique <<< 15) / 255)

theorem dread_bounds (u : Nat) (h : u ≤ 255) :
    65536 ≤ dreadMultiplierQ16 u ∧ dreadMultiplierQ16 u ≤ 98304 := by
  unfold dreadMultiplierQ16
  omega

/-- CLUT8 bank-bounded quantization (supports 4-bank 64×4 and 8-bank 32×8) -/
def clut8Quantize (bankOffset bankSize intensity dither : Nat) : Nat :=
  let step := bankSize / 8
  let base := step * intensity - step
  let shade := Nat.min (bankSize - 1) (base + dither)
  bankOffset + shade

theorem clut8_bank_containment
    (bankOffset bankSize intensity dither : Nat)
    (hb : bankSize > 0) :
    bankOffset ≤ clut8Quantize bankOffset bankSize intensity dither ∧
    clut8Quantize bankOffset bankSize intensity dither < bankOffset + bankSize := by
  unfold clut8Quantize
  omega

/-- Finite lantern oil sanctuary radius R_oil ∈ [14, 165] px -/
def sanctuaryRadiusPx (oilQ16 : Nat) (wickHigh : Bool) : Nat :=
  if oilQ16 = 0 then 14
  else
    let base := if wickHigh then 38 else 26
    let span := if wickHigh then 127 else 44
    base + (((oilQ16 >>> 8) * span) >>> 8)

theorem sanctuary_radius_bounds (oilQ16 : Nat) (wickHigh : Bool) (hoil : oilQ16 ≤ 65536) :
    14 ≤ sanctuaryRadiusPx oilQ16 wickHigh ∧ sanctuaryRadiusPx oilQ16 wickHigh ≤ 165 := by
  unfold sanctuaryRadiusPx
  cases wickHigh <;> split <;> omega

end NDHCausalCA
