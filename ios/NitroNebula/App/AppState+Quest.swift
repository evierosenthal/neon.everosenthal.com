import Foundation
import NitroEngine

// The app side of the secret levels — the cookie quest and the Christmas
// level (ui.js: activeHoliday, handleQuestEvent, handleQuestComplete,
// showGameToast). The engine runs the level itself; here we decide whether
// the holiday doorway can appear, show the notices, pay the reward and
// unlock the secret skins.

extension AppState {
    /// The three skins the quest awards (ui.js `SECRET_SKIN_IDS`).
    static var secretSkinIDs: [String] { GearCatalog.secretSkinIDs }

    /// Whether the quest has been finished on this device.
    var cookieQuestDone: Bool { store.cookieQuestDone }

    /// Whether the Christmas level has been finished on this device.
    var xmasQuestDone: Bool { store.xmasQuestDone }

    // MARK: Holidays

    /// activeHoliday (ui.js): which holiday level a run started right now can
    /// find. Christmas: the snowflake drifts by during Christmas week
    /// (Dec 18–26, the player's own clock) — and on any day for lead
    /// developers, so it can be tested all year.
    func activeHoliday(now: Date = Date(), calendar: Calendar = .current) -> Holiday? {
        let parts = calendar.dateComponents([.month, .day], from: now)
        if parts.month == 12, let day = parts.day, (18...26).contains(day) { return .xmas }
        return isLeadDeveloper ? .xmas : nil
    }

    /// isMediumRun (ui.js): the holiday level lives in Medium mode — only a
    /// run started on Medium (0.62; Easy is 0.3, Hard 1.3) can find its doorway.
    static func isMediumRun(_ difficulty: Double) -> Bool {
        difficulty >= 0.5 && difficulty < 1.0
    }

    // MARK: Engine callbacks (see AppState+Engine.swift for the others)

    /// onQuestEvent (ui.js handleQuestEvent): start / failed get a toast;
    /// a cleared level is celebrated by the canvas banner. The Christmas
    /// level borrows the cookie quest's music.
    func engine(_ engine: GameEngine, questEvent: QuestEvent, level: Int, kind: QuestKind) {
        let xmas = kind == .xmas
        switch questEvent {
        case .start:
            audio.setQuestMusic(true)
            sync()
            showGameToast(xmas ? "SNOWFLAKE CAUGHT · THE CHRISTMAS LEVEL BEGINS"
                               : "SECRET LEVEL FOUND · THE COOKIE QUEST BEGINS", seconds: 4)
        case .failed:
            audio.setQuestMusic(false)
            sync()
            showGameToast(xmas ? "CHRISTMAS LEVEL OVER · BACK TO THE NEBULA"
                               : "COOKIE QUEST OVER · BACK TO THE NEBULA", seconds: 4)
        case .levelWon:
            break
        }
    }

    /// onQuestComplete: deferred to `flushTick()` like the other wallet-touching
    /// callbacks so the observable state changes once per frame.
    func engine(_ engine: GameEngine, didCompleteQuest kind: QuestKind) {
        pendingQuestComplete = kind
    }

    // MARK: Reward

    /// handleQuestComplete (ui.js): pay out (fire coin powers apply like
    /// mission pay), unlock the quest's secret skins, remember it, celebrate.
    /// The cookie quest gives 1000 coins and three skins, the Christmas level
    /// 500 coins and the Santa Sleigh.
    func handleQuestComplete(_ kind: QuestKind = .cookie) {
        let xmas = kind == .xmas
        audio.setQuestMusic(false) // the mission loop returns under the fanfare
        sync()
        let earned = Economy.applyCoinPowers(xmas ? Economy.xmasQuestCoins : Economy.cookieQuestCoins,
                                             flamePower: loadout1.resolved.flame.power)
        coins += earned
        var unlocked = 0
        for id in GearCatalog.prizeSkinIDs(for: kind) where !ownedSkins.contains(id) {
            ownedSkins.append(id)
            unlocked += 1
        }
        if xmas { store.xmasQuestDone = true } else { store.cookieQuestDone = true }
        saveWallet()
        if xmas {
            showGameToast("MERRY CHRISTMAS · +\(NumberFormat.integer(earned)) COINS"
                          + (unlocked > 0 ? " · SANTA SLEIGH UNLOCKED" : ""), seconds: 5)
        } else {
            showGameToast("SECRET QUEST COMPLETE · +\(NumberFormat.integer(earned)) COINS · 3 SKINS UNLOCKED", seconds: 5)
        }
        audio.playFanfare()
    }

    // MARK: Toast

    /// showGameToast (ui.js): a small notice at the bottom of the HUD that
    /// hides itself after `seconds`.
    func showGameToast(_ message: String, seconds: Double) {
        questToastTask?.cancel()
        questToast = message
        questToastTask = Task { [weak self] in
            try? await Task.sleep(for: .seconds(seconds))
            guard !Task.isCancelled, let self else { return }
            if self.questToast == message { self.questToast = nil }
        }
    }

    /// Clear the toast immediately (leaving the mission).
    func hideGameToast() {
        questToastTask?.cancel()
        questToastTask = nil
        questToast = nil
    }
}
