import Foundation

// game.js:1063-1128 — the fatal-hit explosion and its aftermath.
extension GameEngine {

    /// game.js:1246-1276; the killer is an asteroid or, in the cookie quest,
    /// the Giant Cookie (`{x, y, color: COOKIE_COLOR}`, game.js:1670).
    func startDeathSequence(deadPlayer: Player, killerAsteroid: Asteroid) {
        startDeathSequence(deadPlayer: deadPlayer, killerX: killerAsteroid.x, killerY: killerAsteroid.y,
                           killerColor: killerAsteroid.color)
    }

    func startDeathSequence(deadPlayer: Player, killerX: Double, killerY: Double, killerColor: CSSColor) {
        if s.dying { return }
        s.dying = true
        s.deathTimer = 100 // ~1.7s at 60fps
        shake = 40
        delegate?.engineDidStartDeath(self)

        func explode(x: Double, y: Double, colors: [CSSColor], sparks: Int, ringSize: Int) {
            for color in colors {
                createShockwaveRing(x: x, y: y, color: color, count: ringSize)
            }
            for i in 0..<sparks {
                var debris = createParticle(x: x, y: y, color: colors[i % colors.count])
                debris.vx *= 1.2 + random() * 2.2 // fling debris harder than a normal hit
                debris.vy *= 1.2 + random() * 2.2
                debris.radius = 2.5 + random() * 4 // chunky, clearly-visible wreckage
                debris.life *= 2.5
                debris.maxLife = debris.life
                s.particles.append(debris)
            }
        }

        explode(x: killerX, y: killerY, colors: [killerColor, "#fbbf24"], sparks: 45, ringSize: 16)
        let ships: [Player?] = [s.player, s.player2]
        for maybe in ships {
            guard let ship = maybe else { continue }
            explode(x: ship.x, y: ship.y, colors: ["#22d3ee", "#ff5533", "#ffffff"], sparks: 70, ringSize: 20)
        }
        addFloatingText(x: deadPlayer.x, y: deadPlayer.y - 40, text: "HULL DESTROYED", color: "#ff0000", scale: 1.4)

        s.shipsDestroyed = true // stop drawing the ships — they're debris now
    }

    /// freezeShip: a snowflake asteroid hit an unshielded ship — one more part
    /// of it freezes (drawn by Renderer.drawShipIce). The last part freezes
    /// it solid and it shatters. Randoms, in order: the ring's 14 particles,
    /// 10 createParticle, then the "FROZEN n/5" text id — or, on the last
    /// part, startShatterSequence's.
    func freezeShip(_ id: PilotID) {
        let stages = GameConstants.freezeStages
        if id == .player2, s.player2 != nil {
            s.player2!.frozen = min(stages, s.player2!.frozen + 1)
        } else {
            s.player.frozen = min(stages, s.player.frozen + 1)
        }
        let p = (id == .player2 ? s.player2 : nil) ?? s.player
        createShockwaveRing(x: p.x, y: p.y, color: GameConstants.snowColor, count: 14)
        for _ in 0..<10 { s.particles.append(createParticle(x: p.x, y: p.y, color: GameConstants.snowWhite)) }
        if p.frozen >= stages {
            startShatterSequence(frozenPlayer: p)
            return
        }
        shake = 14
        addFloatingText(x: p.x, y: p.y, text: "FROZEN \(p.frozen)/\(stages)", color: GameConstants.snowColor, scale: 1.25)
        sleighSaysHo(p)
        delegate?.engine(self, didFreezeShipToStage: p.frozen)
    }

