# Nitro Nebula

A 2D space arcade shooter. Plain HTML, CSS and JavaScript — no TypeScript, no framework,
no build step, no dependencies to install.

## Run it

Serve the folder with PHP (`index.php` computes cachebusting asset URLs):

```sh
cd www
php -S localhost:8000
# then visit http://localhost:8000
```

## Files

| File | Contents |
| --- | --- |
| `index.php` | Markup for the menus, HUD, overlays and the game canvas (icons are inline SVG) |
| `styles.css` | The neon/frosted-glass design system |
| `game.js` | Canvas game engine — physics, spawning, collisions, AI, rendering (`window.NeonNebula`) |
| `auth.js` | Login/leaderboard API client (`window.NeonAuth`) — Google Sign-In, accounts, score submission |
| `net.js` | Online two-player client (`window.NeonNet`) — lobby calls and the WebRTC data channel between host and guest |
| `ui.js` | Screen flow, menus, HUD updates, settings persistence, new-high-score/login flow |
| `api/` | PHP endpoints: sessions, register/login/Google/Apple, account deletion, score submit, top-10 leaderboard, password reset, online lobbies (`games.php`) — see the API table below and `docs/leaderboard-setup.md` |
| `privacy.php`, `support.php` | Standalone privacy policy and support pages (linked from the login and settings modals; also the App Store listing's URLs) |

The native iOS app lives in `../ios/` (its own README) and talks to the same `api/`
endpoints over HTTPS; see "iOS app" below for what differs.

The only external asset is the Orbitron + Inter webfont from Google Fonts; without a network
connection the game still runs and falls back to system fonts.

Sound effects (from [Pixabay](https://pixabay.com/)):

- `sounds/new-high-score.mp3` — "You Win Sequence 3" by
  [floraphonic](https://pixabay.com/users/floraphonic-38928062/) (#183950)
- `sounds/crash-death.mp3` — "Spacecraft crashing" by
  [freesound_community](https://pixabay.com/users/freesound_community-46691455/) (#88048);
  the final 3 seconds play when the ship is destroyed
- `sounds/asteroid-hit.mp3` — "Cinematic designed sci-fi whoosh spectral glide" by
  [Rescopic Sound](https://pixabay.com/users/rescopicsound-45188866/) (#228310);
  the final 2 seconds play on non-fatal asteroid hits
- `sounds/background-music.m4a` — original synthwave loop composed for this game
  (8 bars, 112 BPM, Am-F-C-G); loops during gameplay, pauses with the game
- `sounds/home-music.m4a` — original chiptune-pop loop composed for the home screen
- `sounds/cookie-quest-music.m4a` — original quirky chiptune loop for the secret cookie quest,
  synthesised by `tools/compose-cookie-quest-music.py` (edit the note tables there and re-run
  it to change the tune; it writes the web and iOS copies)
  (16 bars, 104 BPM, E-B-C#m-A); loops while the menu is up and stops when a mission starts
- `sounds/ice-crack.m4a` — the Christmas level's freeze crunch: "Zombie crunch" from Myinstants
  (myinstants.com/en/instant/zombie-crunch-50699, uploaded by luzviminda32), cut to start at the
  bite and made louder. **It is the zombie eating sound from Plants vs. Zombies, which belongs to
  PopCap / Electronic Arts, and it has no license for reuse: swap it out before the game is
  published anywhere.** `python3 tools/compose-ice-sounds.py --crunch` writes a home-made
  crunch in its place (`--crack` an ice crack).
- `sounds/ice-shatter.m4a` — the crumble of a ship frozen solid, synthesised by
  `tools/compose-ice-sounds.py` (re-run it to change it; it writes the web and iOS copies)

Both music loops are decoded once and looped by the Web Audio API (sample-accurate, never
runs out); if that is unavailable they fall back to a looping `<audio>` element with an
"ended" restart. Sound effects stay on plain `<audio>` elements.

## Modes

- **Easy / Medium / Hard / Super Hard** — solo, initial difficulty `0.3 / 0.62 / 1.3 / 6.0`
- **Two Player Mode** — local co-op on one keyboard, shared score and hull
- **Online Two Player** — two accounts on two screens; see "Playing online" below
- **CPU Co-Pilot Mode** — an AI wingman that dodges hazards and harvests pickups

## Playing online

Both players need an account (the server has to know who is who).

1. **Host:** Two Player → **CREATE GAME · PLAY ONLINE**, pick Easy / Medium / Hard, keep or
   edit the game code, **OPEN LOBBY**. The lobby shows the code and who has joined.
2. **Guest:** on the home screen open **FRIENDS & INVITES** and either accept an invite
   (the host sends one from the Friends page by typing your call sign and the code) or type
   the code under *Join with a code*. The guest then waits in the lobby.
3. The host presses **START** once Pilot 2 is seated. The two browsers link peer-to-peer
   over a WebRTC data channel (the server only relays the connection offer and answer),
   then the round begins on both screens.

The host's browser runs the simulation and streams about twenty snapshots a second; the
guest's browser draws them and sends back which way Pilot 2 is steering (keys or mouse,
per its own Settings). Both pilots fly their own equipped skin, trail and fire. Scores count
under the two-player leaderboard for the chosen level. Pausing is disabled online; if the
link drops, the round ends with the score so far.

Server side: `api/games.php` with the `games`, `game_invites` and `game_signals` tables
(migration `05_online_games.sql`, applied automatically on the next login like the others).
Lobbies expire when the host stops polling for 45 seconds. Two players behind very strict
networks (symmetric NAT) may fail to connect, since there is no TURN relay.

**Platform gating.** Every `create` and `join` carries `platform: 'web' | 'ios'` (`net.js`
always sends `web`). The iOS app links its two devices over Game Center instead of WebRTC, so
a browser and an app can never actually connect; the server stores `host_platform` /
`guest_platform` (migration `07_games_platform.sql`) and a `join` from the other platform is
refused with `platform_mismatch` (409) — the Friends page shows the server's message.

## iOS app

`../ios/` is a native Swift client of the same API (persistent cookie jar, `X-CSRF-Token`
header, no `Origin` header — `require_post_with_csrf()` accepts that). What it adds server-side:

- **Sign in with Apple** — `api/apple.php` verifies the identity token against Apple's JWKS
  (`api/_jwt.php`, cached in `cache/`), links or creates the account by verified email like
  Google does, and stores `apple_sub` (migration `06_apple_sign_in.sql`). Google Sign-In from
  the app uses a separate iOS OAuth client, so `google.php` accepts any audience in
  `GOOGLE_ALLOWED_CLIENT_IDS`.
- **Account deletion** — `api/delete-account.php` (App Store guideline 5.1.1(v)); password
  accounts confirm with the password, Apple-linked accounts get their grant revoked when the
  Apple key is configured (see `docs/leaderboard-setup.md`).
- `session.php` reports `apiVersion` so an old app build can tell when the API moved on, and
  `user` payloads carry `email`, `provider` (`password` | `google` | `apple`) and `hasPassword`.

## API

All endpoints are JSON. `GET session.php` first: it returns the CSRF token every POST must send
in `X-CSRF-Token`. Errors are `{error, message}` with a 4xx/5xx status; `message` is safe to
show to the player.

| Endpoint | Method | Body / query | Notes |
| --- | --- | --- | --- |
| `session.php` | GET | | `{loggedIn, user, csrf, googleClientId, apiVersion, offline?}` |
| `register.php` | POST | `{username, email, password}` | Reserved/offensive call signs → `bad_username` |
| `login.php` | POST | `{usernameOrEmail, password}` | Social-only account → `use_google` / `use_apple` |
| `google.php` | POST | `{credential}` | Google ID token (web or iOS client) |
| `apple.php` | POST | `{identityToken, authorizationCode?, nonce?, fullName?}` | Sign in with Apple |
| `logout.php` | POST | `{}` | |
| `delete-account.php` | POST | `{password?, appleAuthorizationCode?}` | Deletes the logged-in account; returns a logged-out session |
| `request-reset.php` | POST | `{email}` | Emails a reset link |
| `reset-password.php` | POST | `{token, newPassword}` | |
| `submit-score.php` | POST | `{score, mode}` | |
| `leaderboard.php` | GET | | Top 10 per mode |
| `games.php` | GET/POST | `action=...` (see file header) | Lobbies, invites, signaling; `platform` on create/join |
| `set-role.php`, `run-migrations.php` | POST | | Lead developer only |

## Controls

| | Player 1 | Player 2 (local co-op) |
| --- | --- | --- |
| Move | Mouse and/or `W` `A` `S` `D` / arrows | Arrow keys |
| Fire | Automatic once the red `W` orb is collected | Automatic once the red `W` orb is collected |
| Pause | Pause button in the HUD, or `Esc` | |

In solo and CPU modes, Player 1's input scheme (mouse, keyboard, or both) is configurable in
Settings and is remembered in `localStorage`. In local co-op, Player 1 is always WASD so the
arrow keys stay free for Player 2.

Settings also has separate Music and Sound Effects sliders (down to off), remembered in
`localStorage`. Music covers the home and gameplay loops; Sound Effects covers hits, the
crash and the high-score fanfare.

## Home screen

- Each difficulty button shows that tier's record; the tier launched most recently wears a
  `LAST` tag and `Enter` replays it (ignored while a modal or text field has focus).
- The pilot tile shows a rank (Cadet → Ensign → Lieutenant → Captain → Commander → Admiral →
  Legend) earned by the all-time best score, with a progress bar to the next rung.
- The loadout strip shows the equipped skin, trail and fire; each chip opens the Tailor on that
  rack. The Tailor button wears a `NEW` badge whenever the wallet can afford an unowned item.
- Two Player has its own home screen with a loadout row per pilot. Pilot 2's skin, trail and
  fire are chosen in the Tailor via a Pilot 1 / Pilot 2 switch (shown only from that menu) and
  remembered separately; coins and ownership are shared. In the engine, pilot 2's gear is drawn
  and the tiny / giant, armor / eggshell and spinning powers apply to that ship. Steering,
  magnet, speed and coin powers stay with Pilot 1.
- The daily bonus chest counts down to local midnight after it has been claimed.
- The backdrop is a layered space scene: nebula clouds, an aurora sweep, a spiral galaxy, a
  banded gas giant with an orbiting moon, a ringed planet, drifting rocks and treats, twinkling
  and flaring stars, shooting stars, comets, and flybys of the equipped rocket. Layers slide
  against the cursor for depth.
- Ambient motion (starfield, parallax, flybys, shooting stars) is disabled under
  `prefers-reduced-motion`.
- On a phone held upright the whole app is rotated a quarter turn so it plays landscape
  (`html.rotated`, set by `game.js`, which also swaps the canvas size and maps touch
  coordinates). The home screen scrolls by touch. Tablets and desktops are never rotated.

## Power-ups

| Orb | Effect |
| --- | --- |
| `S` Shield | Absorbs asteroid impacts instead of taking hull damage |
| `V` Speed | Faster movement and fire rate; ramming knocks asteroids aside |
| `W` Weapon | Enables the blasters; a second pickup upgrades to a 4-shot spread |
| `M` Magnet | Pulls nearby treats toward your ship (Medium difficulty and above only) |

Sundaes and donuts pay 100 points and repair the hull; destroyed asteroids pay 20; asteroids
that drift off screen pay 10. Difficulty climbs with survival time and score up to a per-mode ceiling
(Easy and Medium both top out just inside Hard territory, Hard and Super Hard much higher).

## Secret cookie quest

Once per run (solo, CPU co-pilot or local two-player — never Super Hard, never online) a lone
cookie drifts across the screen, 20 to 60 seconds after the run reaches **Hard** difficulty (the
HUD's HARD tile lights up): a Hard mission qualifies from the start; Medium after roughly a minute
and a half of survival, Easy after a few minutes, as their difficulty ramps climb into Hard territory. Touch it with
either ship and the field clears into a three-level side quest with difficulty frozen. A red W orb
drops in at the start of every level — grab it to arm the blasters (level 3 sends another one
every 7.5 s while you're unarmed):

1. **Cookie Crumbs** — collect 10 falling cookies in 30 s (50 points each; the magnet pulls them;
   every 5th cookie patches the hull by 10%)
   while a thinned-out stream of the usual Hard asteroids keeps coming
2. **Crumb Storm** — collect 15 in 35 s while dodging burnt cookies (they hit like asteroids and
   can be shot for 20, but pay nothing for drifting off) and a thin trickle of ordinary asteroids
3. **The Cookie Jar** — crack the Giant Cookie (50 blaster hits, 5 points each, 500 for the crack)
   in 75 s while it tears around the screen firing rings of crumbs with four big burnt cookies between
   them, burnt cookies and a few asteroids keep falling, and three little suns are out — two roam, one (red-hot) hunts your ship and never gives up,
   so keep moving; touch any of them and the ship is gone, shield or not

Running out of time drops you straight back into the normal run with no reward. Clearing all
three pays **1000 coins** (Star Fire / Money Storm multipliers apply) and unlocks the three
secret Tailor skins — Cookie Crumb, Choco Chip and Golden Cookie — which can't be bought and
aren't free for developers. `localStorage` remembers the win under `neon_nebula_cookie_quest`.

The cookie can appear in every eligible run, whether or not the quest has been won before. Lead
developers get it 3 seconds into every run started on Hard, aimed at their ship, so it can be
tested quickly; on Easy and Medium they wait for the ramp like everyone else.

Test hooks on `game.start(options)`: `cookieSpawnFrame` (a number) fixes the frame the cookie
appears on instead of the random draw, `cookieAimAtShip: true` spawns it at the player's y, and
`questBossHP` (a number) overrides the Giant Cookie's hit points so a scripted run can reach the ending.
`www/tests/cookie-quest.jsc.js` drives the whole quest headlessly in JavaScriptCore (it reuses the
iOS parity harness stubs). From the repo root:

```
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc www/tests/cookie-quest.jsc.js
```

## Holiday levels: Christmas

During **Christmas week (December 18–26, by the player's own clock)** a second doorway joins the
cookie: a glowing snowflake drifts across the screen 10 to 30 seconds into every local run started
on **Medium** (the level lives in Medium mode, as the cookie quest lives in Hard; never online). Touch it and the field clears into the **Christmas level**, BLIZZARD:
catch **30 falling presents in 40 s** (50 points each; the magnet pulls them; every 5th patches
the hull by 10%) through a thick, fast fall of snowflake asteroids, which can be shot for 20
with the W orb that drops in at the start. The cookie quest's music plays. The numbers live in
`XMAS_LEVELS` / `XMAS_SNOW_SPEED` in `game.js`; the present and snowflake rates are tuned for a
screen 800 px wide and scale with the width, so a phone and a desktop get the same crowding.

**Freezing.** A snowflake does no hull damage: each hit freezes another fifth of the ship (ice
creeps up from the tail, with a crunch — `sounds/ice-crack.m4a`). The fifth hit (`FREEZE_STAGES`)
freezes it solid: the ship turns into ice chunks that crumble away from the tail up
(`sounds/ice-shatter.m4a`) and the run is over — in a duo both ships crumble. A shield still absorbs a hit and overthrusters
still ram snowflakes aside. The ice melts when the level ends.

Running out of time drops you back into the normal run with no prize. Catching all 30 pays
**500 coins** (Star Fire / Money Storm multipliers apply) and unlocks the secret **Santa Sleigh**
skin. Like the cookie skins it can't be bought and isn't free for developers. `localStorage`
remembers the win under `neon_nebula_xmas_quest`; beating the level again pays the coins again.

**The Santa Sleigh.** The skin swaps the rocket for a side view of Santa waving from a red and
gold sleigh, pulled level to the right by Rudolph and two pairs of reindeer
(`SLEIGH_TILT` slants it, `SLEIGH_SIZE` sizes it; it only rocks a little when it steers, `SLEIGH_LEAN`). It has **no
exhaust**: the reindeer wear the equipped fire instead. Every reindeer gets a harness in the
fire's color, plus one item for the fire's power:

| Fire power | The reindeer wear |
| --- | --- |
| armor (Iron Forge) | steel barding, a neck plate and a plumed helmet |
| fast (the speed fires) | winged speed boots on every hoof |
| slow | a snail shell on the back |
| fragile | half an eggshell for a hat |
| spin | a propeller beanie |
| wobble | a dizzy swirl and stars over the head |
| mirror | mirrored shades |
| tiny | a little bow |
| giant | a spiked collar |
| bouncy | springs under the hooves |
| magnet | a horseshoe magnet on the back |
| lucky | a night-blue blanket with a gold star |
| jackpot | a crown, and a blanket with a gold coin |
| none | a saddle blanket in the fire's color (rainbow stripes for Rainbow Fire) |

The whole picture is one list of shapes built by `santaSleighShapes(R, flame)` in `game.js`
(exported on `NeonNebula`). The game canvas, the Tailor card, the home rocket and the flyby all
play that list, and the iOS app's `SleighArt.swift` is a line-for-line twin checked against it by
a test — change the path strings in both or in neither. It is shaded like the fancy rockets: a shape
with `grad` is filled with a gradient (the sleigh, Santa, the sack, the reindeer), and the sleigh,
the three near reindeer (in the fire's color) and Rudolph's nose glow. Santa is drawn larger than
life (`SANTA_ZOOM`), with glasses, a curly beard and fur trim. The Tailor card and the home rocket show a close-up instead of the whole
team — Santa in the sleigh with Rudolph above (`santaSleighShapes(R, flame, true)`) — so the
picture is as large as the rockets beside it; the flyby keeps the team in a row.

In a run the sleigh also acts a little:

- **"Ho!"**: Santa says it out loud every time the sleigh loses a reindeer (`onSleighHo` →
  `sounds/santa-ho.m4a`). The clip is the last "Ho", faded out before its trailing "l" sound (1.14–1.42 s, levelled, nothing else done to it) of the
  Myinstants sound "Santa Ho Ho" (https://www.myinstants.com/en/instant/santa-ho-ho-46053/, file
  `/media/sounds/santa-clause-ho-ho-ho-sound-effect-professional-and-free-mp3cut.mp3`): a real
  Santa voice, after computer voices sounded too low and robotic. **Myinstants clips carry no
  reuse license — like the zombie crunch, replace it before the game is published anywhere.**
- **A wink**: once the run is 30 s old Santa winks, with a twinkle beside his hat, for 40 frames
  in every 480 (`sleighWinks`, drawing only).
- **One reindeer per life** (`SLEIGH_REINDEER` = 5, like the Christmas level's `FREEZE_STAGES`):
  the team follows the hull — a fifth of it per reindeer — and the ice — one frozen part per
  reindeer (`sleighTeamLeft`). Each one lost drops out of the sky (`state.fallers`,
  `syncSleighTeams`), the rear ones first and Rudolph last. When enough treats have repaired
  the hull (each treat mends 5 %, a reindeer is 20 %) — or the ship thaws — the reindeer runs
  back up from under the screen, eats three treats at its place and is back on the reins
  (`state.returners`, `SLEIGH_RETURN`). When the hull is destroyed the sleigh falls with Santa in it.
  This is a picture of the lives, not a rule change: the sleigh survives exactly as many hits
  as any other ship. The fire's powers and its thruster
sparks work as on any ship; only the exhaust drawing is replaced. A freezing sleigh's ice lies
along the team, from the back of the sleigh to Rudolph (`SLEIGH_ICE`).

If both doorways are due in the same run, catching one makes the other wait until that quest is
over. Lead developers can find the snowflake on any day of the year so the level can be worked
on out of season: 3 seconds into every run started on Medium, aimed at their ship.

The level runs on the cookie quest's machinery (`state.quest.kind` is `'cookie'` or `'xmas'`), so
another holiday is a new level list, doorway and prize. `ui.js` decides the date in
`activeHoliday()` (and the mode in `isMediumRun()`) and passes `holiday: 'xmas'` to
`game.start(options)`; test hooks:
`snowflakeSpawnFrame` and `snowflakeAimAtShip`, the cookie hooks' twins.
`www/tests/xmas-level.jsc.js` drives the level headlessly (win, timeout, both doorways in one
run; shared helpers in `www/tests/quest-helpers.jsc.js`):

```
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc www/tests/xmas-level.jsc.js
```
