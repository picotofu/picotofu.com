import { clamp } from '../utils.js';

export const meta = {
  id: 'fireworks',
  name: 'Fireworks',
  label: 'Burst',
  action: 'Launch',
};

var BURST_TYPES = [
  'peony',
  'peony',
  'chrysanthemum',
  'chrysanthemum',
  'pistil',
  'willow',
  'palm',
  'waterfall',
  'brocade',
  'ring',
  'comet',
  'crossette',
  'multibreak',
  'fish',
  'dragonegg',
];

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

function makeColorRamp(hue, satBoost) {
  var sat = clamp((satBoost || 0.86) + Math.random() * 0.14, 0.25, 1.0);
  var core = rgbToHex(hslToRgb(hue, sat * 0.32, 0.93));
  var bright = rgbToHex(hslToRgb(hue, sat, 0.72));
  var mid = rgbToHex(hslToRgb(hue, sat, 0.54));
  var dim = rgbToHex(hslToRgb(hue, sat * 0.85, 0.30));
  var rgb = hslToRgb(hue, sat, 0.62);
  return { hue: hue, colors: [core, bright, mid, dim], rgb: rgb };
}

function makeMetallicRamp(isGold) {
  return isGold
    ? { hue: 42, colors: ['#fffbe0', '#ffd97a', '#d99838', '#7d4f16'], rgb: [255, 210, 120] }
    : { hue: 215, colors: ['#ffffff', '#dce8ff', '#99b3d9', '#4d6080'], rgb: [215, 230, 255] };
}

