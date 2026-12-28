import { clamp } from '../utils.js';

export const meta = {
  id: 'aurora',
  name: 'Aurora',
  label: 'Glow',
  action: 'Flare',
};

export function createAuroraScene(options) {
  var cols = 100;
  var rows = 40;
  var stars = [];
  var ridge = new Float32Array(0);
  var time = Math.random() * 1000;
  var flareBoost = 0;
  var seed = (Math.random() * 0x7fffffff) | 0;

  var STAR_COLORS = ['#445878', '#6882a8', '#9eb8db', '#dceaff'];
  var RIDGE_COLORS = ['#0d1624', '#132033', '#1a2c42'];

  function targetStarCount() {
    return clamp(Math.floor(cols * rows * 0.022), 50, 260);
  }

  function makeStar() {
    var b = Math.random();
    return {
      x: Math.random() * cols,
      y: Math.random() * (rows * 0.82),
      phase: Math.random() * Math.PI * 2,
      speed: 0.7 + Math.random() * 2.1,
      bright: b,
      glyph: b > 0.88 ? '*' : b > 0.62 ? '+' : b > 0.35 ? '.' : '\'',
    };
  }

  function buildRidge() {
    ridge = new Float32Array(cols);
    var base = Math.max(2, rows * 0.13);
    for (var x = 0; x < cols; x++) {
      var nx = x / Math.max(1, cols);
      var h =
        Math.sin(nx * 5.2 + (seed & 31)) * 0.48 +
        Math.sin(nx * 11.7 - (seed & 15)) * 0.30 +
        Math.sin(nx * 23.1 + (seed & 7)) * 0.16 +
        Math.sin(nx * 41.0) * 0.06;
      ridge[x] = clamp(base * (0.68 + (h * 0.5 + 0.5) * 0.85), 1.5, rows * 0.24);
    }
  }

  function resize(nextCols, nextRows) {
    var tc = Math.max(20, nextCols);
    var tr = Math.max(12, nextRows);
    if (stars.length > 0 && tc === cols && tr === rows) return;
    var oc = cols;
    var or = rows;
    cols = tc;
    rows = tr;
    if (stars.length > 0 && oc > 0 && or > 0) {
      var sx = cols / oc;
      var sy = rows / or;
      for (var i = 0; i < stars.length; i++) {
        stars[i].x = ((stars[i].x * sx) % cols + cols) % cols;
        stars[i].y = clamp(stars[i].y * sy, 0, rows * 0.82);
      }
    }
    var desired = targetStarCount();
    while (stars.length < desired) stars.push(makeStar());
    if (stars.length > desired) stars.length = desired;
    buildRidge();
  }

  function step(dt) {
    time += dt;
    flareBoost = Math.max(0, flareBoost - dt * 0.32);
  }

  function draw(grid) {
    grid.clear();

    // Twinkling stars in sky
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var tw = 0.5 + 0.5 * Math.sin(time * s.speed + s.phase);
      if (tw < 0.22 && s.bright < 0.7) continue;
      var ci = clamp(Math.floor((s.bright * 0.65 + tw * 0.35) * STAR_COLORS.length), 0, STAR_COLORS.length - 1);
      grid.set(Math.floor(s.x), Math.floor(s.y), s.glyph, STAR_COLORS[ci]);
    }

    // Vertical rippling aurora curtains
    var strength = clamp((0.3 + options.intensity * 0.85) + flareBoost * 0.85, 0.28, 2.85);
    var skyMaxY = Math.floor(rows * 0.78);
    var ramp = ' .,:;|!+';

    for (var x = 0; x < cols; x++) {
      var nx = x / Math.max(1, cols);
      // Two drifting curtain ribbons
      var ribbon1 = 0.28 + Math.sin(nx * 6.2 + time * 0.24) * 0.09 + Math.sin(nx * 14.5 - time * 0.41) * 0.04;
      var ribbon2 = 0.46 + Math.sin(nx * 4.7 - time * 0.19 + 1.8) * 0.10 + Math.cos(nx * 11.2 + time * 0.33) * 0.045;
      var shimmer1 = 0.55 + 0.45 * Math.sin(nx * 19.0 + time * 0.85 + Math.sin(nx * 5.0 - time * 0.3) * 2.2);
      var shimmer2 = 0.50 + 0.50 * Math.sin(nx * 15.0 - time * 0.72 + 2.4);

      for (var y = 1; y < skyMaxY; y++) {
        var ny = y / Math.max(1, rows);
        var d1 = ny - ribbon1;
        var d2 = ny - ribbon2;
        // Curtains extend upward from their bright bottom edge
        var v1 = d1 < 0.04 ? Math.exp(-Math.pow((d1 + 0.09) / 0.13, 2)) * shimmer1 : Math.exp(-Math.pow(d1 / 0.035, 2)) * shimmer1;
        var v2 = d2 < 0.04 ? Math.exp(-Math.pow((d2 + 0.08) / 0.11, 2)) * shimmer2 * 0.85 : Math.exp(-Math.pow(d2 / 0.035, 2)) * shimmer2 * 0.85;
        var val = Math.max(v1, v2) * strength;
        if (val < 0.22) continue;

        var rIdx = clamp(Math.floor(val * (ramp.length - 1)), 1, ramp.length - 1);
        var ch = ramp.charAt(rIdx);
        var use1 = v1 >= v2;
        var relY = use1 ? (ribbon1 - ny) : (ribbon2 - ny);
        // Color gradient: bright emerald base -> cyan/teal mid -> violet/indigo upper tips
        var col;
        if (relY < 0.035) {
          col = val > 0.85 ? '#8fffe0' : '#3ee6a8';
        } else if (relY < 0.10) {
          col = val > 0.75 ? '#35d1b8' : '#259e9c';
        } else if (relY < 0.17) {
          col = val > 0.65 ? '#5b72cc' : '#3c4f9c';
        } else {
          col = '#5a4499';
        }
        grid.set(x, y, ch, col);
      }
    }

    // Dark mountain ridge silhouette at bottom
    for (var mx = 0; mx < cols; mx++) {
      var mh = Math.floor(ridge[mx] || 2);
      var topY = rows - mh;
      for (var my = topY; my < rows; my++) {
        if (my < 0 || my >= rows) continue;
        if (my === topY) {
          var prevH = Math.floor(ridge[Math.max(0, mx - 1)] || mh);
          var nextH = Math.floor(ridge[Math.min(cols - 1, mx + 1)] || mh);
          var edgeCh = prevH < mh && nextH < mh ? '^' : prevH < mh ? '/' : nextH < mh ? '\\' : '_';
          grid.set(mx, my, edgeCh, RIDGE_COLORS[2]);
        } else {
          var ch2 = ((mx * 13 + my * 29) & 7) === 0 ? '.' : ((mx * 7 + my * 19) & 15) === 0 ? ':' : '#';
          grid.set(mx, my, ch2, my - topY < 2 ? RIDGE_COLORS[1] : RIDGE_COLORS[0]);
        }
      }
    }
  }

  function trigger() {
    flareBoost = Math.min(1.4, flareBoost + 0.85);
  }

  function reset() {
    stars = [];
    flareBoost = 0;
    seed = (Math.random() * 0x7fffffff) | 0;
    resize(cols, rows);
  }

  return {
    mode: 'aurora',
    monoColor: '#7af0cf',
    reset: reset,
    onResize: resize,
    step: step,
    draw: draw,
    trigger: trigger,
  };
}
