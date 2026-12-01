// Headless test for the Christmas level (holiday 'xmas') in www/game.js.
//
// Run from the repo root with Apple's JavaScriptCore shell:
//   /System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc www/tests/xmas-level.jsc.js
//
// Same setup as cookie-quest.jsc.js: seeded Math.random, synthetic arrow
// keys, telemetry from getDebugPositions(). Any failure throws, which makes
// jsc exit non-zero.

load('www/tests/quest-helpers.jsc.js');

var ONLINE = { role: 'host', send: function () {} };

// The level's numbers (game.js XMAS_LEVELS, FREEZE_STAGES, ICE_SHARD_COUNT,
// SHATTER_FRAMES).
var LEVEL_FRAMES = 2400, LEVEL_GOAL = 30;
var FREEZE_STAGES = 5, ICE_SHARDS = 18, SHATTER_FRAMES = 150;
// Seeds the scripted pilots get through the blizzard on (most seeds freeze
// them solid: it is a hard level).
var FAIL_SEED = 8, WIN_SEED = 2, SHATTER_SEED = 8;

function randomsInStart(options) {
  __rng.seed(7);
  var game = newGame();
  var before = randomCalls;
  game.start(options);
  var used = randomCalls - before;
  var d = game.getDebugPositions();
  game.stop();
  return { used: used, spawn: d.snowflakeSpawnFrame };
}

// Steer toward the drifting snowflake once it shows, dodging until then.
function preLevelTarget(d, p) {
  if (d.snowflake) return safeSpot(d, p, d.snowflake.x, d.snowflake.y, false);
  return safeSpot(d, p, 400, 300, false);
}

// ---------------------------------------------------------------------------
section('random-call contract of start()');

[0.3, 1.3, 6.0].forEach(function (diff) {
  var plain = randomsInStart({ initialDifficulty: diff });
  var xmas = randomsInStart({ initialDifficulty: diff, holiday: 'xmas' });
  var hooked = randomsInStart({ initialDifficulty: diff, holiday: 'xmas', snowflakeSpawnFrame: 300 });
  var hookOnly = randomsInStart({ initialDifficulty: diff, snowflakeSpawnFrame: 300 });
  check(plain.spawn === -1, 'no holiday: the snowflake is never scheduled at difficulty ' + diff + ' (' + plain.spawn + ')');
  check(xmas.used === plain.used + 1, 'holiday start draws exactly one extra random at difficulty ' + diff + ' (' + xmas.used + ' vs ' + plain.used + ')');
  check(xmas.spawn >= 600 && xmas.spawn <= 1800, 'the snowflake is due 10–30 s in at difficulty ' + diff + ' (frame ' + xmas.spawn + ')');
  check(hooked.used === plain.used && hooked.spawn === 300, 'snowflakeSpawnFrame hook draws no random at difficulty ' + diff + ' (' + hooked.used + ' vs ' + plain.used + ', frame ' + hooked.spawn + ')');
  check(hookOnly.used === plain.used && hookOnly.spawn === -1, 'the hook does nothing without the holiday at difficulty ' + diff);
});
(function () {
  var plain = randomsInStart({ initialDifficulty: 0.3, online: ONLINE });
  var xmas = randomsInStart({ initialDifficulty: 0.3, online: ONLINE, holiday: 'xmas' });
  check(xmas.used === plain.used && xmas.spawn === -1, 'online runs never get the snowflake (' + xmas.used + ' vs ' + plain.used + ', frame ' + xmas.spawn + ')');
})();

// ---------------------------------------------------------------------------
section('fail path: catch the snowflake on Easy, dodge the presents, let the clock run out');

