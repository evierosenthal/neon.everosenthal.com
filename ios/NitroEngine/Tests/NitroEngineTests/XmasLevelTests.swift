import XCTest
@testable import NitroEngine

/// The Christmas level (holiday `.xmas`): the random-call contract of
/// start(), the snowflake doorway, the snowflake asteroids' scoring rule and
/// the one-level phase machine. Frame-for-frame behaviour against game.js is
/// covered by OracleParityTests.testXmas*Parity.
final class XmasLevelTests: XCTestCase {

    private func start(_ configure: (inout GameConfig) -> Void) -> (calls: Int, spawn: Int) {
        let (engine, _) = makeEngine(configure, rng: ConstantRNG(0.5))
        return (engine.rngCalls, engine.state!.snowflakeSpawnFrame)
    }

    /// reset(): the holiday costs exactly one random (after the cookie's) on
    /// every local difficulty; the hook replaces it; online never schedules.
    func testHolidayDrawsOneSpawnFrameRandom() {
        for difficulty in [0.3, 1.3, 6.0] {
            let plain = start { $0.initialDifficulty = difficulty }
            let xmas = start { $0.initialDifficulty = difficulty; $0.holiday = .xmas }
            let hooked = start { $0.initialDifficulty = difficulty; $0.holiday = .xmas; $0.snowflakeSpawnFrame = 300 }
            let hookOnly = start { $0.initialDifficulty = difficulty; $0.snowflakeSpawnFrame = 300 }
            XCTAssertEqual(plain.spawn, -1, "no holiday: never scheduled (\(difficulty))")
            XCTAssertEqual(xmas.calls, plain.calls + 1, "one extra random (\(difficulty))")
            XCTAssertEqual(xmas.spawn, 600 + Int((0.5 * 1201).rounded(.down)), "10-30 s in (\(difficulty))")
            XCTAssertEqual(hooked.calls, plain.calls, "the hook draws nothing (\(difficulty))")
            XCTAssertEqual(hooked.spawn, 300)
            XCTAssertEqual(hookOnly.calls, plain.calls)
            XCTAssertEqual(hookOnly.spawn, -1, "the hook does nothing without the holiday")
        }
        let online = start { $0.initialDifficulty = 0.3; $0.online = .host; $0.holiday = .xmas }
        let onlinePlain = start { $0.initialDifficulty = 0.3; $0.online = .host }
        XCTAssertEqual(online.calls, onlinePlain.calls)
        XCTAssertEqual(online.spawn, -1, "online runs never get the snowflake")

        let (low, _) = makeEngine({ $0.holiday = .xmas }, rng: ConstantRNG(0))
        XCTAssertEqual(low.state?.snowflakeSpawnFrame, 600)
        let (high, _) = makeEngine({ $0.holiday = .xmas }, rng: ConstantRNG(0.9999))
        XCTAssertEqual(high.state?.snowflakeSpawnFrame, 1800)
    }

