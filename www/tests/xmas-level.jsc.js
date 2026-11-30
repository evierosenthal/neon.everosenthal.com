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
  __rng.seed(8);
  var events = [];
  var game = newGame({
    onQuestEvent: function (kind, level, quest) { events.push(kind + ':' + level + ':' + quest); },
    onQuestComplete: function (quest) { events.push('complete:' + quest); }
  });
  game.start({ initialDifficulty: 0.3, holiday: 'xmas', snowflakeSpawnFrame: 120, snowflakeAimAtShip: true });
  releaseKeys();

  var sawFlake = false, flakeStartX = null, flakeEndX = null;
  var startFrame = -1, playFrame = -1, failedFrame = -1, clearedFrame = -1;
  var snowSeen = 0, otherSeen = 0, maxCollected = 0, sawCookie = false;
  var lastDifficultyFrame = -1, lastDifficulty = __events.difficulty;
  var lastScore = __events.score, badDeltas = [];
  for (var f = 0; f < 120 + 400 + 120 + 2700 + 120 + 600; f++) {
    var d = game.getDebugPositions();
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
        // Presents pay +50 and a snowflake shot with the level's W orb +20:
        // a +10 (or +30) would be a snowflake wrongly paid for leaving the
        // screen.
        if (inPlay && (delta === 10 || delta === 30)) badDeltas.push(f + ':' + delta);
      }
      if (d.quest.phase === 'failed' && failedFrame < 0) failedFrame = f;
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
  check(failedFrame === playFrame + 2700, 'the level times out after 2700 play frames (' + playFrame + ' -> ' + failedFrame + ', collected ' + maxCollected + '/20)');
  check(clearedFrame === failedFrame + 120, 'failed banner lasts 120 frames then the level ends');
  check(snowSeen > 0, 'snowflake asteroids fell during the level');
  check(otherSeen === 0, 'no ordinary asteroids during the level (' + otherSeen + ')');
  check(badDeltas.length === 0, 'snowflake asteroids never pay the off-screen +10 (deltas ' + badDeltas.join(' ') + ')');
  check(lastDifficultyFrame < startFrame || lastDifficultyFrame > clearedFrame, 'difficulty is frozen during the level');
  check(events.join(',') === 'start:1:xmas,failed:1:xmas', 'events: ' + events.join(','));
  var end = game.getDebugPositions();
  check(end.quest === null && end.snowflake === null, 'back in the normal run, and the snowflake does not return');
  print('fail path: collected ' + maxCollected + '/20, health ' + __events.health + ', hits ' + __events.hits);
  game.stop();
})();

// ---------------------------------------------------------------------------
section('win path: magnet flame, catch 20 presents');

(function () {
  __rng.seed(2);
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
      check(after.quest.collected === 20, 'the level is won on the 20th present (' + after.quest.collected + ')');
    }
    if (completes === 1 && completeFrame < 0) completeFrame = f;
    if (completeFrame >= 0 && !after.quest && endFrame < 0) { endFrame = f; break; }
    if (__events.gameOver !== null) break;
  }
  check(__events.gameOver === null, 'ship survived the level (died at score ' + __events.gameOver + ', events ' + events.join(',') + ')');
  check(completes === 1, 'onQuestComplete fired exactly once (' + completes + ')');
  check(events.join(',') === 'start:1:xmas,levelWon:1:xmas,complete:xmas', 'event order: ' + events.join(','));
  check(scoreAtWin - scoreAtPlay === 20 * 50, 'each present pays 50 points (' + (scoreAtWin - scoreAtPlay) + ')');
  check(completeFrame === wonAt + 120, 'the LEVEL CLEARED banner lasts 120 frames (' + wonAt + ' -> ' + completeFrame + ')');
  check(endFrame > 0 && endFrame === completeFrame + 180, 'the MERRY CHRISTMAS banner lasts 180 frames (' + completeFrame + ' -> ' + endFrame + ')');
  print('win path: ' + (endFrame + 1) + ' frames, score ' + __events.score + ', health ' + __events.health + ', hits ' + __events.hits);
  game.stop();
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
if (failures > 0) {
  throw new Error(failures + ' Christmas level check(s) failed');
}
print('xmas-level: all checks passed');
