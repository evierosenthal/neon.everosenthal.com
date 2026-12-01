import Foundation

// Shared helpers for the simulation extensions.
extension GameEngine {
    // `s` (the in-place state) is a stored property on GameEngine. It used
    // to be `_read { yield state! } / _modify { yield &state! }`; the fresh
    // Swift 6.3 build miscompiled member reads through that coroutine when
    // called from the test module (`e.s.player2` read nil while
    // `e.state!.player2` did not), so the storage is now plain.

    /// The equipped fire of the pilot flying `player` (game.js:1026, 1676).
    /// game.js sleighSaysHo: the Santa Sleigh's pilot says "HO!" when an
    /// asteroid hits it (one random: the text id). Other ships say nothing
    /// and take no random.
    func sleighSaysHo(_ p: Player) {
        let skin = p.id == .player1 ? config.skin : config.skin2
        guard skin?.shape == .sleigh else { return }
        addFloatingText(x: p.x + p.radius * SleighArt.hoX, y: p.y + p.radius * SleighArt.hoY,
                        text: "HO!", color: SleighArt.hoColor, scale: SleighArt.hoScale)
    }

    /// dropFromSleigh: piece `kind` of p's sleigh lets go. No randoms.
    func dropFromSleigh(_ p: Player, _ kind: Int) {
        let slot = SleighArt.slot(kind)
        let count = SleighArt.reindeerCount
        s.fallers.append(SleighFaller(
            x: p.x + slot.x * p.radius, y: p.y + slot.y * p.radius,
            vx: SleighArt.fallVx + SleighArt.fallVxStep * Double(kind % count), vy: SleighArt.fallVy,
            rotation: 0, spin: SleighArt.fallSpin * (kind >= count ? 0.5 : (kind % 2 != 0 ? 1 : -1)),
            kind: kind, radius: p.radius, pilot: p.id))
    }

    /// syncSleighTeams, once a frame: every Santa Sleigh's team follows its
    /// lives — the reindeer it has lost drop out of the sky (they come back
    /// when the hull is repaired or the ship thaws) — and when the hull is
    /// destroyed the sleigh falls too. Then everything dropped keeps falling.
    func syncSleighTeams() {
        let count = SleighArt.reindeerCount
        for second in [false, true] {
            guard var p = second ? s.player2 : s.player else { continue }
            let skin = p.id == .player1 ? config.skin : config.skin2
            guard skin?.shape == .sleigh else { continue }
            let left = SleighArt.teamLeft(health: s.health, frozen: p.frozen)
            if count - p.team < count - left {
                for k in (count - p.team)..<(count - left) { dropFromSleigh(p, k) }
            }
            p.team = left
            if s.shipsDestroyed && !s.shattered && !p.sleighFell {
                p.sleighFell = true
                dropFromSleigh(p, count)
            }
            if second { s.player2 = p } else { s.player = p }
        }
        var i = s.fallers.count - 1
        while i >= 0 {
            s.fallers[i].vy += SleighArt.fallGravity
            s.fallers[i].x += s.fallers[i].vx
            s.fallers[i].y += s.fallers[i].vy
            s.fallers[i].rotation += s.fallers[i].spin
            if s.fallers[i].y > worldSize.height + 150 { s.fallers.remove(at: i) }
            i -= 1
        }
    }

    func flame(for player: Player) -> Flame? {
        player.id == .player1 ? config.flame : config.flame2
    }

    /// Damage / heal amounts depend on whether a second pilot is aboard
    /// (game.js:942, 1024).
    var hasSecondPilot: Bool {
        config.isLocalMultiplayer || config.isCPUMultiplayer || config.online != nil
    }
}

/// JavaScript's Number-to-string conversion for the values that end up inside
/// colour strings (game.js:387-388): shortest round-trip digits, and an
/// integer-valued double prints without a fraction ("70", not "70.0").
func jsNumberString(_ v: Double) -> String {
    if v.isFinite, v == v.rounded(.towardZero), abs(v) < 1e21 {
        return String(Int64(v))
    }
    return "\(v)"
}
