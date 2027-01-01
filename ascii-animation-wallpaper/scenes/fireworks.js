import { clamp } from '../utils.js';

export const meta = {
  id: 'fireworks',
  name: 'Fireworks',
  label: 'Burst',
  action: 'Launch',
};

function hslToRgb(h, s, l) {
  var c = (1 - Math.abs(2 * l - 1)) * s;
  var hp = ((h % 360) + 360) % 360 / 60;
  var x = c * (1 - Math.abs((hp % 2) - 1));
  var r = 0, g = 0, b = 0;
  if (hp < 1) { r = c; g = x; }
  else if (hp < 2) { r = x; g = c; }
  else if (hp < 3) { g = c; b = x; }
  else if (hp < 4) { g = x; b = c; }
  else if (hp < 5) { r = x; b = c; }
  else { r = c; b = x; }
  var m = l - c * 0.5;
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

function rgbToHex(rgb) {
  var hex = '#';
  for (var i = 0; i < 3; i++) {
    var s = clamp(rgb[i], 0, 255).toString(16);
    hex += s.length < 2 ? '0' + s : s;
  }
  return hex;
}

function makeColorRamp(hue) {
  var sat = 0.85 + Math.random() * 0.14;
  var core = rgbToHex(hslToRgb(hue, sat * 0.35, 0.92));
  var bright = rgbToHex(hslToRgb(hue, sat, 0.72));
  var mid = rgbToHex(hslToRgb(hue, sat, 0.54));
  var dim = rgbToHex(hslToRgb(hue, sat * 0.85, 0.30));
  var rgb = hslToRgb(hue, sat, 0.62);
  return { hue: hue, colors: [core, bright, mid, dim], rgb: rgb };
}

export function createFireworksScene(options) {
  var cols = 100;
  var rows = 40;
  var stars = [];
  var rockets = [];
  var particles = [];
  var time = Math.random() * 1000;
  var nextLaunchAt = time + 0.4;
  var glowAlpha = 0;
  var glowRgb = [255, 190, 120];

  var STAR_COLORS = ['#324059', '#4f6488', '#839ec7', '#cdddf5'];
  var ROCKET_TRAIL = ['#fff6cc', '#ffd180', '#c47b45', '#5c3c28'];
  var BURST_GLYPHS = ['*', '+', 'o', '.', '\''];

  function targetStarCount() {
    return clamp(Math.floor(cols * rows * 0.016), 36, 170);
  }

  function makeStar() {
    var b = Math.random();
    return {
      x: Math.random() * cols,
      y: Math.random() * (rows * 0.88),
      phase: Math.random() * Math.PI * 2,
      speed: 0.55 + Math.random() * 1.9,
      bright: b,
      glyph: b > 0.86 ? '+' : b > 0.42 ? '.' : '\'',
    };
  }

  function launchRocket(forceX) {
    if (rockets.length >= 16) return;
    var x = typeof forceX === 'number'
      ? forceX
      : cols * (0.12 + Math.random() * 0.76);
    var targetY = rows * (0.16 + Math.random() * 0.36);
    var hue = Math.random() * 360;
    var styleRand = Math.random();
    var style =
      styleRand < 0.42 ? 'peony' :
      styleRand < 0.64 ? 'ring' :
      styleRand < 0.82 ? 'willow' :
      'double';
    rockets.push({
      x: x,
      y: rows - 1,
      vx: (Math.random() - 0.5) * 4.5,
      vy: -(rows * (0.62 + Math.random() * 0.24)),
      targetY: targetY,
      hue: hue,
      style: style,
      trail: [],
    });
  }

  function spawnBurst(x, y, hue, style) {
    var primary = makeColorRamp(hue);
    var secondary = makeColorRamp((hue + 110 + Math.random() * 140) % 360);
    glowRgb = primary.rgb;
    glowAlpha = Math.min(0.09, glowAlpha + 0.065);

    var scale = clamp(0.8 + options.intensity * 0.14, 0.75, 1.3);
    var count =
      style === 'ring' ? Math.floor(26 * scale) :
      style === 'double' ? Math.floor(42 * scale) :
      style === 'willow' ? Math.floor(34 * scale) :
      Math.floor(38 * scale);

    var maxSpeed = Math.min(cols, rows * 1.9) * (0.28 + Math.random() * 0.14);

    if (particles.length > 620) {
      particles.splice(0, particles.length - 500);
    }

    for (var i = 0; i < count; i++) {
      var isInner = style === 'double' && i >= Math.floor(count * 0.58);
      var groupCount = style === 'double'
        ? (isInner ? count - Math.floor(count * 0.58) : Math.floor(count * 0.58))
        : count;
      var idx = style === 'double' && isInner ? i - Math.floor(count * 0.58) : i;

      var angle = (idx / Math.max(1, groupCount)) * Math.PI * 2 + (Math.random() - 0.5) * (style === 'ring' ? 0.08 : 0.34);
      var speedFrac =
        style === 'ring' ? (0.94 + Math.random() * 0.12) :
        isInner ? (0.46 + Math.random() * 0.14) :
        style === 'willow' ? (0.48 + Math.random() * 0.52) :
        (0.32 + Math.random() * 0.74);

      var speed = maxSpeed * speedFrac;
      var ramp = isInner ? secondary : primary;
      var lifeBase = style === 'willow' ? 1.55 : 0.95;

      particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.56,
        drag: style === 'willow' ? 1.35 : 1.9,
        gravity: style === 'willow' ? 6.8 : 4.6,
        life: lifeBase + Math.random() * 0.75,
        maxLife: lifeBase + 0.75,
        colors: ramp.colors,
        twinkle: Math.random() < 0.35,
        twinklePhase: Math.random() * Math.PI * 2,
        prev: [],
      });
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
        stars[i].y = clamp(stars[i].y * sy, 0, rows * 0.88);
      }
      for (var r = 0; r < rockets.length; r++) {
        rockets[r].x = clamp(rockets[r].x * sx, 1, cols - 2);
        rockets[r].y = clamp(rockets[r].y * sy, 0, rows - 1);
        rockets[r].targetY = clamp(rockets[r].targetY * sy, 2, rows * 0.6);
        for (var rt = 0; rt < rockets[r].trail.length; rt++) {
          rockets[r].trail[rt].x *= sx;
          rockets[r].trail[rt].y *= sy;
        }
      }
      for (var p = 0; p < particles.length; p++) {
        particles[p].x *= sx;
        particles[p].y *= sy;
        for (var pt = 0; pt < particles[p].prev.length; pt++) {
          particles[p].prev[pt].x *= sx;
          particles[p].prev[pt].y *= sy;
        }
      }
    }

    var desired = targetStarCount();
    while (stars.length < desired) stars.push(makeStar());
    if (stars.length > desired) stars.length = desired;

    // Seed an opening launch so frame 1 comes alive quickly
    if (rockets.length === 0 && particles.length === 0) {
      launchRocket(cols * 0.34);
      launchRocket(cols * 0.66);
      spawnBurst(cols * 0.5, rows * 0.32, Math.random() * 360, 'peony');
    }
  }

  function step(dt) {
    time += dt;
    glowAlpha = Math.max(0, glowAlpha - dt * 0.085);

    if (time >= nextLaunchAt) {
      launchRocket();
      if (options.intensity > 1.75 && Math.random() < 0.45) {
        launchRocket();
      }
      var cadence = clamp(2.1 / Math.pow(Math.max(0.25, options.intensity), 1.45), 0.25, 5.5);
      nextLaunchAt = time + cadence * (0.6 + Math.random() * 0.8);
    }

    var wind = Math.sin(time * 0.34) * 1.15 * options.windStrength;

    // Update rising rockets
    var aliveRockets = [];
    for (var r = 0; r < rockets.length; r++) {
      var rk = rockets[r];
      rk.trail.push({ x: rk.x, y: rk.y });
      if (rk.trail.length > 5) rk.trail.shift();

      rk.vx += wind * 0.35 * dt;
      rk.vy += 9.0 * dt;
      rk.x += rk.vx * dt;
      rk.y += rk.vy * dt;

      if (rk.y <= rk.targetY || rk.vy >= -2.5) {
        spawnBurst(rk.x, rk.y, rk.hue, rk.style);
      } else {
        aliveRockets.push(rk);
      }
    }
    rockets = aliveRockets;

    // Update burst embers
    var aliveParticles = [];
    for (var p = 0; p < particles.length; p++) {
      var pt = particles[p];
      pt.life -= dt;
      if (pt.life <= 0) continue;

      pt.prev.push({ x: pt.x, y: pt.y });
      if (pt.prev.length > 3) pt.prev.shift();

      var damp = Math.exp(-pt.drag * dt);
      pt.vx = pt.vx * damp + wind * 0.55 * dt;
      pt.vy = pt.vy * damp + pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;

      if (pt.x >= -4 && pt.x < cols + 4 && pt.y >= -4 && pt.y < rows + 4) {
        aliveParticles.push(pt);
      }
    }
    particles = aliveParticles;
  }

  function draw(grid) {
    grid.clear();

    // Subtle twinkling background stars
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var tw = 0.5 + 0.5 * Math.sin(time * s.speed + s.phase);
      if (tw < 0.24 && s.bright < 0.68) continue;
      var ci = clamp(Math.floor((s.bright * 0.6 + tw * 0.4) * STAR_COLORS.length), 0, STAR_COLORS.length - 1);
      grid.set(Math.floor(s.x), Math.floor(s.y), s.glyph, STAR_COLORS[ci]);
    }

    // Rising rocket shells & warm trails
    for (var r = 0; r < rockets.length; r++) {
      var rk = rockets[r];
      for (var t = 0; t < rk.trail.length; t++) {
        var tr = rk.trail[t];
        var tx = Math.round(tr.x);
        var ty = Math.round(tr.y);
        if (tx >= 0 && tx < cols && ty >= 0 && ty < rows) {
          var tIdx = clamp(rk.trail.length - 1 - t, 0, ROCKET_TRAIL.length - 1);
          grid.set(tx, ty, tIdx < 2 ? '|' : '.', ROCKET_TRAIL[tIdx]);
        }
      }
      var rx = Math.round(rk.x);
      var ry = Math.round(rk.y);
      if (rx >= 0 && rx < cols && ry >= 0 && ry < rows) {
        grid.set(rx, ry, '^', '#fff8d6');
      }
    }

    // Burst particles & fading ember tails
    for (var p = 0; p < particles.length; p++) {
      var pt = particles[p];
      var lifeFrac = clamp(pt.life / pt.maxLife, 0, 1);

      if (pt.twinkle && lifeFrac < 0.55) {
        var blink = Math.sin(time * 24 + pt.twinklePhase);
        if (blink < -0.25) continue;
      }

      // Faint trailing wake
      for (var q = 0; q < pt.prev.length; q++) {
        var pv = pt.prev[q];
        var px = Math.round(pv.x);
        var py = Math.round(pv.y);
        if (px >= 0 && px < cols && py >= 0 && py < rows) {
          var tailCol = q === 0 ? pt.colors[3] : pt.colors[2];
          grid.set(px, py, q === 0 ? '.' : ':', tailCol);
        }
      }

      var gx = Math.round(pt.x);
      var gy = Math.round(pt.y);
      if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) continue;

      var cIdx =
        lifeFrac > 0.78 ? 0 :
        lifeFrac > 0.50 ? 1 :
        lifeFrac > 0.24 ? 2 :
        3;
      var gIdx =
        lifeFrac > 0.76 ? 0 :
        lifeFrac > 0.52 ? 1 :
        lifeFrac > 0.32 ? 2 :
        lifeFrac > 0.14 ? 3 :
        4;
      grid.set(gx, gy, BURST_GLYPHS[gIdx], pt.colors[cIdx]);
    }
  }

  function trigger() {
    var count = 2 + Math.floor(Math.random() * 2);
    for (var i = 0; i < count; i++) {
      launchRocket(cols * (0.2 + Math.random() * 0.6));
    }
  }

  function getSkyTint() {
    if (glowAlpha <= 0.005) return null;
    return 'rgba(' + glowRgb[0] + ', ' + glowRgb[1] + ', ' + glowRgb[2] + ', ' + glowAlpha.toFixed(3) + ')';
  }

  function reset() {
    stars = [];
    rockets = [];
    particles = [];
    glowAlpha = 0;
    nextLaunchAt = time + 0.5;
    resize(cols, rows);
  }

  return {
    mode: 'fireworks',
    monoColor: '#ffe0a8',
    reset: reset,
    onResize: resize,
    step: step,
    draw: draw,
    trigger: trigger,
    getSkyTint: getSkyTint,
  };
}
