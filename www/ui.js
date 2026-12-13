/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Nitro Nebula — menus, HUD and screen flow (plain JavaScript).
 * Port of the original App React component.
 */

(function () {
  'use strict';

  var HIGHSCORE_PREFIX = 'neon_nebula_highscore_'; // + mode
  var CONTROL_KEY = 'neon_nebula_control_mode';
  var SPEED_KEY = 'neon_nebula_speed'; // rocket speed percent, 1-300
  var MUSIC_KEY = 'neon_nebula_music'; // music volume percent, 0-100 (0 = off)
  var SFX_KEY = 'neon_nebula_sfx'; // sound effects volume percent, 0-100 (0 = off)
  var HAS_ACCOUNT_KEY = 'neon_nebula_has_account'; // set after any successful login
  var LAST_MISSION_KEY = 'neon_nebula_last_mission'; // {diff, mode} of the last launch

  // Pilot ranks climb with the all-time best solo/duo score. Each rung's
  // `min` is the score that unlocks it; the home screen shows progress to
  // the next rung.
  var RANKS = [
    { name: 'CADET', min: 0 },
    { name: 'ENSIGN', min: 1000 },
    { name: 'LIEUTENANT', min: 3000 },
    { name: 'CAPTAIN', min: 6000 },
    { name: 'COMMANDER', min: 12000 },
    { name: 'ADMIRAL', min: 25000 },
    { name: 'LEGEND', min: 50000 }
  ];

  // Solo and two-player records are tracked separately: a two-player run
  // records under '2p_<tier>' instead of '<tier>'.
  var SOLO_MODES = ['easy', 'medium', 'hard', 'super'];
  var DUO_MODES = ['2p_easy', '2p_medium', '2p_hard', '2p_super'];
  var MODES = SOLO_MODES.concat(DUO_MODES);
  var MODE_LABELS = {
    easy: 'EASY MODE',
    medium: 'MEDIUM MODE',
    hard: 'HARD MODE',
    super: 'SUPER HARD MODE',
    '2p_easy': 'TWO PLAYER — EASY',
    '2p_medium': 'TWO PLAYER — MEDIUM',
    '2p_hard': 'TWO PLAYER — HARD',
    '2p_super': 'TWO PLAYER — SUPER HARD'
  };
  var TIER_LABELS = { easy: 'EASY', medium: 'MEDIUM', hard: 'HARD', super: 'SUPER' };

  function tierOf(mode) {
    return mode.indexOf('2p_') === 0 ? mode.slice(3) : mode;
  }

  // --- Rocket skins & coin economy --------------------------------------
  // Coins: score / 50 per mission, times 5 on a new high score.
  var COINS_KEY = 'neon_nebula_coins';
  var DAILY_KEY = 'neon_nebula_daily_claim';
  var DAILY_BONUS = 150;
  var SKIN_KEY = 'neon_nebula_skin';
  var SKIN2_KEY = 'neon_nebula_skin_p2'; // pilot 2's rocket (two-player mode)
  var TRAIL2_KEY = 'neon_nebula_trail_p2';
  var FLAME2_KEY = 'neon_nebula_flame_p2';
  var SKINS_OWNED_KEY = 'neon_nebula_skins_owned';
  var COIN_SCORE_DIVISOR = 50;
  var RECORD_COIN_MULTIPLIER = 5;
  // Secret cookie quest (game.js): '1' once it has been finished; the
  // reward and the skin ids it unlocks (ids shared with iOS).
  var COOKIE_QUEST_KEY = 'neon_nebula_cookie_quest';
  var COOKIE_QUEST_COINS = 1000;
  var SECRET_SKIN_IDS = ['cookie', 'chocochip', 'goldencookie'];
  // Christmas level (game.js, holiday 'xmas'): same idea — '1' once it has
  // been finished, its reward and the skin it unlocks (ids shared with iOS).
  var XMAS_QUEST_KEY = 'neon_nebula_xmas_quest';
  var XMAS_QUEST_COINS = 500;
  var XMAS_SKIN_IDS = ['santa'];

  var SKINS = [
    { id: 'cyan', name: 'Neon Classic', price: 0, accent: '#22d3ee' },
    { id: 'rose', name: 'Rose Racer', price: 500, accent: '#fb7185' },
    { id: 'emerald', name: 'Emerald Comet', price: 500, accent: '#34d399' },
    { id: 'ice', name: 'Ice Crystal', price: 800, accent: '#7dd3fc',
      hull: ['#93c5fd', '#f8fafc', '#e0f2fe', '#60a5fa'],
      window: ['#f0f9ff', '#bae6fd', '#1d4ed8'] },
    { id: 'candy', name: 'Candy Sundae', price: 1000, accent: '#f472b6',
      hull: ['#d9a066', '#fff7ed', '#fde68a', '#b45309'],
      window: ['#fdf2f8', '#f9a8d4', '#9d174d'] },
    { id: 'toxic', name: 'Toxic Venom', price: 1200, accent: '#a3e635',
      hull: ['#14532d', '#86efac', '#4ade80', '#052e16'],
      window: ['#f7fee7', '#bef264', '#3f6212'] },
    { id: 'gold', name: 'Solar Flare', price: 1500, accent: '#fbbf24',
      hull: ['#b45309', '#fef9c3', '#fde68a', '#a16207'] },
    { id: 'magma', name: 'Magma Core', price: 1800, accent: '#f97316',
      hull: ['#7f1d1d', '#fca5a5', '#ef4444', '#450a0a'],
      window: ['#fff7ed', '#fdba74', '#7c2d12'] },
    { id: 'amethyst', name: 'Royal Amethyst', price: 2400, accent: '#fbbf24',
      hull: ['#4c1d95', '#c4b5fd', '#8b5cf6', '#2e1065'],
      window: ['#fefce8', '#fde047', '#713f12'] },
    { id: 'void', name: 'Void Shadow', price: 3000, accent: '#c084fc',
      hull: ['#1e293b', '#64748b', '#475569', '#0f172a'],
      window: ['#f5d0fe', '#e879f9', '#701a75'] },
    { id: 'stealth', name: 'Stealth Ops', price: 4000, accent: '#64748b',
      hull: ['#0f172a', '#334155', '#1e293b', '#020617'],
      window: ['#fecaca', '#ef4444', '#450a0a'] },
    { id: 'lime', name: 'Lime Zest', price: 600, accent: '#a3e635' },
    { id: 'bubblegum', name: 'Bubblegum', price: 700, accent: '#f472b6',
      hull: ['#f9a8d4', '#fdf2f8', '#fce7f3', '#ec4899'],
      window: ['#eff6ff', '#93c5fd', '#1e40af'] },
    { id: 'oceanwave', name: 'Ocean Wave', price: 900, accent: '#0ea5e9',
      accentGradient: ['#22d3ee', '#0ea5e9', '#1e40af'] },
    { id: 'grape', name: 'Neon Grape', price: 1000, accent: '#a855f7',
      hull: ['#6d28d9', '#ede9fe', '#c4b5fd', '#4c1d95'] },
    { id: 'sunset', name: 'Sunset Cruiser', price: 1100, accent: '#fb923c',
      accentGradient: ['#fbbf24', '#fb923c', '#ec4899'] },
    { id: 'cherrybomb', name: 'Cherry Bomb', price: 1300, accent: '#fecdd3',
      hull: ['#991b1b', '#fca5a5', '#ef4444', '#7f1d1d'],
      window: ['#fff1f2', '#fda4af', '#881337'] },
    { id: 'copper', name: 'Copper Punk', price: 1600, accent: '#22d3ee',
      hull: ['#92400e', '#fdba74', '#ea580c', '#7c2d12'],
      window: ['#ecfeff', '#67e8f9', '#155e75'] },
    { id: 'cottoncandy', name: 'Cotton Candy', price: 1800, accent: '#f9a8d4',
      accentGradient: ['#f9a8d4', '#e9d5ff', '#93c5fd'],
      hull: ['#bfdbfe', '#fdf2f8', '#fce7f3', '#93c5fd'] },
    { id: 'midnightgold', name: 'Midnight Gold', price: 2000, accent: '#fbbf24',
      hull: ['#0f172a', '#475569', '#1e293b', '#020617'],
      window: ['#fefce8', '#fde047', '#713f12'] },
    { id: 'emeraldroyale', name: 'Emerald Royale', price: 2600, accent: '#fbbf24',
      hull: ['#065f46', '#a7f3d0', '#34d399', '#064e3b'],
      window: ['#fefce8', '#fde047', '#713f12'] },
    { id: 'dragonfire', name: 'Dragonfire', price: 3600, accent: '#ef4444',
      accentGradient: ['#fde047', '#f97316', '#dc2626'],
      hull: ['#1c1917', '#57534e', '#292524', '#0c0a09'],
      window: ['#fff7ed', '#fdba74', '#7c2d12'] },
    { id: 'aurora', name: 'Aurora Prism', price: 5000, accent: '#a855f7',
      accentGradient: ['#f472b6', '#a855f7', '#22d3ee'] },
    { id: 'galaxy', name: 'Galaxy Prism', price: 6000, accent: '#22d3ee', animated: true },
    { id: 'watermelon', name: 'Watermelon', price: 800, accent: '#fb7185',
      hull: ['#166534', '#bbf7d0', '#4ade80', '#14532d'],
      window: ['#fff1f2', '#fb7185', '#881337'] },
    { id: 'arcticfox', name: 'Arctic Fox', price: 1200, accent: '#bae6fd',
      hull: ['#e0f2fe', '#ffffff', '#f0f9ff', '#7dd3fc'],
      window: ['#f0f9ff', '#38bdf8', '#0c4a6e'] },
    { id: 'tigerstripe', name: 'Tiger Stripe', price: 1500, accent: '#f97316',
      accentGradient: ['#fdba74', '#f97316', '#1c1917'],
      hull: ['#7c2d12', '#fed7aa', '#fb923c', '#431407'] },
    { id: 'royalvelvet', name: 'Royal Velvet', price: 2200, accent: '#fbbf24',
      hull: ['#4c1d95', '#c4b5fd', '#7c3aed', '#2e1065'],
      window: ['#fefce8', '#fde047', '#713f12'] },
    { id: 'deepsea', name: 'Deep Sea', price: 2400, accent: '#2dd4bf',
      accentGradient: ['#5eead4', '#0ea5e9', '#1e3a8a'],
      hull: ['#0c4a6e', '#7dd3fc', '#0284c7', '#082f49'] },
    { id: 'peppermint', name: 'Peppermint', price: 2800, accent: '#ef4444',
      accentGradient: ['#ffffff', '#ef4444', '#ffffff'],
      hull: ['#fee2e2', '#ffffff', '#fef2f2', '#fca5a5'],
      window: ['#f0fdf4', '#4ade80', '#14532d'] },
    { id: 'phoenix', name: 'Phoenix', price: 4200, accent: '#f59e0b',
      accentGradient: ['#fef08a', '#f59e0b', '#be123c'],
      hull: ['#7f1d1d', '#fecaca', '#f87171', '#450a0a'],
      window: ['#fffbeb', '#fbbf24', '#78350f'] },
    { id: 'nebulaprism', name: 'Nebula Prism', price: 7000, accent: '#818cf8',
      hull: ['#1e1b4b', '#818cf8', '#4338ca', '#0f0a2e'],
      window: ['#eef2ff', '#a5b4fc', '#312e81'], animated: true },
    // Secret skins: earned only by finishing the cookie quest — never
    // purchasable and never free for developers. Ids are shared with iOS.
    { id: 'cookie', name: 'Cookie Crumb', price: 0, secret: true, accent: '#d4a373',
      hull: ['#8b5a2b', '#f5deb3', '#deb887', '#5c3a1e'], window: ['#fff8e7', '#f4c27a', '#6b3e0f'] },
    { id: 'chocochip', name: 'Choco Chip', price: 0, secret: true, accent: '#a0522d',
      hull: ['#3b2314', '#a0522d', '#7b4a24', '#1f1008'], window: ['#fde68a', '#f59e0b', '#78350f'] },
    { id: 'goldencookie', name: 'Golden Cookie', price: 0, secret: true, accent: '#fbbf24',
      accentGradient: ['#fde68a', '#fbbf24', '#b45309'],
      hull: ['#b45309', '#fef3c7', '#fcd34d', '#92400e'], window: ['#fffbeb', '#fde68a', '#78350f'] },
    // The Christmas level's prize (quest: 'xmas'): secret like the cookie
    // skins. shape 'sleigh' swaps the rocket for Santa's sleigh and reindeer
    // (game.js santaSleighShapes, santaSleighSvg below); it has no exhaust,
    // the reindeer wear the equipped fire instead.
    { id: 'santa', name: 'Santa Sleigh', price: 0, secret: true, quest: 'xmas', shape: 'sleigh', accent: '#ef4444' }
  ];

  // Thruster trails (Tailor's second rack). 'count: 2' trails burn denser.
  var TRAIL_KEY = 'neon_nebula_trail';
  var TRAILS_OWNED_KEY = 'neon_nebula_trails_owned';

  var TRAILS = [
    { id: 'classic', name: 'Classic Ion', price: 0, colors: ['#ff00ff'] },
    { id: 'rosepetal', name: 'Rose Petal', price: 500, colors: ['#fda4af', '#fb7185', '#ffe4e6'] },
    { id: 'bubble', name: 'Bubble Pop', price: 500, colors: ['#f9a8d4', '#fdf2f8', '#f472b6'] },
    { id: 'lemon', name: 'Electric Lemon', price: 600, colors: ['#fde047', '#facc15', '#fef9c3'] },
    { id: 'mint', name: 'Mint Breeze', price: 600, colors: ['#a7f3d0', '#6ee7b7', '#ecfdf5'] },
    { id: 'ember', name: 'Ember Burn', price: 600, colors: ['#f97316', '#fbbf24', '#ef4444'] },
    { id: 'lavender', name: 'Lavender Mist', price: 700, colors: ['#c4b5fd', '#a78bfa', '#ede9fe'] },
    { id: 'goldrush', name: 'Gold Rush', price: 700, colors: ['#fbbf24', '#fde68a', '#b45309'] },
    { id: 'sky', name: 'Sky Stream', price: 700, colors: ['#93c5fd', '#dbeafe', '#60a5fa'] },
    { id: 'frost', name: 'Frost Wake', price: 800, colors: ['#7dd3fc', '#e0f2fe', '#38bdf8'] },
    { id: 'venom', name: 'Venom Stream', price: 800, colors: ['#a3e635', '#4ade80'] },
    { id: 'ocean', name: 'Ocean Spray', price: 900, colors: ['#22d3ee', '#0ea5e9', '#a5f3fc'] },
    { id: 'cherry', name: 'Cherry Fizz', price: 1000, colors: ['#ef4444', '#fb7185', '#fecdd3'] },
    { id: 'magma', name: 'Magma Drip', price: 1100, colors: ['#dc2626', '#f97316', '#7c2d12'] },
    { id: 'sludge', name: 'Toxic Sludge', price: 1100, colors: ['#65a30d', '#a3e635', '#365314'] },
    { id: 'ghost', name: 'Ghost Flame', price: 1200, colors: ['#f8fafc', '#cbd5e1', '#e2e8f0'] },
    { id: 'velvet', name: 'Royal Velvet', price: 1300, colors: ['#7c3aed', '#a855f7', '#ddd6fe'] },
    { id: 'confetti', name: 'Cosmic Confetti', price: 1400, colors: ['#f472b6', '#4ade80', '#60a5fa', '#fbbf24'] },
    { id: 'pulse', name: 'Neon Pulse', price: 1500, colors: ['#22d3ee', '#f0fdff'], count: 2 },
    { id: 'stardust', name: 'Stardust', price: 1600, colors: ['#fef9c3', '#fde68a', '#ffffff'], count: 2 },
    { id: 'solarwind', name: 'Solar Wind', price: 1800, colors: ['#fb923c', '#fff7ed', '#fdba74'], count: 2 },
    { id: 'firework', name: 'Firework Fizz', price: 1900,
      colors: ['#f472b6', '#fbbf24', '#4ade80', '#60a5fa', '#ffffff'], count: 2 },
    { id: 'aurorawake', name: 'Aurora Wake', price: 2200, colors: ['#4ade80', '#22d3ee', '#a78bfa'], count: 2 },
    { id: 'comet', name: 'Comet Tail', price: 2500, colors: ['#e0f2fe', '#7dd3fc', '#ffffff'], count: 3 },
    { id: 'rainbow', name: 'Rainbow Ribbon', price: 3000, animated: true,
      colors: ['#f472b6', '#a855f7', '#22d3ee', '#4ade80', '#fbbf24'], count: 2 }
  ];

  // Fire styles (Tailor's third rack). Plain fires are cosmetic; the rest
  // carry a gameplay power that is active whenever the fire is equipped.
  var FLAME_KEY = 'neon_nebula_flame';
  var FLAMES_OWNED_KEY = 'neon_nebula_flames_owned';

  var FLAMES = [
    { id: 'classic', name: 'Classic Fire', price: 0, style: 'classic', power: null,
      powerLabel: 'NO POWER' },
    { id: 'greenfire', name: 'Green Inferno', price: 500, style: 'classic', power: null,
      powerLabel: 'NO POWER',
      pal: ['rgba(22, 163, 74, 0.85)', 'rgba(74, 222, 128, 0.95)', 'rgba(240, 253, 244, 0.95)'], glow: '#4ade80' },
    { id: 'bluefire', name: 'Blue Blaze', price: 600, style: 'blue', power: null,
      powerLabel: 'NO POWER' },
    { id: 'violetburn', name: 'Violet Burn', price: 700, style: 'classic', power: null,
      powerLabel: 'NO POWER',
      pal: ['rgba(126, 34, 206, 0.85)', 'rgba(192, 132, 252, 0.95)', 'rgba(250, 245, 255, 0.95)'], glow: '#c084fc' },
    { id: 'pinkflare', name: 'Pink Flare', price: 700, style: 'classic', power: null,
      powerLabel: 'NO POWER',
      pal: ['rgba(219, 39, 119, 0.85)', 'rgba(244, 114, 182, 0.95)', 'rgba(253, 242, 248, 0.95)'], glow: '#f472b6' },
    { id: 'snail', name: 'Snail Smoke', price: 800, style: 'smoke', power: 'slow',
      powerLabel: 'POWER: SLOW-MO SHIP' },
    { id: 'neonrings', name: 'Neon Rings', price: 900, style: 'rings', power: null,
      powerLabel: 'NO POWER', ringColors: ['#22d3ee', '#67e8f9', '#a5f3fc'] },
    { id: 'eggshell', name: 'Eggshell Flame', price: 900, style: 'classic', power: 'fragile',
      powerLabel: 'POWER: DOUBLE DAMAGE',
      pal: ['rgba(250, 240, 200, 0.85)', 'rgba(254, 249, 195, 0.95)', 'rgba(255, 255, 255, 0.95)'], glow: '#fef9c3' },
    { id: 'whitenova', name: 'White Nova', price: 1000, style: 'classic', power: null,
      powerLabel: 'NO POWER',
      pal: ['rgba(203, 213, 225, 0.85)', 'rgba(241, 245, 249, 0.95)', 'rgba(255, 255, 255, 0.98)'], glow: '#f8fafc' },
    { id: 'rings', name: 'Ring Burner', price: 1200, style: 'rings', power: 'spin',
      powerLabel: 'POWER: ALWAYS SPINNING' },
    { id: 'wobblesmoke', name: 'Wobble Smoke', price: 1200, style: 'smoke', power: 'wobble',
      powerLabel: 'POWER: WOBBLY FLIGHT', smokeColors: ['#a855f7', '#c4b5fd', '#ede9fe'] },
    { id: 'voidfire', name: 'Void Fire', price: 1300, style: 'classic', power: null,
      powerLabel: 'NO POWER',
      pal: ['rgba(15, 23, 42, 0.9)', 'rgba(88, 28, 135, 0.95)', 'rgba(192, 132, 252, 0.95)'], glow: '#581c87' },
    { id: 'mirrorflame', name: 'Mirror Flame', price: 1500, style: 'classic', power: 'mirror',
      powerLabel: 'POWER: REVERSED KEYS',
      pal: ['rgba(13, 148, 136, 0.85)', 'rgba(45, 212, 191, 0.95)', 'rgba(240, 253, 250, 0.95)'], glow: '#2dd4bf' },
    { id: 'cyclonejet', name: 'Cyclone Jet', price: 1600, style: 'jet', power: 'spin',
      powerLabel: 'POWER: ALWAYS SPINNING',
      pal: ['rgba(22, 163, 74, 0.85)', 'rgba(134, 239, 172, 0.95)', 'rgba(255, 255, 255, 0.95)'], glow: '#4ade80' },
    { id: 'pocketrocket', name: 'Pocket Rocket', price: 1600, style: 'jet', power: 'tiny',
      powerLabel: 'POWER: TINY SHIP',
      pal: ['rgba(219, 39, 119, 0.85)', 'rgba(249, 168, 212, 0.95)', 'rgba(255, 255, 255, 0.95)'], glow: '#f472b6' },
    { id: 'megaburner', name: 'Mega Burner', price: 1700, style: 'smoke', power: 'giant',
      powerLabel: 'POWER: GIANT SHIP', smokeColors: ['#44403c', '#78716c', '#a8a29e'] },
    { id: 'turbo', name: 'Turbo Torch', price: 1800, style: 'jet', power: 'fast',
      powerLabel: 'POWER: EXTRA SPEED' },
    { id: 'bouncyblast', name: 'Bouncy Blast', price: 1900, style: 'rings', power: 'bouncy',
      powerLabel: 'POWER: BOUNCY WALLS', ringColors: ['#4ade80', '#86efac', '#bbf7d0'] },
    { id: 'magnetmuzzle', name: 'Magnet Muzzle', price: 2000, style: 'rings', power: 'magnet',
      powerLabel: 'POWER: TREAT MAGNET', ringColors: ['#c084fc', '#a855f7', '#ddd6fe'] },
    { id: 'ironforge', name: 'Iron Forge', price: 2200, style: 'smoke', power: 'armor',
      powerLabel: 'POWER: EXTRA ARMOR', smokeColors: ['#b91c1c', '#f87171', '#fecaca'] },
    { id: 'starfire', name: 'Star Fire', price: 2400, style: 'stars', power: 'lucky',
      powerLabel: 'POWER: 2× COINS' },
    { id: 'cometfire', name: 'Comet Fire', price: 2800, style: 'jet', power: 'fast',
      powerLabel: 'POWER: EXTRA SPEED',
      pal: ['rgba(224, 242, 254, 0.9)', 'rgba(125, 211, 252, 0.95)', 'rgba(255, 255, 255, 0.98)'], glow: '#e0f2fe' },
    { id: 'rainbowfire', name: 'Rainbow Fire', price: 3600, style: 'classic', power: null,
      powerLabel: 'NO POWER', animatedPal: true },
    { id: 'moneystorm', name: 'Money Storm', price: 5000, style: 'stars', power: 'jackpot',
      powerLabel: 'POWER: 3× COINS', starColor: '#4ade80' }
  ];

  var ZAP_ICON = '<svg viewBox="0 0 24 24" class="icon icon-stroke">' +
    '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/></svg>';

  var DIFFICULTIES = [
    { label: 'EASY MODE', value: 0.3, className: 'btn btn-emerald' },
    { label: 'MEDIUM MODE', value: 0.62, className: 'btn btn-indigo btn-medium' },
    { label: 'HARD MODE', value: 1.3, className: 'btn btn-rose' },
    { label: 'SUPER HARD', value: 6.0, className: 'btn btn-super', zap: true }
  ];

  var CONTROL_OPTIONS = [
    {
      id: 'both',
      title: 'Both (Mouse & Keyboard)',
      desc: 'Tracks mouse cursor + WASD/Arrow keys for instant thrust',
      badge: 'Recommended',
      icon: '<svg viewBox="0 0 24 24" class="icon icon-stroke">' +
        '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/>' +
        '<line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/>' +
        '<line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/>' +
        '<line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/>' +
        '<line x1="16" x2="16" y1="18" y2="22"/></svg>'
    },
    {
      id: 'mouse',
      title: 'Mouse Only',
      desc: 'Ship smoothly tracks mouse position across space',
      icon: '<svg viewBox="0 0 24 24" class="icon icon-stroke">' +
        '<path d="M12.586 12.586 19 19"/>' +
        '<path d="M3.688 3.037a.497.497 0 0 0-.651.651l6.5 15.999a.501.501 0 0 0 .947-.062l1.569-6.083a2 2 0 0 1 1.448-1.479l6.124-1.579a.5.5 0 0 0 .063-.947z"/></svg>'
    },
    {
      id: 'keyboard',
      title: 'Keyboard Only',
      desc: 'Manual WASD or Arrow keys vector thrust control',
      icon: '<svg viewBox="0 0 24 24" class="icon icon-stroke">' +
        '<path d="M10 8h.01"/><path d="M12 12h.01"/><path d="M14 8h.01"/><path d="M16 12h.01"/>' +
        '<path d="M18 8h.01"/><path d="M6 8h.01"/><path d="M7 16h10"/><path d="M8 12h.01"/>' +
        '<rect width="20" height="16" x="2" y="4" rx="2"/></svg>'
    }
  ];

  var CHECK_ICON = '<svg viewBox="0 0 24 24" class="icon icon-stroke"><path d="M20 6 9 17l-5-5"/></svg>';

  // --- App state ---------------------------------------------------------

  var gameState = 'START'; // 'START' | 'PLAYING' | 'GAMEOVER' | 'NEWHIGH'
  var menuMode = 'main'; // 'main' | 'two-player' | 'cpu'
  var isLocalMultiplayer = false;
  var isCPUMultiplayer = false;
  var score = 0;
  var highScores = {};
  MODES.forEach(function (m) { highScores[m] = 0; });
  var currentMode = 'easy';
  var health = 100;
  var isPaused = false;
  var difficulty = 1;
  var controlModePreference = 'both';
  var isSettingsOpen = false;
  var settingsAutoPaused = false; // we paused for the settings modal, so we resume on close
  var pendingScore = null; // new high score awaiting server submission
  var pendingMode = null; // mode the pending score was earned in
  var newhighPhase = 'offer'; // 'offer' | 'register' | 'forgot' | 'submitting' | 'result' | 'none'
  var isLeaderboardOpen = false;
  var leaderboards = null; // {easy: [...], medium: [...], ...} cache for the modal
  var leaderboardTab = 'easy'; // one-player tier shown in the modal
  var leaderboard2pTab = 'easy'; // two-player tier shown in the modal
  var isSkinsOpen = false;
  var isAuthOpen = false;
  var authModalPhase = 'login'; // 'login' | 'register' | 'forgot'
  var coins = 0;
  var ownedSkins = ['cyan'];
  var selectedSkin = 'cyan';
  var ownedTrails = ['classic'];
  var selectedTrail = 'classic';
  var ownedFlames = ['classic'];
  var selectedFlame = 'classic';
  var tailorTab = 'skins'; // 'skins' | 'trails' | 'flames'
  var tailorPilot = 1; // 1 | 2 — whose loadout the Tailor is dressing
  var selectedSkin2 = 'cyan'; // pilot 2's gear, shared wallet & ownership
  var selectedTrail2 = 'classic';
  var selectedFlame2 = 'classic';
  var isResetOpen = false;
  var resetToken = null;
  var lastMission = null; // {diff: number, mode: 'single'|'local'|'cpu'} — Enter replays it

  // Online two-player (friends, invites, lobbies — see net.js)
  var LOBBY_TIER_DIFF = { easy: 0.3, medium: 0.62, hard: 1.3 };
  var isFriendsOpen = false;
  var isLobbyOpen = false;
  var lobbyPhase = 'setup'; // 'setup' | 'wait' | 'connecting'
  var lobbyModeChoice = 'medium';
  var online = null; // {code, mode, role: 'host'|'guest', status, game} while in a lobby / online round
  var onlineSession = null; // NeonNet session once the two browsers are linked
  var peerHello = null; // the other pilot's name + gear
  var isOnlineGame = false; // an internet round is in progress
  var lastGameWasOnline = false;
  var connectionLost = false;
  var pendingInvites = [];
  var lobbyPollTimer = null;
  var inboxPollTimer = null;

  var el = {
    canvas: document.getElementById('game-canvas'),
    hud: document.getElementById('hud'),
    hudScore: document.getElementById('hud-score'),
    hudHighScore: document.getElementById('hud-highscore'),
    hudModes: document.getElementById('hud-modes'),
    hudHealthPct: document.getElementById('hud-health-pct'),
    hudHealthBar: document.getElementById('hud-health-bar'),
    pauseBtn: document.getElementById('pause-btn'),
    startScreen: document.getElementById('start-screen'),
    gameoverScreen: document.getElementById('gameover-screen'),
    pauseScreen: document.getElementById('pause-screen'),
    settingsModal: document.getElementById('settings-modal'),
    settingsBtn: document.getElementById('settings-btn'),
    settingsClose: document.getElementById('settings-close'),
    speedSlider: document.getElementById('speed-slider'),
    speedValue: document.getElementById('speed-value'),
    musicSlider: document.getElementById('music-slider'),
    musicValue: document.getElementById('music-value'),
    sfxSlider: document.getElementById('sfx-slider'),
    sfxValue: document.getElementById('sfx-value'),
    settingsDone: document.getElementById('settings-done'),
    controlOptions: document.getElementById('control-options'),
    finalScore: document.getElementById('final-score'),
    finalHighScore: document.getElementById('final-highscore'),
    gameoverHome: document.getElementById('gameover-home'),
    gameoverRestart: document.getElementById('gameover-restart'),
    pauseResume: document.getElementById('pause-resume'),
    pauseHome: document.getElementById('pause-home'),
    userChip: document.getElementById('user-chip'),
    userChipRole: document.getElementById('user-chip-role'),
    userChipName: document.getElementById('user-chip-name'),
    devConsole: document.getElementById('dev-console'),
    devUsername: document.getElementById('dev-username'),
    devMake: document.getElementById('dev-make'),
    devRemove: document.getElementById('dev-remove'),
    devMigrate: document.getElementById('dev-migrate'),
    devConsoleMsg: document.getElementById('dev-console-msg'),
    logoutLink: document.getElementById('logout-link'),
    loginBtn: document.getElementById('login-btn'),
    authModal: document.getElementById('auth-modal'),
    authModalTitle: document.getElementById('auth-modal-title'),
    authClose: document.getElementById('auth-close'),
    amGoogleSlot: document.getElementById('am-google-slot'),
    amLoginForm: document.getElementById('am-login-form'),
    amUser: document.getElementById('am-user'),
    amPass: document.getElementById('am-pass'),
    amLoginError: document.getElementById('am-login-error'),
    amRegisterForm: document.getElementById('am-register-form'),
    amRegUsername: document.getElementById('am-reg-username'),
    amRegEmail: document.getElementById('am-reg-email'),
    amRegPassword: document.getElementById('am-reg-password'),
    amRegisterError: document.getElementById('am-register-error'),
    amForgotForm: document.getElementById('am-forgot-form'),
    amForgotEmail: document.getElementById('am-forgot-email'),
    amForgotError: document.getElementById('am-forgot-error'),
    amForgotSent: document.getElementById('am-forgot-sent'),
    amShowRegister: document.getElementById('am-show-register'),
    amShowForgot: document.getElementById('am-show-forgot'),
    amShowLogin: document.getElementById('am-show-login'),
    newhighScreen: document.getElementById('newhigh-screen'),
    newhighMode: document.getElementById('newhigh-mode'),
    newhighScore: document.getElementById('newhigh-score'),
    newhighPhases: {
      'offer': document.getElementById('newhigh-auth'),
      'register': document.getElementById('newhigh-register'),
      'forgot': document.getElementById('newhigh-forgot'),
      'submitting': document.getElementById('newhigh-submitting'),
      'result': document.getElementById('newhigh-result')
    },
    googleBtnSlot: document.getElementById('google-btn-slot'),
    loginForm: document.getElementById('newhigh-login-form'),
    authUser: document.getElementById('auth-user'),
    authPass: document.getElementById('auth-pass'),
    loginError: document.getElementById('login-error'),
    registerForm: document.getElementById('newhigh-register-form'),
    regUsername: document.getElementById('reg-username'),
    regEmail: document.getElementById('reg-email'),
    regPassword: document.getElementById('reg-password'),
    registerError: document.getElementById('register-error'),
    forgotForm: document.getElementById('newhigh-forgot-form'),
    forgotEmail: document.getElementById('forgot-email'),
    forgotError: document.getElementById('forgot-error'),
    forgotSent: document.getElementById('forgot-sent'),
    showRegister: document.getElementById('show-register'),
    showForgot: document.getElementById('show-forgot'),
    showLogin: document.getElementById('show-login'),
    showLogin2: document.getElementById('show-login-2'),
    newhighRank: document.getElementById('newhigh-rank'),
    newhighLeaderboard: document.getElementById('newhigh-leaderboard'),
    newhighSubmitError: document.getElementById('newhigh-submit-error'),
    newhighRetry: document.getElementById('newhigh-retry'),
    newhighHome: document.getElementById('newhigh-home'),
    newhighRestart: document.getElementById('newhigh-restart'),
    leaderboardModal: document.getElementById('leaderboard-modal'),
    leaderboardList: document.getElementById('leaderboard-list'),
    leaderboard2pList: document.getElementById('leaderboard-2p-list'),
    leaderboardClose: document.getElementById('leaderboard-close'),
    seeHighscores: document.getElementById('see-highscores'),
    startStars: document.getElementById('start-stars'),
    dailyChest: document.getElementById('daily-chest'),
    dailyChestLabel: document.getElementById('daily-chest-label'),
    homeRocket: document.getElementById('home-rocket'),
    homeBest: document.getElementById('home-best'),
    homeCoins: document.getElementById('home-coins'),
    homePilot: document.getElementById('home-pilot'),
    homePilotTile: document.getElementById('home-pilot-tile'),
    homeRank: document.getElementById('home-rank'),
    homeRankFill: document.getElementById('home-rank-fill'),
    homeHint: document.getElementById('home-hint'),
    tailorBadge: document.getElementById('tailor-badge'),
    duoBest: document.getElementById('duo-best'),
    duoHint: document.getElementById('duo-hint'),
    tailorPilots: document.getElementById('tailor-pilots'),
    tailorSubtitle: document.getElementById('tailor-subtitle'),
    gameoverSub: document.getElementById('gameover-sub'),
    friendsBtn: document.getElementById('friends-btn'),
    friendsBadge: document.getElementById('friends-badge'),
    friendsModal: document.getElementById('friends-modal'),
    friendsClose: document.getElementById('friends-close'),
    inviteForm: document.getElementById('invite-form'),
    inviteUsername: document.getElementById('invite-username'),
    inviteCode: document.getElementById('invite-code'),
    inviteMsg: document.getElementById('invite-msg'),
    joinForm: document.getElementById('join-form'),
    joinCode: document.getElementById('join-code'),
    joinMsg: document.getElementById('join-msg'),
    invitesList: document.getElementById('invites-list'),
    createGameBtn: document.getElementById('create-game-btn'),
    lobbyModal: document.getElementById('lobby-modal'),
    lobbyClose: document.getElementById('lobby-close'),
    lobbySubtitle: document.getElementById('lobby-subtitle'),
    lobbySetup: document.getElementById('lobby-setup'),
    lobbyWait: document.getElementById('lobby-wait'),
    lobbyCodeInput: document.getElementById('lobby-code-input'),
    lobbyShuffle: document.getElementById('lobby-shuffle'),
    lobbySetupMsg: document.getElementById('lobby-setup-msg'),
    lobbyOpen: document.getElementById('lobby-open'),
    lobbyCode: document.getElementById('lobby-code'),
    lobbyMode: document.getElementById('lobby-mode'),
    lobbyPlayers: document.getElementById('lobby-players'),
    lobbyStatus: document.getElementById('lobby-status'),
    lobbyMsg: document.getElementById('lobby-msg'),
    lobbyLeave: document.getElementById('lobby-leave'),
    lobbyInvite: document.getElementById('lobby-invite'),
    lobbyStart: document.getElementById('lobby-start'),
    skinsBtn: document.getElementById('skins-btn'),
    skinsModal: document.getElementById('skins-modal'),
    skinsClose: document.getElementById('skins-close'),
    skinsGrid: document.getElementById('skins-grid'),
    skinsCoins: document.getElementById('skins-coins'),
    skinsError: document.getElementById('skins-error'),
    gameToast: document.getElementById('game-toast'),
    gameoverCoins: document.getElementById('gameover-coins'),
    newhighCoins: document.getElementById('newhigh-coins'),
    resetModal: document.getElementById('reset-modal'),
    resetForm: document.getElementById('reset-form'),
    resetPasswordInput: document.getElementById('reset-password-input'),
    resetError: document.getElementById('reset-error'),
    resetClose: document.getElementById('reset-close'),
    menus: {
      'main': document.getElementById('menu-main'),
      'two-player': document.getElementById('menu-two-player'),
      'cpu': document.getElementById('menu-cpu')
    }
  };

  // --- Music ---------------------------------------------------------------
  // Both loops play through the Web Audio API: a decoded buffer looped by
  // the audio engine is sample-accurate and never stops, whereas a looping
  // <audio> element can fall silent at the end of the file in some browsers
  // (Safari and phones especially). If Web Audio is unavailable or the file
  // fails to decode, the same track falls back to an <audio> element with an
  // "ended" safety net that restarts it.
  var audioCtx = null;

  function getAudioContext() {
    if (audioCtx) return audioCtx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { audioCtx = new AC(); } catch (err) { audioCtx = null; }
    return audioCtx;
  }

  function MusicTrack(url, level) {
    var self = this;
    this.level = level; // mixed level; the Settings slider scales it
    this.scale = 1;
    this.muted = false;
    this.wanted = false; // should be sounding right now
    this.buffer = null;
    this.source = null;
    this.gain = null;
    this.offset = 0; // where in the loop to resume after a pause
    this.startedAt = 0;
    this.loading = false;
    this.failed = false; // Web Audio path unusable -> element fallback

    this.el = new Audio(url);
    this.el.preload = 'auto';
    this.el.loop = true;
    this.el.volume = level;
    this.el.addEventListener('ended', function () {
      // Some browsers ignore loop and just end: start over.
      if (self.wanted && self.failed) {
        try { self.el.currentTime = 0; } catch (err) { /* not seekable yet */ }
        self.el.play().catch(function () { /* blocked */ });
      }
    });

    // Fetch + decode as soon as possible so the first play is instant.
    var ctx = getAudioContext();
    if (!ctx || typeof fetch !== 'function') {
      this.failed = true;
    } else {
      this.loading = true;
      fetch(url).then(function (res) {
        if (!res.ok) throw new Error('missing');
        return res.arrayBuffer();
      }).then(function (data) {
        return new Promise(function (resolve, reject) {
          var p = ctx.decodeAudioData(data, resolve, reject);
          if (p && p.then) p.then(resolve, reject);
        });
      }).then(function (decoded) {
        self.buffer = decoded;
        self.loading = false;
        if (self.wanted) self.play();
      }).catch(function () {
        self.loading = false;
        self.failed = true;
        if (self.wanted) self.play();
      });
    }
  }

  MusicTrack.prototype.effectiveVolume = function () {
    return this.muted ? 0 : this.level * this.scale;
  };

  MusicTrack.prototype.play = function () {
    this.wanted = true;
    if (this.failed) {
      this.el.volume = this.level * this.scale;
      this.el.muted = this.muted;
      this.el.play().catch(function () { /* autoplay blocked until first tap */ });
      return;
    }
    var ctx = getAudioContext();
    if (!this.buffer || !ctx) return; // still decoding; play() runs again when it lands
    if (ctx.state === 'suspended') ctx.resume().catch(function () { /* needs a tap */ });
    if (this.source) return; // already looping
    var src = ctx.createBufferSource();
    src.buffer = this.buffer;
    src.loop = true;
    if (!this.gain) {
      this.gain = ctx.createGain();
      this.gain.connect(ctx.destination);
    }
    this.gain.gain.value = this.effectiveVolume();
    src.connect(this.gain);
    var offset = this.offset % this.buffer.duration;
    src.start(0, offset);
    this.source = src;
    this.startedAt = ctx.currentTime - offset;
  };

  MusicTrack.prototype.pause = function () {
    this.wanted = false;
    if (this.failed) { this.el.pause(); return; }
    if (this.source) {
      var ctx = getAudioContext();
      this.offset = (ctx.currentTime - this.startedAt) % this.buffer.duration;
      try { this.source.stop(); } catch (err) { /* already stopped */ }
      this.source.disconnect();
      this.source = null;
    }
  };

  // Next play starts from the top of the loop (each mission starts fresh).
  MusicTrack.prototype.rewind = function () {
    if (this.failed) {
      try { this.el.currentTime = 0; } catch (err) { /* metadata not loaded yet */ }
      return;
    }
    var playing = !!this.source;
    if (playing) this.pause();
    this.offset = 0;
    if (playing) this.play();
  };

  MusicTrack.prototype.setVolume = function (scale, muted) {
    this.scale = scale;
    this.muted = muted;
    if (this.gain) this.gain.gain.value = this.effectiveVolume();
    this.el.volume = this.level * scale;
    this.el.muted = muted;
  };

  // Retry after the first user gesture (browsers block sound until then).
  MusicTrack.prototype.kick = function () {
    if (this.wanted) this.play();
  };

  // Gameplay loop: original synthwave (8 bars, 112 BPM, Am-F-C-G). Plays
  // during a mission, pauses with the game, and stops on death so the
  // crash/fanfare take the stage. Missing file = silent game.
  var BG_MUSIC_LEVEL = 0.35;
  var bgMusic = new MusicTrack('sounds/background-music.m4a', BG_MUSIC_LEVEL);

  // Home screen loop: original chiptune-pop, plays whenever the menu is up.
  var HOME_MUSIC_LEVEL = 0.22; // the loop is denser than the gameplay track, so it sits a little lower
  var homeMusic = new MusicTrack('sounds/home-music.m4a', HOME_MUSIC_LEVEL);
  // The secret cookie quest's own loop: takes over from bgMusic while the
  // quest runs (see setQuestMusic), at the gameplay music level.
  var questMusic = new MusicTrack('sounds/cookie-quest-music.m4a', BG_MUSIC_LEVEL);
  var questMusicActive = false;

  function setHomeMusicPlaying(playing) {
    if (playing) homeMusic.play();
    else homeMusic.pause();
  }

  // Browsers refuse audio before the first interaction, so retry on it.
  ['pointerdown', 'keydown'].forEach(function (evt) {
    document.addEventListener(evt, function () {
      var ctx = getAudioContext();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(function () { /* still blocked */ });
      bgMusic.kick();
      homeMusic.kick();
      questMusic.kick();
    });
  });

  // Gameplay music: the cookie quest's loop while a quest is on, else the
  // mission loop. Both pause together (pause screen, settings, game over).
  function setMusicPlaying(playing) {
    if (playing && questMusicActive) {
      bgMusic.pause();
      questMusic.play();
    } else if (playing) {
      questMusic.pause();
      bgMusic.play();
    } else {
      bgMusic.pause();
      questMusic.pause();
    }
  }

  // Swap the gameplay loop in or out of quest mode. The quest loop starts
  // from the top each time; the mission loop resumes where it left off.
  function setQuestMusic(active) {
    if (questMusicActive === active) return;
    questMusicActive = active;
    if (active) questMusic.rewind();
    setMusicPlaying(gameState === 'PLAYING' && !isPaused);
  }

  // "You Win" fanfare by floraphonic (pixabay.com, sound #183950) — played
  // when the new-high-score screen opens.
  var newHighSound = new Audio('sounds/new-high-score.mp3');
  newHighSound.preload = 'auto';
  var NEW_HIGH_LEVEL = 0.8;
  newHighSound.volume = NEW_HIGH_LEVEL;

  // "Spacecraft crashing" by freesound_community (pixabay.com, sound #88048) —
  // only its final seconds play, on the asteroid hit that destroys the ship
  // (not on ordinary health-losing hits).
  var DEATH_SOUND_TAIL_SEC = 3;
  var deathSound = new Audio('sounds/crash-death.mp3');
  deathSound.preload = 'auto';
  var DEATH_LEVEL = 0.9;
  deathSound.volume = DEATH_LEVEL;

  // "Sci-fi whoosh spectral glide" by Rescopic Sound (pixabay.com, sound
  // #228310) — its final 2 seconds play on asteroid hits that hurt but don't
  // kill (the fatal hit gets the crash sound instead).
  var HIT_SOUND_TAIL_SEC = 2;
  var hitSound = new Audio('sounds/asteroid-hit.mp3');
  hitSound.preload = 'auto';
  var HIT_LEVEL = 0.7;
  hitSound.volume = HIT_LEVEL;

  // Christmas level (the crunch is a Myinstants clip, the shatter is
  // synthesised by tools/compose-ice-sounds.py — see README): a crunch
  // each time a snowflake freezes part of the ship, and the crumble when the
  // ship is frozen solid and falls to pieces (instead of the crash sound).
  var iceCrackSound = new Audio('sounds/ice-crack.m4a');
  iceCrackSound.preload = 'auto';
  var ICE_CRACK_LEVEL = 0.85;
  iceCrackSound.volume = ICE_CRACK_LEVEL;
  var iceShatterSound = new Audio('sounds/ice-shatter.m4a');
  iceShatterSound.preload = 'auto';
  var ICE_SHATTER_LEVEL = 0.95;
  iceShatterSound.volume = ICE_SHATTER_LEVEL;

  // Settings sliders scale every sound from its mixed level down to silence.
  function applyAudioSettings() {
    var music = (parseInt(el.musicSlider.value, 10) || 0) / 100;
    var sfx = (parseInt(el.sfxSlider.value, 10) || 0) / 100;
    el.musicValue.textContent = music === 0 ? 'OFF' : Math.round(music * 100) + '%';
    el.sfxValue.textContent = sfx === 0 ? 'OFF' : Math.round(sfx * 100) + '%';
    bgMusic.setVolume(music, music === 0);
    homeMusic.setVolume(music, music === 0);
    questMusic.setVolume(music, music === 0);
    newHighSound.volume = NEW_HIGH_LEVEL * sfx;
    deathSound.volume = DEATH_LEVEL * sfx;
    hitSound.volume = HIT_LEVEL * sfx;
    iceCrackSound.volume = ICE_CRACK_LEVEL * sfx;
    iceShatterSound.volume = ICE_SHATTER_LEVEL * sfx;
    newHighSound.muted = deathSound.muted = hitSound.muted = sfx === 0;
    iceCrackSound.muted = iceShatterSound.muted = sfx === 0;
  }

  function playHitSound() {
    try {
      var dur = hitSound.duration;
      hitSound.currentTime = (isFinite(dur) && dur > HIT_SOUND_TAIL_SEC)
        ? dur - HIT_SOUND_TAIL_SEC
        : 0;
      hitSound.play().catch(function () { /* autoplay blocked */ });
    } catch (err) { /* audio unavailable */ }
  }

  function playDeathSound() {
    try {
      var dur = deathSound.duration;
      deathSound.currentTime = (isFinite(dur) && dur > DEATH_SOUND_TAIL_SEC)
        ? dur - DEATH_SOUND_TAIL_SEC
        : 0;
      deathSound.play().catch(function () { /* autoplay blocked — die silently */ });
    } catch (err) { /* audio unavailable */ }
  }

  // Christmas level: part of the ship froze (game.js onFreeze)
  function playFreezeSound() {
    try {
      iceCrackSound.currentTime = 0;
      iceCrackSound.play().catch(function () { /* autoplay blocked */ });
    } catch (err) { /* audio unavailable */ }
  }

  // Christmas level: the ship froze solid and crumbles (game.js onShatter)
  function playShatterSound() {
    try {
      iceCrackSound.pause();
      iceShatterSound.currentTime = 0;
      iceShatterSound.play().catch(function () { /* autoplay blocked */ });
    } catch (err) { /* audio unavailable */ }
  }

  var game = window.NeonNebula.createGame(el.canvas, {
    onGameOver: handleGameOver,
    onScoreUpdate: setScore,
    onHealthUpdate: setHealth,
    onDifficultyUpdate: handleDifficultyUpdate,
    onDeath: playDeathSound, // crash boom at the moment of impact, with the explosion
    onHit: playHitSound, // whoosh on hull damage that isn't fatal
    onFreeze: playFreezeSound, // Christmas level: a snowflake froze part of the ship
    onShatter: playShatterSound, // Christmas level: frozen solid, the ship crumbles
    onQuestComplete: handleQuestComplete, // cookie quest / Christmas level finished: coins + skins
    onQuestEvent: handleQuestEvent // quest start / level won / failed notices
  });

  // --- Secret cookie quest and holiday levels ------------------------------

  // Small in-game notice at the bottom of the HUD, hidden again after `duration` ms.
  var toastTimer = null;
  function showGameToast(message, duration) {
    el.gameToast.textContent = message;
    show(el.gameToast, true);
    el.gameToast.classList.remove('visible');
    void el.gameToast.offsetWidth; // restart the slide-in transition
    el.gameToast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.gameToast.classList.remove('visible');
      show(el.gameToast, false);
    }, duration || 5000);
  }

  // Which holiday level a run started right now can find. Christmas: the
  // snowflake drifts by during Christmas week (Dec 18–26, the player's own
  // clock) — and on any day for lead developers, so it can be tested all
  // year. Returns 'xmas' or null (game.start's `holiday` option).
  function activeHoliday(now) {
    var d = now || new Date();
    if (d.getMonth() === 11 && d.getDate() >= 18 && d.getDate() <= 26) return 'xmas';
    return isLeadDeveloper() ? 'xmas' : null;
  }

  // The holiday level lives in Medium mode: only a run started on MEDIUM
  // (0.62; Easy is 0.3, Hard 1.3) can find its doorway.
  function isMediumRun(difficulty) {
    return difficulty >= 0.5 && difficulty < 1.0;
  }

  // `quest` is 'cookie' or 'xmas' (the Christmas level).
  function handleQuestEvent(kind, level, quest) {
    var xmas = quest === 'xmas';
    if (kind === 'start') {
      setQuestMusic(true);
      showGameToast(xmas ? 'SNOWFLAKE CAUGHT · THE CHRISTMAS LEVEL BEGINS'
        : 'SECRET LEVEL FOUND · THE COOKIE QUEST BEGINS', 4000);
    } else if (kind === 'failed') {
      setQuestMusic(false);
      showGameToast(xmas ? 'CHRISTMAS LEVEL OVER · BACK TO THE NEBULA'
        : 'COOKIE QUEST OVER · BACK TO THE NEBULA', 4000);
    }
    // 'levelWon' is celebrated by the canvas banner (level is unused here)
  }

  // Last level cleared: pay out (fire coin powers apply like mission pay),
  // unlock the quest's secret skins, remember it, and celebrate. The cookie
  // quest gives 1000 coins and three skins, the Christmas level 500 coins
  // and the Santa Sleigh.
  function handleQuestComplete(quest) {
    var xmas = quest === 'xmas';
    setQuestMusic(false); // the mission loop returns under the fanfare
    var earned = applyCoinPowers(xmas ? XMAS_QUEST_COINS : COOKIE_QUEST_COINS);
    coins += earned;
    var unlocked = 0;
    (xmas ? XMAS_SKIN_IDS : SECRET_SKIN_IDS).forEach(function (id) {
      if (ownedSkins.indexOf(id) === -1) {
        ownedSkins.push(id);
        unlocked++;
      }
    });
    try {
      localStorage.setItem(xmas ? XMAS_QUEST_KEY : COOKIE_QUEST_KEY, '1');
    } catch (err) { /* storage unavailable — the skins still live in this session's wallet */ }
    saveWallet();
    if (xmas) {
      showGameToast('MERRY CHRISTMAS · +' + formatNumber(earned) + ' COINS' +
        (unlocked ? ' · SANTA SLEIGH UNLOCKED' : ''), 5000);
    } else {
      showGameToast('SECRET QUEST COMPLETE · +' + formatNumber(earned) + ' COINS · 3 SKINS UNLOCKED', 5000);
    }
    try {
      newHighSound.currentTime = 0;
      newHighSound.play().catch(function () { /* autoplay blocked */ });
    } catch (err) { /* audio unavailable */ }
  }

  // --- Helpers -----------------------------------------------------------

  function show(node, visible) {
    node.classList.toggle('hidden', !visible);
  }

  function formatNumber(value) {
    return Math.max(0, Math.round(value)).toLocaleString();
  }

  function setScore(value) {
    score = value;
    el.hudScore.textContent = formatNumber(score);
  }

  function setHealth(value) {
    health = value;
    var pct = Math.max(0, Math.min(100, health));
    el.hudHealthPct.textContent = Math.max(0, Math.round(health)) + '%';
    el.hudHealthPct.className = health > 30 ? 'hull-ok' : 'hull-critical';
    el.hudHealthBar.style.width = pct + '%';
    el.hudHealthBar.classList.toggle('critical', health <= 30);
  }

  function modeFromDifficulty(diff) {
    if (diff >= 5.0) return 'super';
    if (diff >= 1.0) return 'hard';
    if (diff >= 0.6) return 'medium';
    return 'easy';
  }

  function refreshHighScoreDisplays() {
    el.hudHighScore.textContent = formatNumber(highScores[currentMode]);
    el.finalHighScore.textContent = formatNumber(highScores[currentMode]);
  }

  function setModeHighScore(mode, value) {
    highScores[mode] = value;
    try {
      localStorage.setItem(HIGHSCORE_PREFIX + mode, String(value));
    } catch (err) { /* storage unavailable — keep the session high score */ }
    refreshHighScoreDisplays();
  }

  // --- HUD difficulty strip ----------------------------------------------
  // Shows the tiers from the starting mode upward; the lit tile follows the
  // engine's live difficulty as it grows across tier boundaries.

  var liveTier = 'easy';

  function buildModeStrip() {
    var base = ['easy', 'medium', 'hard'];
    var tier = tierOf(currentMode);
    var tiers = tier === 'super' ? ['super'] : base.slice(base.indexOf(tier));
    el.hudModes.innerHTML = '';
    tiers.forEach(function (tier) {
      var span = document.createElement('span');
      span.className = 'hud-mode';
      span.setAttribute('data-tier', tier);
      span.textContent = tier === 'super' ? 'Super Hard' : tier;
      el.hudModes.appendChild(span);
    });
    liveTier = tier;
    highlightModeStrip();
  }

  function highlightModeStrip() {
    var tiles = el.hudModes.children;
    for (var i = 0; i < tiles.length; i++) {
      tiles[i].classList.toggle('active', tiles[i].getAttribute('data-tier') === liveTier);
    }
  }

  function handleDifficultyUpdate(diff) {
    if (tierOf(currentMode) === 'super') return; // super runs keep their single lit tile
    var tier = modeFromDifficulty(diff);
    if (tier === liveTier) return;
    liveTier = tier;
    highlightModeStrip();
  }

  // --- Login / create-account modal --------------------------------------

  function hasAccountHistory() {
    try {
      return localStorage.getItem(HAS_ACCOUNT_KEY) === '1';
    } catch (err) {
      return true; // storage unavailable — default to the shorter label
    }
  }

  function setAuthModalPhase(phase) {
    authModalPhase = phase;
    show(el.amLoginForm, phase === 'login');
    show(el.amRegisterForm, phase === 'register');
    show(el.amForgotForm, phase === 'forgot');
    show(el.amShowRegister, phase === 'login');
    show(el.amShowForgot, phase === 'login');
    show(el.amShowLogin, phase !== 'login');
    el.authModalTitle.textContent = phase === 'register' ? 'JOIN THE FLEET' : 'PILOT LOGIN';
  }

  function openAuthModal() {
    isAuthOpen = true;
    setFormError(el.amLoginError, '');
    setFormError(el.amRegisterError, '');
    setFormError(el.amForgotError, '');
    show(el.amForgotSent, false);
    // First-timers land on account creation; returning pilots on login.
    setAuthModalPhase(hasAccountHistory() ? 'login' : 'register');
    window.NeonAuth.renderGoogleButton(el.amGoogleSlot);
    render();
  }

  function closeAuthModal() {
    isAuthOpen = false;
    render();
  }

  // Merge the server's per-mode bests into the local records (new-device sync).
  function syncServerBests(user) {
    if (!user || !user.bestScores) return;
    MODES.forEach(function (mode) {
      var serverBest = user.bestScores[mode] || 0;
      if (serverBest > highScores[mode]) setModeHighScore(mode, serverBest);
    });
  }

  // Roll a stat tile's number toward its new value instead of snapping.
  function animateStat(node, target) {
    var current = parseInt(node.getAttribute('data-val') || '0', 10);
    if (current === target) {
      node.textContent = formatNumber(target);
      return;
    }
    node.setAttribute('data-val', target);
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var t = Math.min(1, (ts - start) / 600);
      var eased = 1 - Math.pow(1 - t, 3);
      node.textContent = formatNumber(Math.round(current + (target - current) * eased));
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function rankFor(best) {
    var idx = 0;
    for (var i = 0; i < RANKS.length; i++) {
      if (best >= RANKS[i].min) idx = i;
    }
    var rank = RANKS[idx];
    var next = RANKS[idx + 1] || null;
    var progress = next ? (best - rank.min) / (next.min - rank.min) : 1;
    return { name: rank.name, next: next, progress: Math.max(0, Math.min(1, progress)) };
  }

  function refreshHomeStats() {
    var best = 0;
    MODES.forEach(function (m) { best = Math.max(best, highScores[m]); });
    animateStat(el.homeBest, best);
    animateStat(el.homeCoins, coins);
    var user = window.NeonAuth ? window.NeonAuth.state.user : null;
    el.homePilot.textContent = user ? user.username : 'GUEST';

    // Rank rung + progress bar toward the next one
    var rank = rankFor(best);
    el.homeRank.textContent = rank.name;
    el.homeRankFill.style.width = (rank.progress * 100).toFixed(1) + '%';
    el.homePilotTile.title = rank.next
      ? formatNumber(rank.next.min - best) + ' more points to reach ' + rank.next.name
      : 'Highest rank achieved';

    // The equipped skin poses beside the title; re-render only on change.
    var homeSkin = getSkin(selectedSkin);
    var homeLook = skinLookKey(homeSkin, selectedFlame);
    if (el.homeRocket.getAttribute('data-skin') !== homeLook) {
      el.homeRocket.setAttribute('data-skin', homeLook);
      el.homeRocket.innerHTML = skinSvg(homeSkin, getFlame(selectedFlame));
    }

    refreshLoadout();
    refreshTwoPlayerMenu();
    refreshDifficultyBests();
    refreshTailorBadge();
    refreshHomeHint();
    refreshDailyChest();
  }

  // Loadout chips mirror whatever is equipped in the Tailor. Each
  // .home-loadout row carries data-pilot, so the same code dresses the main
  // menu (pilot 1) and both rows of the two-player menu.
  // What a skin's art depends on: the skin, plus the fire for the Santa
  // Sleigh (its reindeer wear it).
  function skinLookKey(skin, flameId) {
    return skin.shape === 'sleigh' ? skin.id + ':' + flameId : skin.id;
  }

  function refreshLoadoutRow(row) {
    var pilot = row.getAttribute('data-pilot') === '2' ? 2 : 1;
    var flameId = pilot === 2 ? selectedFlame2 : selectedFlame;
    var skinDef = getSkin(pilot === 2 ? selectedSkin2 : selectedSkin);
    var items = {
      skins: { def: skinDef, key: skinLookKey(skinDef, flameId),
        svg: function (skin) { return skinSvg(skin, getFlame(flameId)); } },
      trails: { def: getTrail(pilot === 2 ? selectedTrail2 : selectedTrail), svg: trailSvg },
      flames: { def: getFlame(flameId), svg: flameSvg }
    };
    Array.prototype.forEach.call(row.querySelectorAll('.loadout-chip'), function (chip) {
      var item = items[chip.getAttribute('data-tailor')];
      if (!item) return;
      var icon = chip.querySelector('.loadout-icon');
      var look = item.key || item.def.id;
      if (icon.getAttribute('data-id') !== look) {
        icon.setAttribute('data-id', look);
        icon.innerHTML = item.svg(item.def);
      }
      chip.querySelector('.loadout-name').textContent = item.def.name;
    });
  }

  function refreshLoadout() {
    Array.prototype.forEach.call(document.querySelectorAll('.home-loadout'), refreshLoadoutRow);
  }

  // The two-player menu is a home screen of its own.
  function refreshTwoPlayerMenu() {
    var best = 0;
    DUO_MODES.forEach(function (m) { best = Math.max(best, highScores[m]); });
    animateStat(el.duoBest, best);
    el.duoHint.innerHTML = '';
    if (lastMission && lastMission.mode === 'local') {
      var kbd = document.createElement('kbd');
      kbd.textContent = 'ENTER';
      el.duoHint.appendChild(kbd);
      el.duoHint.appendChild(document.createTextNode(' replay ' + missionLabel(lastMission)));
    }
  }

  // Each difficulty button carries the record for that tier, and the tier
  // launched most recently wears a LAST tag so Enter has a visible target.
  function refreshDifficultyBests() {
    var tags = document.querySelectorAll('.btn-best');
    Array.prototype.forEach.call(tags, function (tag) {
      var hs = highScores[tag.getAttribute('data-best-mode')] || 0;
      tag.textContent = hs ? 'BEST ' + formatNumber(hs) : 'NO RECORD YET';
      tag.classList.toggle('btn-best-empty', !hs);
    });
    var buttons = document.querySelectorAll('.difficulty-buttons .btn');
    Array.prototype.forEach.call(buttons, function (button) {
      var isLast = !!lastMission &&
        parseFloat(button.getAttribute('data-diff')) === lastMission.diff &&
        button.parentNode.getAttribute('data-mode') === lastMission.mode;
      button.classList.toggle('last-played', isLast);
    });
  }

  // Nudge toward the Tailor when the wallet can buy something new (secret
  // skins can't be bought, so they never count).
  function refreshTailorBadge() {
    var affordable = false;
    if (!isDeveloper()) {
      var racks = [
        { items: SKINS, owned: ownedSkins },
        { items: TRAILS, owned: ownedTrails },
        { items: FLAMES, owned: ownedFlames }
      ];
      racks.forEach(function (rack) {
        rack.items.forEach(function (item) {
          if (!item.secret && rack.owned.indexOf(item.id) === -1 && item.price <= coins) affordable = true;
        });
      });
    }
    show(el.tailorBadge, affordable);
  }

  function missionLabel(mission) {
    var tier = TIER_LABELS[modeFromDifficulty(mission.diff)];
    if (mission.mode === 'local') return 'TWO PLAYER ' + tier;
    if (mission.mode === 'cpu') return 'CO-PILOT ' + tier;
    return tier;
  }

  function refreshHomeHint() {
    el.homeHint.innerHTML = '';
    var kbd = document.createElement('kbd');
    kbd.textContent = 'ENTER';
    if (lastMission) {
      el.homeHint.appendChild(kbd);
      el.homeHint.appendChild(document.createTextNode(' replay ' + missionLabel(lastMission)));
    } else {
      el.homeHint.appendChild(document.createTextNode('Pick a difficulty to launch'));
    }
  }

  function buildStartStars() {
    var palette = ['#ffffff', '#ffffff', '#a5f3fc', '#c7d2fe', '#fde68a'];
    for (var i = 0; i < 110; i++) {
      var star = document.createElement('span');
      star.className = 'start-star';
      var size = 1 + Math.random() * 1.8;
      star.style.width = size + 'px';
      star.style.height = size + 'px';
      star.style.left = (Math.random() * 100) + '%';
      star.style.top = (Math.random() * 100) + '%';
      star.style.background = palette[Math.floor(Math.random() * palette.length)];
      star.style.animationDelay = (Math.random() * 4) + 's';
      star.style.animationDuration = (2.2 + Math.random() * 3) + 's';
      el.startStars.appendChild(star);
    }

    // A handful of bright stars with a four-point flare, twinkling slowly
    for (var f = 0; f < 7; f++) {
      var flare = document.createElement('span');
      flare.className = 'star-flare';
      flare.style.left = (Math.random() * 100) + '%';
      flare.style.top = (Math.random() * 100) + '%';
      flare.style.setProperty('--s', (14 + Math.random() * 16) + 'px');
      flare.style.animationDelay = (Math.random() * 6) + 's';
      flare.style.animationDuration = (4 + Math.random() * 4) + 's';
      el.startStars.appendChild(flare);
    }

    // Slow drifting treats & rocks behind the panel, for depth
    var DONUT_SVG = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="#d9a066"/>' +
      '<circle cx="20" cy="20" r="14" fill="#f472b6"/><circle cx="20" cy="20" r="6" fill="#0b0716"/>' +
      '<circle cx="13" cy="14" r="1.5" fill="#fef08a"/><circle cx="27" cy="15" r="1.5" fill="#86efac"/>' +
      '<circle cx="25" cy="26" r="1.5" fill="#93c5fd"/><circle cx="14" cy="25" r="1.5" fill="#fca5a5"/></svg>';
    var BLUE_ROCK_SVG = '<svg viewBox="0 0 40 40"><path d="M8 14 L20 4 L34 12 L36 26 L24 37 L9 32 Z" ' +
      'fill="#2563eb" stroke="#1e3a8a" stroke-width="2"/><path d="M14 18 L20 14 L26 19 L23 25 L15 24 Z" fill="#172554"/></svg>';
    var GRAY_ROCK_SVG = '<svg viewBox="0 0 40 40"><path d="M6 16 L16 5 L31 8 L36 22 L27 35 L10 33 Z" ' +
      'fill="#94a3b8" stroke="#475569" stroke-width="2"/><circle cx="18" cy="18" r="4" fill="#334155" opacity="0.7"/>' +
      '<circle cx="27" cy="26" r="3" fill="#334155" opacity="0.7"/></svg>';
    [
      { html: DONUT_SVG, size: 32, top: '16%', left: '10%', dur: 26 },
      { html: GRAY_ROCK_SVG, size: 46, top: '72%', left: '7%', dur: 36 },
      { html: BLUE_ROCK_SVG, size: 30, top: '26%', left: '87%', dur: 30 },
      { html: DONUT_SVG, size: 22, top: '80%', left: '86%', dur: 22 },
      { html: GRAY_ROCK_SVG, size: 26, top: '8%', left: '30%', dur: 40 },
      { html: BLUE_ROCK_SVG, size: 18, top: '58%', left: '22%', dur: 28 },
      { html: GRAY_ROCK_SVG, size: 34, top: '40%', left: '93%', dur: 44 },
      { html: BLUE_ROCK_SVG, size: 14, top: '90%', left: '45%', dur: 24 }
    ].forEach(function (d) {
      var node = document.createElement('span');
      node.className = 'drifter';
      node.style.width = d.size + 'px';
      node.style.height = d.size + 'px';
      node.style.top = d.top;
      node.style.left = d.left;
      node.style.setProperty('--dur', d.dur + 's');
      node.innerHTML = d.html;
      el.startStars.appendChild(node);
    });

    // Sinking stardust layer for parallax depth (negative delays start
    // each mote mid-flight so the sky is populated immediately)
    for (var d = 0; d < 16; d++) {
      var dust = document.createElement('span');
      dust.className = 'dust';
      dust.style.left = (Math.random() * 100) + '%';
      dust.style.setProperty('--dur', (45 + Math.random() * 45) + 's');
      dust.style.animationDelay = (-Math.random() * 60) + 's';
      dust.style.opacity = (0.25 + Math.random() * 0.4).toFixed(2);
      el.startStars.appendChild(dust);
    }

    // Every so often the equipped rocket cruises across the backdrop
    setInterval(function () {
      if (gameState !== 'START') return;
      var fly = document.createElement('span');
      fly.className = 'flyby';
      fly.style.setProperty('--y', (12 + Math.random() * 65) + '%');
      fly.style.setProperty('--t', (5 + Math.random() * 3) + 's');
      var flySkin = getSkin(selectedSkin);
      // (the rocket art points up and is turned to face its way; the sleigh
      // already flies to the right)
      fly.innerHTML = '<span class="flyby-inner' + (flySkin.shape === 'sleigh' ? ' flyby-level' : '') + '">' +
        skinSvg(flySkin, getFlame(selectedFlame), true) + '</span>';
      el.startStars.appendChild(fly);
      setTimeout(function () { fly.remove(); }, 8500);
    }, 17000);

    // Now and then a comet arcs across the whole sky, slower and brighter
    // than the shooting stars
    setInterval(function () {
      if (gameState !== 'START') return;
      var c = document.createElement('span');
      c.className = 'comet';
      var fromLeft = Math.random() < 0.5;
      var angleDeg = 18 + Math.random() * 20;
      var rad = angleDeg * Math.PI / 180;
      var dist = window.innerWidth * 1.3;
      c.style.left = fromLeft ? '-260px' : 'calc(100% + 260px)';
      c.style.top = (Math.random() * 30) + '%';
      c.style.setProperty('--angle', (fromLeft ? angleDeg : 180 - angleDeg) + 'deg');
      c.style.setProperty('--dx', (Math.cos(rad) * dist * (fromLeft ? 1 : -1)) + 'px');
      c.style.setProperty('--dy', (Math.sin(rad) * dist) + 'px');
      c.style.setProperty('--t', (6 + Math.random() * 3) + 's');
      el.startStars.appendChild(c);
      setTimeout(function () { c.remove(); }, 10000);
    }, 21000);

    // A shooting star streaks by every few seconds while on the menu
    setInterval(function () {
      if (gameState !== 'START') return;
      var s = document.createElement('span');
      s.className = 'shooting-star';
      s.style.left = (10 + Math.random() * 70) + '%';
      s.style.top = (5 + Math.random() * 45) + '%';
      var angleDeg = 15 + Math.random() * 30;
      var dir = Math.random() < 0.5 ? 1 : -1;
      var dist = 260 + Math.random() * 220;
      var rad = angleDeg * Math.PI / 180;
      s.style.setProperty('--angle', (dir === 1 ? angleDeg : 180 - angleDeg) + 'deg');
      s.style.setProperty('--dx', (Math.cos(rad) * dist * dir) + 'px');
      s.style.setProperty('--dy', (Math.sin(rad) * dist) + 'px');
      el.startStars.appendChild(s);
      setTimeout(function () { s.remove(); }, 1400);
    }, 2800);
  }

  // --- Daily bonus chest -------------------------------------------------

  function todayStamp() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function dailyClaimed() {
    try {
      return localStorage.getItem(DAILY_KEY) === todayStamp();
    } catch (err) {
      return true; // no storage — hide the freebie rather than gift it every visit
    }
  }

  function untilMidnightLabel() {
    var now = new Date();
    var midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    var mins = Math.max(1, Math.ceil((midnight - now) / 60000));
    var h = Math.floor(mins / 60);
    var m = mins % 60;
    return h ? h + 'H ' + m + 'M' : m + 'M';
  }

  function refreshDailyChest() {
    var claimed = dailyClaimed();
    el.dailyChest.classList.toggle('available', !claimed);
    el.dailyChest.classList.toggle('claimed', claimed);
    el.dailyChestLabel.textContent = claimed ? 'NEXT IN ' + untilMidnightLabel() : 'DAILY BONUS';
  }

  function claimDailyBonus() {
    if (dailyClaimed()) return;
    try {
      localStorage.setItem(DAILY_KEY, todayStamp());
    } catch (err) { /* storage unavailable */ }
    coins += DAILY_BONUS;
    saveWallet();
    for (var i = 0; i < 12; i++) {
      var pop = document.createElement('span');
      pop.className = 'coin-pop';
      pop.style.setProperty('--dx', ((Math.random() - 0.5) * 140) + 'px');
      pop.style.setProperty('--dy', -(30 + Math.random() * 100) + 'px');
      pop.style.animationDelay = (Math.random() * 0.15) + 's';
      el.dailyChest.appendChild(pop);
      (function (node) { setTimeout(function () { node.remove(); }, 1100); })(pop);
    }
    refreshHomeStats();
    refreshDailyChest();
  }

  // The menu panel leans a few degrees toward the cursor (3D-card feel).
  function wireStartParallax() {
    var panel = document.querySelector('#start-screen .panel-start');
    el.startScreen.addEventListener('mousemove', function (e) {
      var rect = panel.getBoundingClientRect();
      var dx = (e.clientX - (rect.left + rect.width / 2)) / rect.width;
      var dy = (e.clientY - (rect.top + rect.height / 2)) / rect.height;
      dx = Math.max(-0.7, Math.min(0.7, dx));
      dy = Math.max(-0.7, Math.min(0.7, dy));
      panel.style.transform = 'perspective(1400px) rotateY(' + (dx * 4).toFixed(2) + 'deg) rotateX(' + (-dy * 3).toFixed(2) + 'deg)';
      el.startScreen.style.setProperty('--px', dx.toFixed(3));
      el.startScreen.style.setProperty('--py', dy.toFixed(3));
    });
    el.startScreen.addEventListener('mouseleave', function () {
      panel.style.transform = '';
      el.startScreen.style.setProperty('--px', '0');
      el.startScreen.style.setProperty('--py', '0');
    });
  }

  function render() {
    var playing = gameState === 'PLAYING';
    if (gameState === 'START') refreshHomeStats();
    show(el.canvas, playing);
    show(el.hud, playing);
    show(el.startScreen, gameState === 'START');
    show(el.gameoverScreen, gameState === 'GAMEOVER');
    show(el.newhighScreen, gameState === 'NEWHIGH');
    show(el.pauseScreen, playing && isPaused);
    show(el.settingsModal, isSettingsOpen);
    show(el.leaderboardModal, isLeaderboardOpen);
    show(el.skinsModal, isSkinsOpen);
    show(el.resetModal, isResetOpen);
    show(el.friendsModal, isFriendsOpen);
    show(el.lobbyModal, isLobbyOpen);
    show(el.pauseBtn, !isOnlineGame); // two screens can't pause together

    setMusicPlaying(playing && !isPaused);
    setHomeMusicPlaying(gameState === 'START');

    var user = window.NeonAuth ? window.NeonAuth.state.user : null;
    show(el.userChip, !!user && !playing);
    if (user) {
      el.userChipName.textContent = user.username;
      el.userChipRole.textContent = user.role === 'lead_developer' ? 'Lead Dev'
        : (user.role === 'developer' ? 'Dev' : 'Pilot');
    }
    show(el.devConsole, !!user && user.role === 'lead_developer');

    // Logged out: corner button offers login — or account creation for
    // browsers that have never logged in. (Hidden during play and on the
    // celebration screen, which has its own login flow.)
    show(el.loginBtn, !user && !playing && gameState !== 'NEWHIGH');
    el.loginBtn.textContent = hasAccountHistory() ? 'LOG IN' : 'CREATE AN ACCOUNT';
    show(el.authModal, isAuthOpen);

    Object.keys(el.newhighPhases).forEach(function (key) {
      show(el.newhighPhases[key], gameState === 'NEWHIGH' && key === newhighPhase);
    });

    if (gameState === 'NEWHIGH') {
      fireworks.start();
    } else {
      fireworks.stop();
      if (!newHighSound.paused) {
        newHighSound.pause();
        newHighSound.currentTime = 0;
      }
    }

    Object.keys(el.menus).forEach(function (key) {
      show(el.menus[key], key === menuMode);
    });
  }

  // --- Menu construction -------------------------------------------------

  function buildDifficultyButtons() {
    var containers = document.querySelectorAll('.difficulty-buttons');
    Array.prototype.forEach.call(containers, function (container) {
      var mode = container.getAttribute('data-mode');
      DIFFICULTIES.forEach(function (diff) {
        var button = document.createElement('button');
        button.className = diff.className;
        button.setAttribute('data-diff', diff.value);
        var bestMode = (mode === 'local' ? '2p_' : '') + modeFromDifficulty(diff.value);
        button.innerHTML = '<span class="btn-sheen"></span>' +
          '<span class="btn-label">' +
            (diff.zap ? ZAP_ICON : '') +
            diff.label +
            (diff.zap ? ZAP_ICON : '') +
          '</span>' +
          '<span class="btn-best" data-best-mode="' + bestMode + '"></span>';
        button.addEventListener('click', function () {
          startGame(diff.value, mode === 'local', mode === 'cpu');
        });
        container.appendChild(button);
      });
    });
  }

  function buildControlOptions() {
    CONTROL_OPTIONS.forEach(function (option) {
      var button = document.createElement('button');
      button.className = 'control-option';
      button.setAttribute('data-control', option.id);
      button.innerHTML =
        '<div class="control-option-left">' +
          '<div class="control-option-icon">' + option.icon + '</div>' +
          '<div>' +
            '<div class="control-option-title">' +
              '<span>' + option.title + '</span>' +
              (option.badge ? '<span class="control-option-badge">' + option.badge + '</span>' : '') +
            '</div>' +
            '<p class="control-option-desc">' + option.desc + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="control-option-check">' + CHECK_ICON + '</div>';
      button.addEventListener('click', function () {
        handleControlChange(option.id);
      });
      el.controlOptions.appendChild(button);
    });
  }

  function renderControlOptions() {
    var buttons = el.controlOptions.querySelectorAll('.control-option');
    Array.prototype.forEach.call(buttons, function (button) {
      button.classList.toggle('selected', button.getAttribute('data-control') === controlModePreference);
    });
  }

  // --- Actions -----------------------------------------------------------

  function applySpeedSetting() {
    var pct = parseInt(el.speedSlider.value, 10) || 100;
    el.speedValue.textContent = pct + '%';
    game.setSpeedFactor(pct / 100);
  }

  function handleControlChange(mode) {
    controlModePreference = mode;
    try {
      localStorage.setItem(CONTROL_KEY, mode);
    } catch (err) { /* storage unavailable — keep the in-memory preference */ }
    game.setControlModePreference(mode);
    renderControlOptions();
  }

  function handleGameOver(finalScore) {
    game.stop();
    lastGameWasOnline = isOnlineGame;
    if (isOnlineGame) endOnlineGame();
    el.gameoverSub.textContent = connectionLost
      ? 'Connection to your co-pilot was lost'
      : 'Critical Hull Failure Detected';
    connectionLost = false;
    var beatRecord = finalScore > highScores[currentMode] && finalScore > 0;

    // Mission pay: coins scale with score, with a big bonus for a new record.
    // Star Fire's power doubles the take.
    var earned = Math.max(0, Math.round(finalScore / COIN_SCORE_DIVISOR));
    if (beatRecord) earned *= RECORD_COIN_MULTIPLIER;
    earned = applyCoinPowers(earned);
    if (earned > 0) {
      coins += earned;
      saveWallet();
    }

    if (beatRecord) {
      setModeHighScore(currentMode, Math.round(finalScore));

      gameState = 'NEWHIGH';
      pendingScore = Math.round(finalScore);
      pendingMode = currentMode;
      el.newhighMode.textContent = MODE_LABELS[currentMode];
      el.newhighScore.textContent = formatNumber(finalScore);
      el.newhighCoins.textContent = '+' + formatNumber(earned) + ' COINS — ' + RECORD_COIN_MULTIPLIER + '× RECORD BONUS!';

      // Fanfare leads the celebration in (the fireworks start on render()).
      try {
        newHighSound.currentTime = 0;
        newHighSound.play().catch(function () { /* autoplay blocked — celebrate silently */ });
      } catch (err) { /* audio unavailable */ }

      var auth = window.NeonAuth;
      if (auth && auth.state.user) {
        submitPendingScore();
      } else if (auth && !auth.state.offline) {
        setNewhighPhase('offer');
      } else {
        newhighPhase = 'none'; // no server available — celebration only
      }
    } else {
      gameState = 'GAMEOVER';
      el.finalScore.textContent = formatNumber(finalScore);
      el.gameoverCoins.textContent = '+' + formatNumber(earned);
    }
    render();
  }

  // --- New-high-score / leaderboard helpers ------------------------------

  function setNewhighPhase(phase) {
    newhighPhase = phase;
    if (phase === 'offer') {
      window.NeonAuth.renderGoogleButton(el.googleBtnSlot);
    }
    render();
  }

  // A social-only account tried the password form: the server says which
  // button to press (use_google / use_apple). Both simply show that message;
  // Apple accounts are created in the iOS app, so on the web the text tells
  // the pilot to use the Apple button there (or set a password via reset).
  function loginErrorText(err) {
    if (err && (err.code === 'use_google' || err.code === 'use_apple')) return err.message;
    return err && err.message ? err.message : 'Login failed.';
  }

  function setFormError(node, message) {
    node.textContent = message || '';
    show(node, !!message);
  }

  function buildLeaderboardList(container, rows, emptyText) {
    var user = window.NeonAuth ? window.NeonAuth.state.user : null;
    container.innerHTML = '';
    if (!rows || !rows.length) {
      var empty = document.createElement('div');
      empty.className = 'lb-empty';
      empty.textContent = emptyText || 'No scores transmitted yet — be the first commander on the board.';
      container.appendChild(empty);
      return;
    }
    rows.forEach(function (row) {
      var div = document.createElement('div');
      div.className = 'lb-row' + (user && user.username === row.username ? ' lb-me' : '');
      var rank = document.createElement('span');
      rank.className = 'lb-rank';
      rank.textContent = '#' + row.rank;
      var name = document.createElement('span');
      name.className = 'lb-name';
      name.textContent = row.username;
      var scoreEl = document.createElement('span');
      scoreEl.className = 'lb-score';
      scoreEl.textContent = formatNumber(row.score);
      div.appendChild(rank);
      div.appendChild(name);
      div.appendChild(scoreEl);
      container.appendChild(div);
    });
  }

  function submitPendingScore() {
    if (pendingScore == null) return;
    setNewhighPhase('submitting');
    var submitted = pendingScore;
    var mode = pendingMode;
    window.NeonAuth.submitScore(submitted, mode).then(function (data) {
      pendingScore = null;
      if (data.bestScore > highScores[mode]) setModeHighScore(mode, data.bestScore);
      el.newhighRank.textContent = data.improved
        ? 'GALACTIC RANK #' + data.rank
        : 'YOUR RECORD STANDS AT ' + formatNumber(data.bestScore);
      buildLeaderboardList(el.newhighLeaderboard, data.leaderboard);
      setFormError(el.newhighSubmitError, '');
      show(el.newhighRetry, false);
      setNewhighPhase('result');
    }).catch(function (err) {
      el.newhighRank.textContent = '';
      el.newhighLeaderboard.innerHTML = '';
      setFormError(el.newhighSubmitError, 'Transmission failed: ' + err.message);
      show(el.newhighRetry, true);
      setNewhighPhase('result');
    });
  }

  // Celebration fireworks behind the new-high-score panel. Runs only while
  // that screen is visible; render() starts/stops it.
  var fireworks = (function () {
    var canvas = document.getElementById('newhigh-fireworks');
    var ctx = canvas.getContext('2d');
    var running = false;
    var rockets = [];
    var sparks = [];
    var frame = 0;
    var COLORS = ['#22d3ee', '#34d399', '#fbbf24', '#f43f5e', '#818cf8', '#c084fc'];

    function resize() {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    }

    function launch() {
      rockets.push({
        x: canvas.width * (0.1 + Math.random() * 0.8),
        y: canvas.height,
        vx: (Math.random() - 0.5) * 1.2,
        vy: -(canvas.height * (0.009 + Math.random() * 0.004)),
        targetY: canvas.height * (0.15 + Math.random() * 0.35),
        color: COLORS[Math.floor(Math.random() * COLORS.length)]
      });
    }

    function explode(rocket) {
      var count = 40 + Math.floor(Math.random() * 30);
      for (var i = 0; i < count; i++) {
        var angle = (Math.PI * 2 * i) / count + Math.random() * 0.2;
        var speed = 1.5 + Math.random() * 3.5;
        sparks.push({
          x: rocket.x,
          y: rocket.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          decay: 0.008 + Math.random() * 0.012,
          color: rocket.color
        });
      }
    }

    function tick() {
      if (!running) return;
      frame++;

      // Fade the previous frame toward transparent so sparks leave glowing trails.
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'lighter';

      if (frame % 45 === 0 || (rockets.length === 0 && sparks.length < 30)) launch();

      for (var i = rockets.length - 1; i >= 0; i--) {
        var r = rockets[i];
        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.03;
        ctx.globalAlpha = 1;
        ctx.fillStyle = r.color;
        ctx.fillRect(r.x - 1.5, r.y - 1.5, 3, 3);
        if (r.y <= r.targetY || r.vy >= 0) {
          explode(r);
          rockets.splice(i, 1);
        }
      }

      for (var j = sparks.length - 1; j >= 0; j--) {
        var s = sparks[j];
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.985;
        s.vy = s.vy * 0.985 + 0.045; // drag + gravity
        s.life -= s.decay;
        if (s.life <= 0) {
          sparks.splice(j, 1);
          continue;
        }
        ctx.globalAlpha = s.life;
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x - 1.5, s.y - 1.5, 3, 3);
      }
      ctx.globalAlpha = 1;

      requestAnimationFrame(tick);
    }

    window.addEventListener('resize', function () {
      if (running) resize();
    });

    return {
      start: function () {
        if (running) return;
        running = true;
        resize();
        rockets = [];
        sparks = [];
        frame = 0;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        launch();
        requestAnimationFrame(tick);
      },
      stop: function () {
        running = false;
      }
    };
  })();

  // --- Skins shop --------------------------------------------------------

  // Developers (and the lead developer) buy every unlockable for free: the
  // first tap adds it to their owned gear at no cost, and from then on the
  // card reads IN USE / EQUIP like any bought item. The secret skins are the
  // exception — everyone has to earn those.
  function isDeveloper() {
    var user = window.NeonAuth ? window.NeonAuth.state.user : null;
    return !!user && (user.role === 'developer' || user.role === 'lead_developer');
  }

  function isLeadDeveloper() {
    var user = window.NeonAuth ? window.NeonAuth.state.user : null;
    return !!user && user.role === 'lead_developer';
  }

  // Secret skins stay locked (dev or not) until their quest awards them:
  // the cookie quest, or the Christmas level for skins with quest 'xmas'.
  function isSecretLocked(skin) {
    return !!skin.secret && ownedSkins.indexOf(skin.id) === -1;
  }

  // The locked card's label and the hint shown when it is clicked.
  function secretSkinLabel(skin) {
    return skin.quest === 'xmas' ? 'SECRET · FINISH THE CHRISTMAS LEVEL' : 'SECRET · FINISH THE COOKIE QUEST';
  }

  function secretSkinHint(skin) {
    return skin.quest === 'xmas'
      ? 'Catch the secret snowflake — it drifts by in Medium mode during Christmas week (Dec 18–26).'
      : 'Find the secret cookie — it drifts by once a mission reaches Hard difficulty.';
  }

  // Fire powers that fatten any coin payout: mission pay and the cookie
  // quest reward go through here alike.
  function applyCoinPowers(amount) {
    if (getFlame(selectedFlame).power === 'lucky') amount *= 2;
    if (getFlame(selectedFlame).power === 'jackpot') amount *= 3;
    return amount;
  }

  function skinExists(id) {
    return SKINS.some(function (s) { return s.id === id; });
  }

  function trailExists(id) {
    return TRAILS.some(function (t) { return t.id === id; });
  }

  function flameExists(id) {
    return FLAMES.some(function (f) { return f.id === id; });
  }

  // The saved loadout is restored as-is on load so a developer's free gear
  // (Galaxy Prism, say) survives a reload. Once we know who is logged in,
  // anyone who isn't a developer is dropped back to gear they actually own.
  // (An earned secret skin is in ownedSkins, so it is never stripped here.)
  // An account that the lead developer wiped (users.data_reset, migration 10)
  // starts over on this device too: when it logs in with a higher count than
  // this browser last saw for it, everything saved here is cleared — coins,
  // owned and equipped gear, the secret quest prizes, the daily chest and
  // the local high scores. (The storage is the browser's, not the account's,
  // so this clears it for whoever plays here.)
  var DATA_RESET_PREFIX = 'neon_nebula_data_reset_'; // + user id
  function applyDataReset(user) {
    if (!user) return;
    var count = user.dataReset || 0;
    var seen = 0;
    try {
      seen = parseInt(localStorage.getItem(DATA_RESET_PREFIX + user.id), 10) || 0;
    } catch (err) { /* storage unavailable */ }
    if (count <= seen) return;
    coins = 0;
    ownedSkins = ['cyan'];
    ownedTrails = ['classic'];
    ownedFlames = ['classic'];
    selectedSkin = selectedSkin2 = 'cyan';
    selectedTrail = selectedTrail2 = 'classic';
    selectedFlame = selectedFlame2 = 'classic';
    saveWallet();
    try {
      localStorage.removeItem(COOKIE_QUEST_KEY);
      localStorage.removeItem(XMAS_QUEST_KEY);
      localStorage.removeItem(DAILY_KEY);
      localStorage.removeItem(LAST_MISSION_KEY);
      localStorage.setItem(DATA_RESET_PREFIX + user.id, String(count));
    } catch (err) { /* storage unavailable */ }
    MODES.forEach(function (mode) { setModeHighScore(mode, 0); });
  }

  function enforceOwnedGear() {
    if (isDeveloper()) return;
    var changed = false;
    if (ownedSkins.indexOf(selectedSkin) === -1) { selectedSkin = 'cyan'; changed = true; }
    if (ownedTrails.indexOf(selectedTrail) === -1) { selectedTrail = 'classic'; changed = true; }
    if (ownedFlames.indexOf(selectedFlame) === -1) { selectedFlame = 'classic'; changed = true; }
    if (ownedSkins.indexOf(selectedSkin2) === -1) { selectedSkin2 = 'cyan'; changed = true; }
    if (ownedTrails.indexOf(selectedTrail2) === -1) { selectedTrail2 = 'classic'; changed = true; }
    if (ownedFlames.indexOf(selectedFlame2) === -1) { selectedFlame2 = 'classic'; changed = true; }
    if (changed) saveWallet();
  }

  function getSkin(id) {
    for (var i = 0; i < SKINS.length; i++) {
      if (SKINS[i].id === id) return SKINS[i];
    }
    return SKINS[0];
  }

  function saveWallet() {
    try {
      localStorage.setItem(COINS_KEY, String(coins));
      localStorage.setItem(SKINS_OWNED_KEY, JSON.stringify(ownedSkins));
      localStorage.setItem(SKIN_KEY, selectedSkin);
      localStorage.setItem(TRAILS_OWNED_KEY, JSON.stringify(ownedTrails));
      localStorage.setItem(TRAIL_KEY, selectedTrail);
      localStorage.setItem(FLAMES_OWNED_KEY, JSON.stringify(ownedFlames));
      localStorage.setItem(FLAME_KEY, selectedFlame);
      localStorage.setItem(SKIN2_KEY, selectedSkin2);
      localStorage.setItem(TRAIL2_KEY, selectedTrail2);
      localStorage.setItem(FLAME2_KEY, selectedFlame2);
    } catch (err) { /* storage unavailable — session-only wallet */ }
  }

  function getTrail(id) {
    for (var i = 0; i < TRAILS.length; i++) {
      if (TRAILS[i].id === id) return TRAILS[i];
    }
    return TRAILS[0];
  }

  function getFlame(id) {
    for (var i = 0; i < FLAMES.length; i++) {
      if (FLAMES[i].id === id) return FLAMES[i];
    }
    return FLAMES[0];
  }

  // Card preview: a nozzle with the fire style burning below it.
  function flameSvg(flame) {
    var inner;
    if (flame.style === 'rings') {
      var rc = flame.ringColors || ['#fb923c', '#fbbf24', '#fde68a'];
      inner = '<circle cx="20" cy="22" r="9" fill="none" stroke="' + rc[0] + '" stroke-width="3"/>' +
        '<circle cx="20" cy="40" r="6.5" fill="none" stroke="' + rc[1 % rc.length] + '" stroke-width="2.5" opacity="0.75"/>' +
        '<circle cx="20" cy="54" r="4" fill="none" stroke="' + rc[2 % rc.length] + '" stroke-width="2" opacity="0.5"/>';
    } else if (flame.style === 'smoke') {
      var sc = flame.smokeColors || ['#94a3b8', '#cbd5e1', '#e2e8f0'];
      inner = '<circle cx="20" cy="20" r="9" fill="' + sc[0] + '" opacity="0.9"/>' +
        '<circle cx="14" cy="36" r="7" fill="' + sc[1] + '" opacity="0.65"/>' +
        '<circle cx="26" cy="50" r="5.5" fill="' + sc[2] + '" opacity="0.45"/>';
    } else if (flame.style === 'stars') {
      var stc = flame.starColor || '#fde047';
      var star = function (x, y, r, o) {
        return '<path d="M' + (x - r) + ' ' + y + ' L' + (x + r) + ' ' + y +
          ' M' + x + ' ' + (y - r) + ' L' + x + ' ' + (y + r) +
          '" stroke="' + stc + '" stroke-width="2.5" opacity="' + o + '" stroke-linecap="round"/>';
      };
      inner = star(20, 20, 8, 1) + star(14, 38, 6, 0.7) + star(26, 52, 4.5, 0.5);
    } else {
      var cols;
      if (flame.animatedPal) {
        cols = ['#f472b6', '#a855f7', '#22d3ee']; // rainbow snapshot for the card
      } else if (flame.pal) {
        // pal entries are rgba() strings for canvas; cards can use them directly
        cols = flame.pal;
      } else {
        cols = flame.style === 'blue' ? ['#2563eb', '#60a5fa', '#e0f2fe']
          : (flame.style === 'jet' ? ['#22d3ee', '#a5f3fc', '#ffffff'] : ['#f97316', '#fbbf24', '#fef9c3']);
      }
      var w = flame.style === 'jet' ? 6 : 11;
      var len = flame.style === 'jet' ? 60 : 50;
      inner =
        '<path d="M' + (20 - w) + ' 12 Q20 ' + len + ' ' + (20 + w) + ' 12 Q20 22 ' + (20 - w) + ' 12 Z" fill="' + cols[0] + '"/>' +
        '<path d="M' + (20 - w * 0.62) + ' 12 Q20 ' + (len * 0.75) + ' ' + (20 + w * 0.62) + ' 12 Q20 20 ' + (20 - w * 0.62) + ' 12 Z" fill="' + cols[1] + '"/>' +
        '<path d="M' + (20 - w * 0.3) + ' 12 Q20 ' + (len * 0.5) + ' ' + (20 + w * 0.3) + ' 12 Q20 18 ' + (20 - w * 0.3) + ' 12 Z" fill="' + cols[2] + '"/>';
    }
    return '<svg viewBox="0 0 40 64"><path d="M13 4 L27 4 L29 10 L11 10 Z" fill="#475569"/>' + inner + '</svg>';
  }

  // Card preview: a nozzle with the trail's spark stream falling away below it.
  function trailSvg(trail) {
    var dots = '';
    var ys = [16, 26, 36, 46, 56];
    for (var i = 0; i < ys.length; i++) {
      var color = trail.animated
        ? trail.colors[i % trail.colors.length]
        : trail.colors[i % trail.colors.length];
      var r = 4.5 - i * 0.6;
      dots += '<circle cx="' + (20 + (i % 2 ? 2.5 : -2.5)) + '" cy="' + ys[i] + '" r="' + r +
        '" fill="' + color + '" opacity="' + (1 - i * 0.14) + '"/>';
      if (trail.count > 1) {
        dots += '<circle cx="' + (20 + (i % 2 ? -4 : 4)) + '" cy="' + (ys[i] + 4) + '" r="' + (r * 0.6) +
          '" fill="' + trail.colors[(i + 1) % trail.colors.length] + '" opacity="' + (0.8 - i * 0.13) + '"/>';
      }
    }
    return '<svg viewBox="0 0 40 64">' +
      '<path d="M13 4 L27 4 L29 10 L11 10 Z" fill="#475569"/>' +
      dots + '</svg>';
  }

  // A santaSleighShapes list as SVG markup (one <path> per shape, and a
  // <linearGradient> for each shaded one; `gradId` keeps their ids apart
  // when several pictures share a page).
  function sleighShapesSvg(shapes, gradId) {
    var out = '';
    var defs = '';
    var f = function (v) { return (Math.round(v * 100) / 100).toString(); };
    for (var i = 0; i < shapes.length; i++) {
      var sh = shapes[i];
      var d = '';
      for (var j = 0; j < sh.d.length; j++) {
        var o = sh.d[j];
        if (o[0] === 'Z') d += 'Z';
        else if (o[0] === 'C') {
          d += 'M' + f(o[1] - o[3]) + ' ' + f(o[2]) +
            'a' + f(o[3]) + ' ' + f(o[3]) + ' 0 1 0 ' + f(o[3] * 2) + ' 0' +
            'a' + f(o[3]) + ' ' + f(o[3]) + ' 0 1 0 ' + f(-o[3] * 2) + ' 0Z';
        } else if (o[0] === 'E') {
          var ex = Math.cos(o[5]) * o[3], ey = Math.sin(o[5]) * o[3];
          var deg = f(o[5] * 180 / Math.PI);
          d += 'M' + f(o[1] - ex) + ' ' + f(o[2] - ey) +
            'A' + f(o[3]) + ' ' + f(o[4]) + ' ' + deg + ' 1 0 ' + f(o[1] + ex) + ' ' + f(o[2] + ey) +
            'A' + f(o[3]) + ' ' + f(o[4]) + ' ' + deg + ' 1 0 ' + f(o[1] - ex) + ' ' + f(o[2] - ey) + 'Z';
        } else if (o[0] === 'Q') {
          d += 'Q' + f(o[1]) + ' ' + f(o[2]) + ' ' + f(o[3]) + ' ' + f(o[4]);
        } else {
          d += o[0] + f(o[1]) + ' ' + f(o[2]);
        }
      }
      var paint = sh.fill || 'none';
      if (sh.fill && sh.grad) {
        var id = (gradId || 'sleigh') + '-' + i;
        defs += '<linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="' + f(sh.grad.x0) + '" y1="' + f(sh.grad.y0) +
          '" x2="' + f(sh.grad.x1) + '" y2="' + f(sh.grad.y1) + '">';
        for (var k = 0; k < sh.grad.stops.length; k++) {
          defs += '<stop offset="' + f(k / (sh.grad.stops.length - 1)) + '" stop-color="' + sh.grad.stops[k] + '"/>';
        }
        defs += '</linearGradient>';
        paint = 'url(#' + id + ')';
      }
      out += '<path d="' + d + '" fill="' + paint + '"' +
        (sh.stroke ? ' stroke="' + sh.stroke + '" stroke-width="' + f(sh.w) +
          '" stroke-linecap="round" stroke-linejoin="round"' : '') + '/>';
    }
    return (defs ? '<defs>' + defs + '</defs>' : '') + out;
  }

  // The Santa Sleigh skin's card art: the very shapes the game draws
  // (game.js santaSleighShapes) in the 40×64 card space, with the reindeer
  // wearing `flame` (the pilot's equipped fire).
  // The card shows a close-up (Santa in the sleigh, Rudolph above) so it
  // is as large as the rockets beside it; `wide` (the flyby) keeps the
  // whole team in a row.
  var SLEIGH_CARD_R = 10;
  var SLEIGH_WIDE_R = 5.2;
  var sleighSvgCount = 0;       // every picture gets its own gradient ids
  function santaSleighSvg(flame, wide) {
    var shapes = wide
      ? window.NeonNebula.santaSleighShapes(SLEIGH_WIDE_R, flame || null)
      : window.NeonNebula.santaSleighShapes(SLEIGH_CARD_R, flame || null, { card: true });
    return '<svg viewBox="0 0 40 64"><g transform="translate(' + (wide ? '19.4 33.6' : '20 32') + ')">' +
      sleighShapesSvg(shapes, 'sleigh' + (++sleighSvgCount)) + '</g></svg>';
  }

  // `flame` only matters to the Santa Sleigh, whose reindeer wear it (and
  // `wide`, which asks for its whole team in a row).
  function skinSvg(skin, flame, wide) {
    if (skin.shape === 'sleigh') return santaSleighSvg(flame, wide);
    var hull = skin.hull || ['#94a3b8', '#f1f5f9', '#e2e8f0', '#64748b'];
    var win = (skin.window || ['#e0f2fe', '#67e8f9', '#0e7490'])[1];
    var gradStops = skin.accentGradient || (skin.animated ? ['#f472b6', '#a855f7', '#22d3ee'] : null);
    var accent = gradStops ? 'url(#prism-' + skin.id + ')' : skin.accent;
    var defs = gradStops
      ? '<defs><linearGradient id="prism-' + skin.id + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="' + gradStops[0] + '"/><stop offset="0.5" stop-color="' + gradStops[1] + '"/>' +
        '<stop offset="1" stop-color="' + gradStops[2] + '"/></linearGradient></defs>'
      : '';
    return '<svg viewBox="0 0 40 64">' + defs +
      '<path d="M12 34 L3 52 L13 48 Z" fill="' + accent + '"/>' +
      '<path d="M28 34 L37 52 L27 48 Z" fill="' + accent + '"/>' +
      '<path d="M12 48 L12 22 Q12 6 20 4 Q28 6 28 22 L28 48 Z" fill="' + hull[1] + '" stroke="#fff" stroke-width="0.8"/>' +
      '<path d="M12.5 18 Q13 7 20 4 Q27 7 27.5 18 Q20 13 12.5 18 Z" fill="' + accent + '"/>' +
      '<rect x="12" y="38" width="16" height="3.5" fill="' + accent + '"/>' +
      '<circle cx="20" cy="26" r="4.6" fill="' + win + '" stroke="#cbd5e1" stroke-width="1.6"/>' +
      '<path d="M14 48 L26 48 L28 53 L12 53 Z" fill="#475569"/>' +
      '<path d="M16 54 Q20 63 24 54 Q20 57 16 54 Z" fill="#fb923c"/>' +
      '</svg>';
  }

  function renderSkinsGrid() {
    el.skinsCoins.textContent = formatNumber(coins);
    el.skinsGrid.innerHTML = '';
    var skinNow = tailorPilot === 2 ? selectedSkin2 : selectedSkin;
    SKINS.forEach(function (skin) {
      var owned = ownedSkins.indexOf(skin.id) !== -1;
      var secretLocked = isSecretLocked(skin);
      var devFree = !owned && !secretLocked && isDeveloper();
      var card = document.createElement('button');
      card.className = 'skin-card' + (skinNow === skin.id ? ' selected' : (owned || devFree ? '' : ' locked')) +
        (secretLocked ? ' secret-locked' : '') +
        // a skin still to be unlocked is only a shadow with a padlock — except
        // for lead developers, who see what it looks like
        (secretLocked && !isLeadDeveloper() ? ' secret-shadow' : '');
      var status;
      if (skinNow === skin.id) status = '<span class="skin-status">IN USE</span>';
      else if (owned) status = '<span class="skin-status">EQUIP</span>';
      else if (secretLocked) status = '<span class="skin-status skin-secret">' + secretSkinLabel(skin) + '</span>';
      else if (devFree) status = '<span class="skin-status price">' + formatNumber(skin.price) + '</span><span class="skin-status">FREE — DEV</span>';
      else status = '<span class="skin-status price">' + formatNumber(skin.price) + '</span>';
      var lock = secretLocked
        ? '<span class="skin-lock" aria-hidden="true"><svg viewBox="0 0 24 24" class="icon icon-stroke">' +
          '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></span>'
        : '';
      card.innerHTML = lock + skinSvg(skin, getFlame(tailorPilot === 2 ? selectedFlame2 : selectedFlame)) +
        '<span class="skin-name">' + skin.name + '</span>' + status;
      card.addEventListener('click', function () { handleSkinClick(skin); });
      el.skinsGrid.appendChild(card);
    });
  }

  function handleSkinClick(skin) {
    setFormError(el.skinsError, '');
    if (isSecretLocked(skin)) {
      setFormError(el.skinsError, secretSkinHint(skin));
      return;
    }
    if (ownedSkins.indexOf(skin.id) === -1) {
      // Developers buy for free: the item joins their owned gear at no cost.
      if (!isDeveloper()) {
        if (coins < skin.price) {
          setFormError(el.skinsError,
            'Not enough coins — fly more missions! You need ' + formatNumber(skin.price - coins) + ' more.');
          return;
        }
        coins -= skin.price;
      }
      ownedSkins.push(skin.id);
    }
    if (tailorPilot === 2) selectedSkin2 = skin.id; else selectedSkin = skin.id;
    saveWallet();
    renderTailor();
  }

  function renderTrailsGrid() {
    el.skinsCoins.textContent = formatNumber(coins);
    el.skinsGrid.innerHTML = '';
    var trailNow = tailorPilot === 2 ? selectedTrail2 : selectedTrail;
    TRAILS.forEach(function (trail) {
      var owned = ownedTrails.indexOf(trail.id) !== -1;
      var devFree = !owned && isDeveloper();
      var card = document.createElement('button');
      card.className = 'skin-card' + (trailNow === trail.id ? ' selected' : (owned || devFree ? '' : ' locked'));
      var status;
      if (trailNow === trail.id) status = '<span class="skin-status">IN USE</span>';
      else if (owned) status = '<span class="skin-status">EQUIP</span>';
      else if (devFree) status = '<span class="skin-status price">' + formatNumber(trail.price) + '</span><span class="skin-status">FREE — DEV</span>';
      else status = '<span class="skin-status price">' + formatNumber(trail.price) + '</span>';
      card.innerHTML = trailSvg(trail) +
        '<span class="skin-name">' + trail.name + '</span>' + status;
      card.addEventListener('click', function () { handleTrailClick(trail); });
      el.skinsGrid.appendChild(card);
    });
  }

  function handleTrailClick(trail) {
    setFormError(el.skinsError, '');
    if (ownedTrails.indexOf(trail.id) === -1) {
      // Developers buy for free: the item joins their owned gear at no cost.
      if (!isDeveloper()) {
        if (coins < trail.price) {
          setFormError(el.skinsError,
            'Not enough coins — fly more missions! You need ' + formatNumber(trail.price - coins) + ' more.');
          return;
        }
        coins -= trail.price;
      }
      ownedTrails.push(trail.id);
    }
    if (tailorPilot === 2) selectedTrail2 = trail.id; else selectedTrail = trail.id;
    saveWallet();
    renderTailor();
  }

  function renderFlamesGrid() {
    el.skinsCoins.textContent = formatNumber(coins);
    el.skinsGrid.innerHTML = '';
    var flameNow = tailorPilot === 2 ? selectedFlame2 : selectedFlame;
    FLAMES.forEach(function (flame) {
      var owned = ownedFlames.indexOf(flame.id) !== -1;
      var devFree = !owned && isDeveloper();
      var card = document.createElement('button');
      card.className = 'skin-card' + (flameNow === flame.id ? ' selected' : (owned || devFree ? '' : ' locked'));
      var status;
      if (flameNow === flame.id) status = '<span class="skin-status">IN USE</span>';
      else if (owned) status = '<span class="skin-status">EQUIP</span>';
      else if (devFree) status = '<span class="skin-status price">' + formatNumber(flame.price) + '</span><span class="skin-status">FREE — DEV</span>';
      else status = '<span class="skin-status price">' + formatNumber(flame.price) + '</span>';
      card.innerHTML = flameSvg(flame) +
        '<span class="skin-name">' + flame.name + '</span>' +
        '<span class="skin-power' + (flame.power ? ' has-power' : '') + '">' + flame.powerLabel + '</span>' +
        status;
      card.addEventListener('click', function () { handleFlameClick(flame); });
      el.skinsGrid.appendChild(card);
    });
  }

  function handleFlameClick(flame) {
    setFormError(el.skinsError, '');
    if (ownedFlames.indexOf(flame.id) === -1) {
      // Developers buy for free: the item joins their owned gear at no cost.
      if (!isDeveloper()) {
        if (coins < flame.price) {
          setFormError(el.skinsError,
            'Not enough coins — fly more missions! You need ' + formatNumber(flame.price - coins) + ' more.');
          return;
        }
        coins -= flame.price;
      }
      ownedFlames.push(flame.id);
    }
    if (tailorPilot === 2) selectedFlame2 = flame.id; else selectedFlame = flame.id;
    saveWallet();
    renderTailor();
  }

  function openTailor(tab, pilot) {
    if (tab === 'skins' || tab === 'trails' || tab === 'flames') tailorTab = tab;
    var duo = menuMode === 'two-player';
    tailorPilot = duo && String(pilot) === '2' ? 2 : 1;
    show(el.tailorPilots, duo);
    setFormError(el.skinsError, '');
    renderTailor();
    isSkinsOpen = true;
    render();
  }

  // The Tailor has three racks; render whichever tab is active, for
  // whichever pilot is being dressed.
  function renderTailor() {
    Array.prototype.forEach.call(el.skinsModal.querySelectorAll('.tailor-tab'), function (tab) {
      tab.classList.toggle('active', tab.getAttribute('data-tab') === tailorTab);
    });
    Array.prototype.forEach.call(el.skinsModal.querySelectorAll('.tailor-pilot'), function (tab) {
      tab.classList.toggle('active', tab.getAttribute('data-pilot') === String(tailorPilot));
    });
    el.tailorSubtitle.textContent = tailorPilot === 2
      ? 'Dressing Pilot 2 — gear is shared with Pilot 1'
      : 'Earn coins by flying missions';
    if (tailorTab === 'trails') renderTrailsGrid();
    else if (tailorTab === 'flames') renderFlamesGrid();
    else renderSkinsGrid();
  }

  function renderLeaderboardTab() {
    var tabs = el.leaderboardModal.querySelectorAll('.lb-tabs-solo .lb-tab');
    Array.prototype.forEach.call(tabs, function (tab) {
      tab.classList.toggle('active', tab.getAttribute('data-mode') === leaderboardTab);
    });
    if (leaderboards) buildLeaderboardList(el.leaderboardList, leaderboards[leaderboardTab]);
  }

  // Two-player boards get their own tier tabs, one board per level.
  function render2pSection() {
    var tabs = el.leaderboardModal.querySelectorAll('.lb-tabs-2p .lb-tab');
    Array.prototype.forEach.call(tabs, function (tab) {
      tab.classList.toggle('active', tab.getAttribute('data-mode') === leaderboard2pTab);
    });
    if (leaderboards) {
      buildLeaderboardList(el.leaderboard2pList, leaderboards['2p_' + leaderboard2pTab],
        'No two-player scores on ' + TIER_LABELS[leaderboard2pTab] + ' yet — grab a co-pilot!');
    }
  }

  function openLeaderboard() {
    isLeaderboardOpen = true;
    leaderboardTab = tierOf(currentMode); // both sections open on the tier just played
    leaderboard2pTab = leaderboardTab;
    el.leaderboardList.innerHTML = '<div class="lb-empty">Contacting command&hellip;</div>';
    el.leaderboard2pList.innerHTML = '<div class="lb-empty">Contacting command&hellip;</div>';
    render();
    renderLeaderboardTab();
    render2pSection();
    window.NeonAuth.getLeaderboards().then(function (boards) {
      leaderboards = boards;
      renderLeaderboardTab();
      render2pSection();
    }).catch(function () {
      el.leaderboardList.innerHTML = '<div class="lb-empty">COMMS OFFLINE — leaderboard unavailable.</div>';
      el.leaderboard2pList.innerHTML = '<div class="lb-empty">COMMS OFFLINE.</div>';
    });
  }

  function startGame(diff, localMultiplayer, cpuMultiplayer) {
    setScore(0);
    setHealth(100);
    difficulty = diff;
    currentMode = (localMultiplayer ? '2p_' : '') + modeFromDifficulty(diff);
    refreshHighScoreDisplays();
    buildModeStrip();
    setQuestMusic(false);
    bgMusic.rewind(); // each mission starts the track from the top
    isLocalMultiplayer = !!localMultiplayer;
    isCPUMultiplayer = !!cpuMultiplayer;
    lastMission = { diff: diff, mode: localMultiplayer ? 'local' : (cpuMultiplayer ? 'cpu' : 'single') };
    try {
      localStorage.setItem(LAST_MISSION_KEY, JSON.stringify(lastMission));
    } catch (err) { /* storage unavailable */ }
    gameState = 'PLAYING';
    isPaused = false;
    render();

    game.start({
      initialDifficulty: difficulty,
      isLocalMultiplayer: isLocalMultiplayer,
      isCPUMultiplayer: isCPUMultiplayer,
      controlModePreference: controlModePreference,
      skin: getSkin(selectedSkin),
      trail: getTrail(selectedTrail),
      flame: getFlame(selectedFlame),
      skin2: localMultiplayer ? getSkin(selectedSkin2) : null,
      trail2: localMultiplayer ? getTrail(selectedTrail2) : null,
      flame2: localMultiplayer ? getFlame(selectedFlame2) : null,
      // Lead developers test the cookie quest a lot: the cookie shows up
      // 3 s into every run started on HARD, aimed at the ship (the game's
      // own test hooks; everyone else waits the random 20–60 s). Easy and
      // Medium runs are never shortcut — there the cookie only ever comes
      // once the run has climbed into Hard difficulty, dev or not.
      cookieSpawnFrame: isLeadDeveloper() && difficulty >= 1.0 && difficulty < 5.0 ? 180 : undefined,
      cookieAimAtShip: isLeadDeveloper() && difficulty >= 1.0 && difficulty < 5.0,
      // Holiday level: it lives in MEDIUM mode (the cookie quest has Hard).
      // During Christmas week — and on any day for lead developers, so the
      // level can be worked on all year — a snowflake drifts by 10–30 s
      // into a run started on Medium. Lead developers get it 3 s in, aimed
      // at the ship.
      holiday: isMediumRun(difficulty) ? activeHoliday() : null,
      snowflakeSpawnFrame: isMediumRun(difficulty) && isLeadDeveloper() ? 180 : undefined,
      snowflakeAimAtShip: isMediumRun(difficulty) && isLeadDeveloper()
    });
  }

  function returnToStart() {
    gameState = 'START';
    menuMode = 'main';
    isPaused = false;
    game.stop();
    render();
  }

  function setPaused(value) {
    if (isOnlineGame) return; // the host can't freeze the guest's screen
    isPaused = value;
    game.setPaused(value);
    render();
  }

  // --- Online play: friends, invites, lobbies ------------------------------
  // The server (api/games.php) matches two accounts under a game code; the
  // round itself runs browser-to-browser through net.js. The host's engine
  // simulates and streams snapshots, the guest steers player 2.

  function currentUser() {
    return window.NeonAuth ? window.NeonAuth.state.user : null;
  }

  function netReady() {
    return !!window.NeonNet && window.NeonNet.supported();
  }

  function noop() {}

  function randomCode() {
    var alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var code = '';
    for (var i = 0; i < 5; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
    return code;
  }

  function cleanCode(raw) {
    return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  }

  function setNotice(node, text, ok) {
    node.className = ok ? 'auth-success' : 'auth-error';
    node.textContent = text || '';
    show(node, !!text);
  }

  // -- Friends page --

  function openFriends() {
    if (!currentUser()) { openAuthModal(); return; }
    isFriendsOpen = true;
    setNotice(el.inviteMsg, '');
    setNotice(el.joinMsg, '');
    if (online && online.role === 'host' && online.status === 'open' && !el.inviteCode.value) {
      el.inviteCode.value = online.code;
    }
    refreshInbox();
    startInboxPolling(5000);
    renderInvites();
    render();
  }

  function closeFriends() {
    isFriendsOpen = false;
    startInboxPolling(20000);
    render();
  }

  function startInboxPolling(ms) {
    if (inboxPollTimer) clearInterval(inboxPollTimer);
    inboxPollTimer = null;
    if (!currentUser() || !netReady()) return;
    inboxPollTimer = setInterval(function () {
      if (gameState === 'START') refreshInbox();
    }, ms);
  }

  function refreshInbox() {
    if (!currentUser() || !netReady()) return;
    window.NeonNet.lobby.inbox().then(function (data) {
      pendingInvites = data.invites || [];
      // A lobby this account is already sitting in (say, after a reload)
      if (!online && data.game && data.game.status === 'open' && data.game.you) {
        online = { code: data.game.code, mode: data.game.mode, role: data.game.you, status: 'open', game: data.game };
      }
      renderInvites();
      renderFriendsBadge();
    }).catch(noop);
  }

  function renderFriendsBadge() {
    var n = pendingInvites.length;
    el.friendsBadge.textContent = String(n);
    show(el.friendsBadge, n > 0 && !!currentUser());
  }

  function renderInvites() {
    el.invitesList.innerHTML = '';
    var user = currentUser();
    if (!pendingInvites.length) {
      var empty = document.createElement('div');
      empty.className = 'lb-empty';
      empty.textContent = user
        ? 'No invites right now. Friends invite you by your call sign: ' + user.username
        : 'Log in to see your invites.';
      el.invitesList.appendChild(empty);
      return;
    }
    pendingInvites.forEach(function (inv) {
      var row = document.createElement('div');
      row.className = 'lb-row invite-row';
      var name = document.createElement('span');
      name.className = 'lb-name';
      var from = document.createElement('span');
      from.textContent = inv.from;
      var code = document.createElement('span');
      code.className = 'invite-chip';
      code.textContent = inv.code;
      var mode = document.createElement('span');
      mode.className = 'invite-chip';
      mode.textContent = TIER_LABELS[inv.mode] || inv.mode;
      name.appendChild(from);
      name.appendChild(code);
      name.appendChild(mode);
      var actions = document.createElement('span');
      actions.className = 'invite-actions';
      var join = document.createElement('button');
      join.className = 'btn btn-cyan';
      join.textContent = 'JOIN';
      join.addEventListener('click', function () { joinByCode(inv.code, el.joinMsg); });
      var decline = document.createElement('button');
      decline.className = 'btn btn-muted';
      decline.textContent = 'NO THANKS';
      decline.addEventListener('click', function () {
        window.NeonNet.lobby.decline(inv.id).catch(noop);
        pendingInvites = pendingInvites.filter(function (i) { return i.id !== inv.id; });
        renderInvites();
        renderFriendsBadge();
      });
      actions.appendChild(join);
      actions.appendChild(decline);
      row.appendChild(name);
      row.appendChild(actions);
      el.invitesList.appendChild(row);
    });
  }

  function sendInvite(e) {
    e.preventDefault();
    setNotice(el.inviteMsg, '');
    var username = el.inviteUsername.value.trim();
    var code = cleanCode(el.inviteCode.value);
    el.inviteCode.value = code;
    if (!username) { setNotice(el.inviteMsg, "Type your friend's username."); return; }
    if (code.length < 4) { setNotice(el.inviteMsg, 'Game codes are 4 to 12 letters or numbers.'); return; }
    window.NeonNet.lobby.invite(username, code).then(function (data) {
      setNotice(el.inviteMsg, 'Invite sent to ' + data.to + ' for game ' + data.code + '. They will see it on their Friends page.', true);
    }).catch(function (err) {
      setNotice(el.inviteMsg, err.message);
    });
  }

  function joinByCode(rawCode, msgNode) {
    var code = cleanCode(rawCode);
    if (code.length < 4) { setNotice(msgNode, 'Game codes are 4 to 12 letters or numbers.'); return; }
    if (!netReady()) { setNotice(msgNode, 'This browser cannot play online (no WebRTC).'); return; }
    window.NeonNet.lobby.join(code).then(function (game) {
      online = { code: game.code, mode: game.mode, role: 'guest', status: game.status, game: game };
      isFriendsOpen = false;
      menuMode = 'two-player';
      openLobbyWait();
    }).catch(function (err) {
      // Server messages are shown as-is; that includes platform_mismatch
      // ("Online play pairs app with app and web with web — your friend is
      // on the other version.") when the host opened the lobby in the iOS app.
      setNotice(msgNode, err.message);
    });
  }

  // -- Lobby (host creates, both wait, host starts) --

  function openLobby() {
    if (!currentUser()) { openAuthModal(); return; }
    isLobbyOpen = true;
    setNotice(el.lobbySetupMsg, '');
    setNotice(el.lobbyMsg, '');
    if (online && online.status === 'open') { openLobbyWait(); return; }
    lobbyPhase = 'setup';
    el.lobbyCodeInput.value = randomCode();
    if (!netReady()) setNotice(el.lobbySetupMsg, 'This browser cannot play online (no WebRTC support).');
    renderLobbyModes();
    renderLobby();
    render();
  }

  function renderLobbyModes() {
    Array.prototype.forEach.call(el.lobbyModal.querySelectorAll('.lobby-mode'), function (tab) {
      tab.classList.toggle('active', tab.getAttribute('data-mode') === lobbyModeChoice);
    });
  }

  function createLobby() {
    setNotice(el.lobbySetupMsg, '');
    var code = cleanCode(el.lobbyCodeInput.value);
    el.lobbyCodeInput.value = code;
    if (code.length < 4) { setNotice(el.lobbySetupMsg, 'Game codes are 4 to 12 letters or numbers.'); return; }
    if (!netReady()) { setNotice(el.lobbySetupMsg, 'This browser cannot play online (no WebRTC support).'); return; }
    el.lobbyOpen.disabled = true;
    window.NeonNet.lobby.create(code, lobbyModeChoice).then(function (game) {
      el.lobbyOpen.disabled = false;
      online = { code: game.code, mode: game.mode, role: 'host', status: 'open', game: game };
      openLobbyWait();
    }).catch(function (err) {
      el.lobbyOpen.disabled = false;
      setNotice(el.lobbySetupMsg, err.message);
    });
  }

  function openLobbyWait() {
    isLobbyOpen = true;
    lobbyPhase = 'wait';
    setNotice(el.lobbyMsg, '');
    renderLobby();
    startLobbyPolling();
    render();
  }

  function playerRow(label, name, isYou, isOnline, waiting) {
    var row = document.createElement('div');
    row.className = 'lb-row player-row';
    var rank = document.createElement('span');
    rank.className = 'lb-rank';
    rank.textContent = label;
    var who = document.createElement('span');
    who.className = 'lb-name' + (waiting ? ' waiting' : '');
    who.textContent = waiting ? 'Waiting for a friend to join…' : name + (isYou ? ' (you)' : '');
    var dot = document.createElement('span');
    dot.className = 'online-dot' + (isOnline ? ' on' : '');
    row.appendChild(rank);
    row.appendChild(who);
    row.appendChild(dot);
    return row;
  }

  function renderLobby() {
    show(el.lobbySetup, lobbyPhase === 'setup');
    show(el.lobbyWait, lobbyPhase !== 'setup');
    if (!online) return;
    var g = online.game || {};
    var me = currentUser() ? currentUser().username : '';
    el.lobbyCode.textContent = online.code;
    el.lobbyMode.textContent = (TIER_LABELS[online.mode] || online.mode) + ' MODE';
    el.lobbyPlayers.innerHTML = '';
    el.lobbyPlayers.appendChild(playerRow('PILOT 1', g.host || me, g.host === me, g.hostOnline !== false, false));
    el.lobbyPlayers.appendChild(playerRow('PILOT 2', g.guest || '', g.guest === me, !!g.guestOnline, !g.guest));

    var host = online.role === 'host';
    var ready = !!g.guest && !!g.guestOnline;
    if (lobbyPhase === 'connecting') {
      el.lobbySubtitle.textContent = 'Linking the two screens';
      el.lobbyStatus.textContent = 'Connecting to your friend…';
    } else if (host) {
      el.lobbySubtitle.textContent = 'You are the host';
      el.lobbyStatus.textContent = ready
        ? 'Your friend is in. Press START when you are both ready.'
        : 'Share the code ' + online.code + ' or invite a friend. The game starts when you say so.';
    } else {
      el.lobbySubtitle.textContent = 'You are Pilot 2';
      el.lobbyStatus.textContent = 'Hosted by ' + (g.host || '?') + '. The host starts the game — hang tight.';
    }
    show(el.lobbyStart, host);
    show(el.lobbyInvite, host);
    el.lobbyStart.disabled = !ready || lobbyPhase === 'connecting';
    el.lobbyInvite.disabled = lobbyPhase === 'connecting';
    el.lobbyLeave.disabled = lobbyPhase === 'connecting';
  }

  function startLobbyPolling() {
    stopLobbyPolling();
    lobbyPollTimer = setInterval(pollLobby, 2000);
    pollLobby();
  }

  function stopLobbyPolling() {
    if (lobbyPollTimer) clearInterval(lobbyPollTimer);
    lobbyPollTimer = null;
  }

  function pollLobby() {
    if (!online || lobbyPhase !== 'wait') return;
    window.NeonNet.lobby.status(online.code).then(function (game) {
      if (!online) return;
      online.game = game;
      online.status = game.status;
      if (game.status === 'started' && online.role === 'guest') { beginOnlineGame(); return; }
      if (game.status === 'finished') { leaveLobby(false, 'The host closed the game.'); return; }
      if (online.role === 'guest' && !game.hostOnline) { leaveLobby(false, 'The host left.'); return; }
      renderLobby();
    }).catch(function (err) {
      if (err && (err.code === 'not_found' || err.code === 'forbidden')) leaveLobby(false, 'That game is gone.');
    });
  }

  // Leave the lobby. notifyServer=false when the server already knows.
  function leaveLobby(notifyServer, message) {
    var code = online ? online.code : null;
    stopLobbyPolling();
    if (code && notifyServer) window.NeonNet.lobby.leave(code).catch(noop);
    online = null;
    peerHello = null;
    lobbyPhase = 'setup';
    if (message) {
      isLobbyOpen = true;
      el.lobbyCodeInput.value = randomCode();
      renderLobbyModes();
      renderLobby();
      setNotice(el.lobbySetupMsg, message);
    } else {
      isLobbyOpen = false;
    }
    render();
  }

  function hostStart() {
    if (!online || online.role !== 'host') return;
    el.lobbyStart.disabled = true;
    window.NeonNet.lobby.start(online.code).then(function (game) {
      online.game = game;
      online.status = 'started';
      beginOnlineGame();
    }).catch(function (err) {
      el.lobbyStart.disabled = false;
      setNotice(el.lobbyMsg, err.message);
    });
  }

  // -- The round: link the browsers, swap loadouts, launch --

  function myGear() {
    return { skin: selectedSkin, trail: selectedTrail, flame: selectedFlame };
  }

  function beginOnlineGame() {
    if (!online) return;
    stopLobbyPolling();
    lobbyPhase = 'connecting';
    renderLobby();
    render();
    var code = online.code;
    var role = online.role;
    window.NeonNet.connect(code, role).then(function (session) {
      if (!online || online.code !== code) { session.close(); return; }
      onlineSession = session;
      peerHello = null;
      session.onMessage = handleNetMessage;
      session.onClose = handleNetClosed;
      var gear = myGear();
      session.send({ t: 'hello', name: currentUser().username, skin: gear.skin, trail: gear.trail, flame: gear.flame });
    }).catch(function (err) {
      window.NeonNet.lobby.leave(code).catch(noop);
      leaveLobby(false, err.message || 'Could not connect.');
    });
  }

  // Handshake over the data channel (ordered, so hello always precedes go):
  //   guest -> hello          host -> hello, go       guest launches -> ready
  //   host launches on ready, so its first snapshot lands on a live guest.
  function handleNetMessage(msg) {
    if (!msg || !online) return;
    if (msg.t === 'hello') {
      peerHello = msg;
      if (online.role === 'host' && onlineSession) onlineSession.send({ t: 'go' });
      return;
    }
    if (msg.t === 'go') {
      if (online.role === 'guest' && peerHello && !isOnlineGame) launchOnlineGame();
      return;
    }
    if (msg.t === 'ready') {
      if (online.role === 'host' && peerHello && !isOnlineGame) launchOnlineGame();
      return;
    }
    if (isOnlineGame) game.receive(msg);
  }

  function launchOnlineGame() {
    var role = online.role;
    var hello = peerHello || {};
    var mine = myGear();
    isLobbyOpen = false;
    isFriendsOpen = false;
    lobbyPhase = 'setup';
    isOnlineGame = true;

    var diff = LOBBY_TIER_DIFF[online.mode] || 0.62;
    setScore(0);
    setHealth(100);
    difficulty = diff;
    currentMode = '2p_' + online.mode;
    refreshHighScoreDisplays();
    buildModeStrip();
    bgMusic.rewind();
    isLocalMultiplayer = false;
    isCPUMultiplayer = false;
    gameState = 'PLAYING';
    isPaused = false;
    render();

    // Host flies as pilot 1 in its own gear; the guest is pilot 2 in theirs.
    var p1 = role === 'host' ? mine : hello;
    var p2 = role === 'host' ? hello : mine;
    game.start({
      initialDifficulty: diff,
      isLocalMultiplayer: false,
      isCPUMultiplayer: false,
      controlModePreference: controlModePreference,
      skin: getSkin(p1.skin), trail: getTrail(p1.trail), flame: getFlame(p1.flame),
      skin2: getSkin(p2.skin), trail2: getTrail(p2.trail), flame2: getFlame(p2.flame),
      online: {
        role: role,
        send: function (m) { return !!onlineSession && onlineSession.send(m); }
      }
    });
    if (role === 'guest' && onlineSession) onlineSession.send({ t: 'ready' });
  }

  function handleNetClosed(reason) {
    var session = onlineSession;
    onlineSession = null;
    if (isOnlineGame && gameState === 'PLAYING') {
      connectionLost = true;
      handleGameOver(game.getScore());
    } else if (lobbyPhase === 'connecting' || (online && online.status === 'started' && !isOnlineGame)) {
      if (online) window.NeonNet.lobby.leave(online.code).catch(noop);
      leaveLobby(false, 'The connection dropped (' + reason + ').');
    }
    if (session) session.close();
  }

  // Tidy up after an online round (called from handleGameOver).
  function endOnlineGame() {
    if (online) window.NeonNet.lobby.finish(online.code).catch(noop);
    if (onlineSession) { onlineSession.close(); onlineSession = null; }
    online = null;
    peerHello = null;
    isOnlineGame = false;
  }

  // --- Wiring ------------------------------------------------------------

  function init() {
    var savedControl = null;
    try {
      MODES.forEach(function (mode) {
        var saved = localStorage.getItem(HIGHSCORE_PREFIX + mode);
        if (saved) highScores[mode] = parseInt(saved, 10) || 0;
      });
      savedControl = localStorage.getItem(CONTROL_KEY);

      coins = parseInt(localStorage.getItem(COINS_KEY), 10) || 0;
      var savedOwned = JSON.parse(localStorage.getItem(SKINS_OWNED_KEY) || '[]');
      if (savedOwned instanceof Array && savedOwned.length) {
        if (savedOwned.indexOf('cyan') === -1) savedOwned.push('cyan');
        ownedSkins = savedOwned;
      }
      var savedSkin = localStorage.getItem(SKIN_KEY);
      if (savedSkin && skinExists(savedSkin)) selectedSkin = savedSkin;

      var savedOwnedTrails = JSON.parse(localStorage.getItem(TRAILS_OWNED_KEY) || '[]');
      if (savedOwnedTrails instanceof Array && savedOwnedTrails.length) {
        if (savedOwnedTrails.indexOf('classic') === -1) savedOwnedTrails.push('classic');
        ownedTrails = savedOwnedTrails;
      }
      var savedTrail = localStorage.getItem(TRAIL_KEY);
      if (savedTrail && trailExists(savedTrail)) selectedTrail = savedTrail;

      var savedOwnedFlames = JSON.parse(localStorage.getItem(FLAMES_OWNED_KEY) || '[]');
      if (savedOwnedFlames instanceof Array && savedOwnedFlames.length) {
        if (savedOwnedFlames.indexOf('classic') === -1) savedOwnedFlames.push('classic');
        ownedFlames = savedOwnedFlames;
      }
      var savedFlame = localStorage.getItem(FLAME_KEY);
      if (savedFlame && flameExists(savedFlame)) selectedFlame = savedFlame;

      var savedSkin2 = localStorage.getItem(SKIN2_KEY);
      if (savedSkin2 && skinExists(savedSkin2)) selectedSkin2 = savedSkin2;
      var savedTrail2 = localStorage.getItem(TRAIL2_KEY);
      if (savedTrail2 && trailExists(savedTrail2)) selectedTrail2 = savedTrail2;
      var savedFlame2 = localStorage.getItem(FLAME2_KEY);
      if (savedFlame2 && flameExists(savedFlame2)) selectedFlame2 = savedFlame2;

      var savedMission = JSON.parse(localStorage.getItem(LAST_MISSION_KEY) || 'null');
      if (savedMission && typeof savedMission.diff === 'number' &&
          ['single', 'local', 'cpu'].indexOf(savedMission.mode) !== -1) {
        lastMission = savedMission;
      }
    } catch (err) { /* storage unavailable — start with defaults */ }
    refreshHighScoreDisplays();
    if (savedControl === 'mouse' || savedControl === 'keyboard' || savedControl === 'both') {
      controlModePreference = savedControl;
      game.setControlModePreference(savedControl);
    }

    var savedSpeed = null;
    try {
      savedSpeed = parseInt(localStorage.getItem(SPEED_KEY), 10);
    } catch (err) { /* storage unavailable */ }
    if (savedSpeed >= 1 && savedSpeed <= 300) {
      el.speedSlider.value = savedSpeed;
    }
    applySpeedSetting();
    el.speedSlider.addEventListener('input', function () {
      applySpeedSetting();
      try {
        localStorage.setItem(SPEED_KEY, el.speedSlider.value);
      } catch (err) { /* storage unavailable — keep for this session */ }
    });

    [[el.musicSlider, MUSIC_KEY], [el.sfxSlider, SFX_KEY]].forEach(function (pair) {
      var slider = pair[0];
      var key = pair[1];
      var saved = null;
      try {
        saved = parseInt(localStorage.getItem(key), 10);
      } catch (err) { /* storage unavailable */ }
      if (saved >= 0 && saved <= 100) slider.value = saved;
      slider.addEventListener('input', function () {
        applyAudioSettings();
        try {
          localStorage.setItem(key, slider.value);
        } catch (err) { /* storage unavailable — keep for this session */ }
      });
    });
    applyAudioSettings();

    buildDifficultyButtons();
    buildControlOptions();
    renderControlOptions();
    buildStartStars();
    wireStartParallax();

    // Chest countdown ticks once a minute while the menu is up
    setInterval(function () {
      if (gameState === 'START') refreshDailyChest();
    }, 60000);

    Array.prototype.forEach.call(document.querySelectorAll('.loadout-chip'), function (chip) {
      chip.addEventListener('click', function () {
        var row = chip.parentNode;
        openTailor(chip.getAttribute('data-tailor'), row.getAttribute('data-pilot'));
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.tailor-open'), function (button) {
      button.addEventListener('click', function () {
        openTailor(tailorTab, button.getAttribute('data-pilot'));
      });
    });
    Array.prototype.forEach.call(el.skinsModal.querySelectorAll('.tailor-pilot'), function (tab) {
      tab.addEventListener('click', function () {
        tailorPilot = tab.getAttribute('data-pilot') === '2' ? 2 : 1;
        setFormError(el.skinsError, '');
        renderTailor();
      });
    });

    Array.prototype.forEach.call(document.querySelectorAll('[data-menu]'), function (button) {
      button.addEventListener('click', function () {
        menuMode = button.getAttribute('data-menu');
        render();
      });
    });

    el.pauseBtn.addEventListener('click', function () { setPaused(!isPaused); });
    el.pauseResume.addEventListener('click', function () { setPaused(false); });
    el.pauseHome.addEventListener('click', returnToStart);
    el.gameoverHome.addEventListener('click', returnToStart);
    el.gameoverRestart.addEventListener('click', function () {
      if (lastGameWasOnline) {
        returnToStart();
        menuMode = 'two-player';
        render();
        return;
      }
      startGame(difficulty, isLocalMultiplayer, isCPUMultiplayer);
    });
    el.newhighHome.addEventListener('click', returnToStart);
    el.newhighRestart.addEventListener('click', function () {
      startGame(difficulty, isLocalMultiplayer, isCPUMultiplayer);
    });
    el.newhighRetry.addEventListener('click', function () {
      submitPendingScore();
    });

    // --- Auth wiring -----------------------------------------------------

    var auth = window.NeonAuth;

    auth.init(function (authState) {
      applyDataReset(authState.user); // a wiped account starts over here too
      enforceOwnedGear();
      if (authState.user) {
        refreshInbox();
        startInboxPolling(20000);
      }
      // New-device sync: the server bests may beat this browser's localStorage.
      syncServerBests(authState.user);
      render();
    });

    auth.onAuthChange(function (user) {
      if (user) {
        try {
          localStorage.setItem(HAS_ACCOUNT_KEY, '1');
        } catch (err) { /* storage unavailable */ }
        if (isAuthOpen) isAuthOpen = false; // logged in — the modal's job is done
        applyDataReset(user); // a wiped account starts over here too
        syncServerBests(user);
        if (gameState === 'NEWHIGH' && pendingScore != null) {
          submitPendingScore();
        }
        refreshInbox();
        startInboxPolling(20000);
      } else {
        startInboxPolling(0);
        pendingInvites = [];
        renderFriendsBadge();
        if (online && !isOnlineGame) leaveLobby(false);
        isFriendsOpen = false;
      }
      enforceOwnedGear(); // logged out, or in as a non-developer, while wearing dev-only gear
      if (isSkinsOpen) renderTailor();
      render();
    });

    function devConsoleSet(role) {
      var name = el.devUsername.value.trim();
      el.devConsoleMsg.className = 'auth-error';
      setFormError(el.devConsoleMsg, '');
      if (!name) {
        setFormError(el.devConsoleMsg, 'Enter a pilot username first.');
        return;
      }
      auth.setRole(name, role).then(function (data) {
        el.devConsoleMsg.className = 'auth-success';
        el.devConsoleMsg.textContent = data.username + ' is now a ' +
          (data.role === 'developer' ? 'developer' : 'normal account') + '.';
        show(el.devConsoleMsg, true);
      }).catch(function (err) {
        el.devConsoleMsg.className = 'auth-error';
        setFormError(el.devConsoleMsg, err.message);
      });
    }
    el.devMake.addEventListener('click', function () { devConsoleSet('developer'); });
    el.devRemove.addEventListener('click', function () { devConsoleSet('normal'); });

    el.devMigrate.addEventListener('click', function () {
      el.devConsoleMsg.className = 'auth-success';
      el.devConsoleMsg.textContent = 'Running migrations…';
      show(el.devConsoleMsg, true);
      auth.runMigrations().then(function (data) {
        var parts = [];
        Object.keys(data.results).forEach(function (name) {
          parts.push(name + ': ' + data.results[name]);
        });
        el.devConsoleMsg.className = 'auth-success';
        el.devConsoleMsg.textContent = 'Database is up to date — ' + parts.join(' · ');
      }).catch(function (err) {
        el.devConsoleMsg.className = 'auth-error';
        el.devConsoleMsg.textContent = err.message;
      });
    });

    auth.onGoogleReady = function () {
      if (gameState === 'NEWHIGH' && newhighPhase === 'offer') {
        auth.renderGoogleButton(el.googleBtnSlot);
      }
      if (isAuthOpen) {
        auth.renderGoogleButton(el.amGoogleSlot);
      }
    };
    auth.onGoogleError = function (err) {
      // Surface the failure wherever the user actually is: the auth modal's
      // error slot, or the game-over login form. Previously modal-initiated
      // Google failures were written only to the (hidden) game-over slot.
      if (window.console && console.error) console.error('Google sign-in failed:', err);
      if (isAuthOpen) {
        setFormError(el.amLoginError, err.message);
      } else {
        setNewhighPhase('offer');
        setFormError(el.loginError, err.message);
      }
    };

    el.logoutLink.addEventListener('click', function () {
      auth.logout().catch(function () { /* stale session — chip clears on next load */ });
    });

    el.loginBtn.addEventListener('click', openAuthModal);
    el.authClose.addEventListener('click', closeAuthModal);
    el.amShowRegister.addEventListener('click', function () { setAuthModalPhase('register'); });
    el.amShowForgot.addEventListener('click', function () { setAuthModalPhase('forgot'); });
    el.amShowLogin.addEventListener('click', function () { setAuthModalPhase('login'); });

    el.amLoginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      setFormError(el.amLoginError, '');
      auth.login(el.amUser.value.trim(), el.amPass.value).catch(function (err) {
        setFormError(el.amLoginError, loginErrorText(err));
      });
    });

    el.amRegisterForm.addEventListener('submit', function (e) {
      e.preventDefault();
      setFormError(el.amRegisterError, '');
      auth.register(el.amRegUsername.value.trim(), el.amRegEmail.value.trim(), el.amRegPassword.value)
        .catch(function (err) {
          setFormError(el.amRegisterError, err.message);
        });
    });

    el.amForgotForm.addEventListener('submit', function (e) {
      e.preventDefault();
      setFormError(el.amForgotError, '');
      show(el.amForgotSent, false);
      auth.requestReset(el.amForgotEmail.value.trim()).then(function (data) {
        el.amForgotSent.textContent = data.message;
        show(el.amForgotSent, true);
      }).catch(function (err) {
        setFormError(el.amForgotError, err.message);
      });
    });

    el.showRegister.addEventListener('click', function () { setNewhighPhase('register'); });
    el.showForgot.addEventListener('click', function () { setNewhighPhase('forgot'); });
    el.showLogin.addEventListener('click', function () { setNewhighPhase('offer'); });
    el.showLogin2.addEventListener('click', function () { setNewhighPhase('offer'); });

    el.loginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      setFormError(el.loginError, '');
      auth.login(el.authUser.value.trim(), el.authPass.value).catch(function (err) {
        setFormError(el.loginError, loginErrorText(err));
      });
    });

    el.registerForm.addEventListener('submit', function (e) {
      e.preventDefault();
      setFormError(el.registerError, '');
      auth.register(el.regUsername.value.trim(), el.regEmail.value.trim(), el.regPassword.value)
        .catch(function (err) {
          setFormError(el.registerError, err.message);
        });
    });

    el.forgotForm.addEventListener('submit', function (e) {
      e.preventDefault();
      setFormError(el.forgotError, '');
      show(el.forgotSent, false);
      auth.requestReset(el.forgotEmail.value.trim()).then(function (data) {
        el.forgotSent.textContent = data.message;
        show(el.forgotSent, true);
      }).catch(function (err) {
        setFormError(el.forgotError, err.message);
      });
    });

    el.resetForm.addEventListener('submit', function (e) {
      e.preventDefault();
      setFormError(el.resetError, '');
      auth.resetPassword(resetToken, el.resetPasswordInput.value).then(function () {
        isResetOpen = false;
        resetToken = null;
        render();
      }).catch(function (err) {
        setFormError(el.resetError, err.message);
      });
    });
    el.resetClose.addEventListener('click', function () {
      isResetOpen = false;
      render();
    });

    // Arriving via an emailed password-reset link (?reset=TOKEN).
    var resetMatch = /[?&]reset=([a-f0-9]{64})/.exec(window.location.search);
    if (resetMatch) {
      resetToken = resetMatch[1];
      isResetOpen = true;
      try {
        window.history.replaceState(null, '', window.location.pathname);
      } catch (err) { /* history API unavailable — the token stays in the URL */ }
    }

    el.seeHighscores.addEventListener('click', openLeaderboard);
    Array.prototype.forEach.call(el.leaderboardModal.querySelectorAll('.lb-tabs-2p .lb-tab'), function (tab) {
      tab.addEventListener('click', function () {
        leaderboard2pTab = tab.getAttribute('data-mode');
        render2pSection();
      });
    });
    el.leaderboardClose.addEventListener('click', function () {
      isLeaderboardOpen = false;
      render();
    });
    Array.prototype.forEach.call(el.leaderboardModal.querySelectorAll('.lb-tabs-solo .lb-tab'), function (tab) {
      tab.addEventListener('click', function () {
        leaderboardTab = tab.getAttribute('data-mode');
        renderLeaderboardTab();
      });
    });

    el.dailyChest.addEventListener('click', claimDailyBonus);

    el.skinsBtn.addEventListener('click', function () { openTailor(tailorTab, 1); });

    // Friends page + online lobby
    el.friendsBtn.addEventListener('click', openFriends);
    el.friendsClose.addEventListener('click', closeFriends);
    el.inviteForm.addEventListener('submit', sendInvite);
    el.joinForm.addEventListener('submit', function (e) {
      e.preventDefault();
      setNotice(el.joinMsg, '');
      joinByCode(el.joinCode.value, el.joinMsg);
    });
    [el.inviteCode, el.joinCode, el.lobbyCodeInput].forEach(function (input) {
      input.addEventListener('input', function () {
        var pos = input.selectionStart;
        input.value = cleanCode(input.value);
        try { input.setSelectionRange(pos, pos); } catch (err) { /* not focused */ }
      });
    });
    el.createGameBtn.addEventListener('click', openLobby);
    el.lobbyClose.addEventListener('click', function () {
      if (lobbyPhase === 'connecting') return;
      leaveLobby(true);
    });
    el.lobbyLeave.addEventListener('click', function () { leaveLobby(true); });
    el.lobbyShuffle.addEventListener('click', function () { el.lobbyCodeInput.value = randomCode(); });
    el.lobbyOpen.addEventListener('click', createLobby);
    el.lobbyStart.addEventListener('click', hostStart);
    el.lobbyInvite.addEventListener('click', function () {
      isLobbyOpen = false;
      stopLobbyPolling();
      el.inviteCode.value = online ? online.code : '';
      openFriends();
    });
    Array.prototype.forEach.call(el.lobbyModal.querySelectorAll('.lobby-mode'), function (tab) {
      tab.addEventListener('click', function () {
        lobbyModeChoice = tab.getAttribute('data-mode');
        renderLobbyModes();
      });
    });
    window.addEventListener('beforeunload', function () {
      if (online && !isOnlineGame && window.NeonNet) window.NeonNet.lobby.leave(online.code).catch(noop);
    });
    el.skinsClose.addEventListener('click', function () {
      isSkinsOpen = false;
      render();
    });
    Array.prototype.forEach.call(el.skinsModal.querySelectorAll('.tailor-tab'), function (tab) {
      tab.addEventListener('click', function () {
        tailorTab = tab.getAttribute('data-tab');
        setFormError(el.skinsError, '');
        renderTailor();
      });
    });

    el.settingsBtn.addEventListener('click', function () {
      isSettingsOpen = true;
      // Never let the pilot die while fiddling with settings mid-flight.
      if (gameState === 'PLAYING' && !isPaused) {
        settingsAutoPaused = true;
        setPaused(true);
      }
      render();
    });
    function closeSettings() {
      isSettingsOpen = false;
      // Resume only if it was our auto-pause; a manual pause stays paused.
      if (settingsAutoPaused) {
        settingsAutoPaused = false;
        if (gameState === 'PLAYING') setPaused(false);
      }
      render();
    }
    el.settingsClose.addEventListener('click', closeSettings);
    el.settingsDone.addEventListener('click', closeSettings);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        var tag = (e.target && e.target.tagName || '').toLowerCase();
        var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button';
        var modalOpen = isSettingsOpen || isAuthOpen || isLeaderboardOpen || isSkinsOpen || isResetOpen ||
          isFriendsOpen || isLobbyOpen;
        if (gameState === 'START' && lastMission && !typing && !modalOpen) {
          e.preventDefault();
          startGame(lastMission.diff, lastMission.mode === 'local', lastMission.mode === 'cpu');
        }
        return;
      }
      if (e.key !== 'Escape') return;
      if (isSettingsOpen) closeSettings();
      else if (isAuthOpen) closeAuthModal();
      else if (isLeaderboardOpen) { isLeaderboardOpen = false; render(); }
      else if (isSkinsOpen) { isSkinsOpen = false; render(); }
      else if (isFriendsOpen) closeFriends();
      else if (isLobbyOpen) { if (lobbyPhase === 'connecting') return; leaveLobby(true); }
      else if (isResetOpen) { isResetOpen = false; render(); }
      else if (gameState === 'PLAYING') setPaused(!isPaused);
    });

    setScore(0);
    setHealth(100);
    render();
  }

  init();
})();
