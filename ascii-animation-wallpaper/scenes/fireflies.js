import { clamp } from '../utils.js';

export const meta = {
  id: 'fireflies',
  name: 'Fireflies',
  label: 'Swarm',
  action: 'Pulse',
};

export function createFirefliesScene(options) {
  var cols = 100;
  var rows = 40;
  var flies = [];
  var stars = [];
  var grass = [];
  var time = Math.random() * 1000;
  var pulseBoost = 0;

  var FLY_COLORS = ['#3b4a1c', '#7c8f2e', '#c9d959', '#ffe878', '#fff8c4'];
  var GRASS_COLORS = ['#0f2116', '#173020', '#21422c'];

  function targetFlyCount() {
    var scale = Math.pow(Math.max(0.25, options.intensity), 1.25);
    return clamp(Math.floor(cols * rows * 0.011 * scale), 10, 280);
  }

  function makeFly() {
    return {
      x: Math.random() * cols,
      y: rows * (0.28 + Math.random() * 0.64),
      vx: (Math.random() - 0.5) * 3.0,
      vy: (Math.random() - 0.5) * 1.4,
      wanderPhase: Math.random() * Math.PI * 2,
      wanderSpeed: 0.4 + Math.random() * 0.9,
      glowPhase: Math.random() * Math.PI * 2,
      glowSpeed: 0.65 + Math.random() * 1.15,
      size: Math.random() < 0.35 ? 1 : 0,
    };
  }

  function buildGrass() {
    grass = [];
    var maxH = Math.max(3, Math.floor(rows * 0.2));
    for (var x = 0; x < cols; x++) {
      var h = Math.floor(1 + ((Math.sin(x * 0.37) * 0.5 + 0.5) * 0.45 + Math.random() * 0.55) * maxH);
      grass.push({
        h: clamp(h, 1, maxH),
        phase: Math.random() * Math.PI * 2,
        tone: Math.random() < 0.45 ? 0 : Math.random() < 0.8 ? 1 : 2,
      });
    }
  }

  function resize(nextCols, nextRows) {
    var tc = Math.max(20, nextCols);
    var tr = Math.max(12, nextRows);
    if (flies.length > 0 && tc === cols && tr === rows) return;
    var oc = cols;
    var or = rows;
    cols = tc;
    rows = tr;
    if (flies.length > 0 && oc > 0 && or > 0) {
      var sx = cols / oc;
      var sy = rows / or;
      for (var i = 0; i < flies.length; i++) {
        flies[i].x = ((flies[i].x * sx) % cols + cols) % cols;
        flies[i].y = clamp(flies[i].y * sy, 2, rows - 2);
      }
      for (var j = 0; j < stars.length; j++) {
        stars[j].x = ((stars[j].x * sx) % cols + cols) % cols;
        stars[j].y = clamp(stars[j].y * sy, 0, rows * 0.48);
      }
    }
    var desired = targetFlyCount();
    while (flies.length < desired) flies.push(makeFly());
    if (flies.length > desired) flies.length = desired;

    var starTarget = clamp(Math.floor(cols * rows * 0.008), 18, 85);
    while (stars.length < starTarget) {
      stars.push({
        x: Math.random() * cols,
        y: Math.random() * (rows * 0.45),
        phase: Math.random() * Math.PI * 2,
      });
    }
    if (stars.length > starTarget) stars.length = starTarget;
    buildGrass();
  }

  function step(dt) {
    time += dt;
    pulseBoost = Math.max(0, pulseBoost - dt * 0.45);
    var desired = targetFlyCount();
    while (flies.length < desired) flies.push(makeFly());
    if (flies.length > desired) flies.length = desired;

    var breeze = Math.sin(time * 0.35) * 0.85 * options.windStrength;
    for (var i = 0; i < flies.length; i++) {
      var f = flies[i];
      f.vx += (Math.sin(time * f.wanderSpeed + f.wanderPhase) * 2.2 + breeze - f.vx * 0.7) * dt;
      f.vy += (Math.cos(time * f.wanderSpeed * 0.8 + f.wanderPhase) * 1.15 - f.vy * 0.8) * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;

      if (f.x < 0) f.x += cols;
      else if (f.x >= cols) f.x -= cols;
      if (f.y < rows * 0.18) { f.y = rows * 0.18; f.vy = Math.abs(f.vy); }
      if (f.y > rows - 2) { f.y = rows - 2; f.vy = -Math.abs(f.vy); }
    }
  }

  function draw(grid) {
    grid.clear();

    // Faint night stars
    for (var s = 0; s < stars.length; s++) {
      var st = stars[s];
      var tw = 0.5 + 0.5 * Math.sin(time * 1.1 + st.phase);
      if (tw > 0.35) {
        grid.set(Math.floor(st.x), Math.floor(st.y), '.', tw > 0.75 ? '#5c6f82' : '#323f4d');
      }
    }

    // Swaying meadow grass silhouettes along bottom
    var wind = Math.sin(time * 0.65) * 0.75 * options.windStrength;
    for (var x = 0; x < cols; x++) {
      var blade = grass[x];
      if (!blade) continue;
      var sway = wind + Math.sin(time * 1.3 + blade.phase + x * 0.15) * 0.45;
      for (var seg = 0; seg < blade.h; seg++) {
        var frac = seg / Math.max(1, blade.h);
        var gx = Math.round(x + sway * frac * 1.4);
        var gy = rows - 1 - seg;
        if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) continue;
        var ch = seg === blade.h - 1
          ? (sway > 0.35 ? '/' : sway < -0.35 ? '\\' : '\'')
          : (sway > 0.4 ? '/' : sway < -0.4 ? '\\' : '|');
        grid.set(gx, gy, ch, GRASS_COLORS[blade.tone]);
      }
    }

    // Warm pulsing fireflies
    for (var i = 0; i < flies.length; i++) {
      var f = flies[i];
      var wave = 0.5 + 0.5 * Math.sin(time * f.glowSpeed + f.glowPhase);
      var glow = clamp(Math.pow(wave, 2.2) + pulseBoost * 0.55, 0, 1);
      if (glow < 0.12) continue;

      var fx = Math.floor(f.x);
      var fy = Math.floor(f.y);
      var ci = clamp(Math.floor(glow * (FLY_COLORS.length - 1)), 0, FLY_COLORS.length - 1);
      var ch = glow > 0.82 ? (f.size ? '*' : 'o') : glow > 0.5 ? '+' : '.';
      grid.set(fx, fy, ch, FLY_COLORS[ci]);

      // Soft micro-halo at peak luminescence
      if (glow > 0.86) {
        if (fx > 0) grid.set(fx - 1, fy, '.', FLY_COLORS[1]);
        if (fx < cols - 1) grid.set(fx + 1, fy, '.', FLY_COLORS[1]);
      }
    }
  }

  function trigger() {
    pulseBoost = Math.min(1.2, pulseBoost + 0.9);
  }

  function reset() {
    flies = [];
    stars = [];
    grass = [];
    pulseBoost = 0;
    resize(cols, rows);
  }

  return {
    mode: 'fireflies',
    monoColor: '#e8e08a',
    reset: reset,
    onResize: resize,
    step: step,
    draw: draw,
    trigger: trigger,
  };
}
