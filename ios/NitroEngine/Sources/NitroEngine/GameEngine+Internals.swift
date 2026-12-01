import Foundation

// Shared helpers for the simulation extensions.
extension GameEngine {
    // `s` (the in-place state) is a stored property on GameEngine. It used
    // to be `_read { yield state! } / _modify { yield &state! }`; the fresh
    // Swift 6.3 build miscompiled member reads through that coroutine when
    // called from the test module (`e.s.player2` read nil while
    // `e.state!.player2` did not), so the storage is now plain.

    /// The equipped fire of the pilot flying `player` (game.js:1026, 1676).
    /// dropFromSleigh: piece `kind` of p's sleigh lets go. No randoms.
    /// (from its place in the team, or from `at` when it was on its way back)
    func dropFromSleigh(_ p: Player, _ kind: Int, at: (x: Double, y: Double)? = nil) {
        let slot = SleighArt.slot(kind)
        let count = SleighArt.reindeerCount
        s.fallers.append(SleighFaller(
            x: at?.x ?? (p.x + slot.x * p.radius), y: at?.y ?? (p.y + slot.y * p.radius),
            vx: SleighArt.fallVx + SleighArt.fallVxStep * Double(kind % count), vy: SleighArt.fallVy,
            rotation: 0, spin: SleighArt.fallSpin * (kind >= count ? 0.5 : (kind % 2 != 0 ? 1 : -1)),
            kind: kind, radius: p.radius, pilot: p.id))
    }

    /// callReindeerBack: reindeer `kind` comes back to p's sleigh, starting
    /// below the screen.
    func callReindeerBack(_ p: Player, _ kind: Int) {
        let slot = SleighArt.slot(kind)
        s.returners.append(SleighReturner(
            x: p.x + slot.x * p.radius + SleighArt.returnStartX, y: worldSize.height + SleighArt.returnStartY,
            kind: kind, eating: -1, radius: p.radius, pilot: p.id))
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
                for k in (count - p.team)..<(count - left) {
                    // (one still on its way back falls from where it is)
                    if let r = s.returners.lastIndex(where: { $0.pilot == p.id && $0.kind == k }) {
                        dropFromSleigh(p, k, at: (s.returners[r].x, s.returners[r].y))
                        s.returners.remove(at: r)
                    } else {
                        dropFromSleigh(p, k)
                    }
                }
                // Santa says "HO!" as a reindeer goes: a word beside him (one random, its id)
                addFloatingText(x: p.x + p.radius * SleighArt.hoX, y: p.y + p.radius * SleighArt.hoY,
                                text: "HO!", color: SleighArt.hoColor, scale: SleighArt.hoScale)
                delegate?.engineSleighDidSayHo(self)
            }
            if left > p.team {
                // treats repaired the hull (or the ship thawed): they run back
                for k in stride(from: count - p.team - 1, through: count - left, by: -1) { callReindeerBack(p, k) }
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
        var j = s.returners.count - 1
        while j >= 0 {
            defer { j -= 1 }
            var back = s.returners[j]
            guard let ship = back.pilot == .player1 ? s.player : s.player2 else {
                s.returners.remove(at: j)
                continue
            }
            let place = SleighArt.slot(back.kind)
            let tx = ship.x + place.x * ship.radius, ty = ship.y + place.y * ship.radius
            if back.eating >= 0 {
                // at its place, eating: it rides along with the sleigh
                back.x = tx
                back.y = ty
                back.eating -= 1
                if back.eating <= 0 { s.returners.remove(at: j) } else { s.returners[j] = back } // back on the reins
                continue
            }
            let bx = tx - back.x, by = ty - back.y
            let gap = (bx * bx + by * by).squareRoot()
            if gap <= SleighArt.returnSpeed {
                back.x = tx
                back.y = ty
                back.eating = SleighArt.returnEat
            } else {
                back.x += bx / gap * SleighArt.returnSpeed
                back.y += by / gap * SleighArt.returnSpeed
            }
            s.returners[j] = back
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
