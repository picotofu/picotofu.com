import { clamp } from '../utils.js';

export const meta = {
  id: 'meteor',
  name: 'Meteor',
  label: 'Rate',
  action: 'Shower',
};

export function createMeteorScene(options) {
  var cols = 100;
  var rows = 40;
  var stars = [];
  var meteors = [];
  var time = Math.random() * 1000;
  var nextMeteorAt = time + 1.8 + Math.random() * 3.5;

  var STAR_COLORS = ['#3b4963', '#5f749c', '#9eb6e0', '#e8f0ff', '#ffe9c4'];
  var TRAIL_COLORS = ['#fff9e6', '#d6e9ff', '#8ab4f8', '#4a6896', '#283854'];

  function targetStarCount() {
    return clamp(Math.floor(cols * rows * 0.032), 70, 340);
  }

  function makeStar() {
    var b = Math.random();
    return {
      x: Math.random() * cols,
      y: Math.random() * rows,
      phase: Math.random() * Math.PI * 2,
      speed: 0.6 + Math.random() * 2.2,
      bright: b,
      warm: Math.random() < 0.14,
      glyph: b > 0.92 ? '*' : b > 0.72 ? '+' : b > 0.4 ? '.' : '\'',
    };
  }

  function spawnMeteor() {
    if (meteors.length >= 28) return;
    var dir = Math.random() < 0.78 ? 1 : -1;
    var speed = 38 + Math.random() * 26;
    var angle = dir > 0 ? (0.42 + Math.random() * 0.34) : (Math.PI - 0.42 - Math.random() * 0.34);
    meteors.push({
      x: dir > 0 ? Math.random() * cols * 0.78 : cols * (0.22 + Math.random() * 0.78),
      y: Math.random() * rows * 0.38,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed * 0.62,
      life: 0.45 + Math.random() * 0.55,
      maxLife: 1.0,
      tailLen: 6 + Math.floor(Math.random() * 8),
      dir: dir,
    });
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
        stars[i].y = ((stars[i].y * sy) % rows + rows) % rows;
      }
    }
    var desired = targetStarCount();
    while (stars.length < desired) stars.push(makeStar());
    if (stars.length > desired) stars.length = desired;
  }

  function step(dt) {
    time += dt;
    if (time >= nextMeteorAt) {
      spawnMeteor();
      var cadence = clamp(4.2 / Math.pow(Math.max(0.25, options.intensity), 1.65), 0.32, 12.0);
      nextMeteorAt = time + cadence * (0.55 + Math.random() * 0.9);
    }

    var alive = [];
    for (var i = 0; i < meteors.length; i++) {
      var m = meteors[i];
      m.life -= dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.life > 0 && m.x >= -15 && m.x < cols + 15 && m.y < rows + 10) {
        alive.push(m);
      }
    }
    meteors = alive;
  }

  function draw(grid) {
    grid.clear();

    // Subtle diagonal cosmic dust band + twinkling stars
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var tw = 0.5 + 0.5 * Math.sin(time * s.speed + s.phase);
      if (tw < 0.16 && s.bright < 0.65) continue;
      var ci = s.warm && s.bright > 0.72
        ? 4
        : clamp(Math.floor((s.bright * 0.65 + tw * 0.35) * 4), 0, 3);
      grid.set(Math.floor(s.x), Math.floor(s.y), s.glyph, STAR_COLORS[ci]);
    }

    // Streaking meteors with fading diagonal trails
    for (var j = 0; j < meteors.length; j++) {
      var m = meteors[j];
      var normV = Math.hypot(m.vx, m.vy) || 1;
      var ux = m.vx / normV;
      var uy = m.vy / normV;
      var streakChar = m.dir > 0 ? '\\' : '/';
      for (var t = 0; t < m.tailLen; t++) {
        var tx = Math.round(m.x - ux * t * 1.15);
        var ty = Math.round(m.y - uy * t * 0.9);
        if (tx < 0 || tx >= cols || ty < 0 || ty >= rows) continue;
        var frac = t / Math.max(1, m.tailLen - 1);
        var ch = t === 0 ? '*' : frac < 0.35 ? streakChar : frac < 0.7 ? ':' : '.';
        var ci2 = clamp(Math.floor(frac * (TRAIL_COLORS.length - 1)), 0, TRAIL_COLORS.length - 1);
        grid.set(tx, ty, ch, TRAIL_COLORS[ci2]);
      }
    }
  }

  function trigger() {
    for (var k = 0; k < 4; k++) {
      spawnMeteor();
    }
  }

  function reset() {
    stars = [];
    meteors = [];
    resize(cols, rows);
  }

  return {
    mode: 'meteor',
    monoColor: '#d0e2ff',
    reset: reset,
    onResize: resize,
    step: step,
    draw: draw,
    trigger: trigger,
  };
}
