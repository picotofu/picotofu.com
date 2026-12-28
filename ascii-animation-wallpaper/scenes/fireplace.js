import { clamp } from '../utils.js';

export const meta = {
  id: 'fireplace',
  name: 'Fireplace',
  label: 'Heat',
  action: 'Stoke',
};

var FLAME_RAMP = ' .\'`^",:;~+!i?][}{()|/*tfjrxnuvcz#MW&8%B@';
var HEAT_PALETTE = [
  '#080706', '#1a0c0a', '#2f110b', '#4c150c', '#701c0d',
  '#99290e', '#c43c0e', '#e65c14', '#ff7b1c', '#ff9d2b',
  '#ffbd44', '#ffda75', '#fff0b8', '#fffbe6',
];

export function createFireplaceScene(options) {
  var cols = options.cols;
  var rows = options.rows;
  var simW = cols;
  var simH = rows;
  var simOffsetX = 0;
  var simOffsetY = 0;
  var heat = new Float32Array(0);
  var sparks = [];
  var time = Math.random() * 1000;
  var stokeBoost = 0;
  var nextPopAt = time + 1.5 + Math.random() * 3.5;

  function computeLayout() {
    cols = options.cols;
    rows = options.rows;
    simOffsetX = 0;
    simOffsetY = 0;
    simW = cols;
    simH = rows;
  }

  function idx(x, y) {
    return y * simW + x;
  }

  function spawnSpark(x, y, strength) {
    if (sparks.length > 110) return;
    sparks.push({
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 9,
      vy: -(6 + Math.random() * 9) * (0.8 + strength * 0.35),
      life: 0.45 + Math.random() * 0.95,
      glyph: Math.random() < 0.45 ? '*' : Math.random() < 0.7 ? '.' : '\'',
    });
  }

  function seedFuelBed(effIntensity, wind) {
    var baseY = simH - 1;
    var center = (simW - 1) * 0.5 + wind * 1.6;
    var halfSpan = simW * 0.42;

    for (var x = 0; x < simW; x++) {
      var dist = Math.abs(x - center) / halfSpan;
      var dome = Math.max(0, 1 - dist * dist);

      var wave =
        Math.sin(time * 5.2 + x * 0.43) * 0.14 +
        Math.sin(time * 8.7 - x * 0.27) * 0.10 +
        Math.sin(time * 2.1 + x * 0.14) * 0.08;

      var noise = (Math.random() - 0.28) * 0.38;
      var fuel = clamp((dome * 1.08 + wave + noise) * effIntensity, 0, 1.85);

      heat[idx(x, baseY)] = Math.max(heat[idx(x, baseY)] * 0.25, fuel);

      if (simH > 2) {
        var lower = clamp(fuel * (0.78 + Math.random() * 0.28), 0, 1.65);
        heat[idx(x, baseY - 1)] = Math.max(heat[idx(x, baseY - 1)] * 0.3, lower);
      }

      if (dome > 0.3 && Math.random() < Math.min(0.18, 0.018 * effIntensity)) {
        spawnSpark(x, baseY - 1, effIntensity);
      }
    }
  }

  function step(dt) {
    time += dt;
    stokeBoost = Math.max(0, stokeBoost - dt * 0.38);

    var breathe =
      Math.sin(time * 0.47) * 0.07 +
      Math.sin(time * 1.13) * 0.04 +
      Math.sin(time * 2.71) * 0.02;

    if (time >= nextPopAt) {
      stokeBoost = Math.min(0.42, stokeBoost + 0.16 + Math.random() * 0.16);
      var burstX = simW * (0.3 + Math.random() * 0.4);
      for (var s = 0; s < 3 + Math.floor(Math.random() * 4); s++) {
        spawnSpark(burstX + (Math.random() - 0.5) * 8, simH - 2, 1.2);
      }
      nextPopAt = time + 1.8 + Math.random() * 4.5;
    }

    var effIntensity = clamp(options.intensity * 0.95 + breathe + stokeBoost, 0.25, 2.55);
    var wind =
      (Math.sin(time * 0.62) * 0.6 + Math.sin(time * 1.73) * 0.4) *
      options.windStrength;

    seedFuelBed(effIntensity, wind);

    var coolingBase = 0.042 / Math.max(0.32, Math.pow(effIntensity, 0.85));
    for (var y = 0; y < simH - 1; y++) {
      var heightFrac = 1 - y / simH;
      for (var x = 0; x < simW; x++) {
        var jitter = (Math.random() - 0.5) * 2.1;
        var pullX = Math.round(x - wind * (0.35 + heightFrac * 0.65) + jitter);
        var srcX = clamp(pullX, 0, simW - 1);
        var srcY = y + 1;

        var below = heat[idx(srcX, srcY)];
        var left = heat[idx(Math.max(0, srcX - 1), srcY)];
        var right = heat[idx(Math.min(simW - 1, srcX + 1), srcY)];
        var blended = below * 0.58 + left * 0.21 + right * 0.21;

        var edgeNorm = Math.abs(x - (simW - 1) * 0.5) / (simW * 0.5);
        var edgeCool = edgeNorm * edgeNorm * 0.055;
        var cool = coolingBase + edgeCool + Math.random() * 0.055;

        heat[idx(x, y)] = Math.max(0, blended - cool);
      }
    }

    var alive = [];
    for (var i = 0; i < sparks.length; i++) {
      var sp = sparks[i];
      sp.life -= dt;
      if (sp.life <= 0) continue;
      sp.vx += (wind * 2.4 + (Math.random() - 0.5) * 8) * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      if (sp.x >= 0 && sp.x < simW && sp.y >= 0 && sp.y < simH) {
        alive.push(sp);
      }
    }
    sparks = alive;
  }

  function reset() {
    computeLayout();
    heat = new Float32Array(simW * simH);
    sparks = [];
    for (var i = 0; i < 24; i++) {
      step(0.05);
    }
  }


  function draw(grid) {
    grid.clear();
      for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var inFire =
          x >= simOffsetX &&
          x < simOffsetX + simW &&
          y >= simOffsetY &&
          y < simOffsetY + simH;

        if (inFire) {
          var fx = x - simOffsetX;
          var fy = y - simOffsetY;
          var h = heat[idx(fx, fy)];

          if (h >= 0.045) {
            var rampIdx = clamp(Math.floor(h * (FLAME_RAMP.length - 1)), 0, FLAME_RAMP.length - 1);
            var palIdx = clamp(Math.floor(h * (HEAT_PALETTE.length - 1)), 1, HEAT_PALETTE.length - 1);
            grid.set(x, y, FLAME_RAMP.charAt(rampIdx), HEAT_PALETTE[palIdx]);
          }
        }
      }
    }

    for (var s = 0; s < sparks.length; s++) {
      var sp = sparks[s];
      var sx = Math.round(sp.x) + simOffsetX;
      var sy = Math.round(sp.y) + simOffsetY;
      if (sx >= simOffsetX && sx < simOffsetX + simW && sy >= simOffsetY && sy < simOffsetY + simH) {
        var spCol = sp.life > 0.45 ? '#fff0b8' : sp.life > 0.22 ? '#ff9d2b' : '#c43c0e';
        grid.set(sx, sy, sp.glyph, spCol);
      }
    }
  }

  function trigger() {
    stokeBoost = Math.min(0.65, stokeBoost + 0.35);
    for (var i = 0; i < 8; i++) {
      spawnSpark(simW * (0.25 + Math.random() * 0.5), simH - 2, 1.35);
    }
  }

  reset();

  return {
    mode: 'fireplace',
    monoColor: '#ffbe73',
    reset: reset,
    onResize: function () {},
    step: step,
    draw: draw,
    trigger: trigger,
  };
}
