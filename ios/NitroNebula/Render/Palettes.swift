import Foundation
import NitroEngine

/// One asteroid color scheme (game.js:18-104). Every string is verbatim.
struct AsteroidPalette {
    let gradient: [CSSColor]
    let craterFill: CSSColor
    let craterRim: CSSColor
    let speckle: CSSColor
    let glow: CSSColor
    let base: CSSColor
    let outline: CSSColor
    let facet: CSSColor
    let facetSoft: CSSColor
    let hole: CSSColor
    let blobBase: CSSColor
    let blobOutline: CSSColor
    let lit: CSSColor
    let blobCrater: CSSColor
    let blobRim: CSSColor
}

/// `ASTEROID_PALETTES`. rocky = gray, faceted = blue, blobby = darkblue in
/// play; purple and pink exist in the table but are never spawned.
let ASTEROID_PALETTES: [AsteroidTint: AsteroidPalette] = [
    .purple: AsteroidPalette(
        gradient: ["#8b5cf6", "#5b21b6", "#2e1065"],
        craterFill: "rgba(15, 5, 36, 0.6)",
        craterRim: "rgba(196, 181, 253, 0.35)",
        speckle: "rgba(233, 213, 255, 0.2)",
        glow: "rgba(139, 92, 246, 0.45)",
        base: "#5b21b6",
        outline: "#2e1065",
        facet: "rgba(167, 139, 250, 0.35)",
        facetSoft: "rgba(167, 139, 250, 0.18)",
        hole: "#1e1b4b",
        blobBase: "#6d28d9",
        blobOutline: "#3b0f6e",
        lit: "rgba(167, 139, 250, 0.22)",
        blobCrater: "#1a0b38",
        blobRim: "rgba(196, 181, 253, 0.4)"
    ),
    .pink: AsteroidPalette(
        gradient: ["#f9a8d4", "#db2777", "#831843"],
        craterFill: "rgba(50, 5, 30, 0.6)",
        craterRim: "rgba(251, 207, 232, 0.4)",
        speckle: "rgba(252, 231, 243, 0.25)",
        glow: "rgba(236, 72, 153, 0.5)",
        base: "#db2777",
        outline: "#831843",
        facet: "rgba(249, 168, 212, 0.4)",
        facetSoft: "rgba(249, 168, 212, 0.2)",
        hole: "#500724",
        blobBase: "#ec4899",
        blobOutline: "#9d174d",
        lit: "rgba(251, 207, 232, 0.25)",
        blobCrater: "#500724",
        blobRim: "rgba(251, 207, 232, 0.45)"
    ),
    .gray: AsteroidPalette( // the rocky photo's natural stone gray
        gradient: ["#e2e8f0", "#94a3b8", "#475569"],
        craterFill: "rgba(15, 23, 42, 0.5)",
        craterRim: "rgba(255, 255, 255, 0.35)",
        speckle: "rgba(255, 255, 255, 0.25)",
        glow: "rgba(148, 163, 184, 0.4)",
        base: "#94a3b8",
        outline: "#475569",
        facet: "rgba(226, 232, 240, 0.4)",
        facetSoft: "rgba(226, 232, 240, 0.2)",
        hole: "#1e293b",
        blobBase: "#94a3b8",
        blobOutline: "#475569",
        lit: "rgba(241, 245, 249, 0.25)",
        blobCrater: "#1e293b",
        blobRim: "rgba(255, 255, 255, 0.35)"
    ),
    .blue: AsteroidPalette( // the low-poly art's royal blue
        gradient: ["#93c5fd", "#2563eb", "#1e3a8a"],
        craterFill: "rgba(11, 20, 60, 0.6)",
        craterRim: "rgba(191, 219, 254, 0.4)",
        speckle: "rgba(219, 234, 254, 0.25)",
        glow: "rgba(59, 130, 246, 0.45)",
        base: "#2563eb",
        outline: "#1e3a8a",
        facet: "rgba(147, 197, 253, 0.45)",
        facetSoft: "rgba(147, 197, 253, 0.22)",
        hole: "#172554",
        blobBase: "#2563eb",
        blobOutline: "#1e3a8a",
        lit: "rgba(147, 197, 253, 0.25)",
        blobCrater: "#172554",
        blobRim: "rgba(191, 219, 254, 0.4)"
    ),
    .darkblue: AsteroidPalette( // the round cartoon's deep blue
        gradient: ["#60a5fa", "#1e40af", "#172554"],
        craterFill: "rgba(5, 10, 40, 0.65)",
        craterRim: "rgba(147, 197, 253, 0.4)",
        speckle: "rgba(191, 219, 254, 0.22)",
        glow: "rgba(37, 99, 235, 0.4)",
        base: "#1e40af",
        outline: "#172554",
        facet: "rgba(96, 165, 250, 0.35)",
        facetSoft: "rgba(96, 165, 250, 0.18)",
        hole: "#0f172a",
        blobBase: "#1e40af",
        blobOutline: "#172554",
        lit: "rgba(96, 165, 250, 0.25)",
        blobCrater: "#0f172a",
        blobRim: "rgba(147, 197, 253, 0.4)"
    ),
    // the cookie quest's charred cookies: dark chocolate browns
    .burnt: AsteroidPalette(
        gradient: ["#6b4423", "#3b2314", "#1f1008"],
        craterFill: "rgba(18, 8, 3, 0.7)",
        craterRim: "rgba(212, 163, 115, 0.3)",
        speckle: "rgba(212, 163, 115, 0.2)",
        glow: "rgba(120, 72, 32, 0.45)",
        base: "#3b2314",
        outline: "#1f1008",
        facet: "rgba(160, 82, 45, 0.35)",
        facetSoft: "rgba(160, 82, 45, 0.18)",
        hole: "#120803",
        blobBase: "#4a2c17",
        blobOutline: "#1f1008",
        lit: "rgba(212, 163, 115, 0.18)",
        blobCrater: "#120803",
        blobRim: "rgba(212, 163, 115, 0.3)"
    ),
    // the Christmas level's snowflake asteroids: icy blues (drawSnowAsteroid
    // paints them itself)
    .snow: AsteroidPalette(
        gradient: ["#f0f9ff", "#bae6fd", "#38bdf8"],
        craterFill: "rgba(14, 116, 144, 0.5)",
        craterRim: "rgba(240, 249, 255, 0.5)",
        speckle: "rgba(240, 249, 255, 0.4)",
        glow: "rgba(125, 211, 252, 0.6)",
        base: "#bae6fd",
        outline: "#38bdf8",
        facet: "rgba(240, 249, 255, 0.5)",
        facetSoft: "rgba(240, 249, 255, 0.25)",
        hole: "#0e7490",
        blobBase: "#bae6fd",
        blobOutline: "#38bdf8",
        lit: "rgba(240, 249, 255, 0.4)",
        blobCrater: "#0e7490",
        blobRim: "rgba(240, 249, 255, 0.5)"
    )
]

extension AsteroidPalette {
    /// `ASTEROID_PALETTES[a.tint] || ASTEROID_PALETTES.purple`.
    static func palette(for tint: AsteroidTint) -> AsteroidPalette {
        ASTEROID_PALETTES[tint] ?? ASTEROID_PALETTES[.purple]!
    }
}