    func testSnowFactories() {
        let (engine, _) = makeEngine({ $0.initialDifficulty = 0.3 }, rng: ConstantRNG(0.5))
        let f0 = engine.rngCalls
        let flake = engine.createDriftingSnowflake(width: 800, height: 600)
        XCTAssertEqual(engine.rngCalls - f0, 3, "side, y, wobble")
        XCTAssertEqual(flake.id, "secret_snowflake")
        XCTAssertEqual(flake.radius, 14)
        XCTAssertEqual(flake.spin, 0.02)
        XCTAssertEqual(flake.x, 830, "0.5 is not < 0.5: from the right")
        XCTAssertEqual(flake.vx, -2.4)

        let a0 = engine.rngCalls
        let snow = engine.createSnowAsteroid(width: 800, height: 600)
        XCTAssertEqual(engine.rngCalls - a0, 17, "createBurntCookie's draws")
        XCTAssertEqual(snow.style, .snow)
        XCTAssertEqual(snow.tint, .snow)
        XCTAssertEqual(snow.color, "#bae6fd")
        XCTAssertEqual(snow.vertices.count, 10)
        XCTAssertEqual(snow.y, -40)

        // ... and falls xmasSnowSpeed faster than the burnt cookie it is built from
        let burnt = engine.createBurntCookie(width: 800, height: 600)
        XCTAssertEqual(GameConstants.xmasSnowSpeed, 1.3)
        XCTAssertEqual(snow.vx, burnt.vx * 1.3, accuracy: 1e-12)
        XCTAssertEqual(snow.vy, burnt.vy * 1.3, accuracy: 1e-12)
        XCTAssertGreaterThan(snow.vy, 0)

        let s0 = engine.rngCalls
        let shard = engine.createIceShard(ship: engine.state!.player, index: 17)
        XCTAssertEqual(engine.rngCalls - s0, 9, "size, x, y, vx, vy, rotation, spin, corners, delay")
        XCTAssertEqual(shard.sides, 4, "3 + floor(0.5 * 3)")
        XCTAssertEqual(shard.delay, 5, "the tail row lets go first: 0 * 5 + floor(0.5 * 10)")
        XCTAssertEqual(shard.life, GameConstants.iceShardLife)
        XCTAssertEqual(engine.createIceShard(ship: engine.state!.player, index: 0).delay, 30, "the nose row last")
    }

    /// A snowflake asteroid leaving the screen pays nothing (like a burnt cookie).
    func testSnowAsteroidLeavingTheScreenPaysNothing() {
        let (engine, delegate) = makeEngine { $0.initialDifficulty = 0.3 }
        engine.clearField()
        var snow = engine.createSnowAsteroid(width: 800, height: 600)
        snow.x = 400; snow.y = testWorld.height + 95; snow.vx = 0; snow.vy = 10
        engine.state!.asteroids.append(snow)
        engine.tick()
        XCTAssertFalse(engine.state!.asteroids.contains { $0.style == .snow })
        XCTAssertEqual(engine.state?.score, 0)
        XCTAssertTrue(delegate.scores.isEmpty)
    }

    /// The snowflake aimed at the still ship is caught: the field is wiped
    /// and the Christmas level's intro starts.
    func testCatchingTheSnowflakeStartsTheChristmasLevel() {
        let (engine, delegate) = makeEngine {
            $0.initialDifficulty = 0.3
            $0.controlModePreference = .keyboard
            $0.holiday = .xmas
            $0.snowflakeSpawnFrame = 5
            $0.snowflakeAimAtShip = true
        }
        XCTAssertEqual(engine.debugPositions?.snowflakeSpawnFrame, 5)
        var sawFlake = false
        for _ in 0..<600 {
            engine.tick()
            if engine.debugPositions?.snowflake != nil { sawFlake = true }
            if engine.state?.quest != nil { break }
        }
        XCTAssertTrue(sawFlake, "the snowflake showed up in the telemetry")
        let quest = try? XCTUnwrap(engine.state?.quest)
        XCTAssertEqual(quest?.kind, .xmas)
        XCTAssertEqual(quest?.level, 1)
        XCTAssertEqual(quest?.phase, .intro)
        XCTAssertEqual(quest?.goal, 30)
        XCTAssertEqual(engine.debugPositions?.quest?.kind, .xmas)
        XCTAssertNil(engine.state?.snowflake)
        XCTAssertTrue(engine.state!.asteroids.isEmpty, "field wiped on the catch")
        XCTAssertTrue(engine.state!.floatingTexts.contains { $0.text == "MERRY CHRISTMAS!" })
        XCTAssertEqual(delegate.questEvents, ["start:1:xmas"])

        // Play phase: only snowflake asteroids fall, and presents rain
        for _ in 0..<400 { engine.tick() }
        XCTAssertEqual(engine.state?.quest?.phase, .play)
        XCTAssertTrue(engine.state!.asteroids.allSatisfy { $0.style == .snow })
        XCTAssertNil(engine.state?.quest?.boss)
        XCTAssertTrue(engine.state!.quest!.suns.isEmpty)
    }

