/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Nitro Nebula — canvas game engine (plain ES5+/ES6 JavaScript, no build step).
 * Port of the original GameCanvas React component.
 */

(function (global) {
  'use strict';

  var PLAYER_RADIUS = 15;
  var ASTEROID_MIN_RADIUS = 10;
  var ASTEROID_MAX_RADIUS = 30;
  var SPAWN_RATE = 0.03; // Base spawn rate; scaled by difficulty squared

  // Asteroid color schemes: most are dark purple, some are hot pink.
  var ASTEROID_PALETTES = {
    purple: {
      gradient: ['#8b5cf6', '#5b21b6', '#2e1065'],
      craterFill: 'rgba(15, 5, 36, 0.6)',
      craterRim: 'rgba(196, 181, 253, 0.35)',
      speckle: 'rgba(233, 213, 255, 0.2)',
      glow: 'rgba(139, 92, 246, 0.45)',
      base: '#5b21b6',
      outline: '#2e1065',
      facet: 'rgba(167, 139, 250, 0.35)',
      facetSoft: 'rgba(167, 139, 250, 0.18)',
      hole: '#1e1b4b',
      blobBase: '#6d28d9',
      blobOutline: '#3b0f6e',
      lit: 'rgba(167, 139, 250, 0.22)',
      blobCrater: '#1a0b38',
      blobRim: 'rgba(196, 181, 253, 0.4)'
    },
    pink: {
      gradient: ['#f9a8d4', '#db2777', '#831843'],
      craterFill: 'rgba(50, 5, 30, 0.6)',
      craterRim: 'rgba(251, 207, 232, 0.4)',
      speckle: 'rgba(252, 231, 243, 0.25)',
      glow: 'rgba(236, 72, 153, 0.5)',
      base: '#db2777',
      outline: '#831843',
      facet: 'rgba(249, 168, 212, 0.4)',
      facetSoft: 'rgba(249, 168, 212, 0.2)',
      hole: '#500724',
      blobBase: '#ec4899',
      blobOutline: '#9d174d',
      lit: 'rgba(251, 207, 232, 0.25)',
      blobCrater: '#500724',
      blobRim: 'rgba(251, 207, 232, 0.45)'
    },
    gray: { // the rocky photo's natural stone gray
      gradient: ['#e2e8f0', '#94a3b8', '#475569'],
      craterFill: 'rgba(15, 23, 42, 0.5)',
      craterRim: 'rgba(255, 255, 255, 0.35)',
      speckle: 'rgba(255, 255, 255, 0.25)',
      glow: 'rgba(148, 163, 184, 0.4)',
      base: '#94a3b8',
      outline: '#475569',
      facet: 'rgba(226, 232, 240, 0.4)',
      facetSoft: 'rgba(226, 232, 240, 0.2)',
      hole: '#1e293b',
      blobBase: '#94a3b8',
      blobOutline: '#475569',
      lit: 'rgba(241, 245, 249, 0.25)',
      blobCrater: '#1e293b',
      blobRim: 'rgba(255, 255, 255, 0.35)'
    },
    blue: { // the low-poly art's royal blue
      gradient: ['#93c5fd', '#2563eb', '#1e3a8a'],
      craterFill: 'rgba(11, 20, 60, 0.6)',
      craterRim: 'rgba(191, 219, 254, 0.4)',
      speckle: 'rgba(219, 234, 254, 0.25)',
      glow: 'rgba(59, 130, 246, 0.45)',
      base: '#2563eb',
      outline: '#1e3a8a',
      facet: 'rgba(147, 197, 253, 0.45)',
      facetSoft: 'rgba(147, 197, 253, 0.22)',
      hole: '#172554',
      blobBase: '#2563eb',
      blobOutline: '#1e3a8a',
      lit: 'rgba(147, 197, 253, 0.25)',
      blobCrater: '#172554',
      blobRim: 'rgba(191, 219, 254, 0.4)'
    },
    darkblue: { // the round cartoon's deep blue
      gradient: ['#60a5fa', '#1e40af', '#172554'],
      craterFill: 'rgba(5, 10, 40, 0.65)',
      craterRim: 'rgba(147, 197, 253, 0.4)',
      speckle: 'rgba(191, 219, 254, 0.22)',
      glow: 'rgba(37, 99, 235, 0.4)',
      base: '#1e40af',
      outline: '#172554',
      facet: 'rgba(96, 165, 250, 0.35)',
      facetSoft: 'rgba(96, 165, 250, 0.18)',
      hole: '#0f172a',
      blobBase: '#1e40af',
      blobOutline: '#172554',
      lit: 'rgba(96, 165, 250, 0.25)',
      blobCrater: '#0f172a',
      blobRim: 'rgba(147, 197, 253, 0.4)'
    },
    burnt: { // the cookie quest's charred cookies: dark chocolate browns
      gradient: ['#6b4423', '#3b2314', '#1f1008'],
      craterFill: 'rgba(18, 8, 3, 0.7)',
      craterRim: 'rgba(212, 163, 115, 0.3)',
      speckle: 'rgba(212, 163, 115, 0.2)',
      glow: 'rgba(120, 72, 32, 0.45)',
      base: '#3b2314',
      outline: '#1f1008',
      facet: 'rgba(160, 82, 45, 0.35)',
      facetSoft: 'rgba(160, 82, 45, 0.18)',
      hole: '#120803',
      blobBase: '#4a2c17',
      blobOutline: '#1f1008',
      lit: 'rgba(212, 163, 115, 0.18)',
      blobCrater: '#120803',
      blobRim: 'rgba(212, 163, 115, 0.3)'
    },
    snow: { // the Christmas level's snowflake asteroids: icy blues (drawSnowAsteroid paints them itself)
      gradient: ['#f0f9ff', '#bae6fd', '#38bdf8'],
      craterFill: 'rgba(14, 116, 144, 0.5)',
      craterRim: 'rgba(240, 249, 255, 0.5)',
      speckle: 'rgba(240, 249, 255, 0.4)',
      glow: 'rgba(125, 211, 252, 0.6)',
      base: '#bae6fd',
      outline: '#38bdf8',
      facet: 'rgba(240, 249, 255, 0.5)',
      facetSoft: 'rgba(240, 249, 255, 0.25)',
      hole: '#0e7490',
      blobBase: '#bae6fd',
      blobOutline: '#38bdf8',
      lit: 'rgba(240, 249, 255, 0.4)',
      blobCrater: '#0e7490',
      blobRim: 'rgba(240, 249, 255, 0.5)'
    }
  };
  var STAR_COUNT = 50;

  // --- Secret cookie quest ---------------------------------------------------
  // In a Hard run a lone cookie drifts across the screen once; catching it
  // starts a three-level side quest (startQuest / updateQuest below).
  // Durations are frames at 60 fps; `rain` / `burnt` are per-frame spawn
  // chances during that level's play phase; `asteroids` keeps the normal
  // asteroid spawns running during the level, scaled by that factor (0 =
  // none; 0.65 = about two thirds of the frozen difficulty's density).
  var QUEST_LEVELS = [
    { name: 'COOKIE CRUMBS', duration: 1800, goal: 10, rain: 0.045, burnt: 0, asteroids: 0.65,
      hint: 'COLLECT 10 COOKIES · MIND THE ASTEROIDS' },
    { name: 'CRUMB STORM', duration: 2100, goal: 15, rain: 0.04, burnt: 0.03, asteroids: 0.25,
      hint: 'COLLECT 15 COOKIES · DODGE THE BURNT ONES' },
    { name: 'THE COOKIE JAR', duration: 4500, goal: 1, rain: 0, burnt: 0.02, asteroids: 0.2,
      hint: 'CRACK THE COOKIE JAR · DON\'T TOUCH THE SUNS' }
  ];
  // The cookie is scheduled once a run's difficulty reaches this (the start
  // of the Hard tier, where the HUD's HARD tile lights): a Hard run
  // qualifies immediately; Medium and Easy runs once their ramp climbs into
  // Hard territory. Super Hard and online runs never.
  var QUEST_MIN_DIFFICULTY = 1.0;
  // Every QUEST_HEAL_EVERY quest cookies collected in a level patch the hull
  // by QUEST_HEAL_AMOUNT (capped at 100, like treats).
  var QUEST_HEAL_EVERY = 5;
  var QUEST_HEAL_AMOUNT = 10;
  var QUEST_BOSS_HP = 50;
  // Level 3's little suns: touch one and the ship is gone instantly. They
  // fly around and bounce; harmless while they warm up (QUEST_SUN_ARM_FRAMES).
  var QUEST_SUN_COUNT = 3;
  var QUEST_SUN_RADIUS = 14;
  var QUEST_SUN_ARM_FRAMES = 90;
  var SUN_COLOR = '#fbbf24';
  // The first sun is a hunter: it homes in on the nearest ship (slower than
  // a ship at full thrust, so you can outrun it but never stop).
  var CPU_SPEED_MULT = 1.3; // the CPU wingman's speed, relative to the pilots' base speed
  var QUEST_HUNTER_SPEED = 4.0;
  var QUEST_HUNTER_ACCEL = 0.14;
  var QUEST_BOSS_FIRE_INTERVAL = 150; // play frames between crumb rings
  // Blasters are earned, not granted: a W orb drops in at the start of every
  // level, and level 3 re-supplies one every QUEST_WEAPON_RESUPPLY play
  // frames while the ship is unarmed (and no orb is already waiting).
  var QUEST_WEAPON_RESUPPLY = 450;
  var QUEST_BOSS_CONTACT_COOLDOWN = 45; // frames a ship is immune after bumping the boss
  var COOKIE_COLOR = '#d4a373';
  var COOKIE_GOLD = '#fbbf24';
  // Crumb outline (no randoms): ten near-round vertices
  var CRUMB_VERTICES = [1, 0.96, 1.02, 0.95, 1, 0.97, 1.03, 0.96, 1, 0.98];
  // Chocolate chips, hand-scattered so they don't read as a pattern: three
  // layouts of [x, y, radius] as fractions of the cookie radius; each cookie
  // picks one from its id (cookieChipLayout). Nothing is random at draw time.
  var COOKIE_CHIP_LAYOUTS = [
    [[-0.42, -0.30, 0.17], [0.15, -0.48, 0.14], [0.47, -0.05, 0.16], [-0.05, 0.08, 0.13],
      [-0.48, 0.33, 0.15], [0.22, 0.46, 0.17], [0.50, 0.40, 0.11]],
    [[-0.20, -0.52, 0.15], [0.35, -0.35, 0.17], [-0.52, -0.02, 0.14], [0.08, -0.02, 0.16],
      [0.52, 0.22, 0.13], [-0.28, 0.40, 0.17], [0.18, 0.50, 0.12]],
    [[0.02, -0.50, 0.16], [-0.45, -0.22, 0.13], [0.45, -0.28, 0.14], [-0.15, 0.15, 0.17],
      [0.30, 0.12, 0.15], [-0.40, 0.48, 0.14], [0.25, 0.50, 0.16]]
  ];
  // Darker charred chips on the burnt cookies, likewise scattered.
  var BURNT_CHIPS = [[-0.35, -0.28, 0.15], [0.30, -0.40, 0.13], [0.42, 0.15, 0.16], [-0.45, 0.30, 0.14], [0.0, 0.42, 0.12]];

  function cookieChipLayout(id) {
    var h = 0;
    for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) & 0xffff;
    return COOKIE_CHIP_LAYOUTS[h % COOKIE_CHIP_LAYOUTS.length];
  }

  // --- Holiday levels: Christmas --------------------------------------------
  // While a run is started with `holiday: 'xmas'` (ui.js decides: Christmas
  // week for players, any day for lead developers) a lone snowflake drifts
  // across the screen once. Catching it starts a one-level side quest that
  // runs on the cookie quest's machinery (state.quest with kind 'xmas'):
  // catch the falling presents before the clock runs out while snowflake
  // asteroids rain down. Same fields as QUEST_LEVELS; `rain` is the present
  // chance and `burnt` the snowflake-asteroid chance per play frame — on a
  // screen XMAS_LEVEL_WIDTH wide: both scale with the width (questWidthScale).
  //
  // It is a hard level: a blizzard of fast snowflakes, and a snowflake that
  // hits the ship does not dent the hull — it FREEZES one more part of it
  // (FREEZE_STAGES parts, see freezeShip). When the last part freezes the
  // ship is solid ice and crumbles to pieces (startShatterSequence): run
  // over. The ice melts when the level ends.
  var XMAS_LEVELS = [
    { name: 'BLIZZARD', duration: 2400, goal: 30, rain: 0.045, burnt: 0.1, asteroids: 0,
      hint: "CATCH 30 PRESENTS · DON'T FREEZE SOLID" }
  ];
  var XMAS_SNOW_SPEED = 1.3;   // snowflake asteroids fall this much faster than burnt cookies
  var XMAS_LEVEL_WIDTH = 800;  // the screen width `rain` and `burnt` are tuned for
  var FREEZE_STAGES = 5;       // snowflake hits that freeze a ship solid (its "lives" in the level)
  var ICE_SHARD_COUNT = 18;    // chunks a frozen ship crumbles into (3 columns x 6 rows)
  var ICE_SHARD_LIFE = 110;    // frames a chunk lasts once it has let go
  var ICE_SHARD_GRAVITY = 0.2; // px/frame^2
  var SHATTER_FRAMES = 150;    // the crumble plays for 2.5 s before game over
  // Corner distances of an ice chunk (x its size) and the frost line /
  // side bulges / cracks of the ice on a part-frozen ship. Fixed shapes:
  // nothing is random at draw time.
  var ICE_SHARD_RADII = [1, 0.7, 0.95, 0.6, 0.85];
  var ICE_FROST_LINE = [0.10, -0.14, 0.06, -0.10, 0.12, -0.06, 0.08];
  var ICE_SIDE_BULGE = [0, 0.10, -0.04, 0.08];
  var ICE_ICICLES = [[0.6, 0.3], [0.35, 0], [0.1, 0.42], [-0.2, 0], [-0.5, 0.26], [-0.75, 0]];
  var ICE_CRACKS = [
    [[-0.5, 0.15], [-0.2, 0.42], [-0.35, 0.74]],
    [[0.45, 0.1], [0.15, 0.46], [0.3, 0.82]],
    [[-0.2, 0.42], [0.15, 0.46]]
  ];
  var SNOW_COLOR = '#bae6fd'; // snowflake asteroids: debris, rings
  var SNOW_WHITE = '#f0f9ff'; // crystals, Christmas banners
  var SNOW_GLOW = '#38bdf8';
  // Wrapping paper as [box, bow outline, ribbon]; each present picks one
  // from its id (presentLook). Nothing is random at draw time.
  var PRESENT_LOOKS = [
    ['#ef4444', '#991b1b', '#fde68a'],
    ['#22c55e', '#166534', '#fecaca'],
    ['#3b82f6', '#1e40af', '#fde68a'],
    ['#f8fafc', '#94a3b8', '#ef4444']
  ];

  function presentLook(id) {
    var h = 0;
    for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) & 0xffff;
    return PRESENT_LOOKS[h % PRESENT_LOOKS.length];
  }

  // ---- The Santa Sleigh skin's art -------------------------------------
  // A side view, flying level to the right: Santa waving from a red and
  // gold sleigh, pulled by Rudolph and two pairs of reindeer. The sleigh
  // has no exhaust: instead the reindeer wear the equipped fire — armor for
  // Iron Forge, winged speed boots for the speed fires, and so on (see
  // sleighReindeerGear) — and a harness in the fire's color.
  //
  // santaSleighShapes(R, flame) returns the whole picture as a flat list of
  // shapes in local ship coordinates (R = ship radius), back to front:
  //   { d: [[op, numbers...]], fill, stroke, w, glow, blur, grad }
  // with ops M x y / L x y / Q cx cy x y / Z / C cx cy r (circle) /
  // E cx cy rx ry rotation (ellipse). A shape with `grad` is filled with
  // a gradient like a rocket's hull — { x0, y0, x1, y1, stops } runs the
  // evenly spaced colors from one point to the other — and `fill` is then
  // its middle tone. The game canvas (drawSantaSleigh) and
  // the Tailor cards (ui.js santaSleighSvg) both play this list, and the
  // iOS app's SleighArt.swift is a line-for-line twin (a test compares the
  // two lists), so the path strings below must stay identical there.
  var SLEIGH_OP_ARGS = { M: 2, L: 2, Q: 4, Z: 0, C: 3, E: 5 };
  var SLEIGH_TILT = 0;          // the team flies level (negative = climbing to the right)
  var SLEIGH_SIZE = 1.45;       // the whole picture, against the measures below
  var SLEIGH_LEAN = 0.35;       // how much of a rocket's steering lean the sleigh takes (drawShips)
  var SLEIGH_SCALE = 0.78;      // sleigh art units -> ship radii
  // The ice on a freezing sleigh lies along the team (drawShipIce): turned
  // so it creeps from the back of the sleigh to Rudolph, [half width, front
  // end, back end, sideways shift] in ship radii.
  var SLEIGH_ICE_TURN = Math.PI / 2 + SLEIGH_TILT;
  var SLEIGH_ICE = [1.55, -3.8, 3.5, -0.6];
  var SANTA_ZOOM = 1.5;
  // "HO!" pops up beside Santa when his sleigh loses a reindeer: where (in
  // ship radii from the ship's centre), its color and size.
  var SLEIGH_HO = [-2.1, -3, '#fde68a', 1.3];
  // Santa winks at a pilot who is getting far: once a run is this many
  // frames old (30 s), for SLEIGH_WINK_FRAMES out of every SLEIGH_WINK_EVERY.
  var SLEIGH_WINK_AFTER = 1800;
  var SLEIGH_WINK_EVERY = 480;
  var SLEIGH_WINK_FRAMES = 40;
  function sleighWinks(frame) {
    return frame >= SLEIGH_WINK_AFTER && (frame - SLEIGH_WINK_AFTER) % SLEIGH_WINK_EVERY < SLEIGH_WINK_FRAMES;
  }
  // Santa has one reindeer per life (SLEIGH_REINDEER, the Christmas level's
  // FREEZE_STAGES): the team thins out as the hull is damaged or the ship
  // freezes — a fifth of the hull, or one frozen part, per reindeer — and
  // each one lost drops out of the sky (dropFromSleigh). They are numbered
  // back to front: 0 and 2 the far-side partners, 1 and 3 the near ones,
  // 4 Rudolph, who goes last; SLEIGH_REINDEER itself stands for the sleigh
  // with Santa, which falls when the hull is destroyed.
  var SLEIGH_REINDEER = 5;
  function sleighTeamLeft(health, frozen) {
    var byHull = Math.ceil(Math.max(0, health) * SLEIGH_REINDEER / 100);
    var byIce = SLEIGH_REINDEER - Math.ceil(frozen * SLEIGH_REINDEER / FREEZE_STAGES);
    return Math.max(0, Math.min(SLEIGH_REINDEER, byHull, byIce));
  }
  // Where piece `kind` rides, in ship radii from the ship's centre.
  function sleighSlot(kind) {
    if (kind >= SLEIGH_REINDEER) return [-1.45 * SLEIGH_SIZE, 0.05 * SLEIGH_SIZE];
    if (kind === SLEIGH_REINDEER - 1) return [SLEIGH_TEAM[2][0] * SLEIGH_SIZE, SLEIGH_TEAM[2][1] * SLEIGH_SIZE];
    var i = kind >> 1, far = kind % 2 === 0;
    return [(SLEIGH_TEAM[i][0] + (far ? 0.14 : 0)) * SLEIGH_SIZE, (SLEIGH_TEAM[i][1] - (far ? 0.17 : 0)) * SLEIGH_SIZE];
  }
  // A piece that drops out of the sky: it hops (vy), drifts back (vx, a
  // little more for each kind), tumbles (spin) and falls (gravity).
  var SLEIGH_FALL = { vx: -1.2, vxStep: -0.3, vy: -3.2, gravity: 0.22, spin: 0.09 };
  // A reindeer that comes back (enough treats repaired the hull, or the
  // ship thawed): it runs up from below the screen — starting `startX`
  // beside its place and `startY` under the bottom edge, `speed` pixels a
  // frame, leaning `lean` — then eats treats at its place for `eat` frames
  // (one treat every `bite`) and is back on the reins.
  // It trots: `step` frames in each pose, hopping `hop` ship radii.
  var SLEIGH_RETURN = { speed: 5, startX: -260, startY: 40, lean: -0.55, eat: 54, bite: 18, step: 7, hop: 0.22 };
  var REINDEER_SCALE = 0.55;    // reindeer art units -> ship radii
  // The team, back to front: [x, y, lean] along the flight line (in ship
  // radii, before SLEIGH_SIZE and the tilt). The last one is Rudolph, who
  // flies alone.
  var SLEIGH_TEAM = [[0.15, 0.1, 0.14], [1.02, 0.02, 0.06], [1.9, -0.1, -0.04]];
  // Hoof positions on one reindeer: far front, far hind, near front, near hind
  var REINDEER_HOOVES = [[0.96, 0.46], [-1.0, 0.5], [0.68, 0.58], [-1.06, 0.34]];
  // ... and its legs in that leap, in the same order
  var REINDEER_LEGS = ['M 0.44 0.1 L 0.88 0.2 L 0.96 0.46', 'M -0.44 0.1 L -0.72 0.4 L -1 0.5',
    'M 0.36 0.14 L 0.74 0.32 L 0.68 0.58', 'M -0.38 0.14 L -0.76 0.36 L -1.06 0.34'];
  // The other step of a trot (legs gathered under the body): a reindeer
  // coming back to the sleigh switches between the two poses.
  var REINDEER_TROT_HOOVES = [[0.2, 0.62], [-0.16, 0.6], [0.5, 0.66], [-0.52, 0.66]];
  var REINDEER_TROT_LEGS = ['M 0.44 0.1 L 0.4 0.4 L 0.2 0.62', 'M -0.44 0.1 L -0.24 0.36 L -0.16 0.6',
    'M 0.36 0.14 L 0.56 0.4 L 0.5 0.66', 'M -0.38 0.14 L -0.58 0.4 L -0.52 0.66'];
  var SLEIGH_RAINBOW = ['#ef4444', '#f59e0b', '#fde047', '#22c55e', '#3b82f6', '#a855f7'];
  var SLEIGH_RAINBOW_STRIPES = [
    'M -0.35 -0.31 L -0.255 -0.33 L -0.255 0.08 L -0.35 0.08 Z',
    'M -0.255 -0.33 L -0.16 -0.34 L -0.16 0.08 L -0.255 0.08 Z',
    'M -0.16 -0.34 L -0.065 -0.35 L -0.065 0.08 L -0.16 0.08 Z',
    'M -0.065 -0.35 L 0.03 -0.34 L 0.03 0.08 L -0.065 0.08 Z',
    'M 0.03 -0.34 L 0.125 -0.33 L 0.125 0.08 L 0.03 0.08 Z',
    'M 0.125 -0.33 L 0.22 -0.31 L 0.22 0.08 L 0.125 0.08 Z'
  ];
  var SLEIGH_BLANKET = 'M -0.35 -0.31 Q -0.06 -0.39 0.22 -0.31 L 0.22 0.08 L -0.35 0.08 Z';
  var SLEIGH_RUNNER = 'M -1 0.42 Q -1.04 0.62 -0.8 0.62 L 0.7 0.62 Q 1.2 0.62 1.16 0.2 Q 1.12 0.02 0.96 0.1';
  var SLEIGH_BODY = 'M -0.94 -0.86 Q -1.2 -0.2 -0.72 0.34 L 0.5 0.34 Q 1 0.34 1.04 -0.3 ' +
    'Q 1.04 -0.62 0.86 -0.64 Q 0.78 -0.28 0.5 -0.12 L -0.5 -0.12 Q -0.74 -0.16 -0.8 -0.86 Z';

  // The color a fire lends the reindeer's harness and gear.
  function sleighGearColor(flame) {
    if (!flame) return '#dc2626';
    if (flame.animatedPal) return '#a855f7';
    if (flame.glow) return flame.glow;
    if (flame.style === 'blue') return '#60a5fa';
    if (flame.style === 'jet') return '#22d3ee';
    if (flame.style === 'rings') return (flame.ringColors && flame.ringColors[0]) || '#fb923c';
    if (flame.style === 'smoke') return (flame.smokeColors && flame.smokeColors[0]) || '#94a3b8';
    if (flame.style === 'stars') return flame.starColor || '#fde047';
    return '#dc2626';
  }

  // `card` asks for the close-up the Tailor card and the home screen show
  // instead of the whole team: Santa in his sleigh with Rudolph leaping
  // above, laid out for a portrait card 4 R wide and 6.4 R tall.
  // Options: `wink` closes Santa's eye and adds a twinkle beside his hat;
  // `team` is how many reindeer are left (the rear ones go first); `solo`
  // asks for one piece alone about its own centre, as it falls (a reindeer
  // by number, or SLEIGH_REINDEER for the sleigh with Santa); `trot` draws
  // that reindeer in the other step of its trot.
  function santaSleighShapes(R, flame, opts) {
    var card = !!(opts && opts.card), wink = !!(opts && opts.wink);
    var team = opts && opts.team !== undefined ? opts.team : SLEIGH_REINDEER;
    var solo = opts && opts.solo !== undefined ? opts.solo : -1;
    var trot = !!(opts && opts.trot);
    var hooves = trot ? REINDEER_TROT_HOOVES : REINDEER_HOOVES;
    var legs = trot ? REINDEER_TROT_LEGS : REINDEER_LEGS;
    var shapes = [];
    var st = { k: R, a: 0, x: 0, y: 0 };
    var stack = [];
    var power = (flame && flame.power) || null;
    var rainbow = !!(flame && flame.animatedPal);
    var gear = sleighGearColor(flame);
    var i;

    // Enters a frame at (x, y) of the current one, turned and scaled.
    function push(x, y, rot, scale) {
      var c = Math.cos(st.a), s = Math.sin(st.a);
      stack.push(st);
      st = { k: st.k * scale, a: st.a + rot, x: st.x + st.k * (x * c - y * s), y: st.y + st.k * (x * s + y * c) };
    }
    function pop() { st = stack.pop(); }
    // Enlarges what follows about the point (x, y); unzoom() ends it.
    function zoom(x, y, scale) { push(x, y, 0, scale); push(-x, -y, 0, 1); }
    function unzoom() { pop(); pop(); }
    function add(fill, stroke, w, path, glow, blur, grad) {
      var c = Math.cos(st.a), s = Math.sin(st.a);
      var px = function (x, y) { return st.x + st.k * (x * c - y * s); };
      var py = function (x, y) { return st.y + st.k * (x * s + y * c); };
      var t = path.split(' ');
      var d = [];
      var n = 0;
      while (n < t.length) {
        var op = t[n];
        var argc = SLEIGH_OP_ARGS[op];
        var v = [];
        for (var j = 1; j <= argc; j++) v.push(parseFloat(t[n + j]));
        n += argc + 1;
        if (op === 'Z') d.push(['Z']);
        else if (op === 'C') d.push(['C', px(v[0], v[1]), py(v[0], v[1]), v[2] * st.k]);
        else if (op === 'E') d.push(['E', px(v[0], v[1]), py(v[0], v[1]), v[2] * st.k, v[3] * st.k, v[4] + st.a]);
        else if (op === 'Q') d.push(['Q', px(v[0], v[1]), py(v[0], v[1]), px(v[2], v[3]), py(v[2], v[3])]);
        else d.push([op, px(v[0], v[1]), py(v[0], v[1])]);
      }
      shapes.push({
        d: d, fill: fill, stroke: stroke, w: w * st.k, glow: glow || null, blur: blur || 0,
        grad: grad ? { x0: px(grad[0], grad[1]), y0: py(grad[0], grad[1]), x1: px(grad[2], grad[3]), y1: py(grad[2], grad[3]), stops: grad[4] } : null
      });
    }
    // A gradient fill: `stops` run from (x0, y0) to (x1, y1) of this frame.
    function shade(stops, x0, y0, x1, y1, path, glow, blur) {
      add(stops[stops.length >> 1], null, 0, path, glow || null, blur || 0, [x0, y0, x1, y1, stops]);
    }
    function fill(color, path) { add(color, null, 0, path, null, 0); }
    function stroke(color, w, path) { add(null, color, w, path, null, 0); }
    function both(color, line, w, path) { add(color, line, w, path, null, 0); }

    // One reindeer in mid-leap, facing right (its own frame: the body is
    // 1.24 long). `far` ones are the darker partners on the other side.
    function reindeer(far, redNose) {
      // (a storybook reindeer: bright coat, cream throat and belly, white
      // spots, a big head with big eyes, a dark bridle and brown antlers)
      var coat = far ? '#cf6f1c' : '#f28c28';
      var shade2 = far ? '#a85410' : '#d96f14';
      var light = far ? '#e08a35' : '#fbb45c';
      var cream = far ? '#e3c592' : '#fdebc8';
      var horn = far ? '#5c3716' : '#7a4a21';
      stroke(shade2, 0.13, legs[0]);                                // far front leg
      stroke(shade2, 0.13, legs[1]);                                // far hind leg
      stroke(horn, 0.07, 'M 0.74 -0.9 Q 0.86 -1.1 0.8 -1.3 M 0.82 -1.06 L 0.96 -1.2 M 0.81 -1.18 L 0.7 -1.3'); // far antler
      fill(cream, 'E -0.62 -0.14 0.14 0.09 -0.5');                  // tail
      stroke(coat, 0.14, legs[2]);                                  // near front leg
      stroke(coat, 0.14, legs[3]);                                  // near hind leg
      for (var h = 0; h < hooves.length; h++) {
        fill('#3b2412', 'C ' + hooves[h][0] + ' ' + hooves[h][1] + ' 0.085');
      }
      // body: lit from above, and the near ones glow in the fire's color
      shade([light, coat, shade2], 0, -0.3, 0, 0.3, 'E 0 0 0.62 0.3 0', far ? null : gear, 9);
      fill(cream, 'E 0.02 0.17 0.42 0.1 0');                        // cream belly
      if (!far) {
        fill('#fff7e6', 'C -0.44 -0.12 0.04');                      // white spots on the back
        fill('#fff7e6', 'C -0.3 -0.2 0.035');
        fill('#fff7e6', 'C -0.14 -0.14 0.035');
        fill('#fff7e6', 'C 0.02 -0.21 0.035');
        fill('#fff7e6', 'C -0.28 -0.04 0.03');
        fill('#fff7e6', 'C 0.12 -0.1 0.03');
      }
      shade([light, coat, shade2], 0.4, -0.5, 0.78, -0.2, 'M 0.3 -0.22 L 0.56 -0.74 L 0.82 -0.56 L 0.6 0.1 Z'); // neck
      fill(cream, 'M 0.8 -0.54 L 0.61 0.08 Q 0.5 0 0.5 -0.2 L 0.68 -0.6 Z'); // cream throat
      stroke(horn, 0.08, 'M 0.62 -0.9 Q 0.5 -1.12 0.56 -1.36 M 0.54 -1.1 L 0.38 -1.2 M 0.54 -1.24 L 0.68 -1.38 M 0.55 -1.3 L 0.42 -1.42'); // antler
      fill(shade2, 'E 0.5 -0.9 0.19 0.085 -0.45');                  // ear
      fill(far ? '#c98f7c' : '#f9c1ad', 'E 0.5 -0.905 0.12 0.045 -0.45');
      shade([light, coat, shade2], 0.78, -0.94, 0.86, -0.5, 'E 0.82 -0.72 0.3 0.215 0.25'); // a big head
      fill(cream, 'E 1 -0.63 0.15 0.115 0.3');                      // muzzle
      fill(cream, 'C 0.85 -0.8 0.095');                             // a big eye
      fill('#1c1009', 'C 0.86 -0.8 0.068');
      fill('#ffffff', 'C 0.885 -0.825 0.024');
      stroke('#3b2412', 0.035, 'M 0.97 -0.77 Q 1.02 -0.64 0.99 -0.51 M 0.98 -0.68 L 0.6 -0.74'); // bridle
      if (redNose) {
        add('#ef4444', null, 0, 'C 1.11 -0.61 0.11', '#ef4444', 8);
        fill('#fecaca', 'C 1.08 -0.645 0.035');
      } else {
        fill('#6b3a1e', 'C 1.11 -0.61 0.09');
        fill('#a8693f', 'C 1.09 -0.64 0.03');
      }
    }

    // What a reindeer wears: the harness in the fire's color with a gold
    // bell, plus one item for the fire's power (or a saddle blanket in the
    // fire's color when it has none).
    function reindeerGear() {
      var h;
      stroke(gear, 0.15, 'M 0.26 -0.27 Q 0.4 0 0.3 0.27');          // a wide collar ...
      fill('#fbbf24', 'C 0.3 -0.16 0.035');                         // ... studded with little bells
      fill('#fbbf24', 'C 0.335 -0.03 0.035');
      fill('#fbbf24', 'C 0.335 0.1 0.035');
      shade(['#fef3c7', '#fbbf24', '#b45309'], 0.3, 0.23, 0.38, 0.37, 'C 0.34 0.3 0.075'); // and a big one
      fill('#78350f', 'C 0.34 0.33 0.022');
      if (power === 'armor') {
        // Steel barding, a neck plate and a plumed helmet
        both('#94a3b8', '#e2e8f0', 0.04, 'M -0.56 -0.2 Q -0.1 -0.44 0.42 -0.26 L 0.46 0.1 Q 0 0.24 -0.58 0.06 Z');
        stroke('#475569', 0.035, 'M -0.2 -0.31 L -0.2 0.13 M 0.14 -0.31 L 0.14 0.15');
        fill('#e2e8f0', 'C -0.38 -0.08 0.04');
        fill('#e2e8f0', 'C -0.03 -0.1 0.04');
        fill('#e2e8f0', 'C 0.3 -0.08 0.04');
        both('#94a3b8', '#e2e8f0', 0.035, 'M 0.38 -0.3 L 0.56 -0.66 L 0.76 -0.52 L 0.62 -0.12 Z');
        fill(gear, 'M 0.68 -0.92 Q 0.5 -1.24 0.3 -1.02 Q 0.5 -1.04 0.6 -0.84 Z');
        both('#94a3b8', '#e2e8f0', 0.035, 'M 0.54 -0.72 Q 0.64 -1 0.94 -0.86 L 1.02 -0.7 L 0.72 -0.64 Z');
        stroke('#0f172a', 0.045, 'M 0.78 -0.79 L 0.93 -0.76');
      } else if (power === 'fast') {
        // Winged speed boots on every hoof
        for (h = 0; h < hooves.length; h++) {
          push(hooves[h][0], hooves[h][1], 0, 1.4);
          if (h >= 2) fill('#f8fafc', 'M -0.08 -0.1 L -0.44 -0.32 L -0.3 -0.15 L -0.46 -0.15 L -0.3 -0.04 L -0.42 0.02 L -0.1 0.03 Z');
          both(gear, '#1e293b', 0.03, 'M -0.11 -0.17 L 0.08 -0.17 L 0.1 -0.02 L 0.23 0.04 L 0.23 0.1 L -0.11 0.1 Z');
          pop();
        }
      } else if (power === 'slow') {
        // A snail shell on the back
        both('#d97706', '#78350f', 0.045, 'C -0.06 -0.44 0.28');
        stroke('#78350f', 0.045, 'M -0.06 -0.44 Q 0.08 -0.52 0.04 -0.38 Q -0.04 -0.28 -0.18 -0.38 Q -0.26 -0.56 -0.06 -0.62');
      } else if (power === 'fragile') {
        // Half an eggshell for a hat
        zoom(0.76, -0.8, 1.4);
        both('#fffbeb', '#a8a29e', 0.03, 'M 0.56 -0.8 Q 0.58 -1.14 0.8 -1.12 Q 1.02 -1.1 1 -0.8 L 0.92 -0.9 L 0.85 -0.8 L 0.78 -0.9 L 0.7 -0.8 L 0.63 -0.9 Z');
        stroke('#a8a29e', 0.03, 'M 0.74 -1.1 L 0.8 -1 L 0.74 -0.94');
        unzoom();
      } else if (power === 'spin') {
        // A propeller beanie
        zoom(0.76, -0.8, 1.45);
        fill(gear, 'M 0.58 -0.82 Q 0.76 -1.1 0.98 -0.8 Z');
        stroke('#e2e8f0', 0.04, 'M 0.78 -0.96 L 0.78 -1.12');
        fill('#fbbf24', 'E 0.62 -1.13 0.17 0.055 0.15');
        fill('#ef4444', 'E 0.94 -1.13 0.17 0.055 -0.15');
        fill('#f8fafc', 'C 0.78 -1.12 0.045');
        unzoom();
      } else if (power === 'wobble') {
        // Dizzy: a swirl and two stars over the head
        zoom(0.78, -1.1, 1.3);
        stroke(gear, 0.05, 'M 0.78 -1.22 Q 0.9 -1.3 0.92 -1.18 Q 0.9 -1.04 0.74 -1.08 Q 0.58 -1.16 0.66 -1.32 Q 0.8 -1.48 1 -1.38');
        fill('#fde047', 'C 0.46 -1.34 0.05');
        fill('#fde047', 'C 1.12 -1.12 0.045');
        unzoom();
      } else if (power === 'mirror') {
        // Mirrored shades
        zoom(0.82, -0.76, 1.45);
        stroke('#0f172a', 0.04, 'M 0.7 -0.84 L 0.54 -0.88');
        both('#e0f2fe', gear, 0.035, 'M 0.68 -0.87 L 1 -0.8 L 0.95 -0.66 L 0.7 -0.71 Z');
        stroke('#0f172a', 0.035, 'M 0.76 -0.82 L 0.84 -0.72');
        unzoom();
      } else if (power === 'tiny') {
        // A little bow between the ears
        zoom(0.66, -0.86, 1.6);
        fill(gear, 'M 0.66 -0.92 L 0.48 -1.08 L 0.48 -0.8 Z');
        fill(gear, 'M 0.66 -0.92 L 0.84 -1.1 L 0.86 -0.82 Z');
        fill('#fdf2f8', 'C 0.66 -0.92 0.055');
        unzoom();
      } else if (power === 'giant') {
        // A spiked collar
        zoom(0.58, -0.38, 1.35);
        stroke('#1f2937', 0.13, 'M 0.42 -0.46 L 0.74 -0.3');
        fill('#e5e7eb', 'M 0.4 -0.54 L 0.2 -0.66 L 0.4 -0.4 Z');
        fill('#e5e7eb', 'M 0.76 -0.36 L 0.96 -0.3 L 0.78 -0.22 Z');
        fill('#e5e7eb', 'C 0.5 -0.42 0.04');
        fill('#e5e7eb', 'C 0.59 -0.375 0.04');
        fill('#e5e7eb', 'C 0.68 -0.33 0.04');
        unzoom();
      } else if (power === 'bouncy') {
        // Springs under every hoof
        for (h = 0; h < hooves.length; h++) {
          push(hooves[h][0], hooves[h][1], 0, 1.3);
          stroke('#cbd5e1', 0.045, 'M 0 0.06 L 0.09 0.11 L -0.09 0.17 L 0.09 0.23 L -0.09 0.29 L 0 0.34');
          fill(gear, 'E 0 0.37 0.13 0.045 0');
          pop();
        }
      } else if (power === 'magnet') {
        // A horseshoe magnet strapped to the back
        stroke('#dc2626', 0.12, 'M -0.22 -0.74 L -0.22 -0.5 Q -0.22 -0.3 -0.02 -0.3 Q 0.18 -0.3 0.18 -0.5 L 0.18 -0.74');
        stroke('#e5e7eb', 0.12, 'M -0.22 -0.76 L -0.22 -0.68');
        stroke('#e5e7eb', 0.12, 'M 0.18 -0.76 L 0.18 -0.68');
      } else if (power === 'lucky') {
        // A night-blue blanket with a gold star
        both('#1e3a8a', '#fbbf24', 0.04, SLEIGH_BLANKET);
        push(-0.07, -0.12, 0, 1);
        fill(gear, 'M 0 -0.16 L 0.037 -0.052 L 0.152 -0.049 L 0.061 0.02 L 0.094 0.129 L 0 0.064 ' +
          'L -0.094 0.129 L -0.061 0.02 L -0.152 -0.049 L -0.037 -0.052 Z');
        pop();
      } else if (power === 'jackpot') {
        // A crown, and a blanket with a gold coin
        both('#15803d', '#fbbf24', 0.04, SLEIGH_BLANKET);
        fill('#fbbf24', 'C -0.07 -0.12 0.13');
        stroke('#b45309', 0.03, 'C -0.07 -0.12 0.075');
        zoom(0.76, -0.8, 1.45);
        both('#fbbf24', '#b45309', 0.03, 'M 0.6 -0.84 L 0.55 -1.12 L 0.68 -0.99 L 0.76 -1.18 L 0.85 -0.99 L 0.98 -1.1 L 0.95 -0.82 Z');
        unzoom();
      } else if (rainbow) {
        for (h = 0; h < SLEIGH_RAINBOW_STRIPES.length; h++) fill(SLEIGH_RAINBOW[h], SLEIGH_RAINBOW_STRIPES[h]);
        stroke('#f8fafc', 0.04, SLEIGH_BLANKET);
      }
    }

    // --- The sleigh, with Santa and the sack (its own frame) ---
    function sleighAndSanta() {
      both('#3b82f6', '#1d4ed8', 0.03, 'M -0.9 -1.1 L -0.7 -1.2 L -0.62 -0.98 L -0.82 -0.9 Z'); // presents
      stroke('#fde047', 0.04, 'M -0.8 -1.15 L -0.72 -0.94');
      both('#fbbf24', '#b45309', 0.03, 'M -0.62 -1.22 L -0.4 -1.18 L -0.44 -0.94 L -0.66 -0.98 Z');
      stroke('#dc2626', 0.04, 'M -0.51 -1.2 L -0.55 -0.96');
      stroke('#f8fafc', 0.05, 'M -0.98 -0.98 L -0.98 -1.2 Q -0.98 -1.3 -0.9 -1.28');  // a candy cane
      shade(['#b98248', '#8b5a2b', '#5c3a1e'], -0.9, -1, -0.34, -0.34,
        'M -0.97 -0.3 Q -1.14 -0.8 -0.84 -1 Q -0.6 -1.1 -0.4 -0.96 Q -0.18 -0.74 -0.28 -0.3 Z'); // the brown sack
      stroke('#4a2e16', 0.04, 'M -0.97 -0.3 Q -1.14 -0.8 -0.84 -1 Q -0.6 -1.1 -0.4 -0.96 Q -0.18 -0.74 -0.28 -0.3 Z');
      stroke('#4a2e16', 0.03, 'M -0.72 -0.84 Q -0.78 -0.6 -0.7 -0.36 M -0.52 -0.84 Q -0.44 -0.62 -0.47 -0.38'); // its folds
      stroke('#fbbf24', 0.05, 'M -0.88 -0.93 Q -0.62 -0.86 -0.4 -0.92');            // its tie
      zoom(0.1, -0.15, SANTA_ZOOM);                                                 // Santa, larger than life
      fill('#f8fafc', 'E -0.04 -0.8 0.09 0.15 0');                                  // hair at the back
      shade(['#f87171', '#dc2626', '#991b1b'], 0, -0.76, 0, -0.1,
        'M -0.24 -0.08 Q -0.3 -0.6 0 -0.72 Q 0.34 -0.76 0.4 -0.42 L 0.4 -0.08 Z', '#ef4444', 8); // coat
      stroke('#991b1b', 0.025, 'M -0.1 -0.56 Q -0.16 -0.36 -0.14 -0.14');           // its fold
      stroke('#cbd5e1', 0.12, 'M 0.3 -0.66 Q 0.36 -0.4 0.35 -0.12');                // fur down the front
      stroke('#ffffff', 0.085, 'M 0.3 -0.66 Q 0.36 -0.4 0.35 -0.12');
      stroke('#1c1917', 0.09, 'M -0.22 -0.24 L 0.38 -0.24');                        // belt and buckle
      both('#fbbf24', '#b45309', 0.02, 'M 0.17 -0.32 L 0.32 -0.32 L 0.32 -0.16 L 0.17 -0.16 Z');
      fill('#1c1917', 'M 0.21 -0.28 L 0.28 -0.28 L 0.28 -0.2 L 0.21 -0.2 Z');
      fill('#e8b08c', 'C -0.03 -0.86 0.05');                                        // ear
      shade(['#fbd9bd', '#f5c9a6', '#e8b08c'], 0.14, -1.05, 0.14, -0.67, 'C 0.14 -0.86 0.19'); // face
      fill('#cbd5e1', 'M -0.07 -0.86 Q -0.15 -0.58 -0.01 -0.47 Q 0.04 -0.37 0.14 -0.41 Q 0.22 -0.33 0.31 -0.43 Q 0.45 -0.48 0.42 -0.64 Q 0.45 -0.76 0.37 -0.86 Q 0.26 -0.74 0.16 -0.76 Q 0.06 -0.74 -0.07 -0.86 Z'); // beard
      fill('#ffffff', 'M -0.05 -0.86 Q -0.12 -0.6 0 -0.5 Q 0.04 -0.4 0.14 -0.44 Q 0.22 -0.36 0.3 -0.46 Q 0.42 -0.5 0.4 -0.64 Q 0.42 -0.76 0.36 -0.84 Q 0.26 -0.74 0.16 -0.76 Q 0.06 -0.74 -0.05 -0.86 Z');
      stroke('#cbd5e1', 0.022, 'M 0.02 -0.62 Q 0.08 -0.54 0.14 -0.6 M 0.18 -0.56 Q 0.24 -0.48 0.3 -0.56 M 0.06 -0.52 Q 0.12 -0.46 0.16 -0.5'); // its curls
      fill('#7f1d1d', 'M 0.16 -0.75 Q 0.25 -0.6 0.34 -0.75 Z');                     // a laughing mouth
      fill('#fb7185', 'E 0.25 -0.69 0.045 0.022 0');
      both('#ffffff', '#cbd5e1', 0.012, 'M 0.24 -0.8 Q 0.34 -0.84 0.4 -0.74 Q 0.3 -0.72 0.24 -0.76 Q 0.16 -0.7 0.06 -0.74 Q 0.12 -0.84 0.24 -0.8 Z'); // moustache
      fill('#f79a94', 'C 0.1 -0.83 0.05');                                          // rosy cheeks
      fill('#f79a94', 'C 0.35 -0.84 0.04');
      fill('#f08c84', 'C 0.27 -0.84 0.055');                                        // nose
      fill('#fde4df', 'C 0.255 -0.86 0.018');
      if (wink) {
        fill('#1c1009', 'C 0.16 -0.92 0.032');                                      // (a wink: one eye pops open)
        fill('#ffffff', 'C 0.17 -0.93 0.011');
      } else {
        stroke('#1c1009', 0.024, 'M 0.11 -0.9 Q 0.16 -0.965 0.21 -0.9');            // eyes shut with laughing
      }
      stroke('#1c1009', 0.022, 'M 0.265 -0.905 Q 0.305 -0.96 0.345 -0.905');
      stroke('#f8fafc', 0.035, 'M 0.1 -0.99 Q 0.16 -1.03 0.21 -0.99 M 0.26 -0.995 Q 0.31 -1.03 0.35 -0.985'); // eyebrows
      shade(['#f87171', '#dc2626', '#991b1b'], 0, -1.3, 0, -0.96,
        'M 0.35 -0.98 Q 0.3 -1.3 0.02 -1.28 Q -0.22 -1.26 -0.36 -1.06 Q -0.14 -1.14 -0.07 -0.96 Z'); // hat
      stroke('#991b1b', 0.02, 'M 0.16 -1.22 Q -0.06 -1.21 -0.2 -1.12');             // its fold
      stroke('#cbd5e1', 0.135, 'M -0.07 -0.97 Q 0.14 -1.07 0.35 -0.98');            // fur brim
      stroke('#ffffff', 0.1, 'M -0.07 -0.97 Q 0.14 -1.07 0.35 -0.98');
      fill('#cbd5e1', 'C -0.38 -1.04 0.1');                                         // pompom
      fill('#ffffff', 'C -0.385 -1.05 0.082');
      stroke('#991b1b', 0.18, 'M 0.1 -0.42 L 0.46 -0.32');                          // arm on the reins
      stroke('#dc2626', 0.14, 'M 0.1 -0.42 L 0.46 -0.32');
      stroke('#ffffff', 0.17, 'M 0.42 -0.33 L 0.44 -0.325');
      fill('#e8b08c', 'C 0.52 -0.3 0.085');                                         // its hand
      fill('#f5c9a6', 'C 0.515 -0.31 0.07');
      stroke('#7f1d1d', 0.2, 'M 0.24 -0.5 L 0.64 -0.86');                           // the arm held out
      stroke('#dc2626', 0.16, 'M 0.24 -0.5 L 0.64 -0.86');
      stroke('#f87171', 0.04, 'M 0.25 -0.56 L 0.58 -0.86');
      stroke('#ffffff', 0.2, 'M 0.63 -0.85 L 0.66 -0.88');
      stroke('#f5c9a6', 0.055, 'M 0.76 -0.98 L 0.9 -1.14 M 0.78 -0.96 L 0.96 -1.04 M 0.74 -1 L 0.8 -1.18 M 0.72 -0.98 L 0.66 -1.12'); // an open hand
      fill('#f5c9a6', 'C 0.75 -0.96 0.1');
      fill('#e8b08c', 'C 0.74 -0.95 0.04');
      if (wink) {                                                                   // the wink's twinkle
        push(0.5, -1.22, 0, 1);
        add('#fef9c3', null, 0, 'M 0 -0.24 Q 0.03 -0.03 0.24 0 Q 0.03 0.03 0 0.24 Q -0.03 0.03 -0.24 0 Q -0.03 -0.03 0 -0.24 Z', '#fde047', 10);
        fill('#ffffff', 'C 0 0 0.05');
        pop();
      }
      unzoom();
      stroke('#b45309', 0.13, SLEIGH_RUNNER);                                       // runner: a gold tube
      stroke('#fbbf24', 0.08, SLEIGH_RUNNER);
      stroke('#fef3c7', 0.025, SLEIGH_RUNNER);
      stroke('#b45309', 0.1, 'M -0.5 0.34 L -0.5 0.62 M 0.35 0.34 L 0.35 0.62');
      stroke('#fbbf24', 0.06, 'M -0.5 0.34 L -0.5 0.62 M 0.35 0.34 L 0.35 0.62');
      shade(['#f87171', '#dc2626', '#991b1b'], 0, -0.86, 0, 0.3, SLEIGH_BODY, '#ef4444', 14);
      fill('#7f1d1d', 'M -0.87 0.16 L 0.9 0.16 Q 0.8 0.34 0.5 0.34 L -0.72 0.34 Z'); // lower panel
      stroke('#fbbf24', 0.035, 'M -0.87 0.16 L 0.9 0.16');
      stroke('#fecaca', 0.04, 'M -0.92 -0.6 Q -0.98 -0.16 -0.72 0.06');             // shine on the back
      stroke('#fbbf24', 0.06, SLEIGH_BODY);
      stroke('#fef3c7', 0.018, SLEIGH_BODY);
      stroke('#fbbf24', 0.07, 'M -0.8 -0.86 Q -0.74 -1.06 -0.92 -1.04 Q -1.06 -0.98 -0.98 -0.86 Q -0.9 -0.78 -0.86 -0.9'); // gold scrolls
      stroke('#fbbf24', 0.06, 'M 0.86 -0.64 Q 0.7 -0.8 0.86 -0.86 Q 1 -0.84 0.95 -0.72');
      stroke('#fde68a', 0.04, 'M -0.56 0.04 Q -0.36 -0.1 -0.2 0.02 Q -0.1 0.1 -0.04 0 Q 0 -0.08 -0.08 -0.06 ' +
        'M 0.08 0.04 Q 0.28 -0.1 0.44 0.02 Q 0.54 0.1 0.6 0 Q 0.64 -0.08 0.56 -0.06');  // gold filigree
      fill('#fde68a', 'C -0.5 0.25 0.035');                                         // studs
      fill('#fde68a', 'C 0 0.25 0.035');
      fill('#fde68a', 'C 0.5 0.25 0.035');
    }

    if (card) {
      // Reins from Santa's mitten up to Rudolph's harness, then the two
      stroke('#3b2412', 0.055, 'M 0.86 1.28 Q 1.7 0.3 0.64 -1.1');
      push(-0.16, 1.8, 0, 1.4);
      sleighAndSanta();
      pop();
      push(0.3, -1.35, -0.08, 1.05);
      reindeer(false, true);
      reindeerGear();
      pop();
      return shapes;
    }

    if (solo >= 0) {
      // One piece alone, about its own centre
      push(0, 0, 0, SLEIGH_SIZE);
      if (solo >= SLEIGH_REINDEER) {
        push(0, 0, 0, SLEIGH_SCALE);
        sleighAndSanta();
      } else {
        push(0, 0, 0, REINDEER_SCALE);
        if (solo < SLEIGH_REINDEER - 1 && solo % 2 === 0) {
          reindeer(true, false);
          stroke(gear, 0.15, 'M 0.26 -0.27 Q 0.4 0 0.3 0.27');
        } else {
          reindeer(false, solo === SLEIGH_REINDEER - 1);
          reindeerGear();
        }
      }
      pop();
      pop();
      return shapes;
    }

    var gone = SLEIGH_REINDEER - team;  // the reindeer numbered below this have fallen
    push(0, 0, SLEIGH_TILT, SLEIGH_SIZE);
    push(-1.45, 0.05, 0, SLEIGH_SCALE);
    sleighAndSanta();
    pop();

    // --- Reins: Santa's mitten -> each harness -> Rudolph ---
    if (team > 0) {
      stroke('#3b2412', 0.055, 'M -0.88 -0.24 Q -0.4 -0.3 0.25 -0.06 L 1.12 -0.12 L 2 -0.24');
    }

    // --- The team: the far-side partners first, then the near side ---
    for (i = 0; i < SLEIGH_TEAM.length - 1; i++) {
      if (i * 2 < gone) continue;
      push(SLEIGH_TEAM[i][0] + 0.14, SLEIGH_TEAM[i][1] - 0.17, SLEIGH_TEAM[i][2], REINDEER_SCALE);
      reindeer(true, false);
      stroke(gear, 0.15, 'M 0.26 -0.27 Q 0.4 0 0.3 0.27');
      pop();
    }
    for (i = 0; i < SLEIGH_TEAM.length; i++) {
      if (Math.min(i * 2 + 1, SLEIGH_REINDEER - 1) < gone) continue;
      push(SLEIGH_TEAM[i][0], SLEIGH_TEAM[i][1], SLEIGH_TEAM[i][2], REINDEER_SCALE);
      reindeer(false, i === SLEIGH_TEAM.length - 1);
      reindeerGear();
      pop();
    }

    pop();
    return shapes;
  }

  var MOVE_KEYS = [
    'w', 'a', 's', 'd', 'W', 'A', 'S', 'D', 'KeyW', 'KeyA', 'KeyS', 'KeyD',
    'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Up', 'Left', 'Down', 'Right'
  ];

  var PREVENT_DEFAULT_KEYS = [
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' ', 'Up', 'Down', 'Left', 'Right'
  ];

  function randomId() {
    return Math.random().toString(36);
  }

  function createGame(canvas, callbacks) {
    var ctx = canvas.getContext('2d');

    var handlers = {
      onGameOver: (callbacks && callbacks.onGameOver) || function () {},
      onScoreUpdate: (callbacks && callbacks.onScoreUpdate) || function () {},
      onHealthUpdate: (callbacks && callbacks.onHealthUpdate) || function () {},
      onDifficultyUpdate: (callbacks && callbacks.onDifficultyUpdate) || function () {},
      onDeath: (callbacks && callbacks.onDeath) || function () {},
      onHit: (callbacks && callbacks.onHit) || function () {}, // asteroid hit that hurts but doesn't kill
      // Christmas level: (stage) a snowflake froze one more part of a ship
      // (1 .. FREEZE_STAGES - 1) — the ice-crack sound; and the ship froze
      // solid and is crumbling (instead of onDeath) — the crumble sound.
      onFreeze: (callbacks && callbacks.onFreeze) || function () {},
      onShatter: (callbacks && callbacks.onShatter) || function () {},
      // Santa Sleigh: Santa said "HO!" (his sleigh just lost a reindeer; the
      // word is drawn by the game, nothing is played).
      onSleighHo: (callbacks && callbacks.onSleighHo) || function () {},
      // Secret quests: fired once when the last level is won (start of the
      // 'complete' banner) — ui.js pays the coins and unlocks the skins.
      // (quest) with quest 'cookie' | 'xmas'.
      onQuestComplete: (callbacks && callbacks.onQuestComplete) || function () {},
      // (kind, level, quest) with kind 'start' | 'levelWon' | 'failed' and
      // quest 'cookie' | 'xmas'
      onQuestEvent: (callbacks && callbacks.onQuestEvent) || function () {}
    };

    var config = {
      initialDifficulty: 1,
      isLocalMultiplayer: false,
      isCPUMultiplayer: false,
      controlModePreference: 'both',
      speedFactor: 1, // from the Settings rocket-speed slider
      flameSpeedMult: 1, // from the equipped fire's power (fast/slow)
      online: null, // {role: 'host'|'guest', send: fn(obj)} for an internet two-player game
      // Test hooks for the secret cookie quest (www/tests/cookie-quest.jsc.js):
      //  cookieSpawnFrame — a number replaces the random spawn-frame draw in
      //    reset() (that Math.random() is NOT consumed when this is given);
      //  cookieAimAtShip — true spawns the cookie at the player's y (the y
      //    Math.random() is still consumed and ignored, so the random count
      //    is identical with or without the hook);
      //  questBossHP — a number overrides the Giant Cookie's hit points so a
      //    scripted run can reach the quest's ending (no randoms involved).
      cookieSpawnFrame: undefined,
      cookieAimAtShip: false,
      questBossHP: undefined,
      // Holiday levels: 'xmas' lets the secret snowflake drift by (null: no
      // holiday, nothing extra is drawn from Math.random()). The two hooks
      // work like the cookie's (www/tests/xmas-level.jsc.js):
      //  snowflakeSpawnFrame — replaces the spawn-frame draw in reset();
      //  snowflakeAimAtShip — spawns the snowflake at the player's y.
      holiday: null,
      snowflakeSpawnFrame: undefined,
      snowflakeAimAtShip: false
    };

    // --- Online play ----------------------------------------------------------
    // The host runs the real simulation and streams compact snapshots; the
    // guest steers player 2 by sending a direction vector and draws whatever
    // the latest snapshot says. Nothing here runs for local games.
    var remoteInput = { dx: 0, dy: 0 }; // host: the guest's latest steering
    var pendingSnapshot = null;         // guest: newest snapshot not yet applied
    var sentIds = {};                   // host: entities the guest already has in full
    var knownEntities = {};             // guest: id -> full entity object
    var netFrame = 0;
    var finalSnapshotSent = false;
    var lastInputSent = 0;
    var lastInput = { dx: 0, dy: 0 };
    var reported = { score: null, health: null, hit: 0, dying: false, over: false };

    function resetNet() {
      remoteInput = { dx: 0, dy: 0 };
      pendingSnapshot = null;
      sentIds = {};
      knownEntities = {};
      netFrame = 0;
      finalSnapshotSent = false;
      lastInputSent = 0;
      lastInput = { dx: 0, dy: 0 };
      reported = { score: null, health: null, hit: 0, dying: false, over: false };
    }

    var state = null;
    var keysPressed = {};
    var controlMode = 'mouse';
    var lastShotTime = 0;
    var lastShotTime2 = 0;
    var mousePos = { x: 0, y: 0 };
    var shake = 0;
    var animationId = 0;
    var stars = [];
    var mountTime = 0;
    var isPaused = false;
    var running = false;

    // --- Entity factories -------------------------------------------------

    function createParticle(x, y, color, isThruster) {
      var angle = Math.random() * Math.PI * 2;
      var speed = isThruster ? (Math.random() * 2 + 1) : (Math.random() * 3 + 1);
      var life = isThruster ? (8 + Math.random() * 8) : (20 + Math.random() * 10);
      return {
        id: randomId(),
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: isThruster ? (Math.random() * 2 + 1) : (Math.random() * 2.5 + 1),
        color: color,
        type: 'particle',
        life: life,
        maxLife: life
      };
    }

    function createCollectible(width, height) {
      // Treats instead of coins: half sundaes, half donuts.
      var kind = Math.random() < 0.5 ? 'sundae' : 'donut';
      var sprinkles = [];
      if (kind === 'donut') {
        var sprinkleColors = ['#fef08a', '#86efac', '#93c5fd', '#fca5a5', '#f0abfc'];
        for (var i = 0; i < 7; i++) {
          sprinkles.push({
            a: Math.random() * Math.PI * 2,
            d: 0.55 + Math.random() * 0.35,
            rot: Math.random() * Math.PI,
            color: sprinkleColors[i % sprinkleColors.length]
          });
        }
      }
      return {
        id: randomId(),
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 1,
        vy: (Math.random() - 0.5) * 1,
        radius: 9,
        color: kind === 'donut' ? '#f472b6' : '#fde68a', // halo/particle tint
        type: 'collectible',
        kind: kind,
        sprinkles: sprinkles
      };
    }

    function createProjectile(x, y, angle, color) {
      var speed = 10;
      return {
        id: randomId(),
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 4,
        color: color || '#00ffff',
        type: 'projectile',
        life: 100
      };
    }

    function createPowerUp(width, height, difficulty) {
      // Magnet is rare (~6% chance) and ONLY spawns in Medium mode (difficulty >= 0.6),
      // Hard mode, and Super Hard mode.
      var isMediumOrHigher = difficulty >= 0.6;
      var rand = Math.random();
      var type;
      if (isMediumOrHigher && rand < 0.06) {
        type = 'magnet';
      } else {
        var others = ['shield', 'speed', 'weapon'];
        type = others[Math.floor(Math.random() * others.length)];
      }
      var colors = { shield: '#a855f7', speed: '#22c55e', weapon: '#ef4444', magnet: '#c084fc' };

      return {
        id: randomId(),
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        radius: 12,
        color: colors[type],
        type: 'powerup',
        life: 1200, // 20 seconds at 60fps
        maxLife: 1200,
        subType: type
      };
    }

    function addFloatingText(x, y, text, color, scale) {
      state.floatingTexts.push({
        id: randomId(),
        x: x,
        y: y,
        text: text,
        color: color || '#ffffff',
        alpha: 1.0,
        life: 60,
        scale: scale === undefined ? 1.0 : scale
      });
    }

    // Piece `kind` of p's sleigh lets go and drops out of the sky. No randoms.
    // (from its place in the team, or from (x, y) when it was on its way back)
    function dropFromSleigh(p, kind, x, y) {
      var slot = sleighSlot(kind);
      state.fallers.push({
        x: x === undefined ? p.x + slot[0] * p.radius : x,
        y: y === undefined ? p.y + slot[1] * p.radius : y,
        vx: SLEIGH_FALL.vx + SLEIGH_FALL.vxStep * (kind % SLEIGH_REINDEER),
        vy: SLEIGH_FALL.vy,
        rotation: 0,
        spin: SLEIGH_FALL.spin * (kind >= SLEIGH_REINDEER ? 0.5 : (kind % 2 ? 1 : -1)),
        kind: kind,
        radius: p.radius,
        pilot: p.id
      });
    }

    // Reindeer `kind` comes back to p's sleigh: it starts below the screen.
    function callReindeerBack(p, kind) {
      var slot = sleighSlot(kind);
      state.returners.push({
        x: p.x + slot[0] * p.radius + SLEIGH_RETURN.startX,
        y: canvas.height + SLEIGH_RETURN.startY,
        kind: kind,
        eating: -1,   // -1 while it runs, then the frames of eating left
        radius: p.radius,
        pilot: p.id
      });
    }

    // Once a frame: every Santa Sleigh's team follows its lives — the
    // reindeer it has lost drop out of the sky, and Santa says "Ho!"; when
    // treats repair the hull (or the ship thaws) they run back up from the
    // bottom of the screen, eat some treats and get back on the reins — and
    // when the hull is destroyed the sleigh falls too. Then everything
    // dropped keeps falling and everything returning keeps running. No
    // randoms anywhere here.
    function syncSleighTeams() {
      var ships = [state.player, state.player2];
      for (var n = 0; n < ships.length; n++) {
        var p = ships[n];
        if (!p) continue;
        var skin = p.id === 'player1' ? config.skin : config.skin2;
        if (!skin || skin.shape !== 'sleigh') continue;
        var left = sleighTeamLeft(state.health, p.frozen);
        var k, r;
        for (k = SLEIGH_REINDEER - p.team; k < SLEIGH_REINDEER - left; k++) {
          // (one still on its way back falls from where it is)
          for (r = state.returners.length - 1; r >= 0; r--) {
            if (state.returners[r].pilot === p.id && state.returners[r].kind === k) break;
          }
          if (r >= 0) {
            dropFromSleigh(p, k, state.returners[r].x, state.returners[r].y);
            state.returners.splice(r, 1);
          } else {
            dropFromSleigh(p, k);
          }
        }
        if (left < p.team) {
          // Santa says "HO!" as a reindeer goes: a word beside him (one random, its id)
          addFloatingText(p.x + p.radius * SLEIGH_HO[0], p.y + p.radius * SLEIGH_HO[1], 'HO!', SLEIGH_HO[2], SLEIGH_HO[3]);
          handlers.onSleighHo();
        }
        for (k = SLEIGH_REINDEER - p.team - 1; k >= SLEIGH_REINDEER - left; k--) callReindeerBack(p, k);
        p.team = left;
        if (state.shipsDestroyed && !state.shattered && !p.sleighFell) {
          p.sleighFell = true;
          dropFromSleigh(p, SLEIGH_REINDEER);
        }
      }
      for (var i = state.fallers.length - 1; i >= 0; i--) {
        var f = state.fallers[i];
        f.vy += SLEIGH_FALL.gravity;
        f.x += f.vx;
        f.y += f.vy;
        f.rotation += f.spin;
        if (f.y > canvas.height + 150) state.fallers.splice(i, 1);
      }
      for (var j = state.returners.length - 1; j >= 0; j--) {
        var back = state.returners[j];
        var ship = back.pilot === 'player1' ? state.player : state.player2;
        if (!ship) { state.returners.splice(j, 1); continue; }
        var place = sleighSlot(back.kind);
        var tx = ship.x + place[0] * ship.radius, ty = ship.y + place[1] * ship.radius;
        if (back.eating >= 0) {
          // at its place, eating: it rides along with the sleigh
          back.x = tx;
          back.y = ty;
          back.eating--;
          if (back.eating <= 0) state.returners.splice(j, 1); // back on the reins
          continue;
        }
        var bx = tx - back.x, by = ty - back.y;
        var gap = Math.sqrt(bx * bx + by * by);
        if (gap <= SLEIGH_RETURN.speed) {
          back.x = tx;
          back.y = ty;
          back.eating = SLEIGH_RETURN.eat;
        } else {
          back.x += bx / gap * SLEIGH_RETURN.speed;
          back.y += by / gap * SLEIGH_RETURN.speed;
        }
      }
    }

    // How many of p's reindeer are on the reins right now: its lives, less
    // the ones still running back.
    function sleighTeamOnReins(p) {
      var n = sleighTeamLeft(state.health, p.frozen);
      for (var i = 0; i < state.returners.length; i++) if (state.returners[i].pilot === p.id) n--;
      return Math.max(0, n);
    }

    function createShockwaveRing(x, y, color, count) {
      count = count || 8;
      for (var i = 0; i < count; i++) {
        var angle = (i / count) * Math.PI * 2;
        var speed = 3.0;
        var life = 18 + Math.random() * 10;
        state.particles.push({
          id: randomId(),
          x: x,
          y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 2.5,
          color: color,
          type: 'particle',
          life: life,
          maxLife: life
        });
      }
    }

    function createAsteroid(width, height, difficulty) {
      var side = Math.floor(Math.random() * 4);
      var x = 0;
      var y = 0;
      if (side === 0) { x = Math.random() * width; y = -50; }
      else if (side === 1) { x = width + 50; y = Math.random() * height; }
      else if (side === 2) { x = Math.random() * width; y = height + 50; }
      else { x = -50; y = Math.random() * height; }

      var targetX = width / 2 + (Math.random() - 0.5) * width;
      var targetY = height / 2 + (Math.random() - 0.5) * height;
      var angle = Math.atan2(targetY - y, targetX - x) + (Math.random() - 0.5) * 0.2;
      var superHardSpeedBoost = difficulty >= 4.0 ? 2.5 : 1.0;
      // Medium-tier band gets a small speed-only boost (spawn rate unchanged),
      // keeping asteroid speed clearly above Easy but still below Hard's start.
      var mediumSpeedBoost = (difficulty >= 0.6 && difficulty < 1.2) ? 1.2 : 1.0;
      var speed = (Math.random() * 2.5 + 2.0) * difficulty * superHardSpeedBoost * mediumSpeedBoost;

      // Three dark-purple looks, mixed at random:
      // 'rocky'   — shaded cratered rock (mini of the photo reference)
      // 'faceted' — chunky cel-shaded rock with angular potholes
      // 'blobby'  — smooth round rock with big rimmed craters
      var style = ['rocky', 'faceted', 'blobby'][Math.floor(Math.random() * 3)];
      // Each style wears its reference picture's original color:
      // rocky = stone gray, faceted = royal blue, blobby = dark blue.
      var tint = style === 'rocky' ? 'gray' : (style === 'faceted' ? 'blue' : 'darkblue');

      var vertexCount, roundness, spread;
      if (style === 'blobby') {
        vertexCount = 10 + Math.floor(Math.random() * 3);
        roundness = 0.92;
        spread = 0.14;
      } else if (style === 'faceted') {
        vertexCount = 9 + Math.floor(Math.random() * 4);
        roundness = 0.78;
        spread = 0.38;
      } else {
        vertexCount = 8 + Math.floor(Math.random() * 5);
        roundness = 0.85;
        spread = 0.3;
      }
      var vertices = [];
      for (var i = 0; i < vertexCount; i++) {
        vertices.push(roundness + Math.random() * spread);
      }

      var craterCount, craterBase, craterVar;
      if (style === 'blobby') { craterCount = 3; craterBase = 0.16; craterVar = 0.14; }
      else if (style === 'faceted') { craterCount = 4 + Math.floor(Math.random() * 3); craterBase = 0.08; craterVar = 0.1; }
      else { craterCount = 2 + Math.floor(Math.random() * 2); craterBase = 0.12; craterVar = 0.12; }
      var craters = [];
      for (var j = 0; j < craterCount; j++) {
        craters.push({
          rx: (Math.random() - 0.5) * (style === 'blobby' ? 0.8 : 0.5),
          ry: (Math.random() - 0.5) * (style === 'blobby' ? 0.8 : 0.5),
          r: craterBase + Math.random() * craterVar,
          rot: Math.random() * Math.PI * 2
        });
      }

      var speckles = [];
      if (style === 'rocky') {
        for (var k = 0; k < 5; k++) {
          speckles.push({
            rx: (Math.random() - 0.5) * 1.1,
            ry: (Math.random() - 0.5) * 1.1,
            r: 0.02 + Math.random() * 0.04
          });
        }
      }

      return {
        id: randomId(),
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: ASTEROID_MIN_RADIUS + Math.random() * (ASTEROID_MAX_RADIUS - ASTEROID_MIN_RADIUS),
        color: tint === 'gray'
          ? 'hsl(215, 15%, ' + (65 + Math.random() * 10) + '%)'  // silvery debris/shockwaves
          : 'hsl(' + (218 + Math.random() * 12) + ', 80%, ' + (tint === 'darkblue' ? 55 : 65) + '%)',
        type: 'asteroid',
        style: style,
        tint: tint,
        vertices: vertices,
        craters: craters,
        speckles: speckles,
        rotation: Math.random() * Math.PI * 2,
        spinSpeed: (Math.random() - 0.5) * 0.03
      };
    }

    function createPlayer(id, x, y, color) {
      return {
        id: id,
        x: x,
        y: y,
        vx: 0,
        vy: 0,
        radius: PLAYER_RADIUS,
        color: color,
        type: 'player',
        frozen: 0, // parts of the ship frozen by snowflake hits (0 .. FREEZE_STAGES)
        team: SLEIGH_REINDEER, // Santa Sleigh: reindeer still pulling (syncSleighTeams)
        sleighFell: false      // ... and whether the sleigh itself has dropped
      };
    }

    // --- Secret cookie quest factories ------------------------------------
    // The Math.random() order is part of the iOS parity contract; each
    // factory lists its draws in the order they happen.

    // The lone cookie that drifts across a Hard run. Randoms, in order:
    // 1 side (left/right), 2 y (drawn and ignored with cookieAimAtShip),
    // 3 wobble phase.
    function createDriftingCookie(width, height) {
      var fromLeft = Math.random() < 0.5;             // 1: side
      var y = height * (0.2 + Math.random() * 0.6);   // 2: y
      if (config.cookieAimAtShip) y = state.player.y; // test hook (random above still consumed)
      var wobble = Math.random() * Math.PI * 2;       // 3: wobble phase
      return {
        id: 'secret_cookie',
        x: fromLeft ? -30 : width + 30,
        y: y,
        vx: fromLeft ? 2.4 : -2.4,
        radius: 11, // donut-sized (a donut draws at 9 * 1.25)
        wobble: wobble,
        rotation: 0,
        spin: 0.01,
        type: 'cookie'
      };
    }

    // A cookie raining down in quest levels 1 and 2. Randoms, in order:
    // 1 x, 2 vx, 3 vy, 4 rotation, 5 spin, 6 id (randomId).
    function createQuestCookie(width) {
      var x = 30 + Math.random() * (width - 60);      // 1
      var vx = (Math.random() - 0.5) * 1.2;           // 2
      var vy = 2.2 + Math.random() * 1.6;             // 3
      var rotation = Math.random() * Math.PI * 2;     // 4
      var spin = (Math.random() - 0.5) * 0.08;        // 5
      return {
        id: randomId(),                                // 6
        x: x,
        y: -30,
        vx: vx,
        vy: vy,
        radius: 13,
        rotation: rotation,
        spin: spin,
        type: 'cookie'
      };
    }

    // Burnt cookie: a regular asteroid object (style/tint 'burnt') so every
    // asteroid rule — collisions, shield, ram, shooting, +20 on destroy,
    // debris — applies unchanged; only the off-screen +10 is skipped.
    // Randoms, in order: 1 radius, 2 x, 3 vx, 4 vy, 5 rotation, 6 spinSpeed,
    // 7–16 the ten vertices, 17 id (randomId).
    function createBurntCookie(width, height) {
      var radius = 14 + Math.random() * 10;           // 1
      var x = Math.random() * width;                  // 2
      var vx = (Math.random() - 0.5) * 1.5;           // 3
      var vy = 2.8 + Math.random() * 2.2;             // 4
      var rotation = Math.random() * Math.PI * 2;     // 5
      var spinSpeed = (Math.random() - 0.5) * 0.05;   // 6
      var vertices = [];
      for (var i = 0; i < 10; i++) {
        vertices.push(0.9 + Math.random() * 0.12);    // 7..16
      }
      return {
        id: randomId(),                                // 17
        x: x,
        y: -40,
        vx: vx,
        vy: vy,
        radius: radius,
        color: '#3b2314',
        type: 'asteroid',
        style: 'burnt',
        tint: 'burnt',
        vertices: vertices,
        craters: [],
        speckles: [],
        rotation: rotation,
        spinSpeed: spinSpeed
      };
    }

    // --- Christmas level factories (same parity contract) ---------------------

    // The lone snowflake that drifts across a run while config.holiday is
    // 'xmas'. Randoms, in order (the drifting cookie's): 1 side, 2 y (drawn
    // and ignored with snowflakeAimAtShip), 3 wobble phase.
    function createDriftingSnowflake(width, height) {
      var fromLeft = Math.random() < 0.5;                // 1: side
      var y = height * (0.2 + Math.random() * 0.6);      // 2: y
      if (config.snowflakeAimAtShip) y = state.player.y; // test hook (random above still consumed)
      var wobble = Math.random() * Math.PI * 2;          // 3: wobble phase
      return {
        id: 'secret_snowflake',
        x: fromLeft ? -30 : width + 30,
        y: y,
        vx: fromLeft ? 2.4 : -2.4,
        radius: 14,
        wobble: wobble,
        rotation: 0,
        spin: 0.02,
        type: 'snowflake'
      };
    }

    // Snowflake asteroid: the Christmas level's hazard. A burnt cookie in
    // everything but looks (style/tint 'snow', icy debris), so every
    // asteroid rule applies (except what a hit does: see freezeShip) and the
    // randoms are createBurntCookie's 17. It falls XMAS_SNOW_SPEED faster.
    function createSnowAsteroid(width, height) {
      var a = createBurntCookie(width, height);
      a.color = SNOW_COLOR;
      a.style = 'snow';
      a.tint = 'snow';
      a.vx *= XMAS_SNOW_SPEED;
      a.vy *= XMAS_SNOW_SPEED;
      return a;
    }

    // One chunk of a ship that froze solid (startShatterSequence). The
    // chunks start packed in the hull's footprint — 3 columns x 6 rows, the
    // nose row narrower — and let go from the tail up (`delay` frames), then
    // hop, drop and tumble. Randoms, in order: 1 size, 2 x jitter, 3 y jitter,
    // 4 vx, 5 vy, 6 rotation, 7 spin, 8 corners, 9 delay jitter.
    function createIceShard(ship, index) {
      var R = ship.radius;
      var rows = ICE_SHARD_COUNT / 3;
      var col = index % 3 - 1;                 // -1, 0, 1
      var row = Math.floor(index / 3);         // 0 (nose) .. rows - 1 (tail)
      var taper = row === 0 ? 0.45 : 1;
      var size = R * (0.34 + Math.random() * 0.22);                                              // 1
      var x = ship.x + col * R * 0.52 * taper + (Math.random() - 0.5) * R * 0.2;                 // 2
      var y = ship.y + (-1.3 + row * (2.4 / (rows - 1))) * R + (Math.random() - 0.5) * R * 0.2;  // 3
      var vx = col * 0.9 + (Math.random() - 0.5) * 1.6;                                          // 4
      var vy = -(0.5 + Math.random() * 2.2);                                                     // 5
      var rotation = Math.random() * Math.PI * 2;                                                // 6
      var spin = (Math.random() - 0.5) * 0.36;                                                   // 7
      var sides = 3 + Math.floor(Math.random() * 3);                                             // 8
      var delay = (rows - 1 - row) * 5 + Math.floor(Math.random() * 10);                         // 9
      return {
        x: x, y: y, vx: vx, vy: vy, rotation: rotation, spin: spin,
        size: size, sides: sides, delay: delay, life: ICE_SHARD_LIFE
      };
    }

    // The quest's W orb: appears low on the screen (away from the Giant
    // Cookie's lair at the top) and drifts like the mission's opening orb.
    // Randoms, in order: 1 vx, 2 vy, 3 id (randomId).
    function createQuestWeaponOrb(width, height) {
      var vx = (Math.random() - 0.5) * 1.5;   // 1
      var vy = (Math.random() - 0.5) * 1.5;   // 2
      return {
        id: randomId(),                        // 3
        x: width / 2,
        y: height * 0.72,
        vx: vx,
        vy: vy,
        radius: 12,
        color: '#ef4444',
        type: 'powerup',
        life: 1800,
        maxLife: 1800,
        subType: 'weapon'
      };
    }

    // A little sun for level 3, somewhere in the upper half of the screen,
    // flying in a random direction. Randoms, in order: 1 x, 2 y, 3 angle,
    // 4 speed.
    function createQuestSun(width, height) {
      var x = 60 + Math.random() * (width - 120);          // 1
      var y = 90 + Math.random() * (height * 0.5);         // 2
      var angle = Math.random() * Math.PI * 2;             // 3
      var speed = 1.6 + Math.random() * 0.8;               // 4
      return {
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: QUEST_SUN_RADIUS,
        armTimer: QUEST_SUN_ARM_FRAMES, // harmless (and faint) until this hits 0
        hunter: false // set on the first sun: it chases the nearest ship
      };
    }

    // A burnt cookie asteroid fired by the Giant Cookie between its crumbs:
    // bigger and slower than a crumb, launched along `angle` at 2.4 px/frame
    // with the same ten-vertex outline as the rained ones. Randoms, in
    // order: 1 radius, 2–11 the ten vertices, 12 id (randomId).
    function createBossCookie(x, y, angle) {
      var radius = 20 + Math.random() * 10;           // 1
      var vertices = [];
      for (var i = 0; i < 10; i++) {
        vertices.push(0.9 + Math.random() * 0.12);    // 2..11
      }
      return {
        id: randomId(),                                // 12
        x: x,
        y: y,
        vx: Math.cos(angle) * 2.4,
        vy: Math.sin(angle) * 2.4,
        radius: radius,
        color: '#3b2314',
        type: 'asteroid',
        style: 'burnt',
        tint: 'burnt',
        vertices: vertices,
        craters: [],
        speckles: [],
        rotation: angle,
        spinSpeed: 0.03
      };
    }

    // A crumb fired by the Giant Cookie: a burnt cookie chunk flying along
    // `angle` at 3.2 px/frame. Only random: id (randomId).
    function createCrumb(x, y, angle) {
      return {
        id: randomId(),
        x: x,
        y: y,
        vx: Math.cos(angle) * 3.2,
        vy: Math.sin(angle) * 3.2,
        radius: 13,
        color: '#3b2314',
        type: 'asteroid',
        style: 'burnt',
        tint: 'burnt',
        vertices: CRUMB_VERTICES.slice(),
        craters: [],
        speckles: [],
        rotation: angle,
        spinSpeed: 0.04
      };
    }

    // --- Setup ------------------------------------------------------------

    // --- Phone layout -------------------------------------------------------
    // A phone held upright gets the whole app rotated a quarter turn by CSS
    // (html.rotated) so the game plays landscape. Canvas size and pointer
    // coordinates pass through here so the engine always works in that
    // rotated (landscape) space. Tablets and desktops are never rotated.
    var layout = {
      rotated: false,
      width: function () { return layout.rotated ? window.innerHeight : window.innerWidth; },
      height: function () { return layout.rotated ? window.innerWidth : window.innerHeight; },
      // Screen point -> app point. The CSS transform is rotate(90deg)
      // translateY(-100%) about the top-left corner, so screen x runs down
      // the app's y axis and screen y runs along the app's x axis.
      point: function (sx, sy) {
        return layout.rotated ? { x: sy, y: window.innerWidth - sx } : { x: sx, y: sy };
      },
      update: function () {
        var root = document.documentElement;
        root.style.setProperty('--vw', window.innerWidth + 'px');
        root.style.setProperty('--vh', window.innerHeight + 'px');
        var touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        var phone = touch && Math.min(window.innerWidth, window.innerHeight) <= 600;
        layout.rotated = !!phone && window.innerHeight > window.innerWidth;
        root.classList.toggle('rotated', layout.rotated);
      }
    };
    window.NeonLayout = layout;
    layout.update();

    function resizeCanvas() {
      canvas.width = layout.width();
      canvas.height = layout.height();
    }

    function reset() {
      var hasPlayer2 = config.isLocalMultiplayer || config.isCPUMultiplayer || !!config.online;
      var w = layout.width();
      var h = layout.height();

      state = {
        player: createPlayer('player1', w / (hasPlayer2 ? 3 : 2), h / 2, '#00ffff'),
        player2: hasPlayer2 ? createPlayer('player2', (w / 3) * 2, h / 2, '#fb7185') : null,
        asteroids: [],
        particles: [],
        collectibles: [],
        projectiles: [],
        powerUps: [],
        enemies: [],
        floatingTexts: [],
        score: 0,
        health: 100,
        isGameOver: false,
        dying: false,
        deathTimer: 0,
        shipsDestroyed: false,
        hitCount: 0,
        difficulty: config.initialDifficulty,
        activeEffects: {
          shield: 0,
          speedBoost: 0,
          weaponUpgrade: 0,
          magnet: 0
        },
        // Secret cookie quest (see QUEST_LEVELS)
        frame: 0,             // update() calls so far this run
        cookieSpawnFrame: -1, // frame the drifting cookie appears on (-1: never)
        cookie: null,         // the drifting cookie while it is on screen
        quest: null,          // active quest, see startQuest()
        // Holiday levels (see XMAS_LEVELS)
        snowflakeSpawnFrame: -1, // frame the drifting snowflake appears on (-1: never)
        snowflake: null,         // the drifting snowflake while it is on screen
        shattered: false,        // the run ended with a ship frozen solid (startShatterSequence)
        shards: [],              // its ice chunks, see createIceShard()
        fallers: [],             // Santa Sleigh: reindeer (and sleigh) dropping out of the sky
        returners: []            // ... and reindeer running back to it (callReindeerBack)
      };

      mousePos = { x: w / 2, y: h / 2 };

      // Fire powers that resize the hull (visuals and collisions both follow radius)
      if (config.flame && config.flame.power === 'tiny') state.player.radius *= 0.7;
      if (config.flame && config.flame.power === 'giant') state.player.radius *= 1.45;
      if (state.player2 && config.flame2 && config.flame2.power === 'tiny') state.player2.radius *= 0.7;
      if (state.player2 && config.flame2 && config.flame2.power === 'giant') state.player2.radius *= 1.45;

      // Spawn initial 'W' weapon power-up so player can grab it to enable shooting right away
      state.powerUps.push({
        id: 'initial_weapon',
        x: w / 2,
        y: h / 3,
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5,
        radius: 12,
        color: '#ef4444',
        type: 'powerup',
        life: 1800,
        maxLife: 1800,
        subType: 'weapon'
      });

      stars = [];
      for (var i = 0; i < STAR_COUNT; i++) {
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          s: Math.random() * 2 + 0.5
        });
      }

      // Secret cookie quest: any local Easy / Medium / Hard run (not Super
      // Hard, never online), scheduled once the run has reached Hard
      // difficulty (QUEST_MIN_DIFFICULTY). Hard is there from the start: one
      // Math.random() here, AFTER the stars. Easy and Medium start below it,
      // so their draw waits until the ramp crosses the line
      // (updateDriftingCookie) — -2 marks "pending". Super Hard / online runs
      // draw nothing extra.
      var questEligible = config.initialDifficulty < 5.0 && !config.online;
      if (!questEligible) {
        state.cookieSpawnFrame = -1;
      } else if (typeof config.cookieSpawnFrame === 'number') {
        state.cookieSpawnFrame = config.cookieSpawnFrame; // test hook: no random consumed
      } else if (state.difficulty >= QUEST_MIN_DIFFICULTY) {
        state.cookieSpawnFrame = 1200 + Math.floor(Math.random() * 2401); // 20–60 s in
      } else {
        state.cookieSpawnFrame = -2; // Easy / Medium: scheduled when the run reaches Hard difficulty
      }

      // Christmas level: any local run (every difficulty, never online)
      // started with holiday 'xmas'. One Math.random() here, AFTER the
      // cookie's, and only then — a run without the holiday draws exactly
      // what it always did.
      if (config.holiday === 'xmas' && !config.online) {
        if (typeof config.snowflakeSpawnFrame === 'number') {
          state.snowflakeSpawnFrame = config.snowflakeSpawnFrame; // test hook: no random consumed
        } else {
          state.snowflakeSpawnFrame = 600 + Math.floor(Math.random() * 1201); // 10–30 s in
        }
      }

      keysPressed = {};
      controlMode = 'mouse';
      lastShotTime = 0;
      lastShotTime2 = 0;
      shake = 0;
      mountTime = Date.now();
    }

    // --- Update -----------------------------------------------------------

    function updatePlayer1(accel, friction, moveSpeed) {
      var player = state.player;
      var userControlMode = config.controlModePreference || 'both';

      if (config.isLocalMultiplayer) {
        // Local 2P mode: Player 1 uses WASD keyboard controls (so Player 2 can use Arrow keys)
        if (keysPressed['KeyW'] || keysPressed['w'] || keysPressed['W']) player.vy -= accel;
        if (keysPressed['KeyS'] || keysPressed['s'] || keysPressed['S']) player.vy += accel;
        if (keysPressed['KeyA'] || keysPressed['a'] || keysPressed['A']) player.vx -= accel;
        if (keysPressed['KeyD'] || keysPressed['d'] || keysPressed['D']) player.vx += accel;

        player.vx *= friction;
        player.vy *= friction;

        var speed1 = Math.sqrt(player.vx * player.vx + player.vy * player.vy);
        if (speed1 > moveSpeed) {
          player.vx = (player.vx / speed1) * moveSpeed;
          player.vy = (player.vy / speed1) * moveSpeed;
        }

        player.x += player.vx;
        player.y += player.vy;
        return;
      }

      // Single Player / CPU mode: obey controlModePreference ('mouse', 'keyboard', or 'both').
      // In 'both', whichever device was used last owns the ship: pressing a move
      // key hands control to the keyboard (suspending the mouse-follow so it
      // can't drag the ship back toward a stationary cursor), and moving the
      // mouse hands control back.
      var mouseDrives = userControlMode === 'mouse' ||
        (userControlMode === 'both' && controlMode === 'mouse');
      var keyboardDrives = userControlMode === 'keyboard' ||
        (userControlMode === 'both' && controlMode === 'keyboard');

      // Mouse Follow Component
      if (mouseDrives) {
        var followSpeed = Math.min(0.4, (state.activeEffects.speedBoost > 0 ? 0.15 : 0.08) * config.speedFactor * config.flameSpeedMult);
        var prevX = player.x;
        var prevY = player.y;
        player.x += (mousePos.x - player.x) * followSpeed;
        player.y += (mousePos.y - player.y) * followSpeed;
        player.vx = player.x - prevX;
        player.vy = player.y - prevY;
      }

      // Keyboard Component — much quicker than the mouse glide
      if (keyboardDrives) {
        var kbAccel = accel * 2.0;
        var kbTopSpeed = moveSpeed * 2.0;
        // Mirror Flame's power: keyboard steering is reversed
        if (config.flame && config.flame.power === 'mirror') kbAccel = -kbAccel;
        if (keysPressed['KeyW'] || keysPressed['w'] || keysPressed['W'] || keysPressed['ArrowUp'] || keysPressed['Up']) {
          player.vy -= kbAccel;
        }
        if (keysPressed['KeyS'] || keysPressed['s'] || keysPressed['S'] || keysPressed['ArrowDown'] || keysPressed['Down']) {
          player.vy += kbAccel;
        }
        if (keysPressed['KeyA'] || keysPressed['a'] || keysPressed['A'] || keysPressed['ArrowLeft'] || keysPressed['Left']) {
          player.vx -= kbAccel;
        }
        if (keysPressed['KeyD'] || keysPressed['d'] || keysPressed['D'] || keysPressed['ArrowRight'] || keysPressed['Right']) {
          player.vx += kbAccel;
        }
        player.vx *= friction;
        player.vy *= friction;
        var kbSpeed = Math.sqrt(player.vx * player.vx + player.vy * player.vy);
        if (kbSpeed > kbTopSpeed) {
          player.vx = (player.vx / kbSpeed) * kbTopSpeed;
          player.vy = (player.vy / kbSpeed) * kbTopSpeed;
        }
        player.x += player.vx;
        player.y += player.vy;
      }

      // Wobble Smoke's power: the ship sways like it's a little dizzy
      if (config.flame && config.flame.power === 'wobble') {
        player.x += Math.sin(Date.now() / 180) * 1.8;
        player.y += Math.cos(Date.now() / 230) * 1.4;
      }

      // Clamp Player 1 within screen boundaries (kill into-wall velocity so
      // the ship slides freely along edges instead of sticking — or bounce,
      // if the Bouncy Blast fire is equipped)
      var p1Bounce = config.flame && config.flame.power === 'bouncy';
      var clampedPX = Math.max(player.radius, Math.min(canvas.width - player.radius, player.x));
      var clampedPY = Math.max(player.radius, Math.min(canvas.height - player.radius, player.y));
      if (clampedPX !== player.x) player.vx = p1Bounce ? -player.vx * 0.85 : 0;
      if (clampedPY !== player.y) player.vy = p1Bounce ? -player.vy * 0.85 : 0;
      player.x = clampedPX;
      player.y = clampedPY;
    }

    function updatePlayer2(accel, friction, moveSpeed) {
      var p2 = state.player2;
      if (!p2) return;

      if (config.online) {
        // Online: the guest's ship follows the direction they sent (unit
        // vector), with the same feel as the local arrow keys.
        p2.vx += remoteInput.dx * accel;
        p2.vy += remoteInput.dy * accel;
        p2.vx *= friction;
        p2.vy *= friction;
        var speedNet = Math.sqrt(p2.vx * p2.vx + p2.vy * p2.vy);
        if (speedNet > moveSpeed) {
          p2.vx = (p2.vx / speedNet) * moveSpeed;
          p2.vy = (p2.vy / speedNet) * moveSpeed;
        }
        p2.x += p2.vx;
        p2.y += p2.vy;
        return;
      }

      if (config.isLocalMultiplayer) {
        // Arrow Controls for Player 2 (Local Co-op ONLY)
        if (keysPressed['ArrowUp'] || keysPressed['Up']) p2.vy -= accel;
        if (keysPressed['ArrowDown'] || keysPressed['Down']) p2.vy += accel;
        if (keysPressed['ArrowLeft'] || keysPressed['Left']) p2.vx -= accel;
        if (keysPressed['ArrowRight'] || keysPressed['Right']) p2.vx += accel;

        p2.vx *= friction;
        p2.vy *= friction;

        var speed2 = Math.sqrt(p2.vx * p2.vx + p2.vy * p2.vy);
        if (speed2 > moveSpeed) {
          p2.vx = (p2.vx / speed2) * moveSpeed;
          p2.vy = (p2.vy / speed2) * moveSpeed;
        }

        p2.x += p2.vx;
        p2.y += p2.vy;
        return;
      }

      if (!config.isCPUMultiplayer) return;

      // CPU Wingman AI Controls (the wingman cruises a little faster than
      // the pilots' base speed so it can keep up with hazards)
      moveSpeed = moveSpeed * CPU_SPEED_MULT;
      var targetAsteroid = null;
      var minDistAsteroid = Infinity;
      for (var i = 0; i < state.asteroids.length; i++) {
        var ast = state.asteroids[i];
        var adx = ast.x - p2.x;
        var ady = ast.y - p2.y;
        var adist = Math.sqrt(adx * adx + ady * ady);
        if (adist < minDistAsteroid) {
          minDistAsteroid = adist;
          targetAsteroid = ast;
        }
      }

      var targetCollectible = null;
      var minDistCollectible = Infinity;
      // (the wingman also harvests the cookie quest's raining cookies)
      var pickups = state.collectibles.concat(state.powerUps, state.quest ? state.quest.cookies : []);
      for (var j = 0; j < pickups.length; j++) {
        var coll = pickups[j];
        var cdx = coll.x - p2.x;
        var cdy = coll.y - p2.y;
        var cdist = Math.sqrt(cdx * cdx + cdy * cdy);
        if (cdist < minDistCollectible) {
          minDistCollectible = cdist;
          targetCollectible = coll;
        }
      }

      // Lethal hazards of the cookie quest's Cookie Jar level: the little
      // suns (instant death on touch, one of them hunting) and the jar itself
      // (a bump costs hull). Nearest by edge distance; no randoms.
      var hazard = null;
      var minHazardEdge = Infinity;
      var hazardReach = 0;
      if (state.quest) {
        for (var si = 0; si < state.quest.suns.length; si++) {
          var sn = state.quest.suns[si];
          var sdx = sn.x - p2.x, sdy = sn.y - p2.y;
          var sEdge = Math.sqrt(sdx * sdx + sdy * sdy) - sn.radius;
          if (sEdge < minHazardEdge) { minHazardEdge = sEdge; hazard = sn; hazardReach = 240; }
        }
        if (state.quest.boss) {
          var bz = state.quest.boss;
          var bdx = bz.x - p2.x, bdy = bz.y - p2.y;
          var bEdge = Math.sqrt(bdx * bdx + bdy * bdy) - bz.radius;
          if (bEdge < minHazardEdge) { minHazardEdge = bEdge; hazard = bz; hazardReach = 120; }
        }
      }

      // Determine AI steering vectors
      var desiredVx = 0;
      var desiredVy = 0;

      var afterburner = false;
      if (hazard && minHazardEdge < hazardReach) {
        // Flee on the afterburner (double speed — the hunting sun is faster
        // than a cruising wingman) and sidestep across the hazard's path
        // rather than racing it: the escape line is the away vector plus a
        // perpendicular component toward the screen centre. Never into a
        // wall (drop that axis); if cornered, break out toward the centre.
        afterburner = true;
        var ax = p2.x - hazard.x, ay = p2.y - hazard.y;
        var ad = Math.sqrt(ax * ax + ay * ay) || 1;
        ax /= ad; ay /= ad;
        // (the side is chosen from the hazard's position alone — the
        // perpendicular's dominant axis should point toward the screen
        // centre — so it doesn't flip every frame as we move)
        var px = -ay, py = ax;
        var want = Math.abs(px) >= Math.abs(py) ? (canvas.width / 2 - hazard.x) * px : (canvas.height / 2 - hazard.y) * py;
        if (want < 0) { px = -px; py = -py; }
        var fx = ax * 0.75 + px * 0.65, fy = ay * 0.75 + py * 0.65;
        if ((p2.x < 90 && fx < 0) || (p2.x > canvas.width - 90 && fx > 0)) fx = 0;
        if ((p2.y < 90 && fy < 0) || (p2.y > canvas.height - 90 && fy > 0)) fy = 0;
        var fd = Math.sqrt(fx * fx + fy * fy);
        if (fd < 0.001) { fx = p2.x < canvas.width / 2 ? 1 : -1; fy = 0; fd = 1; }
        desiredVx = (fx / fd) * moveSpeed * 2;
        desiredVy = (fy / fd) * moveSpeed * 2;
      } else if (targetAsteroid && minDistAsteroid < 220) {
        // Threat Mitigation: Evade nearby asteroids (distance threshold < 220)
        var dx = p2.x - targetAsteroid.x;
        var dy = p2.y - targetAsteroid.y;

        if (Math.abs(dx) < 65) {
          // Asteroid is coming right at us. Sidestep horizontally
          desiredVx = dx > 0 ? moveSpeed : -moveSpeed;
        } else {
          desiredVx = Math.sign(dx) * moveSpeed;
        }

        if (minDistAsteroid < 110) {
          // Extremum evasive vertical push
          desiredVy = Math.sign(dy) * moveSpeed;
        } else {
          // Smoothly target the lower center combat sector
          desiredVy = (canvas.height * 0.75 - p2.y) * 0.05;
        }
      } else if (targetCollectible && minDistCollectible < 400) {
        // Resource Collection: Harvest active gold or powerups
        desiredVx = Math.sign(targetCollectible.x - p2.x) * moveSpeed * 0.85;
        desiredVy = Math.sign(targetCollectible.y - p2.y) * moveSpeed * 0.85;
      } else {
        // Co-pilot Formation Layer: Hover comfortably in visual range of Player 1
        var formationX = state.player.x + (p2.x > state.player.x ? 150 : -150);
        desiredVx = (formationX - p2.x) * 0.04;
        desiredVy = (canvas.height * 0.75 - p2.y) * 0.04;
      }

      // Accelerate with smooth interpolation
      p2.vx += (desiredVx - p2.vx) * 0.12;
      p2.vy += (desiredVy - p2.vy) * 0.12;

      p2.vx *= friction;
      p2.vy *= friction;

      var cpuSpeed = Math.sqrt(p2.vx * p2.vx + p2.vy * p2.vy);
      var cpuCap = afterburner ? moveSpeed * 2 : moveSpeed;
      if (cpuSpeed > cpuCap) {
        p2.vx = (p2.vx / cpuSpeed) * cpuCap;
        p2.vy = (p2.vy / cpuSpeed) * cpuCap;
      }

      p2.x += p2.vx;
      p2.y += p2.vy;
    }

    function updateShooting() {
      var now = Date.now();
      var fireRate = state.activeEffects.speedBoost > 0 ? 150 : 300;
      var angle = -Math.PI / 2;

      // Player 1 Shooting (Requires collecting 'W' Weapon power-up)
      if (state.activeEffects.weaponUpgrade > 0 && now - lastShotTime > fireRate) {
        lastShotTime = now;
        var p = state.player;
        if (state.activeEffects.weaponUpgrade > 1000) {
          state.projectiles.push(createProjectile(p.x - 10, p.y, angle));
          state.projectiles.push(createProjectile(p.x + 10, p.y, angle));
          state.projectiles.push(createProjectile(p.x, p.y, angle - 0.15));
          state.projectiles.push(createProjectile(p.x, p.y, angle + 0.15));
        } else {
          state.projectiles.push(createProjectile(p.x - 10, p.y, angle));
          state.projectiles.push(createProjectile(p.x + 10, p.y, angle));
        }
      }

      // Player 2 Shooting (Requires collecting 'W' Weapon power-up)
      if (state.player2 && state.activeEffects.weaponUpgrade > 0 && now - lastShotTime2 > fireRate) {
        lastShotTime2 = now;
        var p2 = state.player2;
        if (state.activeEffects.weaponUpgrade > 1000) {
          state.projectiles.push(createProjectile(p2.x - 10, p2.y, angle, '#fb7185'));
          state.projectiles.push(createProjectile(p2.x + 10, p2.y, angle, '#fb7185'));
          state.projectiles.push(createProjectile(p2.x, p2.y, angle - 0.15, '#fb7185'));
          state.projectiles.push(createProjectile(p2.x, p2.y, angle + 0.15, '#fb7185'));
        } else {
          state.projectiles.push(createProjectile(p2.x - 10, p2.y, angle, '#fb7185'));
          state.projectiles.push(createProjectile(p2.x + 10, p2.y, angle, '#fb7185'));
        }
      }
    }

    function updateDifficulty() {
      // Difficulty increases gradually over time and with score up to mode-appropriate caps
      var initDiff = config.initialDifficulty;
      var maxDiffCap;
      if (initDiff >= 5.0) {
        maxDiffCap = 8.0; // Super Hard mode cap
      } else if (initDiff >= 1.0) {
        // Hard mode cap (gets significantly harder, but stays well below Super Hard's 6.0)
        maxDiffCap = 2.8;
      } else if (initDiff >= 0.6) {
        maxDiffCap = 1.1; // Medium mode cap (stays below Hard's 1.2 start)
      } else {
        maxDiffCap = 1.1; // Easy mode cap (climbs into Hard territory eventually, like Medium, so the secret cookie can be reached from Easy)
      }

      var baseGrowthRate = 0.00008;
      var scoreGrowthRate = (state.score / 25000) * 0.00004;
      var totalGrowth = baseGrowthRate + scoreGrowthRate;

      if (state.difficulty < maxDiffCap) {
        state.difficulty = Math.min(maxDiffCap, state.difficulty + totalGrowth);
      }
      handlers.onDifficultyUpdate(state.difficulty);
    }

    // Spawn asteroids. The medium-tier band gets a small density boost so it
    // clearly outnumbers Easy while staying below Hard's starting density.
    // (Also used by cookie quest levels that keep asteroids, with `scale`
    // thinning the density; the random-roll loop is the same either way.)
    function spawnAsteroids(scale) {
      var mediumSpawnBoost = (state.difficulty >= 0.6 && state.difficulty < 1.2) ? 1.45 : 1.0;
      var spawnChance = SPAWN_RATE * Math.pow(state.difficulty, 2) * mediumSpawnBoost * (scale || 1);
      while (spawnChance > 0) {
        if (Math.random() < Math.min(1, spawnChance)) {
          state.asteroids.push(createAsteroid(canvas.width, canvas.height, state.difficulty));
        }
        spawnChance -= 1;
      }
    }

    function updateSpawns() {
      spawnAsteroids(1);

      // Spawn collectibles
      if (state.collectibles.length < 12 && Math.random() < 0.02 / Math.sqrt(state.difficulty)) {
        state.collectibles.push(createCollectible(canvas.width, canvas.height));
      }

      // Spawn power-ups (Easy Mode gets most power-ups, Medium slightly less, Hard less than Medium)
      var powerUpChance = 0.010; // Easy Mode (~0.3 difficulty)
      var maxPowerUps = 3;
      if (state.difficulty >= 5.0) {
        powerUpChance = 0.001; // Super Hard Mode (~6.0 difficulty)
        maxPowerUps = 2;
      } else if (state.difficulty >= 1.0) {
        powerUpChance = 0.0028; // Hard Mode (~1.2 difficulty)
        maxPowerUps = 2;
      } else if (state.difficulty >= 0.6) {
        powerUpChance = 0.0045; // Medium Mode (~0.85 difficulty)
        maxPowerUps = 2;
      }

      if (state.powerUps.length < maxPowerUps && Math.random() < powerUpChance) {
        state.powerUps.push(createPowerUp(canvas.width, canvas.height, state.difficulty));
      }
    }

    function updatePowerUps() {
      for (var i = state.powerUps.length - 1; i >= 0; i--) {
        var pu = state.powerUps[i];
        pu.x += pu.vx;
        pu.y += pu.vy;

        if (pu.life !== undefined) {
          pu.life -= 1;
          if (pu.life <= 0) {
            state.powerUps.splice(i, 1);
            continue;
          }
        }

        if (pu.x < 0 || pu.x > canvas.width) pu.vx *= -1;
        if (pu.y < 0 || pu.y > canvas.height) pu.vy *= -1;

        var collected = false;
        var players = [state.player, state.player2];
        for (var k = 0; k < players.length; k++) {
          var p = players[k];
          if (!p) continue;
          var dx = p.x - pu.x;
          var dy = p.y - pu.y;
          var dist = Math.sqrt(dx * dx + dy * dy);

          // Expanded pickup radius (+12px) for smooth collection without pixel precision frustration
          if (dist < pu.radius + p.radius + 12) {
            var type = pu.subType;
            var label = 'POWER-UP GRABBED';
            if (type === 'shield') {
              state.activeEffects.shield = Math.min(1000, state.activeEffects.shield + 500);
              label = 'DEFLECTOR SHIELD ACTIVE';
            } else if (type === 'speed') {
              state.activeEffects.speedBoost = Math.min(1000, state.activeEffects.speedBoost + 500);
              label = 'OVERTHRUSTERS BOOTED';
            } else if (type === 'weapon') {
              state.activeEffects.weaponUpgrade = Math.min(2000, state.activeEffects.weaponUpgrade + 1000);
              label = state.activeEffects.weaponUpgrade > 1000 ? 'PLASMA OVERDRIVE INITIATED' : 'TWIN BLASTER PROTOCOL';
            } else if (type === 'magnet') {
              state.activeEffects.magnet = Math.min(600, state.activeEffects.magnet + 600);
              label = 'MAGNET FIELD ACTIVATED!';
            }

            addFloatingText(pu.x, pu.y, label, pu.color, 1.2);
            createShockwaveRing(pu.x, pu.y, pu.color, 24);
            for (var n = 0; n < 10; n++) state.particles.push(createParticle(pu.x, pu.y, pu.color));
            collected = true;
            break;
          }
        }

        if (collected) {
          state.powerUps.splice(i, 1);
        }
      }
    }

    // Magnetic pull when the magnet power-up is active: `c` (a treat, or a
    // quest cookie — both use exactly this math) is sucked toward the
    // nearest ship within 500 px, capped at 10 px/frame. No randoms.
    function applyMagnetPull(c) {
      if (state.activeEffects.magnet <= 0) return;
      var closestPlayer = null;
      var minDist = Infinity;
      var candidates = [state.player, state.player2];
      for (var m = 0; m < candidates.length; m++) {
        var cp = candidates[m];
        if (!cp) continue;
        var mdx = cp.x - c.x;
        var mdy = cp.y - c.y;
        var mdist = Math.sqrt(mdx * mdx + mdy * mdy);
        if (mdist < minDist) {
          minDist = mdist;
          closestPlayer = cp;
        }
      }
      if (closestPlayer && minDist < 500) {
        // Magnetic suction force towards player
        c.vx += ((closestPlayer.x - c.x) / minDist) * 0.95;
        c.vy += ((closestPlayer.y - c.y) / minDist) * 0.95;
        var coinSpeed = Math.sqrt(c.vx * c.vx + c.vy * c.vy);
        if (coinSpeed > 10) {
          c.vx = (c.vx / coinSpeed) * 10;
          c.vy = (c.vy / coinSpeed) * 10;
        }
      }
    }

    function updateCollectibles() {
      for (var i = state.collectibles.length - 1; i >= 0; i--) {
        var c = state.collectibles[i];

        applyMagnetPull(c);

        c.x += c.vx;
        c.y += c.vy;

        if (c.x < 0 || c.x > canvas.width) c.vx *= -1;
        if (c.y < 0 || c.y > canvas.height) c.vy *= -1;

        var collected = false;
        var players = [state.player, state.player2];
        for (var k = 0; k < players.length; k++) {
          var p = players[k];
          if (!p) continue;
          var dx = p.x - c.x;
          var dy = p.y - c.y;
          var distance = Math.sqrt(dx * dx + dy * dy);

          // Expanded pickup radius (+10px) for smooth collection without pixel precision frustration
          if (distance < c.radius + p.radius + 10) {
            state.score += 100;
            var healAmount = (config.isLocalMultiplayer || config.isCPUMultiplayer || config.online) ? 7 : 5;
            state.health = Math.min(100, state.health + healAmount);
            handlers.onScoreUpdate(state.score);
            handlers.onHealthUpdate(state.health);
            addFloatingText(c.x, c.y, '+100', '#fbbf24', 0.95);
            createShockwaveRing(c.x, c.y, c.color, 10);
            for (var n = 0; n < 4; n++) state.particles.push(createParticle(c.x, c.y, c.color));
            collected = true;
            break;
          }
        }

        if (collected) {
          state.collectibles.splice(i, 1);
        }
      }
    }

    function updateAsteroids() {
      for (var i = state.asteroids.length - 1; i >= 0; i--) {
        var asteroid = state.asteroids[i];
        asteroid.x += asteroid.vx;
        asteroid.y += asteroid.vy;
        asteroid.rotation += asteroid.spinSpeed;

        var asteroidDestroyed = false;

        // Check collision with projectile
        for (var j = state.projectiles.length - 1; j >= 0; j--) {
          var proj = state.projectiles[j];
          var pdx = asteroid.x - proj.x;
          var pdy = asteroid.y - proj.y;
          var pdist = Math.sqrt(pdx * pdx + pdy * pdy);
          if (pdist < asteroid.radius + proj.radius) {
            state.score += 20;
            handlers.onScoreUpdate(state.score);
            addFloatingText(asteroid.x, asteroid.y, '+20', asteroid.color, 0.8);
            createShockwaveRing(asteroid.x, asteroid.y, asteroid.color, 12);
            for (var k = 0; k < 6; k++) state.particles.push(createParticle(proj.x, proj.y, asteroid.color));

            state.projectiles.splice(j, 1);
            asteroidDestroyed = true;
            break;
          }
        }

        if (asteroidDestroyed) {
          state.asteroids.splice(i, 1);
          continue;
        }

        // Check collision with player
        var players = [state.player, state.player2];
        for (var q = 0; q < players.length; q++) {
          var p = players[q];
          if (!p) continue;
          var dx = asteroid.x - p.x;
          var dy = asteroid.y - p.y;
          var distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < asteroid.radius + p.radius) {
            if (state.activeEffects.speedBoost > 0) {
              // Ram asteroids aside while overthrusters are hot
              var nx = dx / distance;
              var ny = dy / distance;
              var dot = asteroid.vx * nx + asteroid.vy * ny;
              asteroid.vx = (asteroid.vx - 2 * dot * nx) * 1.2;
              asteroid.vy = (asteroid.vy - 2 * dot * ny) * 1.2;
              var overlap = (asteroid.radius + p.radius) - distance;
              asteroid.x += nx * overlap;
              asteroid.y += ny * overlap;
              shake = 5;
              for (var s = 0; s < 8; s++) state.particles.push(createParticle(asteroid.x, asteroid.y, '#22c55e'));
            } else if (state.activeEffects.shield > 0) {
              state.activeEffects.shield = Math.max(0, state.activeEffects.shield - 100);
              shake = 6;
              addFloatingText(p.x, p.y, 'SHIELD ABSORBED', '#a855f7', 0.95);
              createShockwaveRing(p.x, p.y, '#a855f7', 15);
              for (var t = 0; t < 10; t++) state.particles.push(createParticle(p.x, p.y, '#a855f7'));
              asteroidDestroyed = true;
              break;
            } else if (asteroid.style === 'snow') {
              // Christmas level: no hull damage — the ship freezes instead
              freezeShip(p);
              asteroidDestroyed = true;
              break;
            } else {
              var damage = (config.isLocalMultiplayer || config.isCPUMultiplayer || config.online) ? 18 : 25;
              // Fire powers: Iron Forge shrugs hits off, Eggshell doubles them
              var hitFlame = p.id === 'player1' ? config.flame : config.flame2;
              if (hitFlame && hitFlame.power === 'armor') damage = Math.round(damage * 0.6);
              if (hitFlame && hitFlame.power === 'fragile') damage *= 2;
              state.health -= damage;
              handlers.onHealthUpdate(state.health);
              shake = 22;
              addFloatingText(p.x, p.y, '-' + damage + '% HULL DAMAGE', '#ff0000', 1.25);
              createShockwaveRing(p.x, p.y, '#ff0000', 20);
              for (var u = 0; u < 12; u++) state.particles.push(createParticle(p.x, p.y, '#ff0000'));
              asteroidDestroyed = true;

              if (state.health <= 0) {
                startDeathSequence(p, asteroid); // fatal hit has its own crash sound
              } else {
                state.hitCount++;
                handlers.onHit();
              }
              break;
            }
          }
        }

        if (asteroidDestroyed) {
          state.asteroids.splice(i, 1);
          continue;
        }

        // Remove off-screen asteroids (burnt cookies from the cookie quest
        // and the Christmas level's snowflakes pay nothing for leaving)
        if (asteroid.x < -100 || asteroid.x > canvas.width + 100 ||
            asteroid.y < -100 || asteroid.y > canvas.height + 100) {
          state.asteroids.splice(i, 1);
          if (asteroid.style !== 'burnt' && asteroid.style !== 'snow') {
            state.score += 10;
            handlers.onScoreUpdate(state.score);
          }
        }
      }
    }

    // Fatal hit: blow the ship(s) and the killer asteroid apart on-canvas,
    // hold for a beat so the explosion plays out, then raise game over.
    function startDeathSequence(deadPlayer, killerAsteroid) {
      if (state.dying) return;
      state.dying = true;
      state.deathTimer = 100; // ~1.7s at 60fps
      shake = 40;
      handlers.onDeath();

      function explode(x, y, colors, sparks, ringSize) {
        colors.forEach(function (color) {
          createShockwaveRing(x, y, color, ringSize);
        });
        for (var i = 0; i < sparks; i++) {
          var debris = createParticle(x, y, colors[i % colors.length]);
          debris.vx *= 1.2 + Math.random() * 2.2; // fling debris harder than a normal hit
          debris.vy *= 1.2 + Math.random() * 2.2;
          debris.radius = 2.5 + Math.random() * 4; // chunky, clearly-visible wreckage
          debris.life *= 2.5;
          debris.maxLife = debris.life;
          state.particles.push(debris);
        }
      }

      explode(killerAsteroid.x, killerAsteroid.y, [killerAsteroid.color || '#a855f7', '#fbbf24'], 45, 16);
      [state.player, state.player2].forEach(function (ship) {
        if (!ship) return;
        explode(ship.x, ship.y, ['#22d3ee', '#ff5533', '#ffffff'], 70, 20);
      });
      addFloatingText(deadPlayer.x, deadPlayer.y - 40, 'HULL DESTROYED', '#ff0000', 1.4);

      state.shipsDestroyed = true; // stop drawing the ships — they're debris now
    }

    // A snowflake asteroid hit an unshielded ship: one more part of it
    // freezes (the ice is drawn by drawShipIce). The last part freezes it
    // solid and it shatters. Randoms, in order: the ring's 14 particles, 10
    // createParticle, then the "FROZEN n/3" text id — or, on the last part,
    // startShatterSequence's.
    function freezeShip(p) {
      p.frozen = Math.min(FREEZE_STAGES, p.frozen + 1);
      createShockwaveRing(p.x, p.y, SNOW_COLOR, 14);
      for (var n = 0; n < 10; n++) state.particles.push(createParticle(p.x, p.y, SNOW_WHITE));
      if (p.frozen >= FREEZE_STAGES) {
        startShatterSequence(p);
        return;
      }
      shake = 14;
      addFloatingText(p.x, p.y, 'FROZEN ' + p.frozen + '/' + FREEZE_STAGES, SNOW_COLOR, 1.25);
      handlers.onFreeze(p.frozen);
    }

    // Frozen solid: the ship (both ships in a duo) becomes a block of ice
    // chunks that crumbles away — the chunks let go from the tail up, hop,
    // drop and tumble (updateDeathSequence) — and then it is game over, as
    // for any destroyed hull. Fires onShatter instead of onDeath. Randoms,
    // in order: per ship two rings (18 + 12 particles) and ICE_SHARD_COUNT
    // shards (createIceShard's 9 each); then the "FROZEN SOLID" text id.
    function startShatterSequence(frozenPlayer) {
      if (state.dying) return;
      state.dying = true;
      state.shattered = true;
      state.deathTimer = SHATTER_FRAMES;
      shake = 26;
      handlers.onShatter();
      [state.player, state.player2].forEach(function (ship) {
        if (!ship) return;
        ship.frozen = FREEZE_STAGES;
        createShockwaveRing(ship.x, ship.y, SNOW_COLOR, 18);
        createShockwaveRing(ship.x, ship.y, SNOW_WHITE, 12);
        for (var i = 0; i < ICE_SHARD_COUNT; i++) state.shards.push(createIceShard(ship, i));
      });
      addFloatingText(frozenPlayer.x, frozenPlayer.y - 46, 'FROZEN SOLID', SNOW_WHITE, 1.4);
      state.shipsDestroyed = true; // the ships are ice chunks now
    }

    // The Christmas level is over (won or timed out): the snowflake
    // asteroids still falling melt away — each bursts into 6 particles
    // (createParticle, asteroid array order) — and the ships thaw, so
    // nothing can freeze a ship during the banners or back in the nebula.
    function endSnowstorm() {
      for (var i = state.asteroids.length - 1; i >= 0; i--) {
        var a = state.asteroids[i];
        if (a.style !== 'snow') continue;
        for (var n = 0; n < 6; n++) state.particles.push(createParticle(a.x, a.y, a.color));
        state.asteroids.splice(i, 1);
      }
      state.player.frozen = 0;
      if (state.player2) state.player2.frozen = 0;
    }

    function updateDeathSequence() {
      // Aftermath only: debris flies, rings expand, asteroids keep drifting.
      for (var i = 0; i < state.asteroids.length; i++) {
        var a = state.asteroids[i];
        a.x += a.vx;
        a.y += a.vy;
        a.rotation += a.spinSpeed;
      }
      for (var pt = state.particles.length - 1; pt >= 0; pt--) {
        var particle = state.particles[pt];
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.vx *= 0.985;
        particle.vy *= 0.985;
        particle.life--;
        if (particle.life <= 0) state.particles.splice(pt, 1);
      }
      for (var ft = state.floatingTexts.length - 1; ft >= 0; ft--) {
        var text = state.floatingTexts[ft];
        text.y -= 1.2;
        text.life -= 1;
        text.alpha = Math.max(0, text.life / 60);
        if (text.life <= 0) state.floatingTexts.splice(ft, 1);
      }
      // A ship that froze solid: its ice chunks wait their turn, then fall
      for (var si = state.shards.length - 1; si >= 0; si--) {
        var shard = state.shards[si];
        if (shard.delay > 0) {
          shard.delay--;
          continue;
        }
        shard.vy += ICE_SHARD_GRAVITY;
        shard.x += shard.vx;
        shard.y += shard.vy;
        shard.rotation += shard.spin;
        shard.life--;
        if (shard.life <= 0 || shard.y > canvas.height + 40) state.shards.splice(si, 1);
      }
      if (shake > 0) shake *= 0.9;

      state.deathTimer--;
      if (state.deathTimer <= 0) {
        state.isGameOver = true;
        handlers.onGameOver(state.score);
      }
    }

    // --- Secret cookie quest ------------------------------------------------
    // Everything below only runs for local (never online) Hard runs; see
    // reset() for the eligibility rule and update() for where each piece
    // sits in the frame.

    // The drifting cookie: appears on state.cookieSpawnFrame (only while no
    // quest is running — this is only called then), wobbles across the
    // screen and starts the quest when a ship touches it. Runs in
    // updateSpawns()'s slot, right after updateSpawns(). Randoms: for an
    // Easy or Medium run, the spawn-frame draw on the frame the difficulty
    // reaches QUEST_MIN_DIFFICULTY; the factory's three on the spawn frame; on a
    // catch, startQuest()'s bursts and then the "SECRET LEVEL!" text id.
    function updateDriftingCookie() {
      // An Easy or Medium run that has just climbed into Hard difficulty:
      // schedule the cookie now (one Math.random(), 20–60 s from here).
      if (state.cookieSpawnFrame === -2 && state.difficulty >= QUEST_MIN_DIFFICULTY) {
        state.cookieSpawnFrame = state.frame + 1200 + Math.floor(Math.random() * 2401);
      }
      if (state.frame === state.cookieSpawnFrame && !state.cookie) {
        state.cookie = createDriftingCookie(canvas.width, canvas.height);
      }
      var c = state.cookie;
      if (!c) return;
      c.x += c.vx;
      c.y += Math.sin(state.frame / 25 + c.wobble) * 0.7;
      c.rotation += c.spin;
      var ships = [state.player, state.player2];
      for (var k = 0; k < ships.length; k++) {
        var p = ships[k];
        if (!p) continue;
        var dx = p.x - c.x;
        var dy = p.y - c.y;
        if (Math.sqrt(dx * dx + dy * dy) < c.radius + p.radius + 8) {
          var cx = c.x;
          var cy = c.y;
          startQuest('cookie');
          addFloatingText(cx, cy, 'SECRET LEVEL!', COOKIE_GOLD, 1.6);
          shake = 8;
          return;
        }
      }
      // Gone once it is 60 px past the far edge
      if ((c.vx > 0 && c.x > canvas.width + 60) || (c.vx < 0 && c.x < -60)) {
        state.cookie = null;
      }
    }

    // The drifting snowflake (Christmas level): the cookie's twin. Appears on
    // state.snowflakeSpawnFrame, wobbles across the screen and starts the
    // Christmas level when a ship touches it. Runs right after
    // updateDriftingCookie() (skipped on the frame the cookie is caught).
    // Randoms: the factory's three on the spawn frame; on a catch,
    // startQuest()'s bursts and then the "MERRY CHRISTMAS!" text id.
    function updateDriftingSnowflake() {
      if (state.frame === state.snowflakeSpawnFrame && !state.snowflake) {
        state.snowflake = createDriftingSnowflake(canvas.width, canvas.height);
      }
      var c = state.snowflake;
      if (!c) return;
      c.x += c.vx;
      c.y += Math.sin(state.frame / 25 + c.wobble) * 0.7;
      c.rotation += c.spin;
      var ships = [state.player, state.player2];
      for (var k = 0; k < ships.length; k++) {
        var p = ships[k];
        if (!p) continue;
        var dx = p.x - c.x;
        var dy = p.y - c.y;
        if (Math.sqrt(dx * dx + dy * dy) < c.radius + p.radius + 8) {
          var cx = c.x;
          var cy = c.y;
          startQuest('xmas');
          addFloatingText(cx, cy, 'MERRY CHRISTMAS!', SNOW_WHITE, 1.6);
          shake = 8;
          return;
        }
      }
      // Gone once it is 60 px past the far edge
      if ((c.vx > 0 && c.x > canvas.width + 60) || (c.vx < 0 && c.x < -60)) {
        state.snowflake = null;
      }
    }

    // Catching a doorway (`kind` 'cookie' or 'xmas'): wipe the field — every
    // asteroid bursts into 6 of its own-colored particles (createParticle,
    // asteroid array order), then asteroids, orbs and treats are cleared —
    // and level 1's intro begins. The other doorway, if it is on screen,
    // leaves and comes back 10 s later (no randoms).
    function startQuest(kind) {
      for (var i = 0; i < state.asteroids.length; i++) {
        var a = state.asteroids[i];
        for (var n = 0; n < 6; n++) state.particles.push(createParticle(a.x, a.y, a.color));
      }
      state.asteroids = [];
      state.powerUps = [];
      state.collectibles = [];
      if (kind === 'xmas' && state.cookie) state.cookieSpawnFrame = state.frame + 600;
      if (kind !== 'xmas' && state.snowflake) state.snowflakeSpawnFrame = state.frame + 600;
      state.cookie = null;
      state.snowflake = null;
      state.quest = {
        kind: kind === 'xmas' ? 'xmas' : 'cookie',
        level: 1,
        phase: 'intro',   // 'intro' | 'play' | 'won' | 'complete' | 'failed'
        phaseTimer: 120,  // frames left in a banner phase
        timer: 0,         // play frames elapsed in this level
        goal: (kind === 'xmas' ? XMAS_LEVELS : QUEST_LEVELS)[0].goal,
        collected: 0,
        cookies: [],      // the raining quest cookies (presents in the Christmas level)
        boss: null,       // the Giant Cookie (level 3 only)
        suns: []          // the lethal little suns (level 3 only)
      };
      handlers.onQuestEvent('start', 1, state.quest.kind);
    }

    // The running quest's level list: the cookie quest's three levels or the
    // Christmas level's one.
    function questLevels() {
      return state.quest.kind === 'xmas' ? XMAS_LEVELS : QUEST_LEVELS;
    }

    function questLevelDef() {
      return questLevels()[state.quest.level - 1];
    }

    // The Giant Cookie's level: the cookie quest's third.
    function questIsBossLevel() {
      return state.quest.kind === 'cookie' && state.quest.level === 3;
    }

    // intro -> play: level 3 gets its boss (no randoms) and then its
    // QUEST_SUN_COUNT suns (createQuestSun's 4 draws each); every level then
    // drops a W orb (createQuestWeaponOrb's 3 draws) — the blasters have to
    // be picked up.
    function beginQuestPlay() {
      var q = state.quest;
      q.phase = 'play';
      q.timer = 0;
      if (questIsBossLevel()) {
        q.boss = {
          x: canvas.width / 2,
          y: canvas.height * 0.28,
          vx: 4.8,
          vy: 2.9,
          radius: 58,
          hp: config.questBossHP || QUEST_BOSS_HP,
          maxHp: config.questBossHP || QUEST_BOSS_HP,
          rotation: 0,
          hitFlash: 0,
          contactCooldown: 0 // ship-bump immunity frames (see updateQuestBoss)
        };
        for (var i = 0; i < QUEST_SUN_COUNT; i++) {
          q.suns.push(createQuestSun(canvas.width, canvas.height));
        }
        q.suns[0].hunter = true; // the first sun hunts
      }
      state.powerUps.push(createQuestWeaponOrb(canvas.width, canvas.height));
    }

    function hasWeaponOrbWaiting() {
      for (var i = 0; i < state.powerUps.length; i++) {
        if (state.powerUps[i].subType === 'weapon') return true;
      }
      return false;
    }

    function questLevelWon() {
      var q = state.quest;
      q.phase = 'won';
      q.phaseTimer = 120;
      q.boss = null;
      q.suns = [];
      if (q.kind === 'xmas') endSnowstorm();
      handlers.onQuestEvent('levelWon', q.level, q.kind);
    }

    function questFailed() {
      var q = state.quest;
      q.phase = 'failed';
      q.phaseTimer = 120;
      q.boss = null;
      q.suns = [];
      if (q.kind === 'xmas') endSnowstorm();
      handlers.onQuestEvent('failed', q.level, q.kind);
    }

    // The Christmas level's `rain` and `burnt` chances are tuned for a screen
    // XMAS_LEVEL_WIDTH wide and scale with the width (x0.5 .. x2), so a phone
    // and a wide desktop window get the same blizzard — and the same presents
    // — per inch. The cookie quest's chances are not scaled.
    function questWidthScale() {
      if (state.quest.kind !== 'xmas') return 1;
      return Math.max(0.5, Math.min(2, canvas.width / XMAS_LEVEL_WIDTH));
    }

    // Phase machine + per-frame spawn rolls + boss motion. Runs in
    // updateSpawns()'s slot while a quest is active (after the players,
    // shooting, the effects tick and the wall clamp; before projectiles
    // move), so no asteroids, treats or orbs spawn during a quest.
    // Randoms per play frame, in order: the normal asteroid spawn rolls
    // (levels with `asteroids`, exactly as spawnAsteroids() draws them), then
    // the cookie-rain roll (levels 1–2;
    // not rolled when `rain` is 0), then the burnt-cookie roll (levels 2–3;
    // not rolled when `burnt` is 0), each followed by its factory's draws on
    // a hit; then, on level 3 every 150th play frame, the 8 crumb ids followed
    // by the 4 boss cookies' draws (createBossCookie, on the diagonals); then,
    // on level 3 every 450th play frame with the ship unarmed and no W orb
    // waiting, the re-supply orb's 3 draws. Banner phases and the intro draw
    // nothing.
    // (The Christmas level rolls presents with `rain` and snowflake asteroids
    // with `burnt` — both x questWidthScale — through the same factories' draws;
    // when it is won or times out, endSnowstorm() draws 6 createParticle per
    // snowflake asteroid still on screen, before the banner.) A doorway that falls
    // due while a quest is running waits: it is pushed back 10 s at a time.
    function updateQuest() {
      var q = state.quest;
      var def = questLevelDef();
      if (state.cookieSpawnFrame === state.frame) state.cookieSpawnFrame += 600;
      if (state.snowflakeSpawnFrame === state.frame) state.snowflakeSpawnFrame += 600;
      if (q.phase === 'intro') {
        q.phaseTimer--;
        if (q.phaseTimer <= 0) beginQuestPlay();
        return;
      }
      if (q.phase === 'play') {
        q.timer++;
        if (def.asteroids) spawnAsteroids(def.asteroids);
        var widthScale = questWidthScale();
        if (def.rain > 0 && Math.random() < def.rain * widthScale) {
          q.cookies.push(createQuestCookie(canvas.width));
        }
        if (def.burnt > 0 && Math.random() < def.burnt * widthScale) {
          state.asteroids.push(q.kind === 'xmas'
            ? createSnowAsteroid(canvas.width, canvas.height)
            : createBurntCookie(canvas.width, canvas.height));
        }
        var b = q.boss;
        if (b) {
          b.x += b.vx;
          b.y += b.vy;
          b.rotation += 0.004;
          // Bounce off the world bounds, `radius` in from each edge
          if (b.x < b.radius) { b.x = b.radius; b.vx = Math.abs(b.vx); }
          if (b.x > canvas.width - b.radius) { b.x = canvas.width - b.radius; b.vx = -Math.abs(b.vx); }
          if (b.y < b.radius) { b.y = b.radius; b.vy = Math.abs(b.vy); }
          if (b.y > canvas.height - b.radius) { b.y = canvas.height - b.radius; b.vy = -Math.abs(b.vy); }
          if (b.hitFlash > 0) b.hitFlash--;
          if (b.contactCooldown > 0) b.contactCooldown--;
          if (q.timer % QUEST_BOSS_FIRE_INTERVAL === 0) {
            for (var i = 0; i < 8; i++) {
              var ang = (i / 8) * Math.PI * 2;
              state.asteroids.push(createCrumb(
                b.x + Math.cos(ang) * (b.radius + 12),
                b.y + Math.sin(ang) * (b.radius + 12),
                ang));
            }
            // ...and four burnt cookie asteroids on the diagonals between them
            for (var k = 0; k < 4; k++) {
              var cang = ((k + 0.5) / 4) * Math.PI * 2;
              state.asteroids.push(createBossCookie(
                b.x + Math.cos(cang) * (b.radius + 18),
                b.y + Math.sin(cang) * (b.radius + 18),
                cang));
            }
          }
        }
        if (questIsBossLevel() && q.timer % QUEST_WEAPON_RESUPPLY === 0 &&
            state.activeEffects.weaponUpgrade <= 0 && !hasWeaponOrbWaiting()) {
          state.powerUps.push(createQuestWeaponOrb(canvas.width, canvas.height));
        }
        if (q.timer >= def.duration) questFailed();
        return;
      }
      // Banner phases: 'won', 'failed', 'complete'
      q.phaseTimer--;
      if (q.phaseTimer > 0) return;
      if (q.phase === 'won') {
        if (q.level < questLevels().length) {
          q.level++;
          q.phase = 'intro';
          q.phaseTimer = 120;
          q.timer = 0;
          q.goal = questLevels()[q.level - 1].goal;
          q.collected = 0;
          q.cookies = [];
        } else {
          q.phase = 'complete';
          q.phaseTimer = 180;
          handlers.onQuestComplete(q.kind);
        }
      } else {
        state.quest = null; // 'complete' or 'failed': back to the nebula
      }
    }

    // Quest cookies fall (magnet pulls them exactly like treats) and are
    // picked up during the play phase: +50, collected++, and every 5th one
    // heals 10 hull. Runs right after updateCollectibles(). Randoms per
    // pickup, in order: the "+50" text id, then createShockwaveRing's 6
    // particles (life + id each), then (every 5th cookie) the "+10 HULL"
    // text id.
    function updateQuestCookies() {
      var q = state.quest;
      for (var i = q.cookies.length - 1; i >= 0; i--) {
        var c = q.cookies[i];
        applyMagnetPull(c);
        c.x += c.vx;
        c.y += c.vy;
        c.rotation += c.spin;
        // Gone below the screen (or flung far off by the magnet)
        if (c.y > canvas.height + 40 || c.y < -300 || c.x < -300 || c.x > canvas.width + 300) {
          q.cookies.splice(i, 1);
          continue;
        }
        if (q.phase !== 'play') continue;
        var players = [state.player, state.player2];
        for (var k = 0; k < players.length; k++) {
          var p = players[k];
          if (!p) continue;
          var dx = p.x - c.x;
          var dy = p.y - c.y;
          if (Math.sqrt(dx * dx + dy * dy) < c.radius + p.radius + 10) {
            state.score += 50;
            q.collected++;
            handlers.onScoreUpdate(state.score);
            addFloatingText(c.x, c.y, '+50', COOKIE_GOLD, 0.95);
            createShockwaveRing(c.x, c.y, q.kind === 'xmas' ? SNOW_COLOR : COOKIE_COLOR, 6);
            if (q.collected % QUEST_HEAL_EVERY === 0) {
              // Every 5th cookie patches the hull
              state.health = Math.min(100, state.health + QUEST_HEAL_AMOUNT);
              handlers.onHealthUpdate(state.health);
              addFloatingText(c.x, c.y - 22, '+' + QUEST_HEAL_AMOUNT + '% HULL', '#22c55e', 1.05);
            }
            q.cookies.splice(i, 1);
            if (q.collected >= q.goal && !questIsBossLevel()) questLevelWon();
            break;
          }
        }
      }
    }

    // The Giant Cookie's collisions. Runs right after updateAsteroids().
    // Projectiles within radius + 4 hit (+5, hp--, flash, ring); a ship
    // touching it is pushed out along the normal with its inward velocity
    // zeroed and takes the asteroid damage path (overthrusters: no damage,
    // the boss is NOT destroyed; shield absorbs; else hull damage with the
    // armor/fragile rules), with a 45-frame contact cooldown so one bump
    // doesn't drain the hull every frame. Randoms, in order: per projectile
    // hit (projectile array order, last to first; the loop stops once hp
    // reaches 0) the ring's 5 particles; if hp <= 0: 3 rings of 16, 40
    // createParticle, the "COOKIE JAR CRACKED!" text id; else per ship bump
    // the same particles/text as the matching asteroid-hit branch.
    // Level 3's suns: fly (the hunter steers toward the nearest ship, the
    // others bounce off the world bounds), warm up, and burn any ship that
    // touches one once armed — instant death, no shield, no armor. Runs right
    // after updateQuestBoss(). Randoms on a burn, in order: the "SOLAR
    // FLARE!" text id, the ring's 22 particles, then 16 createParticle.
    function updateQuestSuns() {
      var q = state.quest;
      for (var i = 0; i < q.suns.length; i++) {
        var sun = q.suns[i];
        if (sun.hunter) {
          // Steer toward the nearest ship, capped at the hunter's speed
          var target = null, best = Infinity;
          [state.player, state.player2].forEach(function (sp) {
            if (!sp) return;
            var tdx = sp.x - sun.x, tdy = sp.y - sun.y;
            var td = Math.sqrt(tdx * tdx + tdy * tdy);
            if (td < best) { best = td; target = sp; }
          });
          if (target && best > 0) {
            sun.vx += ((target.x - sun.x) / best) * QUEST_HUNTER_ACCEL;
            sun.vy += ((target.y - sun.y) / best) * QUEST_HUNTER_ACCEL;
            var sp2 = Math.sqrt(sun.vx * sun.vx + sun.vy * sun.vy);
            if (sp2 > QUEST_HUNTER_SPEED) {
              sun.vx = (sun.vx / sp2) * QUEST_HUNTER_SPEED;
              sun.vy = (sun.vy / sp2) * QUEST_HUNTER_SPEED;
            }
          }
        }
        sun.x += sun.vx;
        sun.y += sun.vy;
        if (sun.x < sun.radius) { sun.x = sun.radius; sun.vx = Math.abs(sun.vx); }
        if (sun.x > canvas.width - sun.radius) { sun.x = canvas.width - sun.radius; sun.vx = -Math.abs(sun.vx); }
        if (sun.y < sun.radius) { sun.y = sun.radius; sun.vy = Math.abs(sun.vy); }
        if (sun.y > canvas.height - sun.radius) { sun.y = canvas.height - sun.radius; sun.vy = -Math.abs(sun.vy); }
        if (sun.armTimer > 0) sun.armTimer--;
      }
      if (q.phase !== 'play' || state.dying) return;
      var ships = [state.player, state.player2];
      for (var s = 0; s < q.suns.length; s++) {
        var hot = q.suns[s];
        if (hot.armTimer > 0) continue;
        for (var k = 0; k < ships.length; k++) {
          var p = ships[k];
          if (!p) continue;
          var dx = p.x - hot.x;
          var dy = p.y - hot.y;
          if (Math.sqrt(dx * dx + dy * dy) >= hot.radius + p.radius - 2) continue;
          state.health = 0;
          handlers.onHealthUpdate(state.health);
          shake = 24;
          addFloatingText(p.x, p.y, 'SOLAR FLARE!', SUN_COLOR, 1.3);
          createShockwaveRing(hot.x, hot.y, SUN_COLOR, 22);
          for (var n = 0; n < 16; n++) state.particles.push(createParticle(p.x, p.y, '#fde68a'));
          startDeathSequence(p, { x: hot.x, y: hot.y, color: SUN_COLOR });
          return;
        }
      }
    }

    function updateQuestBoss() {
      var q = state.quest;
      var b = q.boss;
      if (q.phase !== 'play') return;
      for (var j = state.projectiles.length - 1; j >= 0; j--) {
        var proj = state.projectiles[j];
        var pdx = proj.x - b.x;
        var pdy = proj.y - b.y;
        if (Math.sqrt(pdx * pdx + pdy * pdy) < b.radius + 4) {
          state.projectiles.splice(j, 1);
          b.hp--;
          b.hitFlash = 8;
          state.score += 5;
          handlers.onScoreUpdate(state.score);
          createShockwaveRing(proj.x, proj.y, COOKIE_COLOR, 5);
          if (b.hp <= 0) break;
        }
      }
      if (b.hp <= 0) {
        var colors = [COOKIE_COLOR, '#8b5a2b', '#fde68a'];
        for (var r = 0; r < 3; r++) createShockwaveRing(b.x, b.y, colors[r], 16);
        for (var n = 0; n < 40; n++) state.particles.push(createParticle(b.x, b.y, colors[n % 3]));
        addFloatingText(b.x, b.y, 'COOKIE JAR CRACKED!', COOKIE_GOLD, 1.8);
        state.score += 500;
        handlers.onScoreUpdate(state.score);
        shake = 18;
        questLevelWon();
        return;
      }
      var ships = [state.player, state.player2];
      for (var k = 0; k < ships.length; k++) {
        var p = ships[k];
        if (!p) continue;
        var dx = p.x - b.x;
        var dy = p.y - b.y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist >= b.radius + p.radius) continue;
        var nx = dist > 0 ? dx / dist : 0;
        var ny = dist > 0 ? dy / dist : -1;
        // Push the ship out along the normal and kill its inward velocity
        p.x = b.x + nx * (b.radius + p.radius);
        p.y = b.y + ny * (b.radius + p.radius);
        var dot = p.vx * nx + p.vy * ny;
        if (dot < 0) {
          p.vx -= dot * nx;
          p.vy -= dot * ny;
        }
        if (state.activeEffects.speedBoost > 0) {
          // Ramming only bounces the ship off — the jar doesn't budge
          shake = 5;
          for (var s = 0; s < 8; s++) state.particles.push(createParticle(p.x, p.y, '#22c55e'));
          continue;
        }
        if (b.contactCooldown > 0) continue;
        b.contactCooldown = QUEST_BOSS_CONTACT_COOLDOWN;
        if (state.activeEffects.shield > 0) {
          state.activeEffects.shield = Math.max(0, state.activeEffects.shield - 100);
          shake = 6;
          addFloatingText(p.x, p.y, 'SHIELD ABSORBED', '#a855f7', 0.95);
          createShockwaveRing(p.x, p.y, '#a855f7', 15);
          for (var t = 0; t < 10; t++) state.particles.push(createParticle(p.x, p.y, '#a855f7'));
        } else {
          var damage = (config.isLocalMultiplayer || config.isCPUMultiplayer || config.online) ? 18 : 25;
          var hitFlame = p.id === 'player1' ? config.flame : config.flame2;
          if (hitFlame && hitFlame.power === 'armor') damage = Math.round(damage * 0.6);
          if (hitFlame && hitFlame.power === 'fragile') damage *= 2;
          state.health -= damage;
          handlers.onHealthUpdate(state.health);
          shake = 22;
          addFloatingText(p.x, p.y, '-' + damage + '% HULL DAMAGE', '#ff0000', 1.25);
          createShockwaveRing(p.x, p.y, '#ff0000', 20);
          for (var u = 0; u < 12; u++) state.particles.push(createParticle(p.x, p.y, '#ff0000'));
          if (state.health <= 0) {
            startDeathSequence(p, { x: b.x, y: b.y, color: COOKIE_COLOR });
            return;
          }
          state.hitCount++;
          handlers.onHit();
        }
      }
    }

    function update() {
      if (isPaused || !state || state.isGameOver) return;
      state.frame++; // counts every simulated frame (cookie quest timing)

      if (config.online && config.online.role === 'guest') {
        // The host simulates; we mirror it. Keep the star parallax local so
        // the backdrop stays smooth between snapshots.
        for (var gs = 0; gs < stars.length; gs++) {
          stars[gs].y += stars[gs].s * 0.5;
          if (stars[gs].y > canvas.height) stars[gs].y = 0;
        }
        for (var gm = 0; gm < MOVE_KEYS.length; gm++) {
          if (keysPressed[MOVE_KEYS[gm]]) { controlMode = 'keyboard'; break; }
        }
        if (pendingSnapshot) {
          var snap = pendingSnapshot;
          pendingSnapshot = null;
          applySnapshot(snap);
        }
        return;
      }

      if (state.dying) {
        updateDeathSequence();
        syncSleighTeams();
        return;
      }

      // Background stars parallax
      for (var i = 0; i < stars.length; i++) {
        stars[i].y += stars[i].s * 0.5;
        if (stars[i].y > canvas.height) stars[i].y = 0;
      }

      var moveSpeed = (state.activeEffects.speedBoost > 0 ? 8 : 5) * config.speedFactor * config.flameSpeedMult;
      var accel = 0.5 * config.speedFactor * config.flameSpeedMult;
      var friction = 0.92;

      for (var m = 0; m < MOVE_KEYS.length; m++) {
        if (keysPressed[MOVE_KEYS[m]]) {
          controlMode = 'keyboard';
          break;
        }
      }

      updatePlayer1(accel, friction, moveSpeed);
      updatePlayer2(accel, friction, moveSpeed);
      updateShooting();
      if (!state.quest) updateDifficulty(); // difficulty is frozen during the cookie quest

      // Magnet Muzzle: the treat magnet never switches off (kept one tick
      // ahead of the per-frame decay below)
      if (config.flame && config.flame.power === 'magnet' && state.activeEffects.magnet < 2) {
        state.activeEffects.magnet = 2;
      }

      // Update active effects
      var effectKeys = Object.keys(state.activeEffects);
      for (var e = 0; e < effectKeys.length; e++) {
        if (state.activeEffects[effectKeys[e]] > 0) {
          state.activeEffects[effectKeys[e]] -= 1;
        }
      }

      // Boundary check players. Zero any velocity still pressing into a wall,
      // otherwise the speed cap keeps normalizing against it and the ship
      // can barely slide along the edge.
      var players = [state.player, state.player2];
      var p1Bouncy = config.flame && config.flame.power === 'bouncy';
      for (var b = 0; b < players.length; b++) {
        var p = players[b];
        if (!p) continue;
        var clampedX = Math.max(p.radius, Math.min(canvas.width - p.radius, p.x));
        var clampedY = Math.max(p.radius, Math.min(canvas.height - p.radius, p.y));
        var bounce = p1Bouncy && p === state.player;
        if (clampedX !== p.x) p.vx = bounce ? -p.vx * 0.85 : 0;
        if (clampedY !== p.y) p.vy = bounce ? -p.vy * 0.85 : 0;
        p.x = clampedX;
        p.y = clampedY;
      }

      if (state.quest) {
        // Cookie quest: no asteroid/treat/orb spawns; cookie rain, burnt
        // cookies and the boss's motion instead.
        updateQuest();
      } else {
        updateSpawns();
        updateDriftingCookie(); // the secret cookie: spawn on its frame, drift, catch
        if (!state.quest) updateDriftingSnowflake(); // the Christmas snowflake, likewise
      }

      // Update Projectiles
      for (var pi = state.projectiles.length - 1; pi >= 0; pi--) {
        var proj = state.projectiles[pi];
        proj.x += proj.vx;
        proj.y += proj.vy;
        if (proj.y < -50 || proj.x < -100 || proj.x > canvas.width + 100) {
          state.projectiles.splice(pi, 1);
        }
      }

      updatePowerUps();

      updateCollectibles();
      if (state.quest) updateQuestCookies(); // raining cookies: fall, magnet, pickup
      updateAsteroids();
      if (state.quest && state.quest.boss) updateQuestBoss(); // Giant Cookie: shots, ship bumps, death
      if (state.quest && state.quest.suns.length) updateQuestSuns(); // level 3's lethal suns

      // Magnet burns twice as fast as the other effects (also ticked in the
      // effects loop above). This second tick must come AFTER
      // updateCollectibles(): the Magnet Muzzle fire power tops the effect up
      // to 2 each frame, and ticking twice before the pull ran left it at 0
      // exactly when updateCollectibles() checked it, so the power did nothing.
      if (state.activeEffects.magnet > 0) {
        state.activeEffects.magnet -= 1;
      }

      // Update Particles
      for (var pt = state.particles.length - 1; pt >= 0; pt--) {
        var particle = state.particles[pt];
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.life--;
        if (particle.life <= 0) {
          state.particles.splice(pt, 1);
        }
      }
      // (skip the cap on the death frame so the full explosion survives)
      if (!state.dying && state.particles.length > 80) {
        state.particles.splice(0, state.particles.length - 80);
      }

      if (state.projectiles.length > 30) {
        state.projectiles.splice(0, state.projectiles.length - 30);
      }

      // Update Floating Texts
      for (var ft = state.floatingTexts.length - 1; ft >= 0; ft--) {
        var text = state.floatingTexts[ft];
        text.y -= 1.2;
        text.life -= 1;
        text.alpha = Math.max(0, text.life / 60);
        if (text.life <= 0) {
          state.floatingTexts.splice(ft, 1);
        }
      }
      if (state.floatingTexts.length > 12) {
        state.floatingTexts.splice(0, state.floatingTexts.length - 12);
      }

      syncSleighTeams();

      // Handle screen shake
      if (shake > 0) shake *= 0.9;
    }

    // --- Draw -------------------------------------------------------------

    function drawStars() {
      ctx.fillStyle = 'white';
      for (var i = 0; i < stars.length; i++) {
        ctx.beginPath();
        ctx.arc(stars[i].x, stars[i].y, stars[i].s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawAtmosphere() {
      if (state.shipsDestroyed || !state.player) return;
      var gradient = ctx.createRadialGradient(
        state.player.x, state.player.y, 0,
        state.player.x, state.player.y, 400
      );
      gradient.addColorStop(0, 'rgba(0, 255, 255, 0.08)');
      gradient.addColorStop(1, 'transparent');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    function drawDonut(c) {
      var R = c.radius * 1.25;
      ctx.shadowBlur = 12;
      ctx.shadowColor = c.color;

      // Dough rim, then pink frosting on top
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.fillStyle = '#d9a066';
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.9, 0, Math.PI * 2);
      ctx.fillStyle = '#f472b6';
      ctx.fill();

      // Hole
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.38, 0, Math.PI * 2);
      ctx.fillStyle = '#09090b';
      ctx.fill();

      // Sprinkles on the frosting band
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      c.sprinkles.forEach(function (s) {
        var sx = Math.cos(s.a) * R * s.d;
        var sy = Math.sin(s.a) * R * s.d;
        ctx.strokeStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(sx - Math.cos(s.rot) * 2, sy - Math.sin(s.rot) * 2);
        ctx.lineTo(sx + Math.cos(s.rot) * 2, sy + Math.sin(s.rot) * 2);
        ctx.stroke();
      });
    }

    // Mini waffle-cone sundae: three scoops, whipped cream with sprinkles,
    // cherry on top and sparkles — a tiny take on the reference art.
    function drawSundae(c) {
      var R = c.radius * 1.35;
      ctx.shadowBlur = 10;
      ctx.shadowColor = c.color;

      // Waffle cone
      ctx.beginPath();
      ctx.moveTo(-R * 0.55, R * 0.15);
      ctx.lineTo(R * 0.55, R * 0.15);
      ctx.lineTo(0, R * 1.5);
      ctx.closePath();
      ctx.fillStyle = '#e8a33d';
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-R * 0.4, R * 0.35);
      ctx.lineTo(R * 0.15, R * 1.15);
      ctx.moveTo(-R * 0.1, R * 0.2);
      ctx.lineTo(R * 0.35, R * 0.85);
      ctx.moveTo(R * 0.4, R * 0.35);
      ctx.lineTo(-R * 0.15, R * 1.15);
      ctx.moveTo(R * 0.1, R * 0.2);
      ctx.lineTo(-R * 0.35, R * 0.85);
      ctx.stroke();

      // Three scoops: lemon, blueberry, strawberry in front
      ctx.beginPath();
      ctx.arc(-R * 0.42, -R * 0.15, R * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = '#fde68a';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(R * 0.42, -R * 0.15, R * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = '#93c5fd';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -R * 0.05, R * 0.48, 0, Math.PI * 2);
      ctx.fillStyle = '#f9a8d4';
      ctx.fill();

      // Whipped cream swirl with sprinkles
      ctx.beginPath();
      ctx.arc(0, -R * 0.6, R * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = '#fff7ed';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      [['#ef4444', -0.2, -0.65, 0.6], ['#22c55e', 0.15, -0.5, -0.4],
       ['#3b82f6', 0.02, -0.78, 0.1], ['#f59e0b', -0.12, -0.45, -0.9]].forEach(function (s) {
        ctx.strokeStyle = s[0];
        ctx.beginPath();
        ctx.moveTo(s[1] * R - Math.cos(s[3]) * 1.6, s[2] * R - Math.sin(s[3]) * 1.6);
        ctx.lineTo(s[1] * R + Math.cos(s[3]) * 1.6, s[2] * R + Math.sin(s[3]) * 1.6);
        ctx.stroke();
      });

      // Cherry with stem
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -R * 1.0);
      ctx.quadraticCurveTo(R * 0.12, -R * 1.25, R * 0.2, -R * 1.35);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -R * 0.98, R * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ef4444';
      ctx.shadowBlur = 8;
      ctx.shadowColor = '#ef4444';
      ctx.fill();
      ctx.shadowBlur = 0;

      // Sparkles
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 1;
      [[0.62, -0.6], [-0.68, 0.25]].forEach(function (pos) {
        var sx = pos[0] * R;
        var sy = pos[1] * R;
        ctx.beginPath();
        ctx.moveTo(sx - 3, sy);
        ctx.lineTo(sx + 3, sy);
        ctx.moveTo(sx, sy - 3);
        ctx.lineTo(sx, sy + 3);
        ctx.stroke();
      });
    }

    function drawCollectibles() {
      state.collectibles.forEach(function (c) {
        ctx.save();
        ctx.translate(c.x, c.y);
        if (c.kind === 'donut') drawDonut(c);
        else drawSundae(c);
        ctx.restore();

        // Halo
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.radius + 6 + Math.sin(Date.now() / 200) * 2, 0, Math.PI * 2);
        ctx.strokeStyle = c.color;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.3;
        ctx.stroke();
        ctx.globalAlpha = 1.0;
      });
    }

    function drawPowerUps() {
      state.powerUps.forEach(function (pu) {
        // Blinking effect when expiring
        if (pu.life !== undefined && pu.life < 300 && Math.floor(pu.life / 10) % 2 === 0) return;

        ctx.beginPath();
        ctx.arc(pu.x, pu.y, pu.radius, 0, Math.PI * 2);
        ctx.fillStyle = pu.color;
        ctx.shadowBlur = 15;
        ctx.shadowColor = pu.color;
        ctx.fill();
        ctx.shadowBlur = 0;

        // Icon letter
        ctx.fillStyle = 'white';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        var label = pu.subType === 'shield' ? 'S'
          : (pu.subType === 'speed' ? 'V'
          : (pu.subType === 'magnet' ? 'M' : 'W'));
        ctx.fillText(label, pu.x, pu.y);

        // Rotating ring
        ctx.beginPath();
        ctx.arc(pu.x, pu.y, pu.radius + 3, 0, Math.PI * 2);
        ctx.strokeStyle = pu.color;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.lineDashOffset = -Date.now() / 20;
        ctx.stroke();
        ctx.setLineDash([]);
      });
    }

    function drawProjectiles() {
      state.projectiles.forEach(function (p) {
        ctx.save();
        var angle = Math.atan2(p.vy, p.vx);
        var length = 18;

        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - Math.cos(angle) * length, p.y - Math.sin(angle) * length);

        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Draw pristine inner core
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      });
    }

    function drawParticles() {
      state.particles.forEach(function (p) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.maxLife ? Math.max(0, p.life / p.maxLife) : Math.max(0, (p.life || 1) / 25);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    // Trace the asteroid's outline in local (translated/rotated) coordinates.
    function traceAsteroidPath(a) {
      ctx.beginPath();
      var steps = a.vertices.length;
      for (var i = 0; i < steps; i++) {
        var angle = (i / steps) * Math.PI * 2;
        var r = a.radius * a.vertices[i];
        if (i === 0) ctx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
        else ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
      }
      ctx.closePath();
    }

    // Shaded cratered rock — mini of the photo reference.
    function drawRockyAsteroid(a) {
      var R = a.radius;
      var P = ASTEROID_PALETTES[a.tint] || ASTEROID_PALETTES.purple;
      var g = ctx.createLinearGradient(-R, -R, R, R);
      g.addColorStop(0, P.gradient[0]);
      g.addColorStop(0.45, P.gradient[1]);
      g.addColorStop(1, P.gradient[2]);
      ctx.fillStyle = g;
      ctx.shadowBlur = 10;
      ctx.shadowColor = P.glow;
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.save();
      ctx.clip();
      a.craters.forEach(function (crater) {
        var cx = crater.rx * R;
        var cy = crater.ry * R;
        var cr = crater.r * R;
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fillStyle = P.craterFill;
        ctx.fill();
        // sunlit rim on the lower-right of each crater
        ctx.beginPath();
        ctx.arc(cx, cy, cr, Math.PI * 0.1, Math.PI * 0.9);
        ctx.strokeStyle = P.craterRim;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });
      a.speckles.forEach(function (dot) {
        ctx.beginPath();
        ctx.arc(dot.rx * R, dot.ry * R, dot.r * R + 0.6, 0, Math.PI * 2);
        ctx.fillStyle = P.speckle;
        ctx.fill();
      });
      ctx.restore();
    }

    // Chunky cel-shaded rock with angular potholes — mini of the low-poly art.
    function drawFacetedAsteroid(a) {
      var R = a.radius;
      var P = ASTEROID_PALETTES[a.tint] || ASTEROID_PALETTES.purple;
      ctx.fillStyle = P.base;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = P.outline;
      ctx.stroke();

      ctx.save();
      ctx.clip();
      // Two flat facet highlights toward the light
      ctx.fillStyle = P.facet;
      ctx.beginPath();
      ctx.moveTo(-R, -R);
      ctx.lineTo(R * 0.25, -R * 0.55);
      ctx.lineTo(-R * 0.3, R * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = P.facetSoft;
      ctx.beginPath();
      ctx.moveTo(R * 0.1, -R);
      ctx.lineTo(R * 0.8, -R * 0.3);
      ctx.lineTo(R * 0.25, -R * 0.1);
      ctx.closePath();
      ctx.fill();

      // Angular hexagon potholes
      ctx.fillStyle = P.hole;
      a.craters.forEach(function (crater) {
        var cx = crater.rx * R;
        var cy = crater.ry * R;
        var cr = crater.r * R * 1.2;
        ctx.beginPath();
        for (var i = 0; i < 6; i++) {
          var ha = crater.rot + (i / 6) * Math.PI * 2;
          var hx = cx + Math.cos(ha) * cr;
          var hy = cy + Math.sin(ha) * cr;
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();
    }

    // Smooth round rock with big rimmed craters — mini of the round cartoon art.
    function drawBlobbyAsteroid(a) {
      var R = a.radius;
      var P = ASTEROID_PALETTES[a.tint] || ASTEROID_PALETTES.purple;
      ctx.fillStyle = P.blobBase;
      ctx.shadowBlur = 8;
      ctx.shadowColor = P.glow;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = P.blobOutline;
      ctx.stroke();

      ctx.save();
      ctx.clip();
      // Lit side
      ctx.fillStyle = P.lit;
      ctx.beginPath();
      ctx.arc(-R * 0.35, -R * 0.35, R * 1.05, 0, Math.PI * 2);
      ctx.fill();

      // Big organic craters with light rims
      a.craters.forEach(function (crater) {
        var cx = crater.rx * R;
        var cy = crater.ry * R;
        var cr = crater.r * R;
        ctx.beginPath();
        ctx.ellipse(cx, cy, cr * 1.35, cr * 0.95, crater.rot, 0, Math.PI * 2);
        ctx.fillStyle = P.blobCrater;
        ctx.fill();
        ctx.strokeStyle = P.blobRim;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
      ctx.restore();
    }

    // Charred cookie — the cookie quest's burnt cookies and crumbs. A round
    // silhouette from the vertex list, a charred edge and 5 darker chips
    // placed from the vertices, so nothing is random at draw time.
    function drawBurntCookie(a) {
      var R = a.radius;
      var P = ASTEROID_PALETTES.burnt;
      var g = ctx.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R);
      g.addColorStop(0, P.gradient[0]);
      g.addColorStop(0.6, P.gradient[1]);
      g.addColorStop(1, P.gradient[2]);
      ctx.fillStyle = g;
      ctx.shadowBlur = 10;
      ctx.shadowColor = P.glow;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = P.outline; // charred edge
      ctx.stroke();

      ctx.save();
      ctx.clip();
      ctx.fillStyle = P.hole;
      for (var k = 0; k < BURNT_CHIPS.length; k++) {
        var chip = BURNT_CHIPS[k];
        ctx.beginPath();
        ctx.arc(chip[0] * R, chip[1] * R, chip[2] * R, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // --- Christmas level: drawing (no Math.random() anywhere here) -----------

    // A six-armed snow crystal of radius R as one path to stroke: every arm
    // carries two pairs of side branches (45% and 72% of the way out, 60°
    // off the arm).
    function traceSnowCrystal(R) {
      ctx.beginPath();
      for (var i = 0; i < 6; i++) {
        var a = i * Math.PI / 3;
        var ux = Math.cos(a);
        var uy = Math.sin(a);
        ctx.moveTo(0, 0);
        ctx.lineTo(ux * R, uy * R);
        for (var b = 0; b < 2; b++) {
          var at = b === 0 ? 0.45 : 0.72;
          var len = (b === 0 ? 0.3 : 0.2) * R;
          for (var s = -1; s <= 1; s += 2) {
            var ba = a + s * Math.PI / 3;
            ctx.moveTo(ux * R * at, uy * R * at);
            ctx.lineTo(ux * R * at + Math.cos(ba) * len, uy * R * at + Math.sin(ba) * len);
          }
        }
      }
    }

    // Snowflake asteroid (the Christmas level's hazard): a frosty disc the
    // size of its hitbox with a white crystal on top.
    function drawSnowAsteroid(a) {
      var R = a.radius;
      var P = ASTEROID_PALETTES.snow;
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.shadowBlur = 12;
      ctx.shadowColor = P.glow;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();

      traceSnowCrystal(R * 0.92);
      ctx.lineCap = 'round';
      ctx.strokeStyle = SNOW_WHITE;
      ctx.lineWidth = Math.max(2, R * 0.14);
      ctx.shadowBlur = 8;
      ctx.shadowColor = SNOW_GLOW;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = SNOW_COLOR;
      ctx.fill();
    }

    // The drifting snowflake (the Christmas level's doorway): a bright
    // crystal inside a softly pulsing halo, so it reads as "catch me".
    function drawDriftingSnowflake(s) {
      var pulse = 0.5 + 0.5 * Math.sin(state.frame / 12);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.beginPath();
      ctx.arc(0, 0, s.radius + 5 + pulse * 3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(240, 249, 255, 0.6)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.rotate(s.rotation);
      traceSnowCrystal(s.radius);
      ctx.lineCap = 'round';
      ctx.strokeStyle = SNOW_WHITE;
      ctx.lineWidth = 2.4;
      ctx.shadowBlur = 16;
      ctx.shadowColor = SNOW_GLOW;
      ctx.stroke();
      ctx.restore();
    }

    // A falling present (the Christmas level's quest cookie), in local
    // coordinates: a wrapped box seen from above with a ribbon cross and a
    // bow. The wrapping comes from the id (presentLook).
    function drawPresent(c) {
      var look = presentLook(c.id);
      var h = c.radius * 0.85;
      ctx.save();
      ctx.rotate(c.rotation);
      ctx.fillStyle = look[0];
      ctx.shadowBlur = 12;
      ctx.shadowColor = look[0];
      ctx.fillRect(-h, -h, h * 2, h * 2);
      ctx.shadowBlur = 0;
      ctx.fillStyle = look[2]; // ribbon cross
      ctx.fillRect(-h * 0.2, -h, h * 0.4, h * 2);
      ctx.fillRect(-h, -h * 0.2, h * 2, h * 0.4);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-h, -h, h * 2, h * 2);
      // bow: two loops and a knot
      ctx.strokeStyle = look[1];
      ctx.lineWidth = 1;
      for (var side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.ellipse(side * h * 0.4, -h * 0.12, h * 0.32, h * 0.2, side * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, h * 0.17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // The Santa Sleigh skin's body, drawn in place of the rocket (local ship
    // coordinates, R = ship radius): plays santaSleighShapes. `flame` is the
    // pilot's equipped fire, which dresses the reindeer; the sleigh has no
    // exhaust. The shape list only depends on (R, fire), so it is kept.
    var sleighShapeCache = {};
    var sleighShapeCount = 0;
    function drawSantaSleigh(R, flame, wink, team, solo, trot) {
      var key = R + '|' + ((flame && flame.id) || '') + (wink ? '|wink' : '') + '|' + team + '|' + solo + (trot ? '|trot' : '');
      var shapes = sleighShapeCache[key];
      if (!shapes) {
        if (sleighShapeCount >= 40) { sleighShapeCache = {}; sleighShapeCount = 0; }
        shapes = sleighShapeCache[key] = santaSleighShapes(R, flame || null,
          solo === undefined ? { wink: !!wink, team: team } : { solo: solo, trot: !!trot });
        sleighShapeCount++;
      }
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (var i = 0; i < shapes.length; i++) {
        var sh = shapes[i];
        ctx.beginPath();
        for (var j = 0; j < sh.d.length; j++) {
          var o = sh.d[j];
          if (o[0] === 'M') ctx.moveTo(o[1], o[2]);
          else if (o[0] === 'L') ctx.lineTo(o[1], o[2]);
          else if (o[0] === 'Q') ctx.quadraticCurveTo(o[1], o[2], o[3], o[4]);
          else if (o[0] === 'Z') ctx.closePath();
          else if (o[0] === 'C') {
            ctx.moveTo(o[1] + o[3], o[2]);
            ctx.arc(o[1], o[2], o[3], 0, Math.PI * 2);
          } else {
            ctx.moveTo(o[1] + Math.cos(o[5]) * o[3], o[2] + Math.sin(o[5]) * o[3]);
            ctx.ellipse(o[1], o[2], o[3], o[4], o[5], 0, Math.PI * 2);
          }
        }
        if (sh.fill) {
          if (sh.glow) {
            ctx.shadowBlur = sh.blur;
            ctx.shadowColor = sh.glow;
          }
          if (sh.grad) {
            var g = ctx.createLinearGradient(sh.grad.x0, sh.grad.y0, sh.grad.x1, sh.grad.y1);
            for (var k = 0; k < sh.grad.stops.length; k++) g.addColorStop(k / (sh.grad.stops.length - 1), sh.grad.stops[k]);
            ctx.fillStyle = g;
          } else {
            ctx.fillStyle = sh.fill;
          }
          ctx.fill();
          ctx.shadowBlur = 0;
        }
        if (sh.stroke) {
          ctx.strokeStyle = sh.stroke;
          ctx.lineWidth = Math.max(0.7, sh.w);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    function drawAsteroids() {
      state.asteroids.forEach(function (a) {
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(a.rotation);
        traceAsteroidPath(a);
        if (a.style === 'faceted') drawFacetedAsteroid(a);
        else if (a.style === 'blobby') drawBlobbyAsteroid(a);
        else if (a.style === 'burnt') drawBurntCookie(a);
        else if (a.style === 'snow') drawSnowAsteroid(a);
        else drawRockyAsteroid(a);
        ctx.restore();
      });
    }

    // --- Secret cookie quest: drawing (no Math.random() anywhere here) ------

    // A chocolate-chip cookie disc in local coordinates: tan dough with a
    // soft glow and a scattered handful of chips (one of the layouts above).
    function drawCookieDisc(R, rotation, chips) {
      ctx.save();
      ctx.rotate(rotation);
      var g = ctx.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R);
      g.addColorStop(0, '#f1c27d');
      g.addColorStop(0.7, '#d4a373');
      g.addColorStop(1, '#a86f3a');
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.shadowBlur = 14;
      ctx.shadowColor = COOKIE_COLOR;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#8b5a2b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#3b2314';
      for (var i = 0; i < chips.length; i++) {
        ctx.beginPath();
        ctx.arc(chips[i][0] * R, chips[i][1] * R, chips[i][2] * R, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Outline of a cookie with a bite out of its upper right, as one path:
    // the disc's arc around to the bite, then the bite circle's inner arc
    // back to the start (so it can be filled, stroked and clipped as one).
    function traceBittenCookie(R) {
      var TAU = Math.PI * 2;
      var theta = -Math.PI / 4; // bite direction
      var d = R * 0.92;         // bite circle center distance
      var r = R * 0.42;         // bite circle radius
      var cx = Math.cos(theta) * d;
      var cy = Math.sin(theta) * d;
      var alpha = Math.acos((R * R + d * d - r * r) / (2 * R * d));
      var a1 = theta + alpha;
      var a2 = theta - alpha;
      var p1x = Math.cos(a1) * R;
      var p1y = Math.sin(a1) * R;
      var p2x = Math.cos(a2) * R;
      var p2y = Math.sin(a2) * R;
      ctx.beginPath();
      ctx.arc(0, 0, R, a1, a2 + TAU);
      var b2 = Math.atan2(p2y - cy, p2x - cx);
      var b1 = Math.atan2(p1y - cy, p1x - cx);
      var mid = theta + Math.PI; // the bite arc inside the disc faces the center
      var clockwise = ((mid - b2 + TAU * 2) % TAU) < ((b1 - b2 + TAU * 2) % TAU);
      ctx.arc(cx, cy, r, b2, b1, !clockwise);
      ctx.closePath();
    }

    // The Giant Cookie: a big bitten cookie with chips, a white flash while
    // hitFlash > 0 and an hp bar above it.
    function drawQuestBoss(b) {
      var R = b.radius;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rotation);
      traceBittenCookie(R);
      var g = ctx.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R);
      g.addColorStop(0, '#f1c27d');
      g.addColorStop(0.7, '#d4a373');
      g.addColorStop(1, '#a86f3a');
      ctx.fillStyle = g;
      ctx.shadowBlur = 28;
      ctx.shadowColor = COOKIE_COLOR;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#8b5a2b';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#3b2314';
      var chips = [[-0.45, -0.35], [0.1, -0.55], [-0.6, 0.2], [0, 0.05], [0.5, 0.3], [-0.25, 0.6], [0.3, 0.65]];
      for (var i = 0; i < chips.length; i++) {
        ctx.beginPath();
        ctx.arc(chips[i][0] * R, chips[i][1] * R, R * (0.11 + 0.02 * (i % 3)), 0, Math.PI * 2);
        ctx.fill();
      }
      if (b.hitFlash > 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.7 * b.hitFlash / 8) + ')';
        ctx.fillRect(-R, -R, R * 2, R * 2);
      }
      ctx.restore();
      ctx.restore();

      // HP bar above the jar: dark track, gold fill
      var w = 110;
      var h = 7;
      var x = b.x - w / 2;
      var y = b.y - R - 22;
      ctx.save();
      ctx.fillStyle = 'rgba(9, 12, 28, 0.8)';
      roundedRect(x - 1, y - 1, w + 2, h + 2, 4);
      ctx.fill();
      ctx.fillStyle = COOKIE_GOLD;
      ctx.shadowBlur = 8;
      ctx.shadowColor = COOKIE_GOLD;
      roundedRect(x, y, w * Math.max(0, b.hp / b.maxHp), h, 3);
      ctx.fill();
      ctx.restore();
    }

    // A little sun in classic clipart style: a bright yellow disc with a bold
    // orange outline and a ring of 12 pointed triangular rays (long and
    // short alternating), slowly turning. No face. Faint and pulsing while
    // it is still warming up. Nothing random here.
    function drawQuestSun(sun) {
      var R = sun.radius;
      var t = Date.now() / 1000;
      var arming = sun.armTimer > 0;
      ctx.save();
      ctx.translate(sun.x, sun.y);
      ctx.rotate(t * (sun.hunter ? 1.8 : 0.6));
      ctx.globalAlpha = arming ? 0.35 + 0.35 * (1 - sun.armTimer / QUEST_SUN_ARM_FRAMES) + 0.15 * Math.sin(t * 18) : 1;
      ctx.lineJoin = 'round';
      ctx.shadowBlur = 18;
      ctx.shadowColor = sun.hunter ? '#ef4444' : SUN_COLOR;
      // Rays: triangles rooted just inside the disc edge (red-hot on the hunter)
      ctx.fillStyle = sun.hunter ? '#f87171' : '#fb923c';
      ctx.strokeStyle = sun.hunter ? '#991b1b' : '#c2410c';
      ctx.lineWidth = 1.5;
      for (var i = 0; i < 12; i++) {
        var a = i * (Math.PI / 6);
        var tip = R * (i % 2 ? 1.6 : 2.0);
        var half = 0.26; // half the ray's angular width at its base
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - half) * R * 0.92, Math.sin(a - half) * R * 0.92);
        ctx.lineTo(Math.cos(a) * tip, Math.sin(a) * tip);
        ctx.lineTo(Math.cos(a + half) * R * 0.92, Math.sin(a + half) * R * 0.92);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      // Body: yellow disc shading to orange at the rim, bold outline
      var g = ctx.createRadialGradient(-R * 0.25, -R * 0.25, R * 0.1, 0, 0, R);
      g.addColorStop(0, '#fef9c3');
      g.addColorStop(0.5, '#fde047');
      g.addColorStop(1, '#f59e0b');
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#c2410c';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    }

    // Drifting cookie and snowflake, raining quest cookies (presents in the
    // Christmas level), the boss and its suns — drawn after the asteroids
    // and before the ships.
    function drawCookies() {
      if (state.cookie) {
        ctx.save();
        ctx.translate(state.cookie.x, state.cookie.y);
        drawCookieDisc(state.cookie.radius, state.cookie.rotation, cookieChipLayout(state.cookie.id));
        ctx.restore();
      }
      if (state.snowflake) drawDriftingSnowflake(state.snowflake);
      if (!state.quest) return;
      var xmas = state.quest.kind === 'xmas';
      state.quest.cookies.forEach(function (c) {
        ctx.save();
        ctx.translate(c.x, c.y);
        if (xmas) drawPresent(c);
        else drawCookieDisc(c.radius, c.rotation, cookieChipLayout(c.id));
        ctx.restore();
      });
      if (state.quest.boss) drawQuestBoss(state.quest.boss);
      state.quest.suns.forEach(drawQuestSun);
    }

    function formatClock(frames) {
      var secs = Math.max(0, Math.ceil(frames / 60));
      var m = Math.floor(secs / 60);
      var s = secs % 60;
      return m + ':' + (s < 10 ? '0' : '') + s;
    }

    // Quest status line under the HUD bar plus the phase banners (drawn
    // last, after the tutorial card).
    function drawQuestOverlay() {
      var q = state.quest;
      if (!q) return;
      var def = questLevelDef();
      var xmas = q.kind === 'xmas';
      // The cookie quest is gold; the Christmas level is icy white and blue.
      var titleColor = xmas ? SNOW_WHITE : COOKIE_GOLD;
      var textColor = xmas ? SNOW_COLOR : '#fde68a';
      var glowColor = xmas ? SNOW_GLOW : COOKIE_GOLD;
      var cx = canvas.width / 2;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      var status;
      if (xmas) {
        status = 'CHRISTMAS LEVEL · ' + def.name + ' · ' + q.collected + '/' + q.goal + ' PRESENTS';
      } else {
        var progress = q.level === 3
          ? 'GIANT COOKIE ' + (q.boss ? (q.boss.maxHp - q.boss.hp) + '/' + q.boss.maxHp : QUEST_BOSS_HP + '/' + QUEST_BOSS_HP)
          : q.collected + '/' + q.goal + ' COOKIES';
        status = 'SECRET LEVEL ' + q.level + '/3 · ' + def.name + ' · ' + progress;
      }
      ctx.font = '12px monospace';
      ctx.fillStyle = textColor;
      ctx.shadowBlur = 10;
      ctx.shadowColor = glowColor;
      ctx.fillText(status + ' · ' + formatClock(def.duration - q.timer), cx, 120);

      var title = null;
      var sub = null;
      var total = 0;
      if (q.phase === 'intro') {
        title = xmas ? 'CHRISTMAS LEVEL' : 'SECRET LEVEL ' + q.level;
        sub = def.name + ' · ' + def.hint;
        total = 120;
      } else if (q.phase === 'won') {
        title = 'LEVEL CLEARED!';
        total = 120;
      } else if (q.phase === 'failed') {
        title = "TIME'S UP";
        sub = 'BACK TO THE NEBULA';
        total = 120;
      } else if (q.phase === 'complete') {
        title = xmas ? 'MERRY CHRISTMAS!' : 'COOKIE QUEST COMPLETE!';
        sub = xmas ? '+500 COINS · SANTA SLEIGH UNLOCKED' : '+1000 COINS · 3 SECRET SKINS UNLOCKED';
        total = 180;
      }
      if (title) {
        // fade in over the first 15 frames, out over the last 20
        var alpha = Math.max(0, Math.min(1, (total - q.phaseTimer) / 15, q.phaseTimer / 20));
        ctx.globalAlpha = alpha;
        ctx.font = '900 34px sans-serif';
        ctx.fillStyle = titleColor;
        ctx.shadowBlur = 24;
        ctx.shadowColor = glowColor;
        ctx.fillText(title, cx, canvas.height / 2 - 30);
        if (sub) {
          ctx.font = 'bold 14px monospace';
          ctx.fillStyle = textColor;
          ctx.shadowBlur = 10;
          ctx.fillText(sub, cx, canvas.height / 2 + 10);
        }
      }
      ctx.restore();
    }

    // The ice on a part-frozen ship (local ship coordinates, R = ship radius,
    // heading up): a faceted block of ice that grips the tail and climbs a
    // step (1 / FREEZE_STAGES of the way) to the nose with every snowflake hit, with a jagged
    // frost line on top, icicles underneath and a few cracks. On the Santa
    // Sleigh the block lies along the team instead: it grips the back of the
    // sleigh and creeps forward to Rudolph (SLEIGH_ICE).
    function drawShipIce(R, frozen, sleigh) {
      var halfW = R * (sleigh ? SLEIGH_ICE[0] : 1.3);
      var top = R * (sleigh ? SLEIGH_ICE[1] : -1.75);
      var bottom = R * (sleigh ? SLEIGH_ICE[2] : 1.3);
      var edge = bottom - (bottom - top) * Math.min(1, frozen / FREEZE_STAGES);
      var k, y;
      ctx.save();
      if (sleigh) {
        ctx.rotate(SLEIGH_ICE_TURN);
        ctx.translate(R * SLEIGH_ICE[3], 0);
      }
      ctx.lineJoin = 'round';
      ctx.beginPath();
      // frost line, left to right
      for (k = 0; k < ICE_FROST_LINE.length; k++) {
        var fx = -halfW + (2 * halfW) * (k / (ICE_FROST_LINE.length - 1));
        if (k === 0) ctx.moveTo(fx, edge + ICE_FROST_LINE[k] * R);
        else ctx.lineTo(fx, edge + ICE_FROST_LINE[k] * R);
      }
      // right side down, icicles along the bottom, left side up
      for (k = 1; k < ICE_SIDE_BULGE.length; k++) {
        y = edge + (bottom - edge) * (k / (ICE_SIDE_BULGE.length - 1));
        ctx.lineTo(halfW + ICE_SIDE_BULGE[k] * R, y);
      }
      for (k = 0; k < ICE_ICICLES.length; k++) {
        ctx.lineTo(halfW * ICE_ICICLES[k][0], bottom + ICE_ICICLES[k][1] * R);
      }
      for (k = ICE_SIDE_BULGE.length - 1; k >= 1; k--) {
        y = edge + (bottom - edge) * (k / (ICE_SIDE_BULGE.length - 1));
        ctx.lineTo(-halfW - ICE_SIDE_BULGE[k] * R, y);
      }
      ctx.closePath();
      var ice = ctx.createLinearGradient(0, edge, 0, bottom);
      ice.addColorStop(0, 'rgba(240, 249, 255, 0.82)');
      ice.addColorStop(0.45, 'rgba(186, 230, 253, 0.55)');
      ice.addColorStop(1, 'rgba(56, 189, 248, 0.5)');
      ctx.fillStyle = ice;
      ctx.shadowBlur = 12;
      ctx.shadowColor = SNOW_GLOW;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(240, 249, 255, 0.95)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // cracks
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (k = 0; k < ICE_CRACKS.length; k++) {
        for (var c = 0; c < ICE_CRACKS[k].length; c++) {
          var px = halfW * ICE_CRACKS[k][c][0];
          var py = edge + (bottom - edge) * ICE_CRACKS[k][c][1];
          if (c === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    // The ice chunks of a ship that froze solid: pale angular shards with a
    // white rim and one facet line, fading out over their last half second.
    // Reindeer (and, at the end, the sleigh) that dropped out of the sky
    function drawSleighFallers() {
      if (!state.fallers || !state.fallers.length) return;
      state.fallers.forEach(function (f) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rotation);
        drawSantaSleigh(f.radius, f.pilot === 'player1' ? config.flame : config.flame2, false, 0, f.kind);
        ctx.restore();
      });
    }

    // Reindeer running back to the sleigh, and eating their treats there:
    // little pink donuts in front of the nose, one fewer every bite.
    function drawSleighReturners() {
      if (!state.returners || !state.returners.length) return;
      state.returners.forEach(function (r) {
        var R = r.radius;
        ctx.save();
        // trotting: the two leg poses in turn, with a hop on every step
        var step = r.eating < 0 ? state.frame / SLEIGH_RETURN.step : 0;
        ctx.translate(r.x, r.y - (r.eating < 0 ? Math.abs(Math.sin(step * Math.PI)) * R * SLEIGH_RETURN.hop : 0));
        if (r.eating < 0) ctx.rotate(SLEIGH_RETURN.lean + 0.08 * Math.sin(step * Math.PI * 2));
        else ctx.rotate(0.1 * Math.sin(state.frame * 0.7)); // munching nods
        drawSantaSleigh(R, r.pilot === 'player1' ? config.flame : config.flame2, false, 0, r.kind,
          r.eating < 0 && Math.floor(step) % 2 === 1);
        if (r.eating > 0) {
          var treats = Math.ceil(r.eating / SLEIGH_RETURN.bite);
          for (var t = 0; t < treats; t++) {
            var cx = R * (1.25 + t * 0.42), cy = R * -0.42;
            ctx.beginPath();
            ctx.arc(cx, cy, R * 0.17, 0, Math.PI * 2);
            ctx.fillStyle = '#f9a8d4';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(cx, cy, R * 0.06, 0, Math.PI * 2);
            ctx.fillStyle = '#831843';
            ctx.fill();
          }
        }
        ctx.restore();
      });
    }

    function drawIceShards() {
      if (!state.shards || !state.shards.length) return;
      state.shards.forEach(function (sh) {
        ctx.save();
        ctx.translate(sh.x, sh.y);
        ctx.rotate(sh.rotation);
        ctx.globalAlpha = Math.max(0, Math.min(1, sh.life / 30));
        ctx.beginPath();
        for (var i = 0; i < sh.sides; i++) {
          var ang = (i / sh.sides) * Math.PI * 2;
          var r = sh.size * ICE_SHARD_RADII[i];
          if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
          else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(186, 230, 253, 0.88)';
        ctx.shadowBlur = 10;
        ctx.shadowColor = SNOW_GLOW;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = SNOW_WHITE;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        // facet: from the first corner through the middle
        var back = (2 / sh.sides) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(sh.size, 0);
        ctx.lineTo(Math.cos(back) * sh.size * 0.35, Math.sin(back) * sh.size * 0.35);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      });
    }

    function drawShips() {
      if (state.shipsDestroyed) return;
      [state.player, state.player2].forEach(function (p) {
        if (!p) return;

        // Calculate tilt based on horizontal speed
        var tilt;
        if (config.isLocalMultiplayer || config.isCPUMultiplayer || config.online || p.id === 'player2' || controlMode === 'keyboard') {
          tilt = p.vx * 0.04;
        } else {
          tilt = (mousePos.x - p.x) * 0.01;
        }
        tilt = Math.max(-0.45, Math.min(0.45, tilt));

        ctx.save();
        ctx.translate(p.x, p.y);
        // The Ring Burner's power: the ship pinwheels nonstop (visual only)
        var ownFlame = p.id === 'player1' ? config.flame : config.flame2;
        var flameSpin = (ownFlame && ownFlame.power === 'spin' &&
          !isPaused && !state.isGameOver && !state.dying)
          ? (Date.now() / 200) % (Math.PI * 2) : 0;
        // Each pilot flies their own Tailor skin (player 2 only has one in
        // local two-player; the CPU wingman keeps stock colors).
        var skin = (p.id === 'player1' ? config.skin : config.skin2) || null;
        // (the Santa Sleigh is a side view: it only rocks a little as it
        // steers, where a rocket leans right over)
        ctx.rotate(tilt * (skin && skin.shape === 'sleigh' ? SLEIGH_LEAN : 1) + flameSpin);

        var R = p.radius;

        var accent = skin ? skin.accent : p.color;
        if (skin && skin.animated) {
          accent = 'hsl(' + Math.floor((Date.now() / 15) % 360) + ', 85%, 65%)';
        }
        // Gradient accents, applied per part (fins / nose / stripe each get the
        // full color run) — exactly how the hangar card's SVG paints them.
        var finFill = accent;
        var noseFill = accent;
        var stripeFill = accent;
        if (skin && skin.accentGradient) {
          var mkAccentGrad = function (y0, y1) {
            var g = ctx.createLinearGradient(0, y0, 0, y1);
            g.addColorStop(0, skin.accentGradient[0]);
            g.addColorStop(0.5, skin.accentGradient[1]);
            g.addColorStop(1, skin.accentGradient[2]);
            return g;
          };
          finFill = mkAccentGrad(p.radius * 0.15, p.radius * 1.05);
          noseFill = mkAccentGrad(-p.radius * 1.6, -p.radius * 0.72);
          stripeFill = mkAccentGrad(p.radius * 0.45, p.radius * 0.63);
          accent = skin.accentGradient[1]; // glows stay a solid mid-tone
        } else {
          finFill = accent;
          noseFill = accent;
          stripeFill = accent;
        }
        var hullStops = (skin && skin.hull) || ['#94a3b8', '#f1f5f9', '#e2e8f0', '#64748b'];
        var winStops = (skin && skin.window) || ['#e0f2fe', '#67e8f9', '#0e7490'];

        // --- Rocket exhaust (behind the body); the fire style is Tailor gear ---
        var isSleigh = !!(skin && skin.shape === 'sleigh');
        if (!isPaused && !state.isGameOver && !state.dying) {
          var flameDef = ownFlame || null;
          var fStyle = flameDef ? flameDef.style : 'classic';
          // (drawn or not, this random is always taken: the iOS engine
          // mirrors it draw for draw — Thrusters.swift)
          var flick = 0.8 + 0.35 * Math.abs(Math.sin(Date.now() / 47 + p.x)) + Math.random() * 0.15;

          if (isSleigh) {
            // The Santa Sleigh has no exhaust: its reindeer wear the fire
            // instead (santaSleighShapes).
          } else if (fStyle === 'rings') {
            // Expanding exhaust rings instead of a flame
            var ringCols = (flameDef && flameDef.ringColors) || ['#fb923c', '#fbbf24', '#fde68a'];
            ctx.lineWidth = 3;
            for (var ri = 0; ri < 3; ri++) {
              ctx.beginPath();
              ctx.arc(0, R * (1.4 + ri * 0.5 * flick), R * (0.3 - ri * 0.06), 0, Math.PI * 2);
              ctx.strokeStyle = ringCols[ri % ringCols.length];
              ctx.globalAlpha = 1 - ri * 0.28;
              ctx.shadowBlur = 12;
              ctx.shadowColor = ringCols[0];
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
            ctx.shadowBlur = 0;
          } else if (fStyle === 'smoke') {
            // Chuffing smoke puffs
            for (var si = 0; si < 3; si++) {
              ctx.beginPath();
              ctx.arc(Math.sin(Date.now() / 150 + si * 2) * R * 0.15,
                R * (1.32 + si * 0.45), R * (0.28 + si * 0.05) * flick, 0, Math.PI * 2);
              ctx.fillStyle = ((flameDef && flameDef.smokeColors) || ['#94a3b8', '#cbd5e1', '#e2e8f0'])[si];
              ctx.globalAlpha = 0.75 - si * 0.22;
              ctx.fill();
            }
            ctx.globalAlpha = 1;
          } else if (fStyle === 'stars') {
            // Twinkling star sparks
            var sa = Date.now() / 250;
            var starCol = (flameDef && flameDef.starColor) || '#fde047';
            for (var ti = 0; ti < 3; ti++) {
              var sr = R * (0.24 - ti * 0.04) * flick;
              ctx.save();
              ctx.translate(Math.sin(sa + ti * 2) * R * 0.14, R * (1.38 + ti * 0.5));
              ctx.rotate(sa + ti);
              ctx.strokeStyle = starCol;
              ctx.lineWidth = 2;
              ctx.shadowBlur = 10;
              ctx.shadowColor = starCol;
              ctx.globalAlpha = 1 - ti * 0.25;
              ctx.beginPath();
              ctx.moveTo(-sr, 0);
              ctx.lineTo(sr, 0);
              ctx.moveTo(0, -sr);
              ctx.lineTo(0, sr);
              ctx.stroke();
              ctx.restore();
            }
            ctx.globalAlpha = 1;
            ctx.shadowBlur = 0;
          } else {
            // Layered flame tongues: classic orange, blue, the narrow jet, or
            // any custom palette (pal/glow) the equipped fire specifies.
            var pal, glow, wMul, lMul;
            if (fStyle === 'blue') {
              pal = ['rgba(37, 99, 235, 0.85)', 'rgba(96, 165, 250, 0.95)', 'rgba(224, 242, 254, 0.95)'];
              glow = '#60a5fa'; wMul = 1; lMul = 1;
            } else if (fStyle === 'jet') {
              pal = ['rgba(34, 211, 238, 0.85)', 'rgba(165, 243, 252, 0.95)', 'rgba(255, 255, 255, 0.95)'];
              glow = '#22d3ee'; wMul = 0.55; lMul = 1.6;
            } else {
              pal = ['rgba(249, 115, 22, 0.85)', 'rgba(251, 191, 36, 0.95)', 'rgba(224, 242, 254, 0.95)'];
              glow = '#fb923c'; wMul = 1; lMul = 1;
            }
            if (flameDef && flameDef.animatedPal) {
              var fh = Math.floor((Date.now() / 12) % 360);
              pal = ['hsla(' + fh + ', 90%, 55%, 0.85)', 'hsla(' + ((fh + 45) % 360) + ', 90%, 65%, 0.95)', 'rgba(255, 255, 255, 0.95)'];
              glow = 'hsl(' + fh + ', 90%, 60%)';
            } else if (flameDef && flameDef.pal) {
              pal = flameDef.pal;
              glow = flameDef.glow || '#fb923c';
            }
            if (flameDef && flameDef.style === 'jet' && flameDef.pal) {
              wMul = 0.55; lMul = 1.6;
            }
            var flameLen = R * 1.0 * flick * lMul;
            ctx.beginPath();
            ctx.moveTo(-R * 0.34 * wMul, R * 1.1);
            ctx.quadraticCurveTo(-R * 0.28 * wMul, R * 1.1 + flameLen * 0.7, 0, R * 1.1 + flameLen);
            ctx.quadraticCurveTo(R * 0.28 * wMul, R * 1.1 + flameLen * 0.7, R * 0.34 * wMul, R * 1.1);
            ctx.closePath();
            ctx.fillStyle = pal[0];
            ctx.shadowBlur = 18;
            ctx.shadowColor = glow;
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.moveTo(-R * 0.22 * wMul, R * 1.1);
            ctx.quadraticCurveTo(-R * 0.18 * wMul, R * 1.1 + flameLen * 0.5, 0, R * 1.1 + flameLen * 0.68);
            ctx.quadraticCurveTo(R * 0.18 * wMul, R * 1.1 + flameLen * 0.5, R * 0.22 * wMul, R * 1.1);
            ctx.closePath();
            ctx.fillStyle = pal[1];
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-R * 0.11 * wMul, R * 1.1);
            ctx.quadraticCurveTo(-R * 0.09 * wMul, R * 1.1 + flameLen * 0.3, 0, R * 1.1 + flameLen * 0.4);
            ctx.quadraticCurveTo(R * 0.09 * wMul, R * 1.1 + flameLen * 0.3, R * 0.11 * wMul, R * 1.1);
            ctx.closePath();
            ctx.fillStyle = pal[2];
            ctx.fill();
          }
        }

        if (isSleigh) {
          // The Santa Sleigh skin: reindeer and a sleigh instead of the rocket
          drawSantaSleigh(R, ownFlame, sleighWinks(state.frame), sleighTeamOnReins(p));
        } else {
          // --- Swept tail fins (tinted per player) ---
          ctx.beginPath();
          ctx.moveTo(-R * 0.6, R * 0.15);
          ctx.lineTo(-R * 1.15, R * 1.05);
          ctx.lineTo(-R * 0.55, R * 0.95);
          ctx.closePath();
          ctx.moveTo(R * 0.6, R * 0.15);
          ctx.lineTo(R * 1.15, R * 1.05);
          ctx.lineTo(R * 0.55, R * 0.95);
          ctx.closePath();
          ctx.fillStyle = finFill;
          ctx.shadowBlur = 12;
          ctx.shadowColor = accent;
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.shadowBlur = 0;

          // --- Hull: cylinder with a rounded nose cone ---
          var hull = ctx.createLinearGradient(-R * 0.7, 0, R * 0.7, 0);
          hull.addColorStop(0, hullStops[0]);
          hull.addColorStop(0.35, hullStops[1]);
          hull.addColorStop(0.65, hullStops[2]);
          hull.addColorStop(1, hullStops[3]);
          ctx.beginPath();
          ctx.moveTo(-R * 0.62, R * 0.95);
          ctx.lineTo(-R * 0.62, -R * 0.45);
          ctx.quadraticCurveTo(-R * 0.62, -R * 1.35, 0, -R * 1.6);
          ctx.quadraticCurveTo(R * 0.62, -R * 1.35, R * 0.62, -R * 0.45);
          ctx.lineTo(R * 0.62, R * 0.95);
          ctx.closePath();
          ctx.fillStyle = hull;
          ctx.shadowBlur = 14;
          ctx.shadowColor = accent;
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.lineWidth = 1.3;
          ctx.stroke();
          ctx.shadowBlur = 0;

          // Nose-cone tip in the player color
          ctx.beginPath();
          ctx.moveTo(-R * 0.58, -R * 0.72);
          ctx.quadraticCurveTo(-R * 0.55, -R * 1.32, 0, -R * 1.6);
          ctx.quadraticCurveTo(R * 0.55, -R * 1.32, R * 0.58, -R * 0.72);
          ctx.quadraticCurveTo(0, -R * 0.92, -R * 0.58, -R * 0.72);
          ctx.closePath();
          ctx.fillStyle = noseFill;
          ctx.fill();

          // Body stripe in the player color
          ctx.fillStyle = stripeFill;
          ctx.fillRect(-R * 0.62, R * 0.45, R * 1.24, R * 0.18);

          // --- Porthole window ---
          var glass = ctx.createRadialGradient(-R * 0.1, -R * 0.32, R * 0.04, 0, -R * 0.22, R * 0.34);
          glass.addColorStop(0, winStops[0]);
          glass.addColorStop(0.5, winStops[1]);
          glass.addColorStop(1, winStops[2]);
          ctx.beginPath();
          ctx.arc(0, -R * 0.22, R * 0.32, 0, Math.PI * 2);
          ctx.fillStyle = glass;
          ctx.fill();
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = R * 0.1;
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.lineWidth = 1;
          ctx.stroke();
          // glint
          ctx.beginPath();
          ctx.arc(-R * 0.11, -R * 0.33, R * 0.07, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.fill();

          // --- Engine nozzle skirt ---
          ctx.beginPath();
          ctx.moveTo(-R * 0.45, R * 0.95);
          ctx.lineTo(R * 0.45, R * 0.95);
          ctx.lineTo(R * 0.58, R * 1.18);
          ctx.lineTo(-R * 0.58, R * 1.18);
          ctx.closePath();
          ctx.fillStyle = '#475569';
          ctx.fill();
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        // Christmas level: ice over the frozen part of the ship
        if (p.frozen > 0) drawShipIce(R, p.frozen, isSleigh);

        // Shield Effect
        if (state.activeEffects.shield > 0) {
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 2, 0, Math.PI * 2);
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 3;
          ctx.globalAlpha = Math.min(1, state.activeEffects.shield / 100);
          ctx.setLineDash([10, 5]);
          ctx.lineDashOffset = Date.now() / 10;
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.globalAlpha = 1;

          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 2 + 5, 0, Math.PI * 2);
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 1;
          ctx.globalAlpha = 0.2 * Math.min(1, state.activeEffects.shield / 100);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Force Field Effect
        if (state.activeEffects.speedBoost > 0) {
          var pulse = Math.sin(Date.now() / 100) * 0.2 + 0.8;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 2.2, 0, Math.PI * 2);
          ctx.strokeStyle = '#22c55e';
          ctx.globalAlpha = 0.6 * Math.min(1, state.activeEffects.speedBoost / 100);
          ctx.lineWidth = 2 * pulse;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 2.2, 0, Math.PI * 2);
          ctx.fillStyle = '#22c55e';
          ctx.globalAlpha = 0.1 * Math.min(1, state.activeEffects.speedBoost / 100);
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Magnet Aura Effect
        if (state.activeEffects.magnet > 0) {
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 2.5, 0, Math.PI * 2);
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.8 * Math.min(1, state.activeEffects.magnet / 60);
          ctx.setLineDash([4, 4]);
          ctx.lineDashOffset = -Date.now() / 25;
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.globalAlpha = 1;
        }

        ctx.restore();

        // Thruster effect (emitted outside the translated context so sparks trail in world space)
        if (!isPaused && !state.isGameOver) {
          var trail = (p.id === 'player1' ? config.trail : config.trail2) || null;
          var thrusterCount = (state.activeEffects.speedBoost > 0 ? 2 : 1) +
            (trail && trail.count > 1 ? trail.count - 1 : 0);
          // Thrusters stream from ship tail
          var streamX = p.x - Math.sin(tilt) * (p.radius * 1.3);
          var streamY = p.y + Math.cos(tilt) * (p.radius * 1.3); // below the nozzle
          for (var i = 0; i < thrusterCount; i++) {
            var thrusterColor;
            if (trail && trail.animated) {
              thrusterColor = 'hsl(' + Math.floor((Date.now() / 8 + Math.random() * 80) % 360) + ', 90%, 65%)';
            } else if (trail) {
              thrusterColor = trail.colors[Math.floor(Math.random() * trail.colors.length)];
            } else {
              thrusterColor = state.activeEffects.speedBoost > 0
                ? '#22c55e'
                : (p.id === 'player1' ? '#ff00ff' : '#fb7185');
            }
            var spark = createParticle(streamX, streamY, thrusterColor, true);
            if (trail) {
              // Bought trails burn brighter and linger longer than stock
              spark.life *= 1.8;
              spark.maxLife = spark.life;
              spark.radius += 0.8;
            }
            state.particles.push(spark);
          }
        }
      });
    }

    function drawFloatingTexts() {
      state.floatingTexts.forEach(function (ft) {
        ctx.save();
        ctx.globalAlpha = ft.alpha;
        ctx.fillStyle = ft.color;
        ctx.font = '900 ' + Math.round(14 * ft.scale) + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.shadowBlur = 10;
        ctx.shadowColor = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      });
    }

    function roundedRect(x, y, w, h, r) {
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(x, y, w, h, r);
      } else {
        ctx.rect(x, y, w, h);
      }
    }

    function drawEffectsHud() {
      var effects = [
        { name: 'SHIELD', id: 'S', color: '#a855f7', value: state.activeEffects.shield, max: 1000 },
        { name: 'SPEED', id: 'V', color: '#22c55e', value: state.activeEffects.speedBoost, max: 1000 },
        { name: 'WEAPON', id: 'W', color: '#ef4444', value: state.activeEffects.weaponUpgrade, max: 2000 },
        { name: 'MAGNET', id: 'M', color: '#c084fc', value: state.activeEffects.magnet, max: 600 }
      ].filter(function (e) { return e.value > 0; });

      effects.forEach(function (eff, i) {
        var x = 50 + i * 140;
        var y = canvas.height - 40;

        ctx.save();
        ctx.shadowBlur = 10;
        ctx.shadowColor = eff.color;

        ctx.fillStyle = 'rgba(9, 12, 28, 0.75)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 1;

        roundedRect(x - 20, y - 15, 125, 30, 8);
        ctx.fill();
        ctx.stroke();

        // Arc meter
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(x, y, 10, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * (eff.value / eff.max)));
        ctx.strokeStyle = eff.color;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Arc center character
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(eff.id, x, y);

        // Label Text Next To It
        ctx.fillStyle = eff.color;
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(eff.name, x + 18, y - 5);

        // Remaining Countdown seconds
        ctx.fillStyle = '#ffffff';
        ctx.font = '8px monospace';
        ctx.globalAlpha = 0.6;
        ctx.fillText(Math.round(eff.value / 60) + 's left', x + 18, y + 5);

        ctx.restore();
      });
    }

    function drawTutorial() {
      var elapsed = Date.now() - mountTime;
      if (elapsed >= 6000) return;

      var alpha = elapsed < 4500 ? 0.9 : Math.max(0, 0.9 - (elapsed - 4500) / 1500);
      if (alpha <= 0) return;

      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, ' + (alpha * 0.9) + ')';
      ctx.strokeStyle = 'rgba(99, 102, 241, ' + (alpha * 0.55) + ')';
      ctx.lineWidth = 1.5;

      var w = 480;
      var h = 135;
      var x = canvas.width / 2 - w / 2;
      var y = canvas.height / 2 - h / 2 - 80;

      roundedRect(x, y, w, h, 20);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, ' + alpha + ')';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('MISSION CONTROL PROTOCOLS', canvas.width / 2, y + 25);

      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 255, 255, ' + (alpha * 0.15) + ')';
      ctx.beginPath();
      ctx.moveTo(x + 30, y + 36);
      ctx.lineTo(x + w - 30, y + 36);
      ctx.stroke();

      if (config.isLocalMultiplayer) {
        // Player 1 (Cyan)
        ctx.fillStyle = 'rgba(0, 255, 255, ' + alpha + ')';
        ctx.font = '900 12px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('PLAYER 1 (CYAN SHIP)', x + 35, y + 58);

        ctx.fillStyle = 'rgba(226, 232, 240, ' + (alpha * 0.9) + ')';
        ctx.font = '600 11px monospace';
        ctx.fillText('Move: W, A, S, D Keys', x + 35, y + 78);
        ctx.fillText("Weapons: GRAB 'W' ORB TO SHOOT", x + 35, y + 96);

        // Player 2 (Pink)
        ctx.fillStyle = 'rgba(251, 113, 133, ' + alpha + ')';
        ctx.font = '900 12px monospace';
        ctx.fillText('PLAYER 2 (PINK SHIP)', x + 255, y + 58);

        ctx.fillStyle = 'rgba(226, 232, 240, ' + (alpha * 0.9) + ')';
        ctx.font = '600 11px monospace';
        ctx.fillText('Move: ARROW KEYS', x + 255, y + 78);
        ctx.fillText("Weapons: GRAB 'W' ORB TO SHOOT", x + 255, y + 96);
      } else if (config.isCPUMultiplayer) {
        // Player 1 (Cyan)
        ctx.fillStyle = 'rgba(0, 255, 255, ' + alpha + ')';
        ctx.font = '900 12px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('PLAYER 1 (CYAN SHIP)', x + 35, y + 58);

        ctx.fillStyle = 'rgba(226, 232, 240, ' + (alpha * 0.9) + ')';
        ctx.font = '600 11px monospace';
        ctx.fillText('Controls: MOUSE / WASD', x + 35, y + 78);
        ctx.fillText("Weapons: GRAB 'W' ORB TO SHOOT", x + 35, y + 96);

        // CPU Co-pilot (Pink)
        ctx.fillStyle = 'rgba(251, 113, 133, ' + alpha + ')';
        ctx.font = '900 12px monospace';
        ctx.fillText('NEURAL CO-PILOT (AI)', x + 255, y + 58);

        ctx.fillStyle = 'rgba(226, 232, 240, ' + (alpha * 0.9) + ')';
        ctx.font = '600 11px monospace';
        ctx.fillText('Strategy: DODGE & ASSIST', x + 255, y + 78);
        ctx.fillText('System: AUTONOMOUS', x + 255, y + 96);
      } else {
        // Single player help
        ctx.fillStyle = 'rgba(0, 255, 255, ' + alpha + ')';
        ctx.font = '900 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SINGLE PLAYER STATUS: READY', canvas.width / 2, y + 58);

        ctx.fillStyle = 'rgba(226, 232, 240, ' + (alpha * 0.9) + ')';
        ctx.font = '600 11px monospace';
        ctx.fillText('Controls: MOVE MOUSE or keys W, A, S, D', canvas.width / 2, y + 78);
        ctx.fillText('Seamless auto-switching on key down', canvas.width / 2, y + 96);
      }

      ctx.fillStyle = 'rgba(99, 102, 241, ' + (alpha * 0.95) + ')';
      ctx.font = 'italic bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CLICK THE SCREEN IF CONTROLS DO NOT PERSIST', canvas.width / 2, y + h - 14);

      ctx.restore();
    }

    function draw() {
      if (!state) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      if (shake > 1) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }

      drawStars();
      drawAtmosphere();
      drawCollectibles();
      drawPowerUps();
      drawProjectiles();
      drawParticles();
      drawAsteroids();
      drawCookies(); // secret cookie, quest cookies, the Giant Cookie
      drawShips();
      drawIceShards(); // a ship that froze solid in the Christmas level
      drawSleighFallers();
      drawSleighReturners();
      drawFloatingTexts();
      drawEffectsHud();
      drawTutorial();
      drawQuestOverlay(); // quest status line and banners

      ctx.restore();
    }

    // --- Online: snapshots (host -> guest) and steering (guest -> host) --------

    function r1(v) { return Math.round(v * 10) / 10; }

    function packPlayer(p) {
      return [r1(p.x), r1(p.y), r1(p.vx), r1(p.vy), r1(p.radius)];
    }

    function buildSnapshot() {
      // The secret cookie quest never runs online (cookieSpawnFrame is -1
      // whenever config.online is set), so snapshots carry no quest fields.
      var snap = {
        t: 's',
        sc: Math.round(state.score),
        h: r1(state.health),
        d: state.difficulty,
        dy: state.dying ? 1 : 0,
        go: state.isGameOver ? 1 : 0,
        sd: state.shipsDestroyed ? 1 : 0,
        sh: r1(shake),
        hc: state.hitCount,
        fx: [state.activeEffects.shield, state.activeEffects.speedBoost,
          state.activeEffects.weaponUpgrade, state.activeEffects.magnet],
        p: packPlayer(state.player),
        p2: state.player2 ? packPlayer(state.player2) : null,
        a: [], an: [], c: [], cn: [], u: [], un: [], j: [], pt: [], ft: []
      };
      // Asteroids, treats and orbs travel in full once (shape, colors...) and
      // as id + position afterwards.
      state.asteroids.forEach(function (a) {
        if (!sentIds[a.id]) { sentIds[a.id] = 1; snap.an.push(a); }
        snap.a.push([a.id, r1(a.x), r1(a.y), Math.round(a.rotation * 1000) / 1000]);
      });
      state.collectibles.forEach(function (c) {
        if (!sentIds[c.id]) { sentIds[c.id] = 1; snap.cn.push(c); }
        snap.c.push([c.id, r1(c.x), r1(c.y)]);
      });
      state.powerUps.forEach(function (u) {
        if (!sentIds[u.id]) { sentIds[u.id] = 1; snap.un.push(u); }
        snap.u.push([u.id, r1(u.x), r1(u.y), u.life]);
      });
      state.projectiles.forEach(function (j) {
        snap.j.push([r1(j.x), r1(j.y), j.radius, j.color]);
      });
      var particles = state.particles.length > 60 ? state.particles.slice(-60) : state.particles;
      particles.forEach(function (pt) {
        snap.pt.push([r1(pt.x), r1(pt.y), r1(pt.radius), pt.color, Math.round(pt.life), Math.round(pt.maxLife)]);
      });
      state.floatingTexts.forEach(function (ft) {
        snap.ft.push([r1(ft.x), r1(ft.y), ft.text, ft.color, r1(ft.alpha), ft.scale]);
      });
      // Forget ids that are gone so the "already sent" set stays small.
      if (netFrame % 300 === 0) {
        var live = {};
        state.asteroids.concat(state.collectibles, state.powerUps).forEach(function (e) { live[e.id] = 1; });
        sentIds = live;
      }
      return snap;
    }

    function maybeSendSnapshot() {
      netFrame++;
      if (state.isGameOver) {
        if (finalSnapshotSent) return;
        finalSnapshotSent = true; // the last word: score + game over
      } else if (netFrame % 3 !== 0) {
        return; // 20 snapshots a second is plenty
      }
      config.online.send(buildSnapshot());
    }

    function unpackPlayer(p, row) {
      p.x = row[0]; p.y = row[1]; p.vx = row[2]; p.vy = row[3]; p.radius = row[4];
    }

    function rebuildList(rows, fullList, apply) {
      (fullList || []).forEach(function (e) { knownEntities[e.id] = e; });
      var out = [];
      for (var i = 0; i < rows.length; i++) {
        var e = knownEntities[rows[i][0]];
        if (!e) continue; // its full record hasn't arrived yet
        apply(e, rows[i]);
        out.push(e);
      }
      return out;
    }

    function applySnapshot(s) {
      state.score = s.sc;
      state.health = s.h;
      state.difficulty = s.d;
      state.dying = !!s.dy;
      state.isGameOver = !!s.go;
      state.shipsDestroyed = !!s.sd;
      shake = s.sh;
      state.activeEffects = { shield: s.fx[0], speedBoost: s.fx[1], weaponUpgrade: s.fx[2], magnet: s.fx[3] };
      unpackPlayer(state.player, s.p);
      if (s.p2) {
        if (!state.player2) state.player2 = createPlayer('player2', s.p2[0], s.p2[1], '#fb7185');
        unpackPlayer(state.player2, s.p2);
      }
      state.asteroids = rebuildList(s.a, s.an, function (a, row) { a.x = row[1]; a.y = row[2]; a.rotation = row[3]; });
      state.collectibles = rebuildList(s.c, s.cn, function (c, row) { c.x = row[1]; c.y = row[2]; });
      state.powerUps = rebuildList(s.u, s.un, function (u, row) { u.x = row[1]; u.y = row[2]; u.life = row[3]; });
      state.projectiles = s.j.map(function (row) {
        return { x: row[0], y: row[1], radius: row[2], color: row[3], type: 'projectile' };
      });
      state.particles = s.pt.map(function (row) {
        return { x: row[0], y: row[1], radius: row[2], color: row[3], life: row[4], maxLife: row[5], type: 'particle' };
      });
      state.floatingTexts = s.ft.map(function (row) {
        return { x: row[0], y: row[1], text: row[2], color: row[3], alpha: row[4], scale: row[5] };
      });
      if (netFrame++ % 300 === 0) {
        var live = {};
        state.asteroids.concat(state.collectibles, state.powerUps).forEach(function (e) { live[e.id] = e; });
        knownEntities = live;
      }

      // Mirror the host's callbacks so the HUD, sounds and game-over flow match.
      if (s.sc !== reported.score) { reported.score = s.sc; handlers.onScoreUpdate(s.sc); }
      if (s.h !== reported.health) { reported.health = s.h; handlers.onHealthUpdate(s.h); }
      if (s.hc > reported.hit) { reported.hit = s.hc; handlers.onHit(); }
      if (state.dying && !reported.dying) { reported.dying = true; handlers.onDeath(); }
      handlers.onDifficultyUpdate(s.d);
      if (state.isGameOver && !reported.over) { reported.over = true; handlers.onGameOver(state.score); }
    }

    function maybeSendInput() {
      var dx = 0;
      var dy = 0;
      var pref = config.controlModePreference || 'both';
      var keyboardDrives = pref === 'keyboard' || (pref === 'both' && controlMode === 'keyboard');
      var mouseDrives = pref === 'mouse' || (pref === 'both' && controlMode === 'mouse');
      if (keyboardDrives) {
        if (keysPressed['KeyW'] || keysPressed['w'] || keysPressed['W'] || keysPressed['ArrowUp'] || keysPressed['Up']) dy -= 1;
        if (keysPressed['KeyS'] || keysPressed['s'] || keysPressed['S'] || keysPressed['ArrowDown'] || keysPressed['Down']) dy += 1;
        if (keysPressed['KeyA'] || keysPressed['a'] || keysPressed['A'] || keysPressed['ArrowLeft'] || keysPressed['Left']) dx -= 1;
        if (keysPressed['KeyD'] || keysPressed['d'] || keysPressed['D'] || keysPressed['ArrowRight'] || keysPressed['Right']) dx += 1;
        var len = Math.sqrt(dx * dx + dy * dy);
        if (len > 1) { dx /= len; dy /= len; }
      } else if (mouseDrives && state.player2) {
        var ddx = mousePos.x - state.player2.x;
        var ddy = mousePos.y - state.player2.y;
        var dist = Math.sqrt(ddx * ddx + ddy * ddy);
        if (dist > 14) { dx = ddx / dist; dy = ddy / dist; }
      }
      dx = Math.round(dx * 100) / 100;
      dy = Math.round(dy * 100) / 100;
      var now = Date.now();
      if (dx !== lastInput.dx || dy !== lastInput.dy || now - lastInputSent > 250) {
        lastInput = { dx: dx, dy: dy };
        lastInputSent = now;
        config.online.send({ t: 'in', x: dx, y: dy });
      }
    }

    function loop() {
      update();
      draw();
      if (config.online && state) {
        if (config.online.role === 'host') maybeSendSnapshot();
        else if (!state.isGameOver) maybeSendInput();
      }
      if (running) animationId = requestAnimationFrame(loop);
    }

    // --- Input ------------------------------------------------------------

    function handleResize() {
      layout.update();
      resizeCanvas();
    }

    function handleMouseMove(e) {
      mousePos = layout.point(e.clientX, e.clientY);
      controlMode = 'mouse';
    }

    function handleTouchMove(e) {
      if (e.touches[0]) {
        mousePos = layout.point(e.touches[0].clientX, e.touches[0].clientY);
        controlMode = 'mouse';
      }
    }

    function handleKeyDown(e) {
      // Prevent browser default actions (scrolling) for game-critical keys
      if (PREVENT_DEFAULT_KEYS.indexOf(e.key) !== -1) e.preventDefault();
      keysPressed[e.key] = true;
      keysPressed[e.code] = true;
    }

    function handleKeyUp(e) {
      if (PREVENT_DEFAULT_KEYS.indexOf(e.key) !== -1) e.preventDefault();
      // Clear every variant of the key. Pressing 'a' then releasing it with
      // Shift or Caps Lock active reports the release as 'A' — without this,
      // the stale lowercase entry keeps thrusting forever and pins the ship
      // against a wall.
      keysPressed[e.key] = false;
      if (e.key.length === 1) {
        keysPressed[e.key.toLowerCase()] = false;
        keysPressed[e.key.toUpperCase()] = false;
      }
      keysPressed[e.code] = false;
    }

    // Releases outside the window never fire keyup — drop all held keys when
    // focus leaves so no ghost thrust survives.
    function handleWindowBlur() {
      keysPressed = {};
    }

    function handleCanvasClick() {
      canvas.focus();
    }

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchmove', handleTouchMove);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    canvas.addEventListener('click', handleCanvasClick);

    resizeCanvas();

    // --- Public API -------------------------------------------------------

    return {
      start: function (options) {
        options = options || {};
        config.initialDifficulty = options.initialDifficulty !== undefined ? options.initialDifficulty : 1;
        config.isLocalMultiplayer = !!options.isLocalMultiplayer;
        config.isCPUMultiplayer = !!options.isCPUMultiplayer;
        config.controlModePreference = options.controlModePreference || 'both';
        config.skin = options.skin || null; // player 1's rocket skin
        config.trail = options.trail || null; // player 1's thruster trail
        config.flame = options.flame || null; // player 1's fire style (may carry a power)
        config.skin2 = options.skin2 || null; // player 2's gear (local two-player only)
        config.trail2 = options.trail2 || null;
        config.flame2 = options.flame2 || null;
        config.flameSpeedMult = 1;
        if (config.flame && config.flame.power === 'fast') config.flameSpeedMult = 1.35;
        if (config.flame && config.flame.power === 'slow') config.flameSpeedMult = 0.65;
        config.online = options.online || null; // {role, send} for internet play
        // Cookie quest test hooks (see config): a fixed spawn frame and/or a
        // cookie aimed at the ship's y. Production callers pass neither.
        config.cookieSpawnFrame = typeof options.cookieSpawnFrame === 'number' ? options.cookieSpawnFrame : undefined;
        config.cookieAimAtShip = !!options.cookieAimAtShip;
        config.questBossHP = typeof options.questBossHP === 'number' ? options.questBossHP : undefined;
        // Holiday level ('xmas' or nothing) and its two test hooks
        config.holiday = options.holiday === 'xmas' ? 'xmas' : null;
        config.snowflakeSpawnFrame = typeof options.snowflakeSpawnFrame === 'number' ? options.snowflakeSpawnFrame : undefined;
        config.snowflakeAimAtShip = !!options.snowflakeAimAtShip;
        resetNet();

        resizeCanvas();
        reset();
        isPaused = false;

        if (!running) {
          running = true;
          animationId = requestAnimationFrame(loop);
        }

        setTimeout(function () { canvas.focus(); }, 100);
      },

      stop: function () {
        running = false;
        cancelAnimationFrame(animationId);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      },

      setPaused: function (value) {
        isPaused = !!value;
        // Clear keys to avoid stuck button states when pausing or resuming
        keysPressed = {};
      },

      setControlModePreference: function (mode) {
        config.controlModePreference = mode;
      },

      setSpeedFactor: function (factor) {
        config.speedFactor = Math.max(0.01, Math.min(3, Number(factor) || 1));
      },

      // Online play: hand a message from the other side to the engine.
      // Host takes steering ({t:'in'}); guest takes snapshots ({t:'s'}).
      receive: function (msg) {
        if (!config.online || !msg) return;
        if (config.online.role === 'host' && msg.t === 'in') {
          remoteInput = {
            dx: Math.max(-1, Math.min(1, Number(msg.x) || 0)),
            dy: Math.max(-1, Math.min(1, Number(msg.y) || 0))
          };
        } else if (config.online.role === 'guest' && msg.t === 's') {
          pendingSnapshot = msg;
        }
      },

      // Score of the round in progress (used when a connection drops).
      getScore: function () {
        return state ? state.score : 0;
      },

      // Read-only ship telemetry (debug/testing)
      getDebugPositions: function () {
        if (!state) return null;
        var out = { keys: Object.keys(keysPressed).filter(function (k) { return keysPressed[k]; }) };
        [['p1', state.player], ['p2', state.player2]].forEach(function (pair) {
          if (pair[1]) {
            out[pair[0]] = {
              x: Math.round(pair[1].x * 10) / 10,
              y: Math.round(pair[1].y * 10) / 10,
              vx: Math.round(pair[1].vx * 100) / 100,
              vy: Math.round(pair[1].vy * 100) / 100,
              frozen: pair[1].frozen
            };
          }
        });
        // Secret cookie quest telemetry (compared by the iOS parity test)
        out.frame = state.frame;
        out.cookieSpawnFrame = state.cookieSpawnFrame;
        out.cookie = state.cookie ? { x: r1(state.cookie.x), y: r1(state.cookie.y) } : null;
        out.snowflakeSpawnFrame = state.snowflakeSpawnFrame;
        out.snowflake = state.snowflake ? { x: r1(state.snowflake.x), y: r1(state.snowflake.y) } : null;
        out.quest = state.quest ? {
          kind: state.quest.kind,
          level: state.quest.level,
          phase: state.quest.phase,
          collected: state.quest.collected,
          timer: state.quest.timer,
          bossHp: state.quest.boss ? state.quest.boss.hp : null
        } : null;
        out.questCookies = state.quest ? state.quest.cookies.map(function (c) {
          return { x: r1(c.x), y: r1(c.y) };
        }) : [];
        out.boss = state.quest && state.quest.boss ? {
          x: r1(state.quest.boss.x), y: r1(state.quest.boss.y),
          vx: r1(state.quest.boss.vx), vy: r1(state.quest.boss.vy), hp: state.quest.boss.hp
        } : null;
        out.weapon = state.activeEffects.weaponUpgrade;
        out.powerUps = state.powerUps.map(function (pu) {
          return { x: r1(pu.x), y: r1(pu.y), type: pu.subType };
        });
        out.suns = state.quest ? state.quest.suns.map(function (sn) {
          return { x: r1(sn.x), y: r1(sn.y), vx: r1(sn.vx), vy: r1(sn.vy) };
        }) : [];
        out.asteroids = state.asteroids.map(function (a) {
          return { x: r1(a.x), y: r1(a.y), vx: r1(a.vx), vy: r1(a.vy), r: r1(a.radius), style: a.style };
        });
        // Christmas level: a ship frozen solid and its ice chunks
        out.shattered = state.shattered;
        out.shards = state.shards.map(function (sh) {
          return { x: r1(sh.x), y: r1(sh.y), delay: sh.delay, sides: sh.sides };
        });
        // Santa Sleigh: what has dropped out of the sky
        out.fallers = state.fallers.map(function (f) {
          return { x: r1(f.x), y: r1(f.y), kind: f.kind };
        });
        // ... and the reindeer running back to it
        out.returners = state.returners.map(function (r) {
          return { x: r1(r.x), y: r1(r.y), kind: r.kind, eating: r.eating };
        });
        return out;
      }
    };
  }

  global.NeonNebula = { createGame: createGame, santaSleighShapes: santaSleighShapes, sleighWinks: sleighWinks, sleighTeamLeft: sleighTeamLeft };
})(window);
