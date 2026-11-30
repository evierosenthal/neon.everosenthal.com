import XCTest
import NitroEngine
@testable import NitroNebula

/// The app side of the Christmas level: when the snowflake can appear, the
/// reward, the Santa Sleigh skin and the toasts (the level itself is tested
/// in NitroEngine).
nonisolated final class XmasLevelAppTests: XCTestCase {
    private let suite = "NitroNebulaTests.XmasLevel"

    @MainActor override func tearDown() async throws {
        UserDefaults(suiteName: suite)?.removePersistentDomain(forName: suite)
        try await super.tearDown()
    }

    private func date(_ year: Int, _ month: Int, _ day: Int, hour: Int = 12) -> Date {
        var parts = DateComponents()
        parts.year = year; parts.month = month; parts.day = day; parts.hour = hour
        return Calendar.current.date(from: parts)!
    }

    @MainActor private func signIn(_ app: AppState, role: String) {
        app.session.user = APIUser(id: 1, username: "dev", role: role, bestScores: [:],
                                   email: nil, provider: "password", hasPassword: true)
    }

    @MainActor func testCompletionPaysUnlocksAndRemembers() {
        let (app, _, defaults) = AppStateFixtures.makeApp(suite: suite)
        app.coins = 120
        XCTAssertFalse(app.xmasQuestDone)
        let santa = Catalog.items(for: .skins).first { $0.id == "santa" }!
        XCTAssertTrue(app.isSecretLocked(santa))

        app.engine(app.engine, didCompleteQuest: .xmas)
        XCTAssertEqual(app.coins, 120, "the payout waits for flushTick")
        app.flushTick()

        XCTAssertEqual(app.coins, 620)
        XCTAssertTrue(app.ownedSkins.contains("santa"))
        XCTAssertTrue(app.xmasQuestDone)
        XCTAssertEqual(defaults.string(forKey: "neon_nebula_xmas_quest"), "1")
        XCTAssertEqual(defaults.string(forKey: "neon_nebula_coins"), "620")
        XCTAssertTrue((defaults.string(forKey: "neon_nebula_skins_owned") ?? "").contains("santa"))
        XCTAssertEqual(app.questToast, "MERRY CHRISTMAS · +500 COINS · SANTA SLEIGH UNLOCKED")
        XCTAssertFalse(app.isSecretLocked(santa))

        // The cookie quest is a separate prize: its skins and flag are untouched.
        XCTAssertFalse(app.cookieQuestDone)
        XCTAssertNil(defaults.string(forKey: "neon_nebula_cookie_quest"))
        for id in AppState.secretSkinIDs { XCTAssertFalse(app.ownedSkins.contains(id), id) }

        // Beating it again pays again but there is no second sleigh.
        app.handleQuestComplete(.xmas)
        XCTAssertEqual(app.ownedSkins.filter { $0 == "santa" }.count, 1)
        XCTAssertEqual(app.coins, 1120)
        XCTAssertEqual(app.questToast, "MERRY CHRISTMAS · +500 COINS")
    }

    @MainActor func testFireCoinPowersApplyToTheReward() {
        let (app, _, _) = AppStateFixtures.makeApp(suite: suite)
        let jackpot = GearCatalog.flames.first { $0.power == .jackpot }!
        app.ownedFlames.append(jackpot.id)
        app.loadout1.flame = jackpot.id
        app.coins = 0
        app.handleQuestComplete(.xmas)
        XCTAssertEqual(app.coins, 1500)
    }

    @MainActor func testSantaStaysLockedEvenForDevelopers() {
        let (app, _, _) = AppStateFixtures.makeApp(suite: suite)
        signIn(app, role: "developer")
        let santa = Catalog.items(for: .skins).first { $0.id == "santa" }!
        XCTAssertFalse(app.isDevFree(santa))
        XCTAssertTrue(app.isSecretLocked(santa))
        XCTAssertEqual(santa.lockedLabel, "SECRET · FINISH THE CHRISTMAS LEVEL")
        let cookie = Catalog.items(for: .skins).first { $0.id == "cookie" }!
        XCTAssertEqual(cookie.lockedLabel, "SECRET · FINISH THE COOKIE QUEST")

        app.coins = 0
        app.tapGear(santa)
        XCTAssertEqual(app.tailorError, "Catch the secret snowflake — it drifts by in Medium mode during Christmas week (Dec 18–26).")
        XCTAssertEqual(app.loadout1.skin, "cyan")
        XCTAssertFalse(app.ownedSkins.contains("santa"))

        // The cookie quest does not hand out the sleigh.
        app.handleQuestComplete(.cookie)
        XCTAssertTrue(app.isSecretLocked(santa))

        app.handleQuestComplete(.xmas)
        app.tailorError = nil
        app.tapGear(santa)
        XCTAssertNil(app.tailorError)
        XCTAssertEqual(app.loadout1.skin, "santa")
        XCTAssertEqual(app.loadout1.resolved.skin.shape, .sleigh)
    }

    @MainActor func testEventsToastAndSwapTheMusic() {
        let (app, _, _) = AppStateFixtures.makeApp(suite: suite)
        app.engine(app.engine, questEvent: .start, level: 1, kind: .xmas)
        XCTAssertEqual(app.questToast, "SNOWFLAKE CAUGHT · THE CHRISTMAS LEVEL BEGINS")
        XCTAssertTrue(app.audio.questMusicActive)
        app.engine(app.engine, questEvent: .failed, level: 1, kind: .xmas)
        XCTAssertEqual(app.questToast, "CHRISTMAS LEVEL OVER · BACK TO THE NEBULA")
        XCTAssertFalse(app.audio.questMusicActive)

        app.engine(app.engine, questEvent: .start, level: 1, kind: .xmas)
        app.handleQuestComplete(.xmas)
        XCTAssertFalse(app.audio.questMusicActive, "completion hands back to the mission loop")
    }

    @MainActor func testTheSnowflakeOnlyComesInChristmasWeek() {
        let (app, _, _) = AppStateFixtures.makeApp(suite: suite)
        XCTAssertNil(app.activeHoliday(now: date(2026, 11, 29)))
        XCTAssertNil(app.activeHoliday(now: date(2026, 12, 17, hour: 23)))
        XCTAssertEqual(app.activeHoliday(now: date(2026, 12, 18, hour: 0)), .xmas)
        XCTAssertEqual(app.activeHoliday(now: date(2026, 12, 25)), .xmas)
        XCTAssertEqual(app.activeHoliday(now: date(2026, 12, 26, hour: 23)), .xmas)
        XCTAssertNil(app.activeHoliday(now: date(2026, 12, 27, hour: 0)))
        XCTAssertNil(app.activeHoliday(now: date(2027, 1, 20)), "the 18th–26th of other months do not count")

        signIn(app, role: "developer")
        XCTAssertNil(app.activeHoliday(now: date(2026, 11, 29)), "plain developers wait for Christmas too")
        signIn(app, role: "lead_developer")
        XCTAssertEqual(app.activeHoliday(now: date(2026, 11, 29)), .xmas, "lead developers can test it any day")
        XCTAssertEqual(app.activeHoliday(now: date(2026, 7, 4)), .xmas)
    }

    @MainActor func testTheHolidayReachesTheEngineConfig() {
        let (app, _, _) = AppStateFixtures.makeApp(suite: suite)
        app.holidayClock = { self.date(2026, 11, 29) }
        app.startGame(difficulty: 0.62, mode: .single)
        XCTAssertNil(app.pendingStart?.holiday)

        app.holidayClock = { self.date(2026, 12, 24) }
        app.startGame(difficulty: 0.62, mode: .single)
        XCTAssertEqual(app.pendingStart?.holiday, .xmas)
        XCTAssertNil(app.pendingStart?.snowflakeSpawnFrame, "players wait the random 10–30 s")
        XCTAssertEqual(app.pendingStart?.snowflakeAimAtShip, false)
        // Only in Medium mode, even in Christmas week.
        for diff in [0.3, 1.3, 6.0] {
            app.startGame(difficulty: diff, mode: .single)
            XCTAssertNil(app.pendingStart?.holiday, "difficulty \(diff)")
        }

        app.holidayClock = { self.date(2026, 11, 29) }
        app.debugHoliday = .xmas
        app.startGame(difficulty: 0.62, mode: .single)
        XCTAssertEqual(app.pendingStart?.holiday, .xmas, "the debug hook switches it on off season")
    }

    @MainActor func testLeadDevelopersGetTheSnowflakeEarly() {
        let (app, _, _) = AppStateFixtures.makeApp(suite: suite)
        app.holidayClock = { self.date(2026, 11, 29) }
        signIn(app, role: "developer")
        app.startGame(difficulty: 0.62, mode: .single)
        XCTAssertNil(app.pendingStart?.holiday)
        XCTAssertNil(app.pendingStart?.snowflakeSpawnFrame, "plain developers play it straight")

        signIn(app, role: "lead_developer")
        // Medium, any day of the year: 3 s in, aimed at the ship.
        app.startGame(difficulty: 0.62, mode: .single)
        XCTAssertEqual(app.pendingStart?.holiday, .xmas)
        XCTAssertEqual(app.pendingStart?.snowflakeSpawnFrame, 180)
        XCTAssertEqual(app.pendingStart?.snowflakeAimAtShip, true)
        XCTAssertNil(app.pendingStart?.cookieSpawnFrame)
        // The level lives in Medium mode: no snowflake anywhere else.
        for diff in [0.3, 1.3, 6.0] {
            app.startGame(difficulty: diff, mode: .single)
            XCTAssertNil(app.pendingStart?.holiday, "difficulty \(diff)")
            XCTAssertNil(app.pendingStart?.snowflakeSpawnFrame, "difficulty \(diff)")
            XCTAssertEqual(app.pendingStart?.snowflakeAimAtShip, false)
        }
        app.startGame(difficulty: 1.3, mode: .single)
        XCTAssertEqual(app.pendingStart?.cookieSpawnFrame, 180, "Hard keeps the cookie shortcut")

        app.debugSnowflakeSpawnFrame = 60
        app.debugSnowflakeAimAtShip = true
        app.startGame(difficulty: 1.3, mode: .single)
        XCTAssertEqual(app.pendingStart?.snowflakeSpawnFrame, 60, "the debug hook wins")
        XCTAssertEqual(app.pendingStart?.snowflakeAimAtShip, true)
    }
}