    private func installXmas(_ engine: GameEngine, phase: QuestPhase, phaseTimer: Int = 120, collected: Int) {
        engine.clearField()
        engine.state!.quest = QuestState(kind: .xmas, level: 1, phase: phase, phaseTimer: phaseTimer, timer: 50,
                                         goal: 30, collected: collected, cookies: [], boss: nil)
    }

    /// A snowflake asteroid parked on a ship (it does not move).
    private func addSnow(_ engine: GameEngine, on ship: Player) {
        var snow = engine.createSnowAsteroid(width: 800, height: 600)
        snow.x = ship.x; snow.y = ship.y; snow.vx = 0; snow.vy = 0
        engine.state!.asteroids.append(snow)
    }

    /// The 30th present wins the level; its one won banner leads straight to
    /// the 'complete' banner (there is no level 2) and the prize callback.
    /// Winning melts the ice and the snowflake asteroids still falling.
    func testThirtiethPresentWinsAndCompletes() {
        let (engine, delegate) = makeEngine({ $0.initialDifficulty = 0.3; $0.holiday = .xmas; $0.snowflakeSpawnFrame = 100_000 },
                                            rng: ConstantRNG(0.5))
        installXmas(engine, phase: .play, collected: 29)
        let p = engine.state!.player
        engine.state!.quest!.cookies = [QuestCookie(id: "gift", x: p.x, y: p.y, vx: 0, vy: 0, rotation: 0, spin: 0)]
        engine.state!.player.frozen = 2
        var far = engine.createSnowAsteroid(width: 800, height: 600)
        far.x = 80; far.y = 80; far.vx = 0; far.vy = 0
        engine.state!.asteroids.append(far)
        engine.tick()
        XCTAssertEqual(engine.state?.player.frozen, 0, "the ice melts")
        XCTAssertTrue(engine.state!.asteroids.isEmpty, "the snowflake asteroids melt away")
        XCTAssertEqual(engine.state?.quest?.collected, 30)
        XCTAssertEqual(engine.state?.quest?.phase, .won)
        XCTAssertEqual(engine.state?.score, 50)
        XCTAssertEqual(delegate.questEvents, ["levelWon:1:xmas"])
        XCTAssertTrue(delegate.questCompleteKinds.isEmpty)
        for _ in 0..<120 { engine.tick() }
        XCTAssertEqual(engine.state?.quest?.phase, .complete)
        XCTAssertEqual(engine.state?.quest?.phaseTimer, 180)
        XCTAssertEqual(delegate.questCompleteKinds, [.xmas])
        for _ in 0..<180 { engine.tick() }
        XCTAssertNil(engine.state?.quest)
        XCTAssertEqual(delegate.questCompleteKinds, [.xmas], "fired exactly once")
    }