export function createFireworksScene(options) {
  var cols = 100;
  var rows = 40;
  var stars = [];
  var rockets = [];
  var particles = [];
  var pendingBreaks = [];
  var time = Math.random() * 1000;
  var nextLaunchAt = time + 0.4;
  var glowAlpha = 0;
  var glowRgb = [255, 190, 120];
  var maxParticles = 780;

  var STAR_COLORS = ['#2e3b52', '#495d80', '#7e99c2', '#c8daf2'];
  var ROCKET_TRAIL = ['#fff6cc', '#ffd180', '#c47b45', '#5c3c28'];
  var BURST_GLYPHS = ['*', '+', 'o', '.', '\''];

  function targetStarCount() {
    return clamp(Math.floor(cols * rows * 0.0085), 18, 90);
  }

  function makeStar() {
    var b = Math.random();
    var drifter = Math.random() < 0.65;
    return {
      x: Math.random() * cols,
      y: Math.random() * (rows * 0.86),
      phase: Math.random() * Math.PI * 2,
      // Slow 8–18s full fade cycle for relocating stars; gentler for anchors
      speed: drifter ? (0.35 + Math.random() * 0.42) : (0.55 + Math.random() * 1.15),
      bright: b,
      glyph: b > 0.88 ? '+' : b > 0.45 ? '.' : '\'',
      drifter: drifter,
      wasHidden: false,
    };
  }

  function pushParticle(p) {
    if (particles.length >= maxParticles) {
      particles.shift();
    }
    p.prev = [];
    particles.push(p);
  }

  function pickStyle() {
    return BURST_TYPES[Math.floor(Math.random() * BURST_TYPES.length)];
  }

  function launchRocket(forceX, forceStyle) {
    if (rockets.length >= 16) return;
    var x = typeof forceX === 'number'
      ? forceX
      : cols * (0.12 + Math.random() * 0.76);
    var style = forceStyle || pickStyle();
    var targetY = style === 'waterfall'
      ? rows * (0.16 + Math.random() * 0.14)
      : rows * (0.16 + Math.random() * 0.34);
    var hue = Math.random() * 360;
    rockets.push({
      x: x,
      y: rows - 1,
      vx: (Math.random() - 0.5) * (style === 'comet' ? 11.0 : 4.2),
      vy: -(rows * (0.60 + Math.random() * 0.24)),
      targetY: targetY,
      hue: hue,
      style: style,
      trail: [],
    });
  }

  function spawnRadial(x, y, count, maxSpeed, ramp, opts) {
    opts = opts || {};
    var lifeBase = opts.life || 1.0;
    var spread = opts.spread || 0.34;
    var minFrac = opts.minFrac || 0.35;
    var maxFrac = opts.maxFrac || 1.0;
    var tilt = opts.tilt || 0;
    var squash = opts.squash || 0.56;
    for (var i = 0; i < count; i++) {
      var angle = (i / Math.max(1, count)) * Math.PI * 2 + (Math.random() - 0.5) * spread;
      var frac = minFrac + Math.random() * (maxFrac - minFrac);
      var speed = maxSpeed * frac;
      var vx = Math.cos(angle) * speed;
      var vy = Math.sin(angle) * speed * squash;
      if (tilt) {
        var ct = Math.cos(tilt);
        var st = Math.sin(tilt);
        var rvx = vx * ct - vy * st;
        var rvy = vx * st + vy * ct;
        vx = rvx;
        vy = rvy;
      }
      var life = lifeBase + Math.random() * (opts.lifeVar || 0.65);
      pushParticle({
        x: x,
        y: y,
        vx: vx,
        vy: vy,
        drag: opts.drag || 1.85,
        gravity: opts.gravity || 4.8,
        life: life,
        maxLife: life,
        tailLen: opts.tailLen || 3,
        colors: ramp.colors,
        glyph: opts.glyph || null,
        twinkle: opts.twinkle !== undefined ? opts.twinkle : Math.random() < 0.32,
        twinklePhase: Math.random() * Math.PI * 2,
        splitAt: opts.splitAt || 0,
        wiggle: opts.wiggle || 0,
        crackle: opts.crackle || false,
        crackleDone: false,
      });
    }
  }

  function spawnBurst(x, y, hue, style) {
    var primary = makeColorRamp(hue);
    var secondary = makeColorRamp((hue + 115 + Math.random() * 130) % 360);
    var scale = clamp(0.8 + options.intensity * 0.14, 0.72, 1.32);
    var radiusSpeed = Math.min(cols, rows * 1.9) * (0.28 + Math.random() * 0.13);

    var tintRamp = (style === 'brocade' || style === 'willow' || style === 'palm')
      ? makeMetallicRamp(style !== 'willow' || Math.random() < 0.5)
      : primary;
    glowRgb = tintRamp.rgb;
    glowAlpha = Math.min(0.085, glowAlpha + 0.055);

    switch (style) {
      case 'chrysanthemum':
        spawnRadial(x, y, Math.floor(38 * scale), radiusSpeed * 1.08, primary, {
          minFrac: 0.78, maxFrac: 1.04, spread: 0.14, drag: 1.65, gravity: 4.5,
          life: 1.2, lifeVar: 0.55, tailLen: 6, twinkle: false,
        });
        break;

      case 'pistil':
        spawnRadial(x, y, Math.floor(34 * scale), radiusSpeed * 1.05, primary, {
          minFrac: 0.80, maxFrac: 1.05, spread: 0.22, drag: 1.8, gravity: 4.6,
          life: 1.15, tailLen: 4,
        });
        spawnRadial(x, y, Math.floor(18 * scale), radiusSpeed * 0.48, secondary, {
          minFrac: 0.75, maxFrac: 1.05, spread: 0.2, drag: 2.0, gravity: 3.8,
          life: 0.95, tailLen: 3, twinkle: true,
        });
        break;

      case 'willow': {
        var willowRamp = Math.random() < 0.65 ? makeMetallicRamp(true) : primary;
        spawnRadial(x, y, Math.floor(34 * scale), radiusSpeed * 0.95, willowRamp, {
          minFrac: 0.45, maxFrac: 0.98, spread: 0.28, drag: 1.25, gravity: 7.4,
          life: 1.8, lifeVar: 0.7, tailLen: 6, twinkle: false,
        });
        break;
      }

      case 'palm': {
        var palmRamp = Math.random() < 0.7 ? makeMetallicRamp(true) : primary;
        // Bold golden trunk tail dropping below burst
        for (var tr = 0; tr < 6; tr++) {
          pushParticle({
            x: x + (Math.random() - 0.5) * 0.4,
            y: y + tr * 0.7,
            vx: (Math.random() - 0.5) * 0.8,
            vy: 1.2 + tr * 0.45,
            drag: 1.6, gravity: 5.5,
            life: 0.75 + Math.random() * 0.35, maxLife: 1.1,
            tailLen: 4, colors: palmRamp.colors, glyph: '|',
            twinkle: false, twinklePhase: 0, splitAt: 0, wiggle: 0, crackle: false, crackleDone: false,
          });
        }
        // Thick arching fronds radiating outward & drooping down
        var fronds = 6 + Math.floor(Math.random() * 3);
        for (var f = 0; f < fronds; f++) {
          var fang = -Math.PI * 0.92 + (f / Math.max(1, fronds - 1)) * Math.PI * 0.84 + (Math.random() - 0.5) * 0.14;
          for (var seg = 0; seg < 3; seg++) {
            var sp = radiusSpeed * (0.68 + seg * 0.18);
            pushParticle({
              x: x, y: y,
              vx: Math.cos(fang) * sp,
              vy: Math.sin(fang) * sp * 0.62,
              drag: 1.35, gravity: 8.2,
              life: 1.45 + Math.random() * 0.45, maxLife: 1.9,
              tailLen: 6, colors: palmRamp.colors, glyph: null,
              twinkle: seg === 2, twinklePhase: Math.random() * Math.PI * 2,
              splitAt: 0, wiggle: 0, crackle: false, crackleDone: false,
            });
          }
        }
        break;
      }

      case 'waterfall': {
        var wfRamp = Math.random() < 0.7 ? makeMetallicRamp(Math.random() < 0.65) : primary;
        var spanW = Math.min(cols * 0.55, 22 + Math.floor(Math.random() * 18));
        var wfCount = Math.floor(38 * scale);
        for (var w = 0; w < wfCount; w++) {
          var offsetX = (Math.random() - 0.5) * spanW;
          var life = 1.65 + Math.random() * 1.1;
          pushParticle({
            x: clamp(x + offsetX, 2, cols - 3),
            y: y + (Math.random() - 0.5) * 1.2,
            vx: (Math.random() - 0.5) * 2.2,
            vy: 0.6 + Math.random() * 2.4,
            drag: 0.9, gravity: 5.2,
            life: life, maxLife: life,
            tailLen: 5, colors: wfRamp.colors, glyph: null,
            twinkle: Math.random() < 0.65, twinklePhase: Math.random() * Math.PI * 2,
            splitAt: 0, wiggle: 0, crackle: false, crackleDone: false,
          });
        }
        break;
      }

      case 'brocade': {
        var brocadeRamp = makeMetallicRamp(true);
        spawnRadial(x, y, Math.floor(48 * scale), radiusSpeed * 1.0, brocadeRamp, {
          minFrac: 0.25, maxFrac: 1.02, spread: 0.36, drag: 2.15, gravity: 4.9,
          life: 1.75, lifeVar: 0.8, tailLen: 5, twinkle: true,
        });
        break;
      }

      case 'ring':
        spawnRadial(x, y, Math.floor(28 * scale), radiusSpeed * 0.98, primary, {
          minFrac: 0.95, maxFrac: 1.04, spread: 0.06, drag: 1.9, gravity: 3.6,
          life: 1.15, tailLen: 3, tilt: (Math.random() - 0.5) * 0.7,
          squash: 0.42 + Math.random() * 0.28,
        });
        break;

      case 'comet': {
        var cometRamp = Math.random() < 0.55 ? makeMetallicRamp(true) : primary;
        var streaks = 3 + Math.floor(Math.random() * 3);
        for (var c = 0; c < streaks; c++) {
          var cAng = -Math.PI * 0.78 + (c / Math.max(1, streaks - 1)) * Math.PI * 0.56 + (Math.random() - 0.5) * 0.22;
          var csp = radiusSpeed * (1.15 + Math.random() * 0.32);
          pushParticle({
            x: x, y: y,
            vx: Math.cos(cAng) * csp,
            vy: Math.sin(cAng) * csp * 0.65,
            drag: 1.05, gravity: 5.4,
            life: 1.3 + Math.random() * 0.45, maxLife: 1.75,
            tailLen: 9, colors: cometRamp.colors, glyph: 'O',
            twinkle: false, twinklePhase: 0, splitAt: 0, wiggle: 0, crackle: false, crackleDone: false,
          });
        }
        break;
      }

      case 'crossette':
        spawnRadial(x, y, 7 + Math.floor(Math.random() * 3), radiusSpeed * 0.88, primary, {
          minFrac: 0.88, maxFrac: 1.05, spread: 0.25, drag: 1.45, gravity: 4.2,
          life: 1.0, lifeVar: 0.12, tailLen: 4, twinkle: false, splitAt: 0.45,
        });
        break;

      case 'multibreak': {
        spawnRadial(x, y, Math.floor(24 * scale), radiusSpeed * 0.85, primary, {
          minFrac: 0.45, maxFrac: 1.0, spread: 0.35, drag: 1.9, gravity: 4.6,
          life: 0.95, tailLen: 4,
        });
        var extra = 1 + (Math.random() < 0.6 ? 1 : 0);
        for (var mb = 0; mb < extra; mb++) {
          pendingBreaks.push({
            at: time + 0.36 + mb * 0.32 + Math.random() * 0.12,
            x: clamp(x + (Math.random() - 0.5) * 14, 6, cols - 7),
            y: clamp(y + (Math.random() - 0.5) * 6, 4, rows * 0.65),
            hue: (hue + 95 * (mb + 1) + Math.random() * 60) % 360,
            style: Math.random() < 0.5 ? 'peony' : 'ring',
          });
        }
        break;
      }

      case 'fish':
        spawnRadial(x, y, Math.floor(18 * scale), radiusSpeed * 0.82, primary, {
          minFrac: 0.5, maxFrac: 1.05, spread: 0.55, drag: 0.95, gravity: 2.2,
          life: 1.35, lifeVar: 0.5, tailLen: 5, twinkle: false, wiggle: 7.5 + Math.random() * 4.5,
        });
        break;

      case 'dragonegg':
        spawnRadial(x, y, Math.floor(28 * scale), radiusSpeed * 0.95, makeMetallicRamp(true), {
          minFrac: 0.35, maxFrac: 1.05, spread: 0.4, drag: 1.85, gravity: 4.5,
          life: 1.25, lifeVar: 0.55, tailLen: 3, twinkle: true, crackle: true,
        });
        spawnRadial(x, y, Math.floor(12 * scale), radiusSpeed * 0.55, secondary, {
          minFrac: 0.4, maxFrac: 1.0, spread: 0.4, drag: 2.1, gravity: 4.0,
          life: 0.95, tailLen: 2, twinkle: true, crackle: true,
        });
        break;

      case 'peony':
      default:
        spawnRadial(x, y, Math.floor(38 * scale), radiusSpeed, primary, {
          minFrac: 0.32, maxFrac: 1.04, spread: 0.36, drag: 1.9, gravity: 4.6,
          life: 1.0, lifeVar: 0.7, tailLen: 3,
        });
        break;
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
        stars[i].y = clamp(stars[i].y * sy, 0, rows * 0.86);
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
        for (var q = 0; q < particles[p].prev.length; q++) {
          particles[p].prev[q].x *= sx;
          particles[p].prev[q].y *= sy;
        }
      }
      for (var b = 0; b < pendingBreaks.length; b++) {
        pendingBreaks[b].x = clamp(pendingBreaks[b].x * sx, 4, cols - 5);
        pendingBreaks[b].y = clamp(pendingBreaks[b].y * sy, 3, rows * 0.7);
      }
    }

    var desired = targetStarCount();
    while (stars.length < desired) stars.push(makeStar());
    if (stars.length > desired) stars.length = desired;

    if (rockets.length === 0 && particles.length === 0) {
      launchRocket(cols * 0.32);
      launchRocket(cols * 0.68);
      spawnBurst(cols * 0.5, rows * 0.32, Math.random() * 360, 'pistil');
    }
  }

  function step(dt) {
    time += dt;
    glowAlpha = Math.max(0, glowAlpha - dt * 0.085);

    // Fire staggered multi-break sub-shells
    if (pendingBreaks.length > 0) {
      var remaining = [];
      for (var b = 0; b < pendingBreaks.length; b++) {
        var pb = pendingBreaks[b];
        if (time >= pb.at) {
          spawnBurst(pb.x, pb.y, pb.hue, pb.style);
        } else {
          remaining.push(pb);
        }
      }
      pendingBreaks = remaining;
    }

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

    // Update burst particles (including crossette splits, fish wiggle, dragon egg crackles)
    var aliveParticles = [];
    var spawnedSplits = [];
    for (var p = 0; p < particles.length; p++) {
      var pt = particles[p];
      pt.life -= dt;
      if (pt.life <= 0) continue;

      var lifeFrac = pt.life / pt.maxLife;
      if (pt.splitAt && lifeFrac <= pt.splitAt) {
        spawnedSplits.push({ x: pt.x, y: pt.y, colors: pt.colors });
        continue;
      }

      if (pt.crackle && !pt.crackleDone && lifeFrac < 0.42 && Math.random() < dt * 3.8) {
        pt.crackleDone = true;
        spawnedSplits.push({ x: pt.x, y: pt.y, colors: ['#ffffff', '#ffe4a3', '#ff9f43', '#8c3b16'], crackle: true });
      }

      pt.prev.push({ x: pt.x, y: pt.y });
      var maxPrev = pt.tailLen || 3;
      while (pt.prev.length > maxPrev) pt.prev.shift();

      var damp = Math.exp(-pt.drag * dt);
      pt.vx = pt.vx * damp + wind * 0.55 * dt;
      pt.vy = pt.vy * damp + pt.gravity * dt;

      if (pt.wiggle) {
        var perpX = Math.cos(time * pt.wiggle + pt.twinklePhase) * 10.5;
        var perpY = Math.sin(time * pt.wiggle * 0.8 + pt.twinklePhase) * 4.5;
        pt.x += (pt.vx + perpX) * dt;
        pt.y += (pt.vy + perpY) * dt;
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
      }

      if (pt.x >= -4 && pt.x < cols + 4 && pt.y >= -4 && pt.y < rows + 4) {
        aliveParticles.push(pt);
      }
    }
    particles = aliveParticles;

    for (var sp = 0; sp < spawnedSplits.length; sp++) {
      var spt = spawnedSplits[sp];
      var subCount = spt.crackle ? 3 : 4;
      for (var k = 0; k < subCount; k++) {
        var ang = spt.crackle
          ? Math.random() * Math.PI * 2
          : (k / 4) * Math.PI * 2 + Math.PI * 0.25;
        var spd = spt.crackle ? (4.5 + Math.random() * 5.0) : (7.5 + Math.random() * 3.0);
        var lifeS = spt.crackle ? (0.18 + Math.random() * 0.16) : (0.55 + Math.random() * 0.25);
        pushParticle({
          x: spt.x, y: spt.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd * 0.6,
          drag: spt.crackle ? 2.8 : 1.7,
          gravity: spt.crackle ? 3.0 : 5.2,
          life: lifeS, maxLife: lifeS,
          tailLen: spt.crackle ? 1 : 4,
          colors: spt.colors,
          glyph: spt.crackle ? '*' : null,
          twinkle: spt.crackle ? true : false,
          twinklePhase: Math.random() * Math.PI * 2,
          splitAt: 0, wiggle: 0, crackle: false, crackleDone: false,
        });
      }
    }
  }

  function draw(grid) {
    grid.clear();

    // Sparse background stars — drifters relocate only while invisible
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var tw = 0.5 + 0.5 * Math.sin(time * s.speed + s.phase);
      if (tw < 0.14) {
        if (s.drifter && !s.wasHidden) {
          s.x = Math.random() * cols;
          s.y = Math.random() * (rows * 0.86);
          s.bright = Math.random();
          s.glyph = s.bright > 0.88 ? '+' : s.bright > 0.45 ? '.' : '\'';
          s.wasHidden = true;
        }
        continue;
      }
      s.wasHidden = false;
      if (tw < 0.24 && s.bright < 0.68) continue;
      var ci = clamp(Math.floor((s.bright * 0.55 + tw * 0.45) * STAR_COLORS.length), 0, STAR_COLORS.length - 1);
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

      if (pt.twinkle && lifeFrac < 0.58) {
        if (Math.sin(time * 26 + pt.twinklePhase) < -0.22) continue;
      }

      var prevLen = pt.prev.length;
      for (var q = 0; q < prevLen; q++) {
        var pv = pt.prev[q];
        var px = Math.round(pv.x);
        var py = Math.round(pv.y);
        if (px >= 0 && px < cols && py >= 0 && py < rows) {
          var tailRatio = (q + 1) / Math.max(1, prevLen);
          var tailCol = tailRatio < 0.45 ? pt.colors[3] : pt.colors[2];
          var tailGlyph = tailRatio < 0.4 ? '.' : tailRatio < 0.78 ? ':' : '-';
          grid.set(px, py, tailGlyph, tailCol);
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
      grid.set(gx, gy, pt.glyph || BURST_GLYPHS[gIdx], pt.colors[cIdx]);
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
    pendingBreaks = [];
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