(function () {
  __rng.seed(FAIL_SEED);
  var events = [];
  var game = newGame({
    onQuestEvent: function (kind, level, quest) { events.push(kind + ':' + level + ':' + quest); },
    onQuestComplete: function (quest) { events.push('complete:' + quest); }
  });
  // (flown in the Santa Sleigh: the reindeer a snowflake cost it runs back when the ship thaws)
  game.start({ initialDifficulty: 0.3, holiday: 'xmas', snowflakeSpawnFrame: 120, snowflakeAimAtShip: true,
    skin: { id: 'santa', name: 'Santa Sleigh', price: 0, secret: true, quest: 'xmas', shape: 'sleigh', accent: '#ef4444' } });
  releaseKeys();

  var ranBack = 0, ate = 0, startedBelow = false, backKinds = {}, fellInLevel = {};
  var sawFlake = false, flakeStartX = null, flakeEndX = null;
  var startFrame = -1, playFrame = -1, failedFrame = -1, clearedFrame = -1;
  var snowSeen = 0, otherSeen = 0, maxCollected = 0, sawCookie = false;
  var lastDifficultyFrame = -1, lastDifficulty = __events.difficulty;
  var lastScore = __events.score, badDeltas = [];
  var maxFrozen = 0, frozenAtFail = -1, snowAtFail = -1, frozenMismatch = 0;
  for (var f = 0; f < 120 + 400 + 120 + LEVEL_FRAMES + 120 + 600; f++) {
    var d = game.getDebugPositions();
    d.fallers.forEach(function (fl) { fellInLevel[fl.kind] = true; });
    d.returners.forEach(function (r) {
      backKinds[r.kind] = true;
      if (r.eating < 0) { ranBack++; if (r.y > canvas.height) startedBelow = true; } else ate++;
    });
    var p = d.p1;
    var target = d.quest ? safeSpot(d, p, p.x, 330, true) : preLevelTarget(d, p);
    steer(target.x - p.x, target.y - p.y);
    __step(f);
    var inPlay = d.quest && d.quest.phase === 'play';
    var delta = __events.score - lastScore;
    lastScore = __events.score;
    d = game.getDebugPositions();
    if (__events.difficulty !== lastDifficulty) { lastDifficulty = __events.difficulty; lastDifficultyFrame = f; }
    if (d.cookie) sawCookie = true;
    if (d.snowflake) {
      if (!sawFlake) { sawFlake = true; flakeStartX = d.snowflake.x; check(d.frame === 120, 'snowflake appears on its spawn frame (frame ' + d.frame + ')'); }
      flakeEndX = d.snowflake.x;
    }
    if (d.quest) {
      if (startFrame < 0) {
        startFrame = f;
        check(d.quest.kind === 'xmas', 'the quest is the Christmas level (' + d.quest.kind + ')');
        check(d.quest.phase === 'intro' && d.quest.level === 1, 'the level opens on its intro');
        check(d.asteroids.length === 0, 'field is cleared when the snowflake is caught');
        check(d.snowflake === null, 'the snowflake is gone once caught');
      }
      if (d.quest.phase === 'play') {
        if (playFrame < 0) playFrame = f;
        maxCollected = Math.max(maxCollected, d.quest.collected);
        d.asteroids.forEach(function (a) { if (a.style === 'snow') snowSeen++; else otherSeen++; });
        maxFrozen = Math.max(maxFrozen, d.p1.frozen);
        if (d.p1.frozen !== __events.freezes.length) frozenMismatch++;
        // Presents pay +50 and a snowflake shot with the level's W orb +20:
        // a +10 (or +30) would be a snowflake wrongly paid for leaving the
        // screen.
        if (inPlay && (delta === 10 || delta === 30)) badDeltas.push(f + ':' + delta);
      }
      if (d.quest.phase === 'failed' && failedFrame < 0) {
        failedFrame = f;
        frozenAtFail = d.p1.frozen;
        snowAtFail = d.asteroids.filter(function (a) { return a.style === 'snow'; }).length;
      }
    } else if (failedFrame >= 0 && clearedFrame < 0) {
      clearedFrame = f;
    }
    if (clearedFrame >= 0 && f > clearedFrame + 60) break;
    if (__events.gameOver !== null) break;
  }
  check(sawFlake, 'the drifting snowflake appeared');
  check(flakeEndX !== flakeStartX, 'the snowflake drifted');
  check(!sawCookie, 'no cookie on an Easy run');
  check(startFrame > 0, 'the ship caught the snowflake aimed at it');
  check(playFrame === startFrame + 120, 'intro banner lasts 120 frames (' + startFrame + ' -> ' + playFrame + ')');
  check(__events.gameOver === null, 'ship survived the level (died at score ' + __events.gameOver + ', collected ' + maxCollected + ')');
  check(failedFrame === playFrame + LEVEL_FRAMES, 'the level times out after ' + LEVEL_FRAMES + ' play frames (' + playFrame + ' -> ' + failedFrame + ', collected ' + maxCollected + '/' + LEVEL_GOAL + ')');
  check(clearedFrame === failedFrame + 120, 'failed banner lasts 120 frames then the level ends');
  check(snowSeen > 0, 'snowflake asteroids fell during the level');
  check(otherSeen === 0, 'no ordinary asteroids during the level (' + otherSeen + ')');
  check(badDeltas.length === 0, 'snowflake asteroids never pay the off-screen +10 (deltas ' + badDeltas.join(' ') + ')');
  check(lastDifficultyFrame < startFrame || lastDifficultyFrame > clearedFrame, 'difficulty is frozen during the level');
  check(events.join(',') === 'start:1:xmas,failed:1:xmas', 'events: ' + events.join(','));
  // Snowflake hits freeze the ship a part at a time; they never dent the hull.
  check(maxFrozen >= 1 && maxFrozen < FREEZE_STAGES, 'a snowflake froze part of the ship (' + maxFrozen + '/' + FREEZE_STAGES + ')');
  check(frozenMismatch === 0, 'every frozen part was announced by onFreeze (' + frozenMismatch + ' frames out of step)');
  check(__events.freezes.join(',') === [1, 2, 3, 4].slice(0, maxFrozen).join(','), 'onFreeze reports the stage (' + __events.freezes.join(',') + ')');
  check(__events.health === 100 && __events.hits === 0, 'freezing costs no hull (health ' + __events.health + ', hits ' + __events.hits + ')');
  check(__events.shatters === 0 && __events.deaths === 0, 'the ship did not freeze solid');
  check(frozenAtFail === 0, 'the ice melts when the level ends (' + frozenAtFail + ')');
  check(snowAtFail === 0, 'the snowflake asteroids melt away when the level ends (' + snowAtFail + ' left)');
  var end = game.getDebugPositions();
  check(end.quest === null && end.snowflake === null, 'back in the normal run, and the snowflake does not return');
  check(end.p1.frozen === 0 && end.shattered === false && end.shards.length === 0, 'no ice after the level');
  check(maxFrozen > 0 && Object.keys(fellInLevel).join(',') === Object.keys(backKinds).join(',') && ranBack > 5 && startedBelow &&
      ate === Object.keys(backKinds).length * 54 && end.returners.length === 0,
    'every reindeer the ice cost runs back from under the screen when the ship thaws, eats its treats and rejoins (' +
    Object.keys(backKinds).join(',') + ': ' + ranBack + ' frames running, ' + ate + ' eating)');
  print('fail path: collected ' + maxCollected + '/' + LEVEL_GOAL + ', frozen ' + maxFrozen + '/' + FREEZE_STAGES + ', health ' + __events.health + ', hits ' + __events.hits);
  game.stop();
})();