    /// The clock runs out: "TIME'S UP", and the storm ends with it — the ice
    /// melts and each snowflake asteroid bursts into 6 particles, last first
    /// (other asteroids stay).
    func testClockRunsOutAfter2400Frames() {
        let (engine, delegate) = makeEngine({ $0.initialDifficulty = 0.3; $0.holiday = .xmas; $0.snowflakeSpawnFrame = 100_000 },
                                            rng: ConstantRNG(0.99))
        installXmas(engine, phase: .play, collected: 7)
        XCTAssertEqual(GameConstants.xmasLevels.count, 1)
        XCTAssertEqual(GameConstants.xmasLevels[0].name, "BLIZZARD")
        XCTAssertEqual(GameConstants.xmasLevels[0].duration, 2400)
        XCTAssertEqual(GameConstants.xmasLevels[0].goal, 30)
        engine.state!.quest!.timer = 2399
        engine.state!.player.frozen = 2
        for x in [100.0, 700.0] {
            var snow = engine.createSnowAsteroid(width: 800, height: 600)
            snow.x = x; snow.y = 100; snow.vx = 0; snow.vy = 0
            engine.state!.asteroids.append(snow)
        }
        _ = engine.addAsteroid(x: 400, y: 80)
        // endSnowstorm() itself: exact particles and order
        var melt = engine.state!
        engine.state!.particles = []
        let before = engine.rngCalls
        engine.endSnowstorm()
        XCTAssertEqual(engine.rngCalls - before, 2 * 6 * 5, "6 createParticle per snowflake asteroid")
        XCTAssertEqual(engine.state!.particles.count, 12)
        XCTAssertEqual(engine.state!.particles.first?.x, 700, "the last asteroid bursts first, like game.js")
        XCTAssertEqual(engine.state!.particles.last?.x, 100)
        // ... and through the clock
        melt.particles = []
        engine.state = melt
        engine.tick()
        XCTAssertEqual(engine.state?.player.frozen, 0, "the ice melts")
        XCTAssertEqual(engine.state!.asteroids.map(\.style), [.rocky], "only the snowflake asteroids melt")
        XCTAssertEqual(engine.state?.quest?.phase, .failed)
        XCTAssertEqual(delegate.questEvents, ["failed:1:xmas"])
        for _ in 0..<120 { engine.tick() }
        XCTAssertNil(engine.state?.quest)
        XCTAssertEqual(delegate.questCompletes, 0)
    }

    // MARK: Freezing

    /// A snowflake asteroid that hits the ship does not dent the hull: one
    /// more part of the ship freezes, engine(_:didFreezeShipToStage:) fires
    /// (the crack sound) and the snowflake is used up.
    func testSnowflakeHitFreezesOnePart() {
        let (engine, delegate) = makeEngine({ $0.initialDifficulty = 0.3 }, rng: ConstantRNG(0.5))
        engine.clearField()
        addSnow(engine, on: engine.state!.player)
        let before = engine.rngCalls
        engine.updateAsteroids()
        XCTAssertEqual(engine.state?.player.frozen, 1)
        XCTAssertEqual(delegate.freezes, [1])
        XCTAssertEqual(engine.state?.health, 100, "no hull damage")
        XCTAssertTrue(delegate.healths.isEmpty)
        XCTAssertEqual(delegate.hits, 0, "not a hull hit: no hit sound")
        XCTAssertEqual(engine.state?.hitCount, 0)
        XCTAssertTrue(engine.state!.asteroids.isEmpty, "the snowflake is used up")
        XCTAssertEqual(engine.state!.floatingTexts.last?.text, "FROZEN 1/5")
        XCTAssertEqual(engine.state!.particles.count, 14 + 10)
        XCTAssertEqual(engine.rngCalls - before, 14 * 2 + 10 * 5 + 1, "ring, particles, text id")
        XCTAssertFalse(engine.state!.dying)
        XCTAssertEqual(engine.debugPositions?.frozen1, 1)

        addSnow(engine, on: engine.state!.player)
        engine.updateAsteroids()
        XCTAssertEqual(engine.state?.player.frozen, 2)
        XCTAssertEqual(delegate.freezes, [1, 2])
        XCTAssertEqual(delegate.shatters, 0)
    }

