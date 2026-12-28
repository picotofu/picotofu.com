import { clamp } from '../utils.js';

export const meta = {
  id: 'sakura',
  name: 'Sakura',
  label: 'Petals',
  action: 'Swirl',
};

export function createSakuraScene(options) {
  var cols = 100;
  var rows = 40;
  var petals = [];
  var ground = new Float32Array(0);
  var time = Math.random() * 1000;
  var gustLevel = 0;
  var gustDir = 1;
  var nextGustAt = time + 4.5 + Math.random() * 6.5;

  var PETAL_COLORS = ['#7c465e', '#ad6582', '#d98ca9', '#f2b8cf', '#fce3ee'];

  function targetPetalCount() {
    var scale = Math.pow(Math.max(0.25, options.intensity), 1.3);
    return clamp(Math.floor(cols * rows * 0.022 * scale), 20, 620);
  }

  function makePetal(randomY) {
    var depth = Math.random() < 0.4 ? 0 : Math.random() < 0.8 ? 1 : 2;
    var glyphs = ['.', ',', '\'', '~', '*', 'o', '+'];
    var glyph = depth === 0 ? glyphs[Math.floor(Math.random() * 3)] : glyphs[2 + Math.floor(Math.random() * 5)];
    return {
      x: Math.random() * cols,
      y: randomY ? Math.random() * rows : -(Math.random() * 4),
      vy: 1.6 + depth * 1.1 + Math.random() * 1.3,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 1.3 + Math.random() * 1.8,
      swayAmp: 1.1 + depth * 0.8,
      depth: depth,
      glyph: glyph,
      colorIdx: clamp(depth + (Math.random() < 0.45 ? 1 : 0) + (Math.random() < 0.25 ? 1 : 0), 0, PETAL_COLORS.length - 1),
    };
  }

  function resize(nextCols, nextRows) {
    var tc = Math.max(20, nextCols);
    var tr = Math.max(12, nextRows);
    if (ground.length === tc && tc === cols && tr === rows) return;
    var oldG = ground;
    var oc = cols;
    var or = rows;
    cols = tc;
    rows = tr;
    ground = new Float32Array(cols);
    var maxG = Math.max(1.5, Math.min(3.5, rows * 0.075));
    if (oldG.length > 0 && oc > 0 && or > 0) {
      var sx = cols / oc;
      var sy = rows / or;
      for (var x = 0; x < cols; x++) {
        var src = Math.min(oldG.length - 1, Math.floor((x / cols) * oc));
        ground[x] = clamp(oldG[src] * sy, 0, maxG);
      }
      for (var i = 0; i < petals.length; i++) {
        petals[i].x = ((petals[i].x * sx) % cols + cols) % cols;
        if (petals[i].y >= 0) petals[i].y = petals[i].y * sy;
      }
    } else {
      for (var j = 0; j < cols; j++) {
        ground[j] = clamp(0.6 + Math.sin(j * 0.14) * 0.45 + Math.random() * 0.4, 0.15, maxG * 0.75);
      }
    }
    var desired = targetPetalCount();
    while (petals.length < desired) petals.push(makePetal(true));
    if (petals.length > desired) petals.length = desired;
  }

  function trigger() {
    gustDir = Math.random() < 0.5 ? -1 : 1;
    gustLevel = Math.min(1.6, gustLevel + 1.25);
    // Lift settled petals back into the breeze
    for (var i = 0; i < Math.min(28, petals.length); i++) {
      var p = petals[Math.floor(Math.random() * petals.length)];
      if (p.y > rows * 0.65) {
        p.y = rows - 1.5 - Math.random() * 2;
        p.vy = -(2.5 + Math.random() * 3.5);
      }
    }
  }

  function step(dt) {
    time += dt;
    var desired = targetPetalCount();
    while (petals.length < desired) petals.push(makePetal(false));
    if (petals.length > desired) petals.length = desired;

    if (time >= nextGustAt) {
      gustDir = Math.random() < 0.5 ? -1 : 1;
      gustLevel = 0.65 + Math.random() * 0.75;
      nextGustAt = time + 5 + Math.random() * 8;
    }
    gustLevel = Math.max(0, gustLevel - dt * 0.34);

    var wind = (Math.sin(time * 0.42) * 1.4 + 0.5) * options.windStrength + gustDir * gustLevel * 8.5;
    var maxG = Math.max(1.5, Math.min(3.5, rows * 0.075));

    for (var i = 0; i < petals.length; i++) {
      var p = petals[i];
      var flutter = Math.sin(time * p.swaySpeed + p.swayPhase) * p.swayAmp;
      // Relax upward gust lift back to gentle falling velocity
      var baseVy = 1.6 + p.depth * 1.1;
      p.vy += (baseVy - p.vy) * Math.min(1, dt * 1.8);
      p.x += (wind * (0.55 + p.depth * 0.25) + flutter) * dt;
      p.y += p.vy * dt;

      if (p.x < 0) p.x += cols;
      else if (p.x >= cols) p.x -= cols;

      var col = clamp(Math.floor(p.x), 0, cols - 1);
      if (p.y >= rows - ground[col]) {
        if (gustLevel < 0.45 && ground[col] < maxG) {
          ground[col] = Math.min(maxG, ground[col] + 0.08);
        }
        petals[i] = makePetal(false);
      }
    }

    // Gentle wind clearing on bottom strip so petals never stack thick
    for (var g = 0; g < cols; g++) {
      var shed = (ground[g] / maxG) * (0.04 + gustLevel * 0.45) * dt;
      ground[g] = Math.max(0.15, ground[g] - shed);
    }
  }

  function draw(grid) {
    grid.clear();

    // Soft gathered petal bed at bottom
    for (var x = 0; x < cols; x++) {
      var h = ground[x];
      if (h < 0.25) continue;
      var full = Math.floor(h);
      for (var r = 0; r <= full; r++) {
        var gy = rows - 1 - r;
        if (gy < 0 || gy >= rows) continue;
        var hash = (x * 29 + r * 17) & 7;
        if (r === full && hash > 4) continue;
        var ch = hash === 0 ? '*' : hash < 3 ? ',' : hash < 5 ? '.' : '~';
        grid.set(x, gy, ch, PETAL_COLORS[r === full ? 3 : (hash & 1) + 1]);
      }
    }

    // Falling tumbling petals
    for (var i = 0; i < petals.length; i++) {
      var p = petals[i];
      var gx = Math.floor(p.x);
      var gy = Math.floor(p.y);
      if (gy >= 0 && gy < rows && gx >= 0 && gx < cols) {
        grid.set(gx, gy, p.glyph, PETAL_COLORS[p.colorIdx]);
      }
    }
  }

  function reset() {
    petals = [];
    ground = new Float32Array(0);
    gustLevel = 0;
    resize(cols, rows);
  }

  return {
    mode: 'sakura',
    monoColor: '#f5c2d7',
    reset: reset,
    onResize: resize,
    step: step,
    draw: draw,
    trigger: trigger,
  };
}
