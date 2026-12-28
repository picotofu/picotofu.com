import { clamp } from '../utils.js';

export const meta = {
  id: 'snow',
  name: 'Snow',
  label: 'Snow',
  action: 'Gust',
};

var SNOW_PALETTE = ['#647691', '#8ba0bd', '#b4c6de', '#d8e5f5', '#f2f7ff'];
var SNOW_DRIFT_PALETTE = ['#7f95b2', '#a8bed8', '#cdddf0', '#ebf3fc'];
var SNOW_MONO_COLOR = '#dce8f7';

export function createSnowScene(options) {
  var cols = 100;
  var rows = 40;
  var flakes = [];
  var puffs = [];
  var accum = new Float32Array(0);
  var time = Math.random() * 1000;
  var gustLevel = 0;
  var gustDir = 1;
  var nextGustAt = time + 4 + Math.random() * 6;
  var basePhase = Math.random() * Math.PI * 2;
  var driftPhase = 0;

  function minAccumRows() {
    return Math.max(2, rows * 0.2);
  }

  function maxAccumRows() {
    return Math.max(minAccumRows() + 1, rows / 3);
  }

  function driftWaveAt(x) {
    return (
      Math.sin(x * 0.068 + basePhase - driftPhase) * 0.56 +
      Math.sin(x * 0.145 - basePhase * 0.7 + driftPhase * 0.43) * 0.28 +
      Math.sin(x * 0.29 + basePhase * 1.3 - driftPhase * 0.27) * 0.16
    );
  }

  function targetDriftAt(x, minR, maxR) {
    var mid = (minR + maxR) * 0.5;
    var amp = (maxR - minR) * 0.5;
    return clamp(mid + driftWaveAt(x) * amp * 0.96, minR, maxR);
  }

  function targetFlakeCount() {
    var squall = 0.78 + 0.38 * (0.5 + 0.5 * Math.sin(time * 0.11 + basePhase));
    var scale = Math.pow(Math.max(0.25, options.intensity), 1.35);
    return clamp(Math.floor(cols * rows * 0.036 * scale * squall), 24, 1150);
  }

  function makeFlake(randomY) {
    var depthRand = Math.random();
    var depth = depthRand < 0.45 ? 0 : depthRand < 0.8 ? 1 : 2;
    var glyph =
      depth === 0 ? (Math.random() < 0.65 ? '.' : ',') :
      depth === 1 ? (Math.random() < 0.55 ? '*' : '+') :
      (Math.random() < 0.5 ? '*' : Math.random() < 0.78 ? 'o' : '+');
    return {
      x: Math.random() * cols,
      y: randomY ? Math.random() * rows : -(Math.random() * 4),
      vy: depth === 0 ? 1.8 + Math.random() * 1.3 : depth === 1 ? 3.1 + Math.random() * 1.8 : 4.6 + Math.random() * 2.2,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 1.0 + Math.random() * 1.8,
      swayAmp: 0.6 + depth * 0.7,
      depth: depth,
      glyph: glyph,
    };
  }

  function spawnPuff(x, y, dir, strength) {
    if (puffs.length > 90) return;
    puffs.push({
      x: x,
      y: y,
      vx: dir * (7 + Math.random() * 14) * (0.7 + strength * 0.65),
      vy: -(0.8 + Math.random() * 2.8),
      life: 0.45 + Math.random() * 0.85,
      glyph: Math.random() < 0.45 ? '.' : Math.random() < 0.78 ? '~' : '\'',
    });
  }

  function resize(nextCols, nextRows) {
    var targetCols = Math.max(20, nextCols);
    var targetRows = Math.max(12, nextRows);
    if (accum.length === targetCols && targetCols === cols && targetRows === rows) {
      return;
    }
    var oldAccum = accum;
    var oldCols = cols;
    var oldRows = rows;
    cols = targetCols;
    rows = targetRows;
    accum = new Float32Array(cols);

    var minR = minAccumRows();
    var maxR = maxAccumRows();
    if (oldAccum.length > 0 && oldCols > 0 && oldRows > 0) {
      var colScale = cols / oldCols;
      var rowScale = rows / oldRows;
      for (var x = 0; x < cols; x++) {
        var src = Math.min(oldAccum.length - 1, Math.floor((x / cols) * oldCols));
        accum[x] = clamp(oldAccum[src] * rowScale, minR, maxR);
      }
      // Keep falling flakes & blown puffs evenly distributed across resized width/height
      for (var fi = 0; fi < flakes.length; fi++) {
        var fl = flakes[fi];
        fl.x = ((fl.x * colScale) % cols + cols) % cols;
        if (fl.y >= 0) fl.y = fl.y * rowScale;
      }
      for (var pi = 0; pi < puffs.length; pi++) {
        puffs[pi].x = puffs[pi].x * colScale;
        puffs[pi].y = puffs[pi].y * rowScale;
      }
    } else {
      // Seed rolling drifts matching the drifting target envelope across 1/5–1/3 screen
      for (var i = 0; i < cols; i++) {
        accum[i] = targetDriftAt(i, minR, maxR);
      }
    }

    var desired = targetFlakeCount();
    while (flakes.length < desired) {
      flakes.push(makeFlake(true));
    }
    if (flakes.length > desired) {
      flakes.length = desired;
    }
  }

  function trigger(explicitStrength) {
    gustDir = Math.random() < 0.5 ? -1 : 1;
    gustLevel = Math.min(1.6, Math.max(gustLevel, explicitStrength || 1.25));
    // Kick up immediate puffs from snow surface
    var count = Math.min(24, Math.floor(cols * 0.2));
    for (var i = 0; i < count; i++) {
      var cx = Math.floor(Math.random() * cols);
      if (accum[cx] > 0.35) {
        var sy = rows - accum[cx] - Math.random() * 0.8;
        spawnPuff(cx, sy, gustDir, gustLevel);
      }
    }
  }

  function step(dt) {
    time += dt;

    // Sync flake density when intensity slider changes
    var desired = targetFlakeCount();
    while (flakes.length < desired) flakes.push(makeFlake(false));
    if (flakes.length > desired) flakes.length = desired;

    // Occasional ambient wind gust
    if (time >= nextGustAt) {
      gustDir = Math.random() < 0.5 ? -1 : 1;
      gustLevel = Math.min(1.5, 0.65 + Math.random() * 0.75);
      nextGustAt = time + 5.5 + Math.random() * 8.5;
    }
    gustLevel = Math.max(0, gustLevel - dt * 0.28);

    var baseWind = (Math.sin(time * 0.38) * 1.1 + Math.sin(time * 0.91) * 0.6) * options.windStrength;
    var wind = baseWind + gustDir * gustLevel * (6.8 * Math.max(0.45, options.windStrength));
    var absWind = Math.abs(wind);
    var squall = 0.78 + 0.38 * (0.5 + 0.5 * Math.sin(time * 0.11 + basePhase));
    var minR = minAccumRows();
    var cap = maxAccumRows();
    var span = Math.max(0.5, cap - minR);
    // Slowly migrate the drift envelope with the prevailing wind
    driftPhase += (wind * 0.018 + 0.008) * dt;

    // Update falling snowflakes and deposit on ground buffer
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      var sway = Math.sin(time * f.swaySpeed + f.swayPhase) * f.swayAmp;
      var depthWindFactor = 0.55 + f.depth * 0.32;

      f.x += (wind * depthWindFactor + sway) * dt;
      f.y += f.vy * (0.6 + options.intensity * 0.48) * dt;

      // Wrap horizontally for continuous snowfall
      if (f.x < 0) f.x += cols;
      else if (f.x >= cols) f.x -= cols;

      var col = clamp(Math.floor(f.x), 0, cols - 1);
      var surfaceY = rows - accum[col];

      if (f.y >= surfaceY) {
        // Sheltered hollows below the drifting target catch more snow than exposed crests
        var targetH = targetDriftAt(col, minR, cap);
        var shelter = clamp(0.95 + (targetH - accum[col]) / span * 0.85, 0.25, 1.45);
        var stickFactor = clamp((1 - gustLevel * 0.5) * shelter, 0.15, 1.45);
        var deposit = (0.14 + f.depth * 0.08) * stickFactor * (0.85 + squall * 0.25);
        if (accum[col] < cap) {
          accum[col] = Math.min(cap, accum[col] + deposit);
        }
        flakes[i] = makeFlake(false);
      }
    }

    // Asymmetric wind-biased settling: hold steeper ridges on leeward side, soften windward
    var windDir = wind >= 0 ? 1 : -1;
    var threshL = windDir < 0 ? 0.62 : 1.05;
    var restL = windDir < 0 ? 0.38 : 0.72;
    var threshR = windDir > 0 ? 0.62 : 1.05;
    var restR = windDir > 0 ? 0.38 : 0.72;
    for (var s = 0; s < cols; s++) {
      var cur = accum[s];
      var leftIdx = s > 0 ? s - 1 : 0;
      var rightIdx = s < cols - 1 ? s + 1 : cols - 1;
      var diffL = cur - accum[leftIdx];
      var diffR = cur - accum[rightIdx];
      if (diffL > threshL) {
        var shiftL = (diffL - restL) * dt * 1.1;
        accum[s] -= shiftL;
        accum[leftIdx] = Math.min(cap, accum[leftIdx] + shiftL * 0.9);
      }
      if (diffR > threshR) {
        var shiftR = (diffR - restR) * dt * 1.1;
        accum[s] -= shiftR;
        accum[rightIdx] = Math.min(cap, accum[rightIdx] + shiftR * 0.9);
      }
    }

    // Wind erosion follows the drifting target envelope so ridges stay sculpted forever
    for (var e = 0; e < cols; e++) {
      var h = accum[e];
      var targetE = targetDriftAt(e, minR, cap);
      var overTarget = Math.max(0, h - targetE);
      var overNorm = clamp(overTarget / (span * 0.5), 0, 1.5);
      var heightExcess = clamp((h - minR) / span, 0, 1);
      var erodeRate =
        (overTarget * 0.28) +
        (absWind > 1.5 ? (absWind - 1.3) * 0.095 * (0.35 * heightExcess + 0.65 * overNorm) : 0);
      var eroded = erodeRate * dt;
      if (eroded > 0) {
        var nextH = Math.max(minR, h - eroded);
        var shed = h - nextH;
        accum[e] = nextH;
        var downwind = clamp(e + windDir, 0, cols - 1);
        if (shed > 0 && downwind !== e && accum[downwind] < cap) {
          accum[downwind] = Math.min(cap, accum[downwind] + shed * 0.35);
        }
        if (gustLevel > 0.16 && (overNorm > 0.15 || heightExcess > 0.45) && Math.random() < Math.min(0.45, gustLevel * 0.18 * (0.5 + overNorm))) {
          spawnPuff(e, rows - accum[e] - 0.4, windDir, gustLevel);
        }
      }
    }

    // Update wind-swept drifting snow puffs
    var alivePuffs = [];
    for (var p = 0; p < puffs.length; p++) {
      var pf = puffs[p];
      pf.life -= dt;
      if (pf.life <= 0) continue;
      pf.vx += (wind * 2.2 - pf.vx * 0.6) * dt;
      pf.vy += 1.6 * dt;
      pf.x += pf.vx * dt;
      pf.y += pf.vy * dt;
      if (pf.x >= 0 && pf.x < cols && pf.y >= 0 && pf.y < rows) {
        alivePuffs.push(pf);
      }
    }
    puffs = alivePuffs;
  }

  // Non-repeating bit-mixed integer hash so snowbank grain never tiles into stripes
  var textureSeed = (Math.random() * 0x7fffffff) | 0;
  function cellNoise(x, y, salt) {
    var h = Math.imul(x + 374761393, 668265263);
    h = Math.imul(h ^ Math.imul(y + 1442695041, 2246822519), 3266489917);
    h ^= textureSeed + Math.imul(salt || 0, 374761393);
    h ^= h >>> 15;
    h = Math.imul(h, 2246822519);
    h ^= h >>> 13;
    return (h >>> 0) / 4294967296;
  }

  function draw(grid) {
    grid.clear();

    // Falling flakes
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      var gx = Math.floor(f.x);
      var gy = Math.floor(f.y);
      if (gy < 0 || gy >= rows || gx < 0 || gx >= cols) continue;
      var colIdx = f.depth === 0 ? (Math.random() < 0.5 ? 0 : 1) : f.depth === 1 ? 2 : (Math.random() < 0.5 ? 3 : 4);
      grid.set(gx, gy, f.glyph, SNOW_PALETTE[colIdx]);
    }

    // Accumulated snow drifts on the ground (organic, non-repeating grain)
    for (var x = 0; x < cols; x++) {
      var h = accum[x];
      if (h < 0.18) continue;
      var fullRows = Math.floor(h);
      var frac = h - fullRows;
      var topY = rows - fullRows - 1;

      if (frac >= 0.18 && topY >= 0 && topY < rows) {
        var cNoise = cellNoise(x, fullRows, 11);
        var crest =
          frac > 0.72 ? (cNoise < 0.45 ? '~' : cNoise < 0.78 ? '-' : '=') :
          frac > 0.45 ? (cNoise < 0.42 ? '_' : cNoise < 0.76 ? '.' : '~') :
          (cNoise < 0.55 ? '.' : cNoise < 0.85 ? ',' : '\'');
        grid.set(x, topY, crest, SNOW_DRIFT_PALETTE[cNoise > 0.82 ? 2 : 3]);
      }

      // Gentle horizontal undulation so depth bands feather organically instead of striping
      var strataBias =
        Math.sin(x * 0.19 + (textureSeed & 31)) * 0.85 +
        Math.sin(x * 0.43 - (textureSeed & 15)) * 0.45;

      for (var r = 0; r < fullRows; r++) {
        var gy2 = rows - 1 - r;
        if (gy2 < 0 || gy2 >= rows) continue;
        var depthFromTop = fullRows - 1 - r;
        var n = cellNoise(x, r, 1);
        var n2 = cellNoise(x, r, 2);
        var effDepth = depthFromTop + (n2 - 0.5) * 2.1 + strataBias * 0.55;
        // Slow subtle glint on a small fraction of snow crystals
        var twinklePhase = Math.sin(time * (0.7 + n2 * 1.1) + n * 47.0);
        var glint = twinklePhase > 0.965 && n2 > 0.62;

        var ch;
        var colorIdx;
        if (depthFromTop === 0) {
          if (frac < 0.18) {
            ch = n < 0.36 ? '~' : n < 0.68 ? '_' : n < 0.88 ? '-' : '=';
          } else {
            ch = n < 0.30 ? '~' : n < 0.56 ? '=' : n < 0.78 ? '_' : n < 0.92 ? '-' : '*';
          }
          colorIdx = glint ? 3 : (n2 < 0.2 ? 2 : 3);
        } else if (effDepth < 2.2) {
          ch = glint ? '*' : n < 0.22 ? '~' : n < 0.44 ? '+' : n < 0.64 ? '.' : n < 0.82 ? '=' : (n < 0.93 ? ':' : '\'');
          colorIdx = glint ? 3 : (n2 < 0.35 ? 1 : 2);
        } else if (effDepth < 5.0) {
          ch = glint ? '\'' : n < 0.24 ? '.' : n < 0.45 ? ':' : n < 0.60 ? ',' : n < 0.72 ? ';' : n < 0.82 ? '~' : n < 0.90 ? '=' : ' ';
          colorIdx = glint ? 2 : (n2 < 0.28 ? 0 : n2 < 0.82 ? 1 : 2);
        } else {
          var fracDepth = depthFromTop / Math.max(1, fullRows);
          ch = n < 0.26 ? '.' : n < 0.44 ? ',' : n < 0.58 ? ':' : n < 0.68 ? ';' : n < 0.74 ? '-' : ' ';
          colorIdx = fracDepth < 0.72 && n2 > 0.58 ? 1 : 0;
        }
        if (ch !== ' ') {
          grid.set(x, gy2, ch, SNOW_DRIFT_PALETTE[colorIdx]);
        }
      }
    }

    // Drifting snow puffs blown off the drifts
    for (var p = 0; p < puffs.length; p++) {
      var pf = puffs[p];
      var pc = pf.life > 0.45 ? SNOW_PALETTE[4] : pf.life > 0.22 ? SNOW_PALETTE[2] : SNOW_PALETTE[0];
      grid.set(Math.floor(pf.x), Math.floor(pf.y), pf.glyph, pc);
    }
  }

  function reset() {
    flakes = [];
    puffs = [];
    accum = new Float32Array(0);
    basePhase = Math.random() * Math.PI * 2;
    driftPhase = 0;
    textureSeed = (Math.random() * 0x7fffffff) | 0;
    resize(cols, rows);
  }

  return {
    mode: 'snow',
    monoColor: SNOW_MONO_COLOR,
    reset: reset,
    onResize: resize,
    step: step,
    draw: draw,
    trigger: function () { trigger(1.35); },
  };
}
