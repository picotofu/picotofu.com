import { clamp } from '../utils.js';

export const meta = {
  id: 'ocean',
  name: 'Ocean',
  label: 'Swell',
  action: 'Wave',
};

export function createOceanScene(options) {
  var cols = 100;
  var rows = 40;
  var stars = [];
  var time = Math.random() * 1000;
  var swellBoost = 0;

  var WATER_COLORS = ['#112540', '#1a395e', '#265080', '#3d70a6', '#729ed1'];
  var MOON_GLINT_COLORS = ['#8fb3de', '#c2daf7', '#eff6ff'];

  function resize(nextCols, nextRows) {
    var tc = Math.max(20, nextCols);
    var tr = Math.max(12, nextRows);
    if (stars.length > 0 && tc === cols && tr === rows) return;
    var oc = cols;
    var or = rows;
    cols = tc;
    rows = tr;
    var skyRows = Math.max(4, Math.floor(rows * 0.36));
    if (stars.length > 0 && oc > 0 && or > 0) {
      var sx = cols / oc;
      var sy = rows / or;
      for (var i = 0; i < stars.length; i++) {
        stars[i].x = ((stars[i].x * sx) % cols + cols) % cols;
        stars[i].y = clamp(stars[i].y * sy, 0, skyRows - 1);
      }
    }
    var desired = clamp(Math.floor(cols * skyRows * 0.025), 24, 140);
    while (stars.length < desired) {
      stars.push({
        x: Math.random() * cols,
        y: Math.random() * skyRows,
        phase: Math.random() * Math.PI * 2,
        glyph: Math.random() < 0.75 ? '.' : '+',
      });
    }
    if (stars.length > desired) stars.length = desired;
  }

  function step(dt) {
    time += dt * (0.55 + options.intensity * 0.72);
    swellBoost = Math.max(0, swellBoost - dt * 0.4);
  }

  function draw(grid) {
    grid.clear();
    var horizonY = Math.floor(rows * 0.37);
    var moonX = Math.floor(cols * 0.68);
    var moonY = Math.max(2, Math.floor(horizonY * 0.46));

    // Quiet night sky stars
    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      var tw = 0.5 + 0.5 * Math.sin(time * 1.1 + st.phase);
      if (tw > 0.25) {
        grid.set(Math.floor(st.x), Math.floor(st.y), st.glyph, tw > 0.78 ? '#b8d0f0' : '#4a6285');
      }
    }

    // Moon & soft halo
    var moonArt = [
      ' .---. ',
      '/     \\',
      '|  o  |',
      '\\     /',
      ' \'---\' ',
    ];
    var artStartX = moonX - 3;
    var artStartY = moonY - 2;
    for (var my = 0; my < moonArt.length; my++) {
      var rowStr = moonArt[my];
      for (var mx = 0; mx < rowStr.length; mx++) {
        var ch = rowStr.charAt(mx);
        if (ch === ' ') continue;
        var gx = artStartX + mx;
        var gy = artStartY + my;
        if (gy >= 0 && gy < horizonY && gx >= 0 && gx < cols) {
          grid.set(gx, gy, ch === 'o' ? 'O' : ch, ch === 'o' ? '#ffffff' : '#dbe8fc');
        }
      }
    }

    // Horizon line
    for (var hx = 0; hx < cols; hx++) {
      var nearMoon = Math.abs(hx - moonX) < 5;
      grid.set(hx, horizonY, nearMoon ? '~' : '-', nearMoon ? '#9bbde8' : '#1b3556');
    }

    // Coherent perspective ocean swells rolling toward shore (zero row phase scrambling)
    var waterRows = Math.max(4, rows - horizonY - 1);
    var shoreRows = Math.max(2, Math.floor(waterRows * 0.18));
    var ampBoost = clamp(0.6 + options.intensity * 0.48 + swellBoost * 0.45, 0.6, 2.1);
    var tWave = time % (Math.PI * 200);
    var driftX = Math.sin(tWave * 0.28) * 1.4;

    for (var y = horizonY + 1; y < rows; y++) {
      var depthFrac = (y - horizonY) / waterRows; // 0 at horizon, 1 at bottom
      var isShore = y >= rows - shoreRows;
      // Nonlinear perspective spacing: tight lines near horizon, broad rolling swells near viewer
      var persp = Math.pow(depthFrac, 0.62);
      var reflectHalfW = 2.5 + depthFrac * (cols * 0.12);

      for (var x = 0; x < cols; x++) {
        // Gentle lateral curve keeps wave lines horizontal yet alive
        var curve = Math.sin(x * 0.06 + tWave * 0.32 + persp * 2.1) * (0.85 + 0.35 * ampBoost);
        var primary = Math.sin(persp * 22.0 - tWave * 1.75 + curve);
        var secondary = Math.sin(persp * 13.0 - tWave * 1.15 - x * 0.045 + driftX) * 0.35;
        var wave = (primary * 0.72 + secondary) * (0.65 + ampBoost * 0.35);

        // Smooth rolling shore surf run-up at the bottom
        if (isShore) {
          var shoreDist = (rows - 1 - y) / Math.max(1, shoreRows - 1); // 0 bottom, 1 inner edge
          var surfCrest = 0.48 + 0.42 * Math.sin(tWave * 1.4 + Math.sin(x * 0.07 + tWave * 0.35) * 1.2);
          var foamLevel = surfCrest + (ampBoost - 1) * 0.2 - shoreDist * 0.92;
          if (foamLevel > 0.05) {
            var fCh = foamLevel > 0.5 ? '=' : foamLevel > 0.3 ? '~' : foamLevel > 0.15 ? ':' : '.';
            grid.set(x, y, fCh, foamLevel > 0.32 ? '#e2f0ff' : '#7ba8d6');
            continue;
          }
        }

        // Moon reflection shimmering cleanly across crests under the moon
        var distMoon = Math.abs(x - (moonX + Math.sin(tWave * 0.7 + persp * 9.0) * (1.1 + depthFrac * 2.2)));
        if (distMoon < reflectHalfW) {
          var refStrength = (1 - distMoon / reflectHalfW) * (0.48 + wave * 0.42);
          if (refStrength > 0.24) {
            var rCh = refStrength > 0.72 ? '=' : refStrength > 0.48 ? '~' : refStrength > 0.32 ? '-' : '.';
            var rCi = refStrength > 0.7 ? 2 : refStrength > 0.44 ? 1 : 0;
            grid.set(x, y, rCh, MOON_GLINT_COLORS[rCi]);
            continue;
          }
        }

        // Layered swell crests & troughs
        var crestThresh = clamp(0.68 - (ampBoost - 1) * 0.22, 0.36, 0.78);
        if (wave > crestThresh) {
          grid.set(x, y, ampBoost > 1.55 && wave > crestThresh + 0.38 ? '=' : '~', WATER_COLORS[depthFrac > 0.55 ? 4 : 3]);
        } else if (wave > 0.18) {
          grid.set(x, y, depthFrac > 0.5 ? '~' : '-', WATER_COLORS[2]);
        } else if (wave > -0.25) {
          grid.set(x, y, '-', WATER_COLORS[1]);
        } else {
          var th = Math.imul(x + 374761393, 668265263) ^ Math.imul(y + 1442695041, 2246822519);
          th = Math.imul(th ^ (th >>> 13), 3266489917);
          if (((th >>> 0) & 7) === 0) {
            grid.set(x, y, '.', WATER_COLORS[0]);
          }
        }
      }
    }
  }

  function trigger() {
    swellBoost = Math.min(1.2, swellBoost + 0.85);
  }

  function reset() {
    stars = [];
    swellBoost = 0;
    resize(cols, rows);
  }

  return {
    mode: 'ocean',
    monoColor: '#a6c8f0',
    reset: reset,
    onResize: resize,
    step: step,
    draw: draw,
    trigger: trigger,
  };
}