    /// A shield soaks a snowflake up like any asteroid, and hot overthrusters
    /// ram it aside: neither freezes the ship. Flame powers do not matter.
    func testShieldAndOverthrustersStopTheFreeze() {
        let (shielded, d1) = makeEngine { $0.initialDifficulty = 0.3 }
        shielded.clearField()
        shielded.state!.activeEffects.shield = 500
        addSnow(shielded, on: shielded.state!.player)
        shielded.updateAsteroids()
        XCTAssertEqual(shielded.state?.player.frozen, 0)
        XCTAssertEqual(shielded.state?.activeEffects.shield, 400)
        XCTAssertTrue(shielded.state!.asteroids.isEmpty)
        XCTAssertTrue(d1.freezes.isEmpty)

        let (boosted, d2) = makeEngine { $0.initialDifficulty = 0.3 }
        boosted.clearField()
        boosted.state!.activeEffects.speedBoost = 500
        var snow = boosted.createSnowAsteroid(width: 800, height: 600)
        snow.x = boosted.state!.player.x + 10; snow.y = boosted.state!.player.y; snow.vx = 0; snow.vy = 0
        boosted.state!.asteroids.append(snow)
        boosted.updateAsteroids()
        XCTAssertEqual(boosted.state?.player.frozen, 0)
        XCTAssertEqual(boosted.state!.asteroids.count, 1, "rammed aside, not destroyed")
        XCTAssertTrue(d2.freezes.isEmpty)

        // Eggshell Ember doubles hull damage, but a freeze is a freeze
        let (fragile, d3) = makeEngine {
            $0.initialDifficulty = 0.3
            $0.flame = GearCatalog.flames.first { $0.power == .fragile }
        }
        fragile.clearField()
        addSnow(fragile, on: fragile.state!.player)
        fragile.updateAsteroids()
        XCTAssertEqual(fragile.state?.player.frozen, 1)
        XCTAssertEqual(fragile.state?.health, 100)
        XCTAssertEqual(d3.freezes, [1])
    }

    /// The last (fifth) hit freezes the ship solid: it shatters into 18 ice chunks
    /// (engineDidShatter, not engineDidStartDeath), which crumble for
    /// shatterFrames before game over.
    func testLastHitShattersTheShip() {
        let (engine, delegate) = makeEngine({ $0.initialDifficulty = 0.3 }, rng: ConstantRNG(0.5))
        engine.clearField()
        engine.state!.player.frozen = GameConstants.freezeStages - 1
        engine.state!.score = 340
        let ship = engine.state!.player
        addSnow(engine, on: ship)
        let before = engine.rngCalls
        engine.updateAsteroids()
        XCTAssertEqual(engine.rngCalls - before, (14 * 2 + 10 * 5) + (18 + 12) * 2 + 18 * 9 + 1,
                       "freeze ring + particles, two shatter rings, 18 chunks, text id")
        XCTAssertEqual(engine.state?.player.frozen, GameConstants.freezeStages)
        XCTAssertTrue(engine.state!.dying)
        XCTAssertTrue(engine.state!.shattered)
        XCTAssertTrue(engine.state!.shipsDestroyed, "the ships are ice chunks now")
        XCTAssertEqual(engine.state?.deathTimer, GameConstants.shatterFrames)
        XCTAssertEqual(delegate.shatters, 1)
        XCTAssertEqual(delegate.freezes, [], "the last part reports a shatter, not a freeze")
        XCTAssertEqual(delegate.deaths, 0, "no explosion sound")
        XCTAssertEqual(delegate.hits, 0)
        XCTAssertEqual(engine.state?.health, 100)
        XCTAssertEqual(engine.state!.floatingTexts.last?.text, "FROZEN SOLID")
        let shards = engine.state!.shards
        XCTAssertEqual(shards.count, GameConstants.iceShardCount)
        XCTAssertTrue(shards.allSatisfy { abs($0.x - ship.x) < 30 && abs($0.y - ship.y) < 45 }, "packed in the hull")
        XCTAssertEqual(shards.map(\.delay).max(), 30)
        XCTAssertEqual(engine.debugPositions?.shattered, true)
        XCTAssertEqual(engine.debugPositions?.shards.count, 18)

        // A second snowflake on the same frame cannot shatter it twice
        engine.freezeShip(.player1)
        XCTAssertEqual(engine.state?.player.frozen, GameConstants.freezeStages)
        XCTAssertEqual(engine.state!.shards.count, 18)
        XCTAssertEqual(delegate.shatters, 1)

        // The crumble: a chunk waits `delay` frames, then hops and drops
        let tail = shards[17], nose = shards[0]
        for _ in 0..<6 { engine.tick() }
        XCTAssertEqual(engine.state!.shards[17].delay, 0)
        XCTAssertEqual(engine.state!.shards[17].life, GameConstants.iceShardLife - 1, "the tail chunk let go on the 6th frame")
        XCTAssertNotEqual(engine.state!.shards[17].y, tail.y)
        XCTAssertEqual(engine.state!.shards[0].y, nose.y, "the nose chunk is still waiting")
        XCTAssertEqual(engine.state!.shards[0].delay, 24)
        XCTAssertNil(delegate.gameOverScore)
        for _ in 6..<(GameConstants.shatterFrames - 1) { engine.tick() }
        XCTAssertNil(delegate.gameOverScore, "still crumbling on frame 149")
        engine.tick()
        XCTAssertEqual(delegate.gameOverScore, 340, "game over 150 frames after the shatter")
        XCTAssertLessThan(engine.state!.shards.count, 18, "the first chunks have melted or fallen away")
    }

