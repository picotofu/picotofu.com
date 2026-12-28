import { clamp } from '../utils.js';

export const meta = {
  id: 'rain',
  name: 'Rain',
  label: 'Rain',
  action: 'Thunder',
};

var RAIN_PALETTE = ['#354a68', '#4c678d', '#6e8fb8', '#98b6db', '#c7dbf5'];
var RAIN_FLASH_COLOR = '#c8daf5';
var RAIN_MONO_COLOR = '#b8cde8';

export function createRainScene(options) {
  var cols = 100;
  var rows = 40;
  var drops = [];
  var splashes = [];
  var time = Math.random() * 1000;
  var lightning = 0;
  var lightningPhase = 0;
  var boltCells = [];
  var boltLife = 0;
  var nextThunderAt = time + 7 + Math.random() * 12;

  function targetDropCount() {
    var scale = Math.pow(Math.max(0.25, options.intensity), 1.35);
    return clamp(Math.floor(cols * rows * 0.042 * scale), 30, 1100);
  }

  function makeDrop(randomY) {
    var depthRand = Math.random();
    var depth = depthRand < 0.4 ? 0 : depthRand < 0.78 ? 1 : 2;
    return {
      x: Math.random() * (cols + 16) - 8,
      y: randomY ? Math.random() * rows : -(Math.random() * 5),
      speed: depth === 0 ? 15 + Math.random() * 6 : depth === 1 ? 22 + Math.random() * 8 : 30 + Math.random() * 10,
      len: depth === 0 ? 1 : depth === 1 ? 2 : 3,
      depth: depth,
    };
  }

  function spawnSplash(x) {
    if (splashes.length > 48) return;
    splashes.push({
      x: x,
      y: rows - 1,
      life: 0.14 + Math.random() * 0.14,
      glyph: Math.random() < 0.5 ? '.' : Math.random() < 0.8 ? '\'' : ',',
    });
  }

  function triggerThunder() {
    lightning = 0.32 + Math.random() * 0.18;
    lightningPhase = Math.random() * 0.12;
    boltLife = 0.14 + Math.random() * 0.08;
    boltCells = [];

    // Subtle faint distant bolt confined to upper ~55% of sky
    var bx = Math.floor(cols * (0.15 + Math.random() * 0.7));
    var maxY = Math.max(6, Math.floor(rows * 0.56));
    for (var y = 0; y < maxY; y++) {
      var drift = Math.random() < 0.45 ? (Math.random() < 0.5 ? -1 : 1) : 0;
      var glyph = drift < 0 ? '/' : drift > 0 ? '\\' : '|';
      bx = clamp(bx + drift, 1, cols - 2);
      boltCells.push({ x: bx, y: y, glyph: glyph });
    }

    nextThunderAt = time + 9 + Math.random() * 16;
  }

  function resize(nextCols, nextRows) {
    var targetCols = Math.max(20, nextCols);
    var targetRows = Math.max(12, nextRows);
    if (drops.length > 0 && targetCols === cols && targetRows === rows) {
      return;
    }
    var oldCols = cols;
    var oldRows = rows;
    cols = targetCols;
    rows = targetRows;
    if (drops.length > 0 && oldCols > 0 && oldRows > 0) {
      var colScale = cols / oldCols;
      var rowScale = rows / oldRows;
      for (var di = 0; di < drops.length; di++) {
        drops[di].x = drops[di].x * colScale;
        if (drops[di].y >= 0) drops[di].y = drops[di].y * rowScale;
      }
      for (var si = 0; si < splashes.length; si++) {
        splashes[si].x = splashes[si].x * colScale;
        splashes[si].y = rows - 1;
      }
    }
    var desired = targetDropCount();
    while (drops.length < desired) drops.push(makeDrop(true));
    if (drops.length > desired) drops.length = desired;
  }

  function step(dt) {
    time += dt;

    var desired = targetDropCount();
    while (drops.length < desired) drops.push(makeDrop(false));
    if (drops.length > desired) drops.length = desired;

    // Subtle oscillating cross-wind
    var wind = (0.35 + Math.sin(time * 0.29) * 0.45 + Math.sin(time * 0.73) * 0.25) * options.windStrength;
    var slopeX = wind * 0.36; // horizontal cells per vertical cell

    // Minor ambient thunder scheduling
    if (time >= nextThunderAt) {
      triggerThunder();
    }
    if (lightning > 0) {
      lightning = Math.max(0, lightning - dt * 0.72);
      lightningPhase += dt;
    }
    if (boltLife > 0) {
      boltLife = Math.max(0, boltLife - dt);
    }

    for (var i = 0; i < drops.length; i++) {
      var d = drops[i];
      var vy = d.speed * (0.6 + options.intensity * 0.48);
      d.y += vy * dt;
      d.x += vy * slopeX * dt;

      if (d.x < -8) d.x += cols + 16;
      else if (d.x >= cols + 8) d.x -= cols + 16;

      // Drops exit cleanly at bottom — no water accumulation
      if (d.y >= rows) {
        if (d.depth === 2 && Math.random() < 0.32 && d.x >= 0 && d.x < cols) {
          spawnSplash(Math.floor(d.x));
        }
        drops[i] = makeDrop(false);
      }
    }

    var aliveSplashes = [];
    for (var s = 0; s < splashes.length; s++) {
      var sp = splashes[s];
      sp.life -= dt;
      if (sp.life > 0) {
        aliveSplashes.push(sp);
      }
    }
    splashes = aliveSplashes;
  }

  function draw(grid) {
    grid.clear();

    var wind = (0.35 + Math.sin(time * 0.29) * 0.45 + Math.sin(time * 0.73) * 0.25) * options.windStrength;
    var slopeX = wind * 0.36;
    var streakGlyph =
      slopeX > 0.14 ? '/' :
      slopeX < -0.14 ? '\\' :
      '|';

    // Subtle ambient distant thunder bolt
    if (boltLife > 0 && boltCells.length) {
      for (var b = 0; b < boltCells.length; b++) {
        var bc = boltCells[b];
        grid.set(bc.x, bc.y, bc.glyph, b % 3 === 0 ? '#dbe8ff' : '#8ea6cf');
      }
    }

    var flashBoost = lightning > 0.12 ? 1 : 0;

    // Angled rain streaks
    for (var i = 0; i < drops.length; i++) {
      var d = drops[i];
      for (var seg = 0; seg < d.len; seg++) {
        var gx = Math.floor(d.x - seg * slopeX * 1.1);
        var gy = Math.floor(d.y - seg);
        if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) continue;

        var ch = d.depth === 0 ? (seg === 0 ? ':' : '.') : streakGlyph;
        var palIdx = clamp(d.depth + (seg === 0 ? 1 : 0) + flashBoost, 0, RAIN_PALETTE.length - 1);
        var col = flashBoost && d.depth === 2 && seg === 0 ? RAIN_FLASH_COLOR : RAIN_PALETTE[palIdx];
        grid.set(gx, gy, ch, col);
      }
    }

    // Transient bottom splashes (no standing water)
    for (var s = 0; s < splashes.length; s++) {
      var sp = splashes[s];
      grid.set(sp.x, sp.y, sp.glyph, sp.life > 0.1 ? RAIN_PALETTE[3] : RAIN_PALETTE[1]);
    }
  }

  function getSkyTint() {
    if (lightning <= 0.01) return null;
    // Gentle double-pulse shimmer, capped so it stays ambient and non-jarring
    var flicker = 0.72 + Math.sin(lightningPhase * 42) * 0.28;
    var alpha = clamp(lightning * flicker * 0.34, 0, 0.16);
    return 'rgba(175, 200, 240, ' + alpha.toFixed(3) + ')';
  }

  function reset() {
    drops = [];
    splashes = [];
    lightning = 0;
    boltLife = 0;
    boltCells = [];
    resize(cols, rows);
  }

  return {
    mode: 'rain',
    monoColor: RAIN_MONO_COLOR,
    reset: reset,
    onResize: resize,
    step: step,
    draw: draw,
    trigger: triggerThunder,
    getSkyTint: getSkyTint,
  };
}
