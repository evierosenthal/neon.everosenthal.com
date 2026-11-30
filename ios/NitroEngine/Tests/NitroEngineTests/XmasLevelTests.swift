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
        XCTAssertEqual(quest?.goal, 20)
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
                                         goal: 20, collected: collected, cookies: [], boss: nil)
    }

    /// The 20th present wins the level; its one won banner leads straight to
    /// the 'complete' banner (there is no level 2) and the prize callback.
    func testTwentiethPresentWinsAndCompletes() {
        let (engine, delegate) = makeEngine({ $0.initialDifficulty = 0.3; $0.holiday = .xmas; $0.snowflakeSpawnFrame = 100_000 },
                                            rng: ConstantRNG(0.5))
        installXmas(engine, phase: .play, collected: 19)
        let p = engine.state!.player
        engine.state!.quest!.cookies = [QuestCookie(id: "gift", x: p.x, y: p.y, vx: 0, vy: 0, rotation: 0, spin: 0)]
        engine.tick()
        XCTAssertEqual(engine.state?.quest?.collected, 20)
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

    func testClockRunsOutAfter2700Frames() {
        let (engine, delegate) = makeEngine { $0.initialDifficulty = 0.3; $0.holiday = .xmas; $0.snowflakeSpawnFrame = 100_000 }
        installXmas(engine, phase: .play, collected: 7)
        XCTAssertEqual(GameConstants.xmasLevels.count, 1)
        XCTAssertEqual(GameConstants.xmasLevels[0].duration, 2700)
        engine.state!.quest!.timer = 2699
        engine.tick()
        XCTAssertEqual(engine.state?.quest?.phase, .failed)
        XCTAssertEqual(delegate.questEvents, ["failed:1:xmas"])
        for _ in 0..<120 { engine.tick() }
        XCTAssertNil(engine.state?.quest)
        XCTAssertEqual(delegate.questCompletes, 0)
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