    /// Two pilots: each ship freezes on its own, but one frozen solid takes
    /// both with it — 18 chunks per ship.
    func testOneShipFrozenSolidShattersBoth() {
        let (engine, delegate) = makeEngine({ $0.initialDifficulty = 0.3; $0.isLocalMultiplayer = true }, rng: ConstantRNG(0.5))
        engine.clearField()
        let p2 = try! XCTUnwrap(engine.state!.player2)
        addSnow(engine, on: p2)
        engine.updateAsteroids()
        XCTAssertEqual(engine.state?.player.frozen, 0)
        XCTAssertEqual(engine.state?.player2?.frozen, 1, "only the ship that was hit")
        XCTAssertEqual(engine.debugPositions?.frozen2, 1)
        XCTAssertEqual(delegate.freezes, [1])

        engine.state!.player2!.frozen = GameConstants.freezeStages - 1
        addSnow(engine, on: p2)
        engine.updateAsteroids()
        XCTAssertEqual(delegate.shatters, 1)
        XCTAssertEqual(engine.state?.player.frozen, GameConstants.freezeStages)
        XCTAssertEqual(engine.state?.player2?.frozen, GameConstants.freezeStages)
        XCTAssertEqual(engine.state!.shards.count, 36)
        let p1 = engine.state!.player
        XCTAssertTrue(engine.state!.shards[..<18].allSatisfy { abs($0.x - p1.x) < 30 }, "pilot 1's chunks first")
        XCTAssertTrue(engine.state!.shards[18...].allSatisfy { abs($0.x - p2.x) < 30 })
    }

    /// The blizzard is tuned for an 800 px wide screen: presents and
    /// snowflakes both scale with the width (x0.5 ... x2). The cookie quest
    /// is not scaled.
    func testChancesScaleWithTheScreenWidth() {
        for (width, scale) in [(390.0, 0.5), (640.0, 0.8), (800.0, 1.0), (1200.0, 1.5), (1600.0, 2.0), (2400.0, 2.0)] {
            let (engine, _) = makeEngine({ $0.initialDifficulty = 0.3 }, world: WorldSize(width: width, height: 600))
            installXmas(engine, phase: .play, collected: 0)
            XCTAssertEqual(engine.questWidthScale, scale, accuracy: 1e-12, "\(width)")
            engine.state!.quest!.kind = .cookie
            XCTAssertEqual(engine.questWidthScale, 1, "the cookie quest is not scaled (\(width))")
        }
        // A roll of 0.07: at 800 px it misses the presents (0.045) and brings
        // a snowflake (0.1); at 1600 px both chances double and both hit; at
        // 400 px both halve and both miss.
        func spawns(_ width: Double) -> (presents: Int, snow: Int) {
            let (engine, _) = makeEngine({ $0.initialDifficulty = 0.3 }, rng: ConstantRNG(0.07),
                                         world: WorldSize(width: width, height: 600))
            installXmas(engine, phase: .play, collected: 0)
            engine.tick()
            return (engine.state!.quest!.cookies.count, engine.state!.asteroids.filter { $0.style == .snow }.count)
        }
        XCTAssertEqual(spawns(800).presents, 0)
        XCTAssertEqual(spawns(800).snow, 1)
        XCTAssertEqual(spawns(1600).presents, 1)
        XCTAssertEqual(spawns(1600).snow, 1)
        XCTAssertEqual(spawns(400).snow, 0, "half the chance on a narrow phone: 0.07 is not < 0.05")
    }

