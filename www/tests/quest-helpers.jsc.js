// Shared setup for the headless quest tests (cookie-quest.jsc.js and
// xmas-level.jsc.js): loads the browser stubs + seeded Math.random from the
// iOS parity harness and game.js, then defines check(), a Math.random()
// counter, game construction and the scripted pilot's steering.
// Paths are relative to the repo root (run the tests from there).

load('ios/NitroEngine/Tests/NitroEngineTests/Fixtures/oracle_harness.js');
load('www/game.js');

var failures = 0;
function check(cond, message) {
  if (!cond) {
    failures++;
    print('FAIL: ' + message);
  }
}
function section(name) { print('--- ' + name); }

// Count every Math.random() so the "Hard draws exactly one extra random in
// reset()" rule can be asserted.
var randomCalls = 0;
var seededRandom = Math.random;
Math.random = function () { randomCalls++; return seededRandom(); };

var MAGNET_FLAME = { id: 'magnetmuzzle', name: 'Magnet Muzzle', price: 2000, style: 'rings', power: 'magnet' };

function newGame(extraCallbacks) {
  var cb = {};
  Object.keys(__callbacks).forEach(function (k) { cb[k] = __callbacks[k]; });
  Object.keys(extraCallbacks || {}).forEach(function (k) { cb[k] = extraCallbacks[k]; });
  __events.score = 0; __events.health = 100; __events.difficulty = 0;
  __events.deaths = 0; __events.hits = 0; __events.gameOver = null;
  __events.freezes = []; __events.shatters = 0;
  __frame = 0;
  __keys = {};
  return NeonNebula.createGame(canvas, cb);
}

function releaseKeys() {
  ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].forEach(function (k) { __setKey(k, k, false); });
}

function steer(dx, dy) {
  var dead = 6;
  __setKey('ArrowRight', 'ArrowRight', dx > dead);
  __setKey('ArrowLeft', 'ArrowLeft', dx < -dead);
  __setKey('ArrowDown', 'ArrowDown', dy > dead);
  __setKey('ArrowUp', 'ArrowUp', dy < -dead);
}

// Shared steering for the scripted runs. Picks the spot (lane x, one of
// three rows around `rowY`) with the least predicted danger along the path
// there and while holding it, with a pull toward `wantX` / `rowY`, a push off
// the side walls (no cornering), and, when `avoidCookies` is set, a push away
// from raining cookies (the fail path must not win). Returns {x, y}.
function safeSpot(d, p, wantX, rowY, avoidCookies) {
  // Danger of an obstacle (predicted linearly) against the ship's path to
  // (lane, row): the path is sampled at the ship's rough speed, then the
  // ship is assumed to hold the spot out to 60 frames.
  function pathDanger(ox, oy, ovx, ovy, oradius, lane, row) {
    var travel = Math.max(Math.abs(lane - p.x), Math.abs(row - p.y)) / 7;
    var closest = Infinity;
    for (var k = 0; k <= 6; k++) {
      var frac = k / 6;
      var sx = p.x + (lane - p.x) * frac, sy = p.y + (row - p.y) * frac, t = travel * frac;
      var ddx = ox + ovx * t - sx, ddy = oy + ovy * t - sy;
      var dist = Math.sqrt(ddx * ddx + ddy * ddy) - oradius - 15;
      if (dist < closest) closest = dist;
    }
    for (var t2 = travel; t2 <= 60; t2 += 6) {
      var hdx = ox + ovx * t2 - lane, hdy = oy + ovy * t2 - row;
      var hdist = Math.sqrt(hdx * hdx + hdy * hdy) - oradius - 15;
      if (hdist < closest) closest = hdist;
    }
    return closest;
  }
  var rows = [rowY - 60, rowY, rowY + 60].map(function (r) { return Math.max(140, Math.min(560, r)); });
  var best = { x: p.x, y: rowY }, bestDanger = Infinity;
  for (var lane = 100; lane <= 700; lane += 40) {
    for (var ri = 0; ri < rows.length; ri++) {
      var row = rows[ri];
      var danger = Math.abs(lane - wantX) / 150 + Math.abs(row - rowY) / 120;
      if (lane <= 140 || lane >= 660) danger += 0.8; // no cornering against a wall
      d.asteroids.forEach(function (a) {
        var c = pathDanger(a.x, a.y, a.vx, a.vy, a.r, lane, row);
        if (c < 70) danger += 3 * (70 - c) / 70;
      });
      if (d.boss) {
        // The jar: a bump costs as much hull as any hit
        var bc = pathDanger(d.boss.x, d.boss.y, d.boss.vx, d.boss.vy, 58, lane, row);
        if (bc < 90) danger += 4 * (90 - bc) / 90;
      }
      (d.suns || []).forEach(function (sun) {
        // Lethal: keep a wide berth from where it will be
        var sc = pathDanger(sun.x, sun.y, sun.vx, sun.vy, 14, lane, row);
        if (sc < 110) danger += 8 * (110 - sc) / 110;
      });
      if (avoidCookies) {
        d.questCookies.forEach(function (c) {
          if (c.y < row && Math.abs(c.x - lane) < 50) danger += 1.5;
        });
      }
      if (danger < bestDanger) { bestDanger = danger; best = { x: lane, y: row }; }
    }
  }
  return best;
}

function safeLaneX(d, p, wantX, rowY, avoidCookies) {
  return safeSpot(d, p, wantX, rowY, avoidCookies).x;
}

// Before the quest: dodge, and intercept the drifting cookie once it shows.
function preQuestTarget(d, p) {
  if (d.cookie) return safeSpot(d, p, d.cookie.x, d.cookie.y, false);
  return safeSpot(d, p, 400, 300, false);
}