// ---------------------------------------------------------------------------
section('win path: magnet flame, catch ' + LEVEL_GOAL + ' presents');

(function () {
  __rng.seed(WIN_SEED);
  var events = [];
  var completes = 0;
  var game = newGame({
    onQuestEvent: function (kind, level, quest) { events.push(kind + ':' + level + ':' + quest); },
    onQuestComplete: function (quest) { completes++; events.push('complete:' + quest); }
  });
  game.start({ initialDifficulty: 0.62, holiday: 'xmas', snowflakeSpawnFrame: 120, snowflakeAimAtShip: true, flame: MAGNET_FLAME });
  releaseKeys();

  var completeFrame = -1, endFrame = -1, wonAt = -1, scoreAtPlay = null, scoreAtWin = null;
  for (var f = 0; f < 6000; f++) {
    var d = game.getDebugPositions();
    var p = d.p1;
    var q = d.quest;
    var dx = 0, dy = 0;
    if (q && q.phase === 'play') {
      if (scoreAtPlay === null) scoreAtPlay = __events.score;
      // Head for the nearest present above us (the magnet drags them in)
      // along the safest lane past the snowflakes.
      var wantX = 400, ty = 330, best = Infinity;
      d.questCookies.forEach(function (c) {
        var dist = Math.abs(c.x - p.x) + Math.abs(c.y - p.y);
        if (c.y < p.y + 40 && dist < best) { best = dist; wantX = c.x; ty = Math.max(c.y + 60, 200); }
      });
      var lv = safeSpot(d, p, wantX, ty, false);
      dx = lv.x - p.x; dy = lv.y - p.y;
    } else if (!q) {
      var pre = preLevelTarget(d, p);
      dx = pre.x - p.x; dy = pre.y - p.y;
    }
    steer(dx, dy);
    __step(f);
    var after = game.getDebugPositions();
    if (after.quest && after.quest.phase === 'won' && wonAt < 0) {
      wonAt = f;
      scoreAtWin = __events.score;
      check(after.quest.collected === LEVEL_GOAL, 'the level is won on present ' + LEVEL_GOAL + ' (' + after.quest.collected + ')');
      check(after.p1.frozen === 0, 'the ice melts when the level is won (' + after.p1.frozen + ')');
      check(after.asteroids.length === 0, 'the snowflake asteroids melt away when the level is won (' + after.asteroids.length + ' left)');
    }
    if (completes === 1 && completeFrame < 0) completeFrame = f;
    if (completeFrame >= 0 && !after.quest && endFrame < 0) { endFrame = f; break; }
    if (__events.gameOver !== null) break;
  }
  check(__events.gameOver === null, 'ship survived the level (died at score ' + __events.gameOver + ', events ' + events.join(',') + ')');
  check(completes === 1, 'onQuestComplete fired exactly once (' + completes + ')');
  check(events.join(',') === 'start:1:xmas,levelWon:1:xmas,complete:xmas', 'event order: ' + events.join(','));
  check(scoreAtWin - scoreAtPlay === LEVEL_GOAL * 50, 'each present pays 50 points (' + (scoreAtWin - scoreAtPlay) + ')');
  check(__events.shatters === 0, 'the ship did not freeze solid');
  check(completeFrame === wonAt + 120, 'the LEVEL CLEARED banner lasts 120 frames (' + wonAt + ' -> ' + completeFrame + ')');
  check(endFrame > 0 && endFrame === completeFrame + 180, 'the MERRY CHRISTMAS banner lasts 180 frames (' + completeFrame + ' -> ' + endFrame + ')');
  print('win path: ' + (endFrame + 1) + ' frames, score ' + __events.score + ', health ' + __events.health + ', frozen parts ' + __events.freezes.length);
  game.stop();
})();

