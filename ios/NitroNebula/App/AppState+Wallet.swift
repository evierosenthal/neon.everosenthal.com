import Foundation
import NitroEngine

// Coins, the daily chest and the Tailor (ui.js:1160-1185, 1578-1873).

extension AppState {
    /// saveWallet (ui.js:1620-1633): every wallet key at once.
    func saveWallet() {
        store.saveWallet(coins: coins, ownedSkins: ownedSkins, ownedTrails: ownedTrails,
                         ownedFlames: ownedFlames, loadout1: loadout1, loadout2: loadout2)
    }

    /// applyDataReset (ui.js): an account the lead developer wiped
    /// (users.data_reset) starts over on this device too. When it signs in
    /// with a higher count than this device last saw for it, everything
    /// saved here is cleared — coins, owned and equipped gear, the secret
    /// quest prizes, the daily chest and the local high scores.
    func applyDataReset(_ user: APIUser?) {
        guard let user else { return }
        let count = user.dataReset ?? 0
        let key = "neon_nebula_data_reset_\(user.id)"
        let seen = store.string(key).flatMap(JS.parseInt) ?? 0
        guard count > seen else { return }
        coins = 0
        ownedSkins = ["cyan"]
        ownedTrails = ["classic"]
        ownedFlames = ["classic"]
        loadout1 = LoadoutIDs(skin: "cyan", trail: "classic", flame: "classic")
        loadout2 = LoadoutIDs(skin: "cyan", trail: "classic", flame: "classic")
        saveWallet()
        store.remove(LocalStore.Key.cookieQuest)
        store.remove(LocalStore.Key.xmasQuest)
        store.remove(LocalStore.Key.dailyClaim)
        store.remove(LocalStore.Key.lastMission)
        lastMission = nil
        store.set(String(count), for: key)
        for mode in GameMode.allCases { setModeHighScore(mode, 0) }
    }

    // MARK: Daily chest

    func isDailyClaimed(now: Date = Date()) -> Bool {
        store.dailyClaimed(now: now)
    }

    /// claimDailyBonus (ui.js:1167-1185).
    func claimDaily(now: Date = Date()) {
        if isDailyClaimed(now: now) { return }
        store.dailyClaimStamp = Economy.todayStamp(now)
        coins += Economy.dailyBonus
        saveWallet()
        dailyClaimBurst += 1
    }

    // MARK: Tailor

    /// openTailor (ui.js:1847-1856): the pilot switch only counts from the
    /// two-player menu.
    func openTailor(tab: TailorTab? = nil, pilot: Int = 1) {
        if let tab { tailorTab = tab }
        tailorPilot = (menuMode == .twoPlayer && pilot == 2) ? 2 : 1
        tailorError = nil
        openModal(.tailor)
    }

    func setTailorTab(_ tab: TailorTab) {
        tailorTab = tab
        tailorError = nil
    }

    func setTailorPilot(_ pilot: Int) {
        tailorPilot = pilot == 2 ? 2 : 1
        tailorError = nil
    }

    func isOwned(_ item: GearItem) -> Bool {
        owned(item.tab).contains(item.id)
    }

    func isEquipped(_ item: GearItem) -> Bool {
        loadout(pilot: tailorPilot)[item.tab] == item.id
    }

    /// isSecretLocked (ui.js): a secret skin stays locked, developer or not,
    /// until its quest (the cookie quest or the Christmas level) awards it.
    func isSecretLocked(_ item: GearItem) -> Bool {
        item.secret && !isOwned(item)
    }

    /// Whether a developer can buy this unowned item for free (secret skins
    /// are the exception: everyone has to earn them). Once tapped it is owned.
    func isDevFree(_ item: GearItem) -> Bool {
        !isOwned(item) && !isSecretLocked(item) && isDeveloper
    }

    /// handleSkinClick and its trail/flame twins (ui.js:1755-1769): buy if
    /// needed (developers buy for free: the item joins their owned gear at
    /// no cost), then equip for the pilot being dressed.
    func tapGear(_ item: GearItem) {
        tailorError = nil
        if isSecretLocked(item) {
            tailorError = item.lockedHint
            return
        }
        if !isOwned(item) {
            if !isDeveloper {
                if coins < item.price {
                    tailorError = Economy.shortfallMessage(price: item.price, coins: coins)
                    return
                }
                coins -= item.price
            }
            addOwned(item.tab, item.id)
        }
        equip(item.tab, id: item.id, pilot: tailorPilot)
        saveWallet()
    }

    func equip(_ tab: TailorTab, id: String, pilot: Int) {
        if pilot == 2 { loadout2[tab] = id } else { loadout1[tab] = id }
    }

    private func addOwned(_ tab: TailorTab, _ id: String) {
        switch tab {
        case .skins: ownedSkins.append(id)
        case .trails: ownedTrails.append(id)
        case .flames: ownedFlames.append(id)
        }
    }

    /// enforceOwnedGear (ui.js:1601-1611): once we know who is logged in,
    /// anyone who isn't a developer drops back to gear they actually own.
    func enforceOwnedGear() {
        if isDeveloper { return }
        var changed = loadout1.enforceOwned(skins: ownedSkins, trails: ownedTrails, flames: ownedFlames)
        if loadout2.enforceOwned(skins: ownedSkins, trails: ownedTrails, flames: ownedFlames) { changed = true }
        if changed { saveWallet() }
    }
}