    /// A doorway that falls due while a quest is running waits 10 s, and a
    /// doorway on screen when the other one is caught comes back 10 s later.
    func testDoorwaysWaitForEachOther() {
        let (engine, _) = makeEngine {
            $0.initialDifficulty = 1.3
            $0.cookieSpawnFrame = 100_000
            $0.holiday = .xmas
            $0.snowflakeSpawnFrame = 100_000
        }
        installXmas(engine, phase: .intro, collected: 0)
        let frame = engine.state!.frame
        engine.state!.snowflakeSpawnFrame = frame + 1
        engine.state!.cookieSpawnFrame = frame + 2
        engine.tick()
        XCTAssertEqual(engine.state?.snowflakeSpawnFrame, frame + 601)
        engine.tick()
        XCTAssertEqual(engine.state?.cookieSpawnFrame, frame + 602)
        XCTAssertNil(engine.state?.snowflake)
        XCTAssertNil(engine.state?.cookie)

        // Cookie caught while the snowflake is on screen (and the reverse)
        engine.state!.quest = nil
        engine.state!.snowflake = DriftingSnowflake(x: 100, y: 100, vx: 2.4, wobble: 0)
        engine.startQuest(.cookie)
        XCTAssertNil(engine.state?.snowflake)
        XCTAssertEqual(engine.state?.snowflakeSpawnFrame, engine.state!.frame + 600)
        XCTAssertEqual(engine.state?.quest?.kind, .cookie)
        XCTAssertEqual(engine.state?.quest?.goal, GameConstants.questLevels[0].goal)

        engine.state!.quest = nil
        engine.state!.cookie = DriftingCookie(x: 100, y: 100, vx: 2.4, wobble: 0)
        engine.startQuest(.xmas)
        XCTAssertNil(engine.state?.cookie)
        XCTAssertEqual(engine.state?.cookieSpawnFrame, engine.state!.frame + 600)
        XCTAssertEqual(engine.state?.quest?.kind, .xmas)
    }

    /// The prize skin: secret, awarded by the Christmas level, sleigh-shaped,
    /// and the only skin whose JSON carries `quest` / `shape`.
    func testSantaSkin() throws {
        let santa = GearCatalog.skin(id: "santa")
        XCTAssertEqual(santa.name, "Santa Sleigh")
        XCTAssertEqual(santa.price, 0)
        XCTAssertTrue(santa.secret)
        XCTAssertEqual(santa.quest, .xmas)
        XCTAssertEqual(santa.shape, .sleigh)
        XCTAssertEqual(santa.accent, "#ef4444")
        XCTAssertEqual(GearCatalog.xmasSkinIDs, ["santa"])
        XCTAssertEqual(GearCatalog.prizeSkinIDs(for: .xmas), ["santa"])
        XCTAssertEqual(GearCatalog.skins.last?.id, "santa")

        let json = String(data: try JSONEncoder().encode(santa), encoding: .utf8)!
        XCTAssertTrue(json.contains("\"shape\":\"sleigh\""))
        XCTAssertTrue(json.contains("\"quest\":\"xmas\""))
        XCTAssertEqual(try JSONDecoder().decode(Skin.self, from: Data(json.utf8)), santa)
        for skin in GearCatalog.skins where skin.id != "santa" {
            let other = String(data: try JSONEncoder().encode(skin), encoding: .utf8)!
            XCTAssertFalse(other.contains("shape") || other.contains("quest"), skin.id)
        }
    }
}