// ---------------------------------------------------------------------------
section('frozen solid: five snowflake hits and the ship crumbles');

(function () {
  __rng.seed(SHATTER_SEED);
  var events = [];
  var hoCalls = 0;
  var game = newGame({
    onQuestEvent: function (kind, level, quest) { events.push(kind + ':' + level + ':' + quest); },
    onSleighHo: function () { hoCalls++; }
  });
  // (flown in the Santa Sleigh, who says "Ho!" for every reindeer he loses)
  var hoDraws = 0;
  __ctx.fillText = function (text) { if (text === 'HO!') hoDraws++; return __ctx; };
  game.start({ initialDifficulty: 0.62, holiday: 'xmas', snowflakeSpawnFrame: 120, snowflakeAimAtShip: true,
    skin: { id: 'santa', name: 'Santa Sleigh', price: 0, secret: true, quest: 'xmas', shape: 'sleigh', accent: '#ef4444' } });
  releaseKeys();

  var freezeFrames = [], shatterFrame = -1, gameOverFrame = -1;
  var shardsAtStart = null, shardsLater = null, waitingLater = -1, lastShardCount = -1;
  var fellKinds = {}, fellOrder = [];
  for (var f = 0; f < 6000; f++) {
    var d = game.getDebugPositions();
    d.fallers.forEach(function (fl) { if (!fellKinds[fl.kind]) { fellKinds[fl.kind] = true; fellOrder.push(fl.kind); } });
    var p = d.p1;
    var q = d.quest;
    var dx = 0, dy = 0;
    if (q && q.phase === 'play' && shatterFrame < 0) {
      // Fly straight into the nearest snowflake asteroid
      var best = Infinity;
      d.asteroids.forEach(function (a) {
        var ax = a.x + a.vx * 8, ay = a.y + a.vy * 8;
        var dist = Math.abs(ax - p.x) + Math.abs(ay - p.y);
        if (dist < best) { best = dist; dx = ax - p.x; dy = ay - p.y; }
      });
    } else if (!q) {
      var pre = preLevelTarget(d, p);
      dx = pre.x - p.x; dy = pre.y - p.y;
    }
    steer(dx, dy);
    var frozenBefore = d.p1.frozen;
    __step(f);
    d = game.getDebugPositions();
    if (d.p1.frozen > frozenBefore) {
      freezeFrames.push(f);
      check(d.p1.frozen === frozenBefore + 1, 'one hit freezes one part (' + frozenBefore + ' -> ' + d.p1.frozen + ')');
    }
    if (__events.shatters > 0 && shatterFrame < 0) {
      shatterFrame = f;
      shardsAtStart = d.shards;
      check(d.shattered === true, 'the run is marked shattered');
      check(d.p1.frozen === FREEZE_STAGES, 'the ship is frozen solid (' + d.p1.frozen + ')');
      check(d.shards.length === ICE_SHARDS, 'the ship breaks into ' + ICE_SHARDS + ' ice chunks (' + d.shards.length + ')');
      check(d.shards.every(function (sh) { return sh.sides >= 3 && sh.sides <= 5 && sh.delay >= 0 && sh.delay < 35; }), 'chunks have 3–5 corners and let go within 35 frames');
      check(d.shards.every(function (sh) { return Math.abs(sh.x - d.p1.x) < 30 && Math.abs(sh.y - d.p1.y) < 45; }), 'the chunks start packed in the hull');
    }
    if (shatterFrame >= 0 && f === shatterFrame + 45) {
      shardsLater = d.shards;
      waitingLater = d.shards.filter(function (sh) { return sh.delay > 0; }).length;
    }
    if (shatterFrame >= 0) lastShardCount = d.shards.length;
    if (__events.gameOver !== null) { gameOverFrame = f; break; }
  }
  check(freezeFrames.length === FREEZE_STAGES, 'five snowflake hits (' + freezeFrames.join(', ') + ')');
  check(__events.freezes.join(',') === '1,2,3,4', 'onFreeze fired for parts 1 to 4 (' + __events.freezes.join(',') + ')');
  check(__events.shatters === 1, 'onShatter fired exactly once (' + __events.shatters + ')');
  check(shatterFrame === freezeFrames[freezeFrames.length - 1], 'the fifth hit shatters the ship');
  check(__events.deaths === 0 && __events.hits === 0, 'no crash sound: onDeath / onHit never fire (' + __events.deaths + ', ' + __events.hits + ')');
  check(__events.health === 100, 'the hull itself is untouched (' + __events.health + ')');
  check(gameOverFrame === shatterFrame + SHATTER_FRAMES, 'the crumble plays for ' + SHATTER_FRAMES + ' frames before game over (' + shatterFrame + ' -> ' + gameOverFrame + ')');
  check(waitingLater === 0, 'every chunk has let go after 45 frames (' + waitingLater + ' waiting)');
  var fell = 0;
  if (shardsAtStart && shardsLater && shardsLater.length === shardsAtStart.length) {
    for (var i = 0; i < shardsAtStart.length; i++) if (shardsLater[i].y !== shardsAtStart[i].y) fell++;
  }
  check(fell === ICE_SHARDS, 'the chunks crumble away (' + fell + ' moved)');
  check(lastShardCount < ICE_SHARDS, 'chunks melt or fall off screen (' + lastShardCount + ' left at game over)');
  check(events.join(',') === 'start:1:xmas', 'the level neither failed nor was won: ' + events.join(','));
  delete __ctx.fillText;
  check(hoCalls === 5 && hoDraws > 5, 'the word "HO!" pops up beside Santa for each of the five reindeer he loses (' + hoCalls + ' times, ' + hoDraws + ' draws)');
  check(fellOrder.join(',') === '0,1,2,3,4', 'a reindeer drops out of the sky at every hit, Rudolph last, and the frozen sleigh crumbles instead of falling (' + fellOrder.join(',') + ')');
  print('shatter path: frozen on frames ' + freezeFrames.join(', ') + ', game over on frame ' + gameOverFrame + ', score ' + __events.gameOver);
  game.stop();
})();

