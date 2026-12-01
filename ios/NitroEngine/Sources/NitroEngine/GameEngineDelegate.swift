import Foundation

/// The `callbacks` handed to `createGame` (game.js:123-130) plus the online
/// `send` (config.online.send, game.js:139). All calls happen on the tick
/// thread, once per tick at most for the frequent ones.
/// `onQuestEvent(kind, level)` kinds (game.js:168): the quest started, a
/// level was won (1...3), or the level's clock ran out.
public enum QuestEvent: String, Sendable {
    case start, levelWon, failed
}

public protocol GameEngineDelegate: AnyObject {
    func engine(_ engine: GameEngine, gameOverWithScore score: Int)
    func engine(_ engine: GameEngine, scoreDidChange score: Int)
    func engine(_ engine: GameEngine, healthDidChange health: Int)
    func engine(_ engine: GameEngine, difficultyDidChange difficulty: Double)
    /// Fatal crash started (death sequence begins).
    func engineDidStartDeath(_ engine: GameEngine)
    /// Asteroid hit that hurts but doesn't kill.
    func engineDidTakeHit(_ engine: GameEngine)
    /// Online: a message for the other side (host: snapshots; guest: input).
    func engine(_ engine: GameEngine, send message: NetMessage)
    /// A quest finished: fired once, when the last level's 'complete' banner
    /// starts (game.js onQuestComplete(kind)). The app pays the prize (fire
    /// coin powers apply) and unlocks the quest's skins: 1000 coins and the
    /// three cookie skins, or 500 coins and the Santa Sleigh for `.xmas`.
    func engine(_ engine: GameEngine, didCompleteQuest kind: QuestKind)
    /// Quest notices (game.js onQuestEvent(kind, level, quest)): `.start`
    /// level 1, `.levelWon` 1...3, `.failed` the level whose clock ran out.
    func engine(_ engine: GameEngine, questEvent: QuestEvent, level: Int, kind: QuestKind)
    /// Christmas level (game.js onFreeze(stage)): a snowflake froze one more
    /// part of a ship, `stage` 1 ..< GameConstants.freezeStages — the
    /// ice-crack sound. The hull is not damaged.
    func engine(_ engine: GameEngine, didFreezeShipToStage stage: Int)
    /// Christmas level (game.js onShatter): a ship froze solid and crumbles
    /// to pieces — the crumble sound. Fired instead of engineDidStartDeath;
    /// game over follows GameConstants.shatterFrames later.
    func engineDidShatter(_ engine: GameEngine)
    /// Santa Sleigh (game.js onSleighHo): the sleigh lost a reindeer and
    /// Santa said "HO!" (the word is drawn by the game, nothing is played).
    func engineSleighDidSayHo(_ engine: GameEngine)
}

public extension GameEngineDelegate {
    func engine(_ engine: GameEngine, send message: NetMessage) {}
    func engine(_ engine: GameEngine, didCompleteQuest kind: QuestKind) {}
    func engine(_ engine: GameEngine, questEvent: QuestEvent, level: Int, kind: QuestKind) {}
    func engine(_ engine: GameEngine, didFreezeShipToStage stage: Int) {}
    func engineDidShatter(_ engine: GameEngine) {}
    func engineSleighDidSayHo(_ engine: GameEngine) {}
}
