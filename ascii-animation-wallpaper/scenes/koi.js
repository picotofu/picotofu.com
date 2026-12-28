import { clamp } from '../utils.js';

export const meta = {
  id: 'koi',
  name: 'Koi Pond',
  label: 'Koi',
  action: 'Pebble',
};

export function createKoiScene(options) {
  var cols = 100;
  var rows = 40;
  var kois = [];
  var pads = [];
  var ripples = [];
  var time = Math.random() * 1000;

  var WATER_GLINT_COLORS = ['#0c2626', '#133838', '#1d4d4b'];
  var RIPPLE_COLORS = ['#225956', '#387d78', '#5fa8a1'];
  var PAD_COLORS = ['#18472e', '#23613e', '#328053', '#469e6a'];
  var LOTUS_PETAL_COLORS = ['#f0a3c0', '#ffd4e5', '#fff2e6'];
  var KOI_MORPHS = [
    ['#ff6b35', '#f5f2eb', '#ff8547', '#d94c1f'], // Kohaku (orange + white)
    ['#f5b833', '#ffe285', '#e09b1f', '#b87a14'], // Yamabuki Ogon (gold)
    ['#eb5e34', '#f7f3eb', '#3b4248', '#ff824d'], // Sanke (calico)
    ['#f5f2eb', '#ff6e3a', '#f0ece1', '#c94922'], // Tancho / cream-orange
  ];

  function targetKoiCount() {
    return clamp(Math.floor((cols * rows) / 720 * options.intensity), 2, 26);
  }

  function targetPadCount() {
    return clamp(Math.floor((cols * rows) / 620), 5, 13);
  }

  function makeKoi() {
    var angle = Math.random() * Math.PI * 2;
    var x = cols * (0.15 + Math.random() * 0.7);
    var y = rows * (0.15 + Math.random() * 0.7);
    var segs = 6 + Math.floor(Math.random() * 4);
    var trail = [];
    for (var i = 0; i < segs; i++) {
      trail.push({ x: x - Math.cos(angle) * i * 1.1, y: y - Math.sin(angle) * i * 0.65 });
    }
    return {
      x: x,
      y: y,
      angle: angle,
      speed: 3.6 + Math.random() * 2.8,
      baseSpeed: 3.6 + Math.random() * 2.8,
      turnRate: 0,
      turnTimer: 0.8 + Math.random() * 2.2,
      swishPhase: Math.random() * Math.PI * 2,
      morph: KOI_MORPHS[Math.floor(Math.random() * KOI_MORPHS.length)],
      trail: trail,
      nextRippleAt: time + 2.5 + Math.random() * 5.0,
    };
  }

  function makePad(existing) {
    var rx = 3 + Math.floor(Math.random() * 3); // 3..5 cols
    var ry = Math.max(1, Math.round(rx * 0.52)); // aspect-adjusted rows
    var px = cols * (0.1 + Math.random() * 0.8);
    var py = rows * (0.12 + Math.random() * 0.76);
    // Try a few placements to avoid piling pads on top of each other
    for (var attempt = 0; attempt < 8; attempt++) {
      var ok = true;
      for (var i = 0; i < existing.length; i++) {
        var other = existing[i];
        var dx = (px - other.x) / (rx + other.rx + 3);
        var dy = (py - other.y) / (ry + other.ry + 2);
        if (dx * dx + dy * dy < 1.0) { ok = false; break; }
      }
      if (ok) break;
      px = cols * (0.1 + Math.random() * 0.8);
      py = rows * (0.12 + Math.random() * 0.76);
    }
    return {
      x: px,
      y: py,
      homeX: px,
      homeY: py,
      rx: rx,
      ry: ry,
      notchAngle: Math.random() * Math.PI * 2,
      bobPhase: Math.random() * Math.PI * 2,
      bobSpeed: 0.35 + Math.random() * 0.35,
      hasFlower: Math.random() < 0.44,
      flowerColor: LOTUS_PETAL_COLORS[Math.floor(Math.random() * LOTUS_PETAL_COLORS.length)],
    };
  }

  function spawnRipple(x, y, maxR) {
    if (ripples.length > 16) return;
    ripples.push({
      x: x,
      y: y,
      r: 0.6,
      maxR: maxR || (4.5 + Math.random() * 4.0),
      speed: 3.4 + Math.random() * 1.4,
    });
  }

  function resize(nextCols, nextRows) {
    var tc = Math.max(20, nextCols);
    var tr = Math.max(12, nextRows);
    if (kois.length > 0 && tc === cols && tr === rows) return;
    var oc = cols;
    var or = rows;
    cols = tc;
    rows = tr;

    if (kois.length > 0 && oc > 0 && or > 0) {
      var sx = cols / oc;
      var sy = rows / or;
      for (var i = 0; i < kois.length; i++) {
        kois[i].x = clamp(kois[i].x * sx, 2, cols - 3);
        kois[i].y = clamp(kois[i].y * sy, 2, rows - 3);
        for (var s = 0; s < kois[i].trail.length; s++) {
          kois[i].trail[s].x *= sx;
          kois[i].trail[s].y *= sy;
        }
      }
      for (var j = 0; j < pads.length; j++) {
        pads[j].x = clamp(pads[j].x * sx, 4, cols - 5);
        pads[j].y = clamp(pads[j].y * sy, 3, rows - 4);
        pads[j].homeX = pads[j].x;
        pads[j].homeY = pads[j].y;
      }
      for (var r = 0; r < ripples.length; r++) {
        ripples[r].x *= sx;
        ripples[r].y *= sy;
      }
    }

    var desiredKoi = targetKoiCount();
    while (kois.length < desiredKoi) kois.push(makeKoi());
    if (kois.length > desiredKoi) kois.length = desiredKoi;

    var desiredPads = targetPadCount();
    while (pads.length < desiredPads) pads.push(makePad(pads));
    if (pads.length > desiredPads) pads.length = desiredPads;
  }

  function trigger() {
    var rx = cols * (0.2 + Math.random() * 0.6);
    var ry = rows * (0.2 + Math.random() * 0.6);
    spawnRipple(rx, ry, 9.5);
    spawnRipple(rx, ry, 6.0);
    // Nearby koi dart gently away from the pebble splash
    for (var i = 0; i < kois.length; i++) {
      var k = kois[i];
      var dx = k.x - rx;
      var dy = (k.y - ry) * 1.8;
      if (dx * dx + dy * dy < 320) {
        k.angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.4;
        k.speed = k.baseSpeed * 2.1;
      }
    }
  }

  function step(dt) {
    time += dt;
    var desiredKoi = targetKoiCount();
    while (kois.length < desiredKoi) kois.push(makeKoi());
    if (kois.length > desiredKoi) kois.length = desiredKoi;

    // Update koi graceful swimming & articulated spine
    var marginX = Math.max(4, cols * 0.08);
    var marginY = Math.max(3, rows * 0.1);
    for (var i = 0; i < kois.length; i++) {
      var k = kois[i];
      k.speed += (k.baseSpeed - k.speed) * Math.min(1, dt * 1.5);
      k.turnTimer -= dt;
      if (k.turnTimer <= 0) {
        k.turnRate = (Math.random() - 0.5) * 1.1;
        k.turnTimer = 1.0 + Math.random() * 2.6;
      }

      // Soft steering back toward pond center near borders
      var steer = k.turnRate;
      if (k.x < marginX || k.x > cols - marginX || k.y < marginY || k.y > rows - marginY) {
        var toCenter = Math.atan2(rows * 0.5 - k.y, cols * 0.5 - k.x);
        var diff = toCenter - k.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        steer += clamp(diff * 1.6, -2.2, 2.2);
      }

      k.angle += steer * dt;
      k.x += Math.cos(k.angle) * k.speed * dt;
      k.y += Math.sin(k.angle) * k.speed * 0.56 * dt;
      k.x = clamp(k.x, 1, cols - 2);
      k.y = clamp(k.y, 1, rows - 2);

      // Follow-the-leader spine kinematics with subtle sinusoidal swish
      k.trail[0].x = k.x;
      k.trail[0].y = k.y;
      for (var s = 1; s < k.trail.length; s++) {
        var prev = k.trail[s - 1];
        var cur = k.trail[s];
        var dx = prev.x - cur.x;
        var dy = (prev.y - cur.y) * 1.75;
        var dist = Math.hypot(dx, dy) || 0.001;
        var segSpacing = 1.05;
        if (dist > segSpacing) {
          cur.x = prev.x - (dx / dist) * segSpacing;
          cur.y = prev.y - ((dy / dist) * segSpacing) / 1.75;
        }
      }

      if (time >= k.nextRippleAt) {
        spawnRipple(k.x, k.y, 3.8 + Math.random() * 2.5);
        k.nextRippleAt = time + 3.5 + Math.random() * 6.5;
      }
    }

    // Gently bob floating lily pads around their calm drift anchors
    for (var p = 0; p < pads.length; p++) {
      var pad = pads[p];
      pad.x = pad.homeX + Math.sin(time * pad.bobSpeed + pad.bobPhase) * 1.35 * options.windStrength;
      pad.y = pad.homeY + Math.cos(time * pad.bobSpeed * 0.8 + pad.bobPhase) * 0.65;
    }

    // Expanding water ripples
    var aliveRipples = [];
    for (var r = 0; r < ripples.length; r++) {
      var rp = ripples[r];
      rp.r += rp.speed * dt;
      if (rp.r < rp.maxR) aliveRipples.push(rp);
    }
    ripples = aliveRipples;
  }

  function draw(grid) {
    grid.clear();

    // 1. Subtle tranquil pond water glints
    for (var y = 0; y < rows; y += 2) {
      for (var x = 0; x < cols; x += 4) {
        var w = Math.sin(x * 0.16 + time * 0.55 + y * 0.45) + Math.cos(y * 0.33 - time * 0.42);
        if (w > 1.35) {
          grid.set(x, y, w > 1.68 ? '~' : '-', WATER_GLINT_COLORS[w > 1.68 ? 2 : 1]);
        } else if (w < -1.55) {
          grid.set(x, y, '.', WATER_GLINT_COLORS[0]);
        }
      }
    }

    // 2. Expanding water ripple rings
    for (var r = 0; r < ripples.length; r++) {
      var rp = ripples[r];
      var lifeFrac = 1 - rp.r / rp.maxR;
      var ci = lifeFrac > 0.65 ? 2 : lifeFrac > 0.3 ? 1 : 0;
      var steps = Math.max(12, Math.floor(rp.r * 7));
      for (var a = 0; a < steps; a++) {
        var ang = (a / steps) * Math.PI * 2;
        var rx = Math.round(rp.x + Math.cos(ang) * rp.r * 1.6);
        var ry = Math.round(rp.y + Math.sin(ang) * rp.r * 0.85);
        if (rx < 0 || rx >= cols || ry < 0 || ry >= rows) continue;
        var ca = Math.abs(Math.cos(ang));
        var ch = ca > 0.78 ? (Math.cos(ang) > 0 ? ')' : '(') : lifeFrac > 0.45 ? '~' : '.';
        grid.set(rx, ry, ch, RIPPLE_COLORS[ci]);
      }
    }

    // 3. Swimming Koi fish (drawn UNDER lily pads so they glide underneath!)
    for (var i = 0; i < kois.length; i++) {
      var k = kois[i];
      var len = k.trail.length;
      var perpX = -Math.sin(k.angle);
      var perpY = Math.cos(k.angle) * 0.56;
      for (var s = len - 1; s >= 0; s--) {
        var pt = k.trail[s];
        var tailFrac = s / Math.max(1, len - 1);
        var swish = Math.sin(time * (4.2 + k.speed * 0.5) + k.swishPhase - s * 0.75) * tailFrac * 0.85;
        var gx = Math.round(pt.x + perpX * swish);
        var gy = Math.round(pt.y + perpY * swish);
        if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) continue;

        var ch;
        var col = k.morph[s % k.morph.length];
        if (s === 0) {
          ch = 'O';
          col = k.morph[0];
        } else if (s === 1 || s === 2) {
          ch = '#';
        } else if (s < len - 2) {
          ch = 'o';
        } else if (s === len - 2) {
          ch = '~';
        } else {
          ch = swish > 0.2 ? '/' : swish < -0.2 ? '\\' : '-';
          col = k.morph[3];
        }
        grid.set(gx, gy, ch, col);

        // Subtle pectoral fins near shoulder segment
        if (s === 1) {
          var fx1 = Math.round(gx + perpX * 1.2);
          var fy1 = Math.round(gy + perpY * 1.2);
          var fx2 = Math.round(gx - perpX * 1.2);
          var fy2 = Math.round(gy - perpY * 1.2);
          if (fx1 >= 0 && fx1 < cols && fy1 >= 0 && fy1 < rows) grid.set(fx1, fy1, '.', k.morph[1]);
          if (fx2 >= 0 && fx2 < cols && fy2 >= 0 && fy2 < rows) grid.set(fx2, fy2, '.', k.morph[1]);
        }
      }
    }

    // 4. Floating notched waterlily pads & lotus blossoms (on top of water & koi)
    for (var p = 0; p < pads.length; p++) {
      var pad = pads[p];
      var cx = Math.round(pad.x);
      var cy = Math.round(pad.y);
      for (var dy = -pad.ry; dy <= pad.ry; dy++) {
        for (var dx = -pad.rx; dx <= pad.rx; dx++) {
          var nx = dx / pad.rx;
          var ny = dy / Math.max(0.8, pad.ry);
          var dist2 = nx * nx + ny * ny;
          if (dist2 > 1.05) continue;

          // Cut classic V-shaped lily pad notch on one side
          var ang = Math.atan2(ny, nx);
          var diff = ang - pad.notchAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) < 0.34 && dist2 > 0.14) continue;

          var gx2 = cx + dx;
          var gy2 = cy + dy;
          if (gx2 < 0 || gx2 >= cols || gy2 < 0 || gy2 >= rows) continue;

          var isEdge = dist2 > 0.62;
          var ch2;
          if (isEdge) {
            ch2 = Math.abs(nx) > 0.72 ? (nx < 0 ? '(' : ')') : (ny < 0 ? '~' : '_');
            grid.set(gx2, gy2, ch2, PAD_COLORS[3]);
          } else {
            ch2 = ((dx * 7 + dy * 13) & 3) === 0 ? ',' : '=';
            grid.set(gx2, gy2, ch2, dist2 < 0.28 ? PAD_COLORS[1] : PAD_COLORS[2]);
          }
        }
      }

      // Optional floating lotus bloom on pad
      if (pad.hasFlower && cx >= 1 && cx < cols - 1 && cy >= 0 && cy < rows) {
        grid.set(cx - 1, cy, '(', pad.flowerColor);
        grid.set(cx, cy, '*', '#ffd470');
        grid.set(cx + 1, cy, ')', pad.flowerColor);
      }
    }
  }

  function reset() {
    kois = [];
    pads = [];
    ripples = [];
    resize(cols, rows);
  }

  return {
    mode: 'koi',
    monoColor: '#9be0c8',
    reset: reset,
    onResize: resize,
    step: step,
    draw: draw,
    trigger: trigger,
  };
}