(function () {
  // One reindeer per life: a fifth of the hull, or one frozen part, each
  var T = NeonNebula.sleighTeamLeft;
  check([100, 81, 80, 75, 50, 25, 7, 0, -18].map(function (h) { return T(h, 0); }).join(',') === '5,5,4,4,3,2,1,0,0', 'the team follows the hull');
  check([0, 1, 2, 3, 4, 5].map(function (fr) { return T(100, fr); }).join(',') === '5,4,3,2,1,0', 'the team follows the ice');
  check(T(50, 1) === 3 && T(100, 4) === 1 && T(140, 0) === 5, 'whichever leaves fewer, never more than five');
  var full = NeonNebula.santaSleighShapes(15, null).length;
  var counts = [5, 4, 3, 2, 1, 0].map(function (t) { return NeonNebula.santaSleighShapes(15, null, { team: t }).length; });
  check(counts[0] === full && counts.every(function (c, i) { return i === 0 || c < counts[i - 1]; }), 'fewer reindeer, fewer shapes (' + counts.join(',') + ')');
  var solos = [0, 1, 2, 3, 4, 5].map(function (k) { return NeonNebula.santaSleighShapes(15, null, { solo: k }).length; });
  check(solos.every(function (c) { return c > 15 && c < full; }) && solos[5] > solos[4], 'each piece can be drawn alone as it falls (' + solos.join(',') + ')');

  // A hull hit in the nebula: reindeer drop, and when the hull goes so does Santa
  __rng.seed(3);
  var game = newGame();
  game.start({ initialDifficulty: 1.0, skin: { id: 'santa', name: 'Santa Sleigh', price: 0, secret: true, quest: 'xmas', shape: 'sleigh', accent: '#ef4444' } });
  releaseKeys();
  var seen = [], sawSleigh = false, over = -1, most = 0;
  for (var f = 0; f < 20000 && over < 0; f++) {
    __step(f);
    var d = game.getDebugPositions();
    most = Math.max(most, d.fallers.length);
    d.fallers.forEach(function (fl) { if (seen.indexOf(fl.kind) === -1) seen.push(fl.kind); if (fl.kind === 5) sawSleigh = true; });
    if (__events.gameOver !== null && __events.gameOver !== undefined) over = f;
  }
  check(over > 0 && seen.slice().sort().join(',') === '0,1,2,3,4,5' && seen[seen.length - 1] !== 0 && sawSleigh,
    'in the nebula the reindeer fall as the hull takes hits, and Santa falls with the last (' + seen.join(',') + ', game over on frame ' + over + ')');
  game.stop();
})();