    /// startShatterSequence: frozen solid, the ship (both ships in a duo)
    /// becomes a block of ice chunks that crumbles away — the chunks let go
    /// from the tail up, hop, drop and tumble (updateDeathSequence) — and
    /// then it is game over, as for any destroyed hull. Fires
    /// engineDidShatter instead of engineDidStartDeath. Randoms, in order:
    /// per ship two rings (18 + 12 particles) and iceShardCount shards
    /// (createIceShard's 9 each); then the "FROZEN SOLID" text id.
    func startShatterSequence(frozenPlayer: Player) {
        if s.dying { return }
        s.dying = true
        s.shattered = true
        s.deathTimer = GameConstants.shatterFrames
        shake = 26
        delegate?.engineDidShatter(self)
        s.player.frozen = GameConstants.freezeStages
        s.player2?.frozen = GameConstants.freezeStages
        let ships: [Player?] = [s.player, s.player2]
        for maybe in ships {
            guard let ship = maybe else { continue }
            createShockwaveRing(x: ship.x, y: ship.y, color: GameConstants.snowColor, count: 18)
            createShockwaveRing(x: ship.x, y: ship.y, color: GameConstants.snowWhite, count: 12)
            for i in 0..<GameConstants.iceShardCount { s.shards.append(createIceShard(ship: ship, index: i)) }
        }
        addFloatingText(x: frozenPlayer.x, y: frozenPlayer.y - 46, text: "FROZEN SOLID", color: GameConstants.snowWhite, scale: 1.4)
        s.shipsDestroyed = true // the ships are ice chunks now
    }

    /// endSnowstorm: the Christmas level is over (won or timed out) — the
    /// snowflake asteroids still falling melt away, each bursting into 6
    /// particles (createParticle; last asteroid first, as game.js walks the
    /// array backwards), and the ships thaw, so nothing can freeze a ship
    /// during the banners or back in the nebula.
    func endSnowstorm() {
        var i = s.asteroids.count - 1
        while i >= 0 {
            let a = s.asteroids[i]
            if a.style == .snow {
                for _ in 0..<6 { s.particles.append(createParticle(x: a.x, y: a.y, color: a.color)) }
                s.asteroids.remove(at: i)
            }
            i -= 1
        }
        s.player.frozen = 0
        s.player2?.frozen = 0
    }

    /// game.js:1097-1128
    func updateDeathSequence() {
        // Aftermath only: debris flies, rings expand, asteroids keep drifting.
        for i in 0..<s.asteroids.count {
            s.asteroids[i].x += s.asteroids[i].vx
            s.asteroids[i].y += s.asteroids[i].vy
            s.asteroids[i].rotation += s.asteroids[i].spinSpeed
        }
        var pt = s.particles.count - 1
        while pt >= 0 {
            s.particles[pt].x += s.particles[pt].vx
            s.particles[pt].y += s.particles[pt].vy
            s.particles[pt].vx *= 0.985
            s.particles[pt].vy *= 0.985
            s.particles[pt].life -= 1
            if s.particles[pt].life <= 0 { s.particles.remove(at: pt) }
            pt -= 1
        }
        var ft = s.floatingTexts.count - 1
        while ft >= 0 {
            s.floatingTexts[ft].y -= 1.2
            s.floatingTexts[ft].life -= 1
            s.floatingTexts[ft].alpha = max(0, Double(s.floatingTexts[ft].life) / 60)
            if s.floatingTexts[ft].life <= 0 { s.floatingTexts.remove(at: ft) }
            ft -= 1
        }
        // A ship that froze solid: its ice chunks wait their turn, then fall
        var si = s.shards.count - 1
        while si >= 0 {
            defer { si -= 1 }
            if s.shards[si].delay > 0 {
                s.shards[si].delay -= 1
                continue
            }
            s.shards[si].vy += GameConstants.iceShardGravity
            s.shards[si].x += s.shards[si].vx
            s.shards[si].y += s.shards[si].vy
            s.shards[si].rotation += s.shards[si].spin
            s.shards[si].life -= 1
            if s.shards[si].life <= 0 || s.shards[si].y > worldSize.height + 40 { s.shards.remove(at: si) }
        }
        if shake > 0 { shake *= 0.9 }

        s.deathTimer -= 1
        if s.deathTimer <= 0 {
            s.isGameOver = true
            delegate?.engine(self, gameOverWithScore: s.score)
        }
    }
}
