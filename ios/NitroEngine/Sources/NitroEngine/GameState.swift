import Foundation

/// `state.activeEffects` — remaining frames per effect (game.js:471-476).
public struct ActiveEffects: Hashable, Codable, Sendable {
    public var shield = 0
    public var speedBoost = 0
    public var weaponUpgrade = 0
    public var magnet = 0
    public init() {}
    public init(shield: Int, speedBoost: Int, weaponUpgrade: Int, magnet: Int) {
        self.shield = shield; self.speedBoost = speedBoost
        self.weaponUpgrade = weaponUpgrade; self.magnet = magnet
    }
}

/// `state` in game.js (L453-477).
public struct GameState: Hashable, Codable, Sendable {
    public var player: Player
    public var player2: Player?
    public var asteroids: [Asteroid] = []
    public var particles: [Particle] = []
    public var collectibles: [Collectible] = []
    public var projectiles: [Projectile] = []
    public var powerUps: [PowerUp] = []
    public var floatingTexts: [FloatingText] = []
    public var score = 0
    public var health = 100
    public var isGameOver = false
    public var dying = false
    public var deathTimer = 0
    public var shipsDestroyed = false
    public var hitCount = 0
    public var difficulty: Double
    public var activeEffects = ActiveEffects()
    // Secret cookie quest (game.js:631-635)
    /// `update()` calls so far this run (cookie quest timing).
    public var frame = 0
    /// Frame the drifting cookie appears on (-1: never; set in reset()).
    public var cookieSpawnFrame = -1
    /// The drifting cookie while it is on screen.
    public var cookie: DriftingCookie? = nil
    /// Frame the Christmas snowflake appears on (-1: never; set in reset()).
    public var snowflakeSpawnFrame = -1
    /// The drifting snowflake while it is on screen.
    public var snowflake: DriftingSnowflake? = nil
    /// The run ended with a ship frozen solid (startShatterSequence).
    public var shattered = false
    /// Its ice chunks, see createIceShard().
    public var shards: [IceShard] = []
    /// Santa Sleigh: reindeer (and sleigh) dropping out of the sky.
    public var fallers: [SleighFaller] = []
    /// ... and reindeer running back to it.
    public var returners: [SleighReturner] = []
    /// How many of a pilot's reindeer are on the reins right now: its lives,
    /// less the ones still running back (game.js sleighTeamOnReins).
    public func sleighTeamOnReins(_ p: Player) -> Int {
        max(0, SleighArt.teamLeft(health: health, frozen: p.frozen) - returners.filter { $0.pilot == p.id }.count)
    }
    /// The active quest, see startQuest() in Quest.swift.
    public var quest: QuestState? = nil

    public init(player: Player, player2: Player?, difficulty: Double) {
        self.player = player
        self.player2 = player2
        self.difficulty = difficulty
    }

    /// Placeholder used between rounds (never simulated or drawn).
    public static let idle = GameState(player: Player(id: .player1, x: 0, y: 0, color: "#00ffff"),
                                       player2: nil, difficulty: 1)
}