(function () {
  // Santa's wink: only once the run is 30 s old, and only now and then
  var winks = 0, first = -1;
  for (var f = 0; f < 6000; f++) if (NeonNebula.sleighWinks(f)) { winks++; if (first < 0) first = f; }
  check(first === 1800 && winks === 9 * 40, 'Santa winks from frame 1800, 40 frames in every 480 (' + first + ', ' + winks + ')');
  var open = JSON.stringify(NeonNebula.santaSleighShapes(15, null)), shut = JSON.stringify(NeonNebula.santaSleighShapes(15, null, { wink: true }));
  check(open !== shut && NeonNebula.santaSleighShapes(15, null, { wink: true }).filter(function (sh) { return sh.glow; }).length === 7,
    'the wink changes an eye and adds a glowing twinkle');
})();

// ---------------------------------------------------------------------------
section('two doorways: the cookie quest makes the snowflake wait');

(function () {
  __rng.seed(8);
  var events = [];
  var game = newGame({
    onQuestEvent: function (kind, level, quest) { events.push(kind + ':' + level + ':' + quest); }
  });
  // A Hard run in Christmas week: the cookie is caught first; the snowflake
  // falls due while the cookie quest's intro is still on screen.
  game.start({ initialDifficulty: 1.3, cookieSpawnFrame: 120, cookieAimAtShip: true,
               holiday: 'xmas', snowflakeSpawnFrame: 420, snowflakeAimAtShip: true });
  releaseKeys();
  var startFrame = -1, flakeDuringQuest = false, cookieDuringQuest = false, flakeAfter = false, lateFrames = 0;
  for (var f = 0; f < 6000; f++) {
    var d = game.getDebugPositions();
    var p = d.p1;
    var target;
    if (d.quest) target = safeSpot(d, p, p.x, 330, true);
    else if (d.cookie) target = safeSpot(d, p, d.cookie.x, d.cookie.y, false);
    else target = preLevelTarget(d, p);
    steer(target.x - p.x, target.y - p.y);
    __step(f);
    d = game.getDebugPositions();
    if (d.quest) {
      if (startFrame < 0) startFrame = f;
      if (d.snowflake) flakeDuringQuest = true;
      if (d.cookie) cookieDuringQuest = true;
      if (d.quest.kind === 'cookie' && d.snowflakeSpawnFrame < d.frame) lateFrames++;
    } else if (startFrame >= 0) {
      if (d.snowflake) flakeAfter = true;
    }
    if (events.length >= 3 || __events.gameOver !== null) break;
  }
  check(startFrame > 0 && startFrame < 420, 'the cookie was caught before the snowflake fell due (frame ' + startFrame + ')');
  check(!flakeDuringQuest && !cookieDuringQuest, 'no doorway shows up while a quest is running');
  check(lateFrames === 0, 'the snowflake stays scheduled ahead for the whole cookie quest (' + lateFrames + ' late frames)');
  check(__events.gameOver === null, 'ship survived (died at score ' + __events.gameOver + ')');
  check(flakeAfter, 'the snowflake arrives once the cookie quest is over');
  check(events.join(',') === 'start:1:cookie,failed:1:cookie,start:1:xmas', 'events: ' + events.join(','));
  game.stop();
})();

// ---------------------------------------------------------------------------
section('Santa Sleigh: the reindeer wear the fire, and there is no exhaust');

