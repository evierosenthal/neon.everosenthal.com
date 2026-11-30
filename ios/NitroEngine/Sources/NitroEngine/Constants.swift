import Foundation

// Port of the module-level constants in www/game.js (L12-15, L105).
public enum GameConstants {
    public static let playerRadius: Double = 15
    public static let asteroidMinRadius: Double = 10
    public static let asteroidMaxRadius: Double = 30
    /// Base spawn rate; scaled by difficulty squared.
    public static let spawnRate: Double = 0.03
    public static let starCount = 50

    /// Simulation tick rate. game.js runs one `update()` per
    /// requestAnimationFrame at 60 Hz; every duration in the engine is a
    /// frame count, so the tick rate is part of the game's definition.
    public static let ticksPerSecond: Double = 60
    public static let tickMs: Double = 1000.0 / 60.0

    // MARK: Secret cookie quest (game.js:124-146)

    /// QUEST_LEVELS: the three secret levels, indexed by `quest.level - 1`.
    public static let questLevels: [QuestLevelDef] = [
        QuestLevelDef(name: "COOKIE CRUMBS", duration: 1800, goal: 10, rain: 0.045, burnt: 0, asteroids: 0.65,
                      hint: "COLLECT 10 COOKIES · MIND THE ASTEROIDS"),
        QuestLevelDef(name: "CRUMB STORM", duration: 2100, goal: 15, rain: 0.04, burnt: 0.03, asteroids: 0.25,
                      hint: "COLLECT 15 COOKIES · DODGE THE BURNT ONES"),
        QuestLevelDef(name: "THE COOKIE JAR", duration: 4500, goal: 1, rain: 0, burnt: 0.02, asteroids: 0.2,
                      hint: "CRACK THE COOKIE JAR · DON'T TOUCH THE SUNS")
    ]
    /// XMAS_LEVELS: the Christmas level (one level: catch presents, dodge
    /// snowflake asteroids), indexed like questLevels. `rain` and `burnt`
    /// are the chances on a screen `xmasLevelWidth` wide (questWidthScale).
    /// It is a hard level: a blizzard of fast snowflakes, and a snowflake
    /// that hits the ship freezes one more part of it instead of denting the
    /// hull (freezeShip); frozen solid, the ship crumbles (startShatterSequence).
    public static let xmasLevels: [QuestLevelDef] = [
        QuestLevelDef(name: "BLIZZARD", duration: 2400, goal: 30, rain: 0.045, burnt: 0.1, asteroids: 0,
                      hint: "CATCH 30 PRESENTS · DON'T FREEZE SOLID")
    ]
    /// XMAS_SNOW_SPEED: snowflake asteroids fall this much faster than burnt cookies.
    public static let xmasSnowSpeed = 1.3
    /// XMAS_LEVEL_WIDTH: the screen width `rain` and `burnt` are tuned for.
    public static let xmasLevelWidth = 800.0
    /// FREEZE_STAGES: snowflake hits that freeze a ship solid (its "lives"
    /// in the level).
    public static let freezeStages = 5
    /// ICE_SHARD_COUNT: chunks a frozen ship crumbles into (3 columns x 6 rows).
    public static let iceShardCount = 18
    /// ICE_SHARD_LIFE: frames a chunk lasts once it has let go.
    public static let iceShardLife = 110
    /// ICE_SHARD_GRAVITY (px/frame^2)
    public static let iceShardGravity = 0.2
    /// SHATTER_FRAMES: the crumble plays for 2.5 s before game over.
    public static let shatterFrames = 150
    /// ICE_SHARD_RADII: corner distances of an ice chunk (x its size).
    public static let iceShardRadii: [Double] = [1, 0.7, 0.95, 0.6, 0.85]
    /// ICE_FROST_LINE / ICE_SIDE_BULGE / ICE_ICICLES / ICE_CRACKS: the fixed
    /// shape of the ice on a part-frozen ship (drawShipIce; nothing random).
    public static let iceFrostLine: [Double] = [0.10, -0.14, 0.06, -0.10, 0.12, -0.06, 0.08]
    public static let iceSideBulge: [Double] = [0, 0.10, -0.04, 0.08]
    public static let iceIcicles: [(Double, Double)] = [(0.6, 0.3), (0.35, 0), (0.1, 0.42), (-0.2, 0), (-0.5, 0.26), (-0.75, 0)]
    public static let iceCracks: [[(Double, Double)]] = [
        [(-0.5, 0.15), (-0.2, 0.42), (-0.35, 0.74)],
        [(0.45, 0.1), (0.15, 0.46), (0.3, 0.82)],
        [(-0.2, 0.42), (0.15, 0.46)]
    ]
    /// The level list of a quest kind (game.js questLevels()).
    public static func levels(for kind: QuestKind) -> [QuestLevelDef] {
        kind == .xmas ? xmasLevels : questLevels
    }
    /// SNOW_COLOR / SNOW_WHITE / SNOW_GLOW: the Christmas level's ice blues
    /// (snowflake asteroid debris + pickup rings, texts and crystals, glow).
    public static let snowColor: CSSColor = "#bae6fd"
    public static let snowWhite: CSSColor = "#f0f9ff"
    public static let snowGlow: CSSColor = "#38bdf8"
    /// QUEST_BOSS_HP
    /// QUEST_MIN_DIFFICULTY: the cookie is scheduled once a run reaches this
    /// (the start of the Hard tier).
    public static let questMinDifficulty = 1.0
    /// QUEST_HEAL_EVERY / QUEST_HEAL_AMOUNT: every 5th quest cookie heals 10.
    public static let questHealEvery = 5
    public static let questHealAmount = 10
    public static let questBossHP = 50
    /// QUEST_SUN_COUNT / QUEST_SUN_RADIUS / QUEST_SUN_ARM_FRAMES: level 3's
    /// lethal little suns and their harmless warm-up.
    /// QUEST_WEAPON_RESUPPLY: level 3 re-supplies a W orb this often while unarmed.
    public static let questWeaponResupply = 450
    public static let questSunCount = 3
    public static let questSunRadius = 14.0
    public static let questSunArmFrames = 90
    public static let sunColor: CSSColor = "#fbbf24"
    /// QUEST_HUNTER_SPEED / QUEST_HUNTER_ACCEL: the hunting sun's chase.
    /// CPU_SPEED_MULT: the CPU wingman's speed relative to the pilots' base speed.
    public static let cpuSpeedMult = 1.3
    public static let questHunterSpeed = 4.0
    public static let questHunterAccel = 0.14
    /// QUEST_BOSS_FIRE_INTERVAL: play frames between crumb rings.
    public static let questBossFireInterval = 150
    /// QUEST_BOSS_CONTACT_COOLDOWN: frames a ship is immune after bumping the boss.
    public static let questBossContactCooldown = 45
    /// COOKIE_COLOR: cookie dough tan (rings, boss debris, death explosion).
    public static let cookieColor: CSSColor = "#d4a373"
    /// COOKIE_GOLD: quest floating texts, hp bar and banners.
    public static let cookieGold: CSSColor = "#fbbf24"
    /// Burnt cookie / crumb body color (`asteroid.color` for debris).
    public static let burntCookieColor: CSSColor = "#3b2314"
    /// CRUMB_VERTICES: a crumb's outline (no randoms): ten near-round vertices.
    public static let crumbVertices: [Double] = [1, 0.96, 1.02, 0.95, 1, 0.97, 1.03, 0.96, 1, 0.98]
}