(function () {
  var SANTA = { id: 'santa', name: 'Santa Sleigh', price: 0, secret: true, quest: 'xmas', shape: 'sleigh', accent: '#ef4444' };
  var ROCKET = { id: 'classic', name: 'Classic', price: 0, accent: '#22d3ee' };
  // One fire per power (plus the powerless looks), as ui.js FLAMES has them
  var FIRES = [
    null,
    { id: 'classic', style: 'classic', power: null },
    { id: 'neonrings', style: 'rings', power: null, ringColors: ['#22d3ee', '#67e8f9', '#a5f3fc'] },
    { id: 'rainbowfire', style: 'classic', power: null, animatedPal: true },
    { id: 'snail', style: 'smoke', power: 'slow' },
    { id: 'turbo', style: 'jet', power: 'fast' },
    { id: 'pocketrocket', style: 'jet', power: 'tiny', glow: '#f472b6' },
    { id: 'megaburner', style: 'smoke', power: 'giant', smokeColors: ['#44403c', '#78716c', '#a8a29e'] },
    { id: 'ironforge', style: 'smoke', power: 'armor', smokeColors: ['#b91c1c', '#f87171', '#fecaca'] },
    { id: 'eggshell', style: 'classic', power: 'fragile', glow: '#fef9c3' },
    { id: 'mirrorflame', style: 'classic', power: 'mirror', glow: '#2dd4bf' },
    { id: 'wobblesmoke', style: 'smoke', power: 'wobble', smokeColors: ['#a855f7', '#c4b5fd', '#ede9fe'] },
    { id: 'bouncyblast', style: 'rings', power: 'bouncy', ringColors: ['#4ade80', '#86efac', '#bbf7d0'] },
    { id: 'rings', style: 'rings', power: 'spin' },
    { id: 'magnetmuzzle', style: 'rings', power: 'magnet', ringColors: ['#c084fc', '#a855f7', '#ddd6fe'] },
    { id: 'starfire', style: 'stars', power: 'lucky' },
    { id: 'moneystorm', style: 'stars', power: 'jackpot', starColor: '#4ade80' }
  ];
  var R = 15;
  var ARGC = { M: 2, L: 2, Q: 4, Z: 0, C: 3, E: 5 };

  check(typeof NeonNebula.santaSleighShapes === 'function', 'game.js exports santaSleighShapes');
  var plain = NeonNebula.santaSleighShapes(R, FIRES[1]);
  var plainSig = JSON.stringify(plain);
  var seen = {};
  FIRES.forEach(function (fire) {
    var name = fire ? fire.id : 'no fire';
    var shapes = NeonNebula.santaSleighShapes(R, fire);
    var bad = 0, reach = 0, glows = 0;
    shapes.forEach(function (sh) {
      if (!sh.fill && !sh.stroke) bad++;
      if (sh.stroke && !(sh.w > 0)) bad++;
      if (sh.glow) glows++;
      sh.d.forEach(function (o) {
        if (ARGC[o[0]] === undefined || o.length !== ARGC[o[0]] + 1) bad++;
        for (var k = 1; k < o.length; k++) if (!isFinite(o[k])) bad++;
        if (o[0] === 'Z') return;
        var far = Math.sqrt(o[1] * o[1] + o[2] * o[2]) + (o[0] === 'C' || o[0] === 'E' ? o[3] : 0);
        if (o[0] === 'Q') far = Math.max(far, Math.sqrt(o[3] * o[3] + o[4] * o[4]));
        reach = Math.max(reach, far);
      });
    });
    check(shapes.length > 150 && bad === 0, name + ': a well-formed shape list (' + shapes.length + ' shapes, ' + bad + ' bad)');
    check(reach > R * 2 && reach < R * 4.2, name + ': the art stays within 4.2 ship radii (' + (reach / R).toFixed(2) + ')');
    // the Tailor card's close-up: Santa, the sleigh and Rudolph, dressed the same, inside the 40 x 64 card
    var close = NeonNebula.santaSleighShapes(10, fire, { card: true });
    var out = 0;
    close.forEach(function (sh) {
      sh.d.forEach(function (o) {
        if (o[0] === 'Z') return;
        var r = (o[0] === 'C' || o[0] === 'E' ? o[3] : 0) + sh.w / 2;
        if (Math.abs(o[1]) + r > 20 || Math.abs(o[2]) + r > 32) out++;
      });
    });
    check(close.length > 60 && close.length < shapes.length && out === 0, name + ': the card close-up fits the card (' + close.length + ' shapes, ' + out + ' outside)');
    check(glows === 6, name + ': the sleigh, Santa, the three near reindeer and Rudolph\'s nose glow (' + glows + ')');
    var shaded = shapes.filter(function (sh) { return sh.grad; });
    var badGrads = shaded.filter(function (sh) {
      var g = sh.grad;
      return !sh.fill || !(g.stops.length >= 2) || g.stops.indexOf(sh.fill) === -1 ||
        !isFinite(g.x0 + g.y0 + g.x1 + g.y1) || (g.x0 === g.x1 && g.y0 === g.y1);
    }).length;
    check(shaded.length >= 15 && badGrads === 0, name + ': shaded like a rocket\'s hull (' + shaded.length + ' gradients, ' + badGrads + ' bad)');
    // every fire dresses the team differently (no fire at all = Classic Fire)
    var sig = JSON.stringify(shapes);
    if (fire) {
      check(!seen[sig], name + ': its own look (same as ' + seen[sig] + ')');
      seen[sig] = name;
    } else {
      check(sig === plainSig, 'no fire is dressed like Classic Fire');
    }
    // same picture every time it is asked for
    check(JSON.stringify(NeonNebula.santaSleighShapes(R, fire)) === sig, name + ': the shapes are stable');
  });
  // The picture scales with the ship
  var big = NeonNebula.santaSleighShapes(R * 2, FIRES[1]);
  check(Math.abs(big[0].d[0][1] - plain[0].d[0][1] * 2) < 1e-9 && Math.abs(big[2].w - plain[2].w * 2) < 1e-9, 'twice the radius, twice the picture');
  // Iron Forge = armor (steel plates), the speed fires = boots on all four hooves of all five reindeer
  var steel = function (shapes) { return shapes.filter(function (sh) { return sh.fill === '#94a3b8'; }).length; };
  check(steel(plain) === 0 && steel(NeonNebula.santaSleighShapes(R, FIRES[8])) === 9, 'Iron Forge: three steel plates on each of the three near reindeer');
  var turbo = NeonNebula.santaSleighShapes(R, FIRES[5]);
  check(turbo.filter(function (sh) { return sh.fill === '#22d3ee' && sh.stroke === '#1e293b'; }).length === 12, 'Turbo Torch: a boot on every hoof');

  // In the game: the sleigh draws the same thing whatever the fire's style
  // (no exhaust), while a rocket's exhaust changes the picture; and the
  // sleigh takes exactly the randoms a rocket takes.
  function fly(skin, flame) {
    var counts = { fill: 0, stroke: 0, randoms: 0 };
    __ctx.fill = function () { counts.fill++; return __ctx; };
    __ctx.stroke = function () { counts.stroke++; return __ctx; };
    __rng.seed(5);
    var game = newGame();
    var before = randomCalls;
    game.start({ initialDifficulty: 0.3, skin: skin, flame: flame });
    releaseKeys();
    for (var f = 0; f < 90; f++) __step(f);
    counts.randoms = randomCalls - before;
    counts.pos = JSON.stringify(game.getDebugPositions().p1);
    game.stop();
    delete __ctx.fill;
    delete __ctx.stroke;
    return counts;
  }
  var rocketFlame = fly(ROCKET, FIRES[1]), rocketRings = fly(ROCKET, FIRES[2]);
  var sleighFlame = fly(SANTA, FIRES[1]), sleighRings = fly(SANTA, FIRES[2]);
  check(rocketFlame.fill !== rocketRings.fill, 'control: a rocket\'s exhaust shows in the draw calls (' + rocketFlame.fill + ' vs ' + rocketRings.fill + ' fills)');
  check(sleighFlame.fill === sleighRings.fill && sleighFlame.stroke === sleighRings.stroke,
    'the sleigh draws no exhaust (' + sleighFlame.fill + '/' + sleighFlame.stroke + ' vs ' + sleighRings.fill + '/' + sleighRings.stroke + ' fills/strokes)');
  check(sleighFlame.fill > rocketFlame.fill + 60 * 90, 'the sleigh\'s shapes are drawn every frame (' + sleighFlame.fill + ' vs the rocket\'s ' + rocketFlame.fill + ' fills)');
  check(sleighFlame.randoms === rocketFlame.randoms && sleighFlame.pos === rocketFlame.pos,
    'the sleigh flies exactly like a rocket (' + sleighFlame.randoms + ' vs ' + rocketFlame.randoms + ' randoms)');
})();

// ---------------------------------------------------------------------------
if (failures > 0) {
  throw new Error(failures + ' Christmas level check(s) failed');
}
print('xmas-level: all checks passed');
