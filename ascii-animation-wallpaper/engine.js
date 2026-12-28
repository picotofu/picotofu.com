import { clamp, MONO_FONT_STACK } from './utils.js';
import { SCENES as DEFAULT_SCENES } from './scenes/index.js';

export function createGridRenderer(ctx) {
  var cols = 0;
  var rows = 0;
  var chars = [];
  var colors = [];
  var bucketMap = Object.create(null);
  var activeColors = [];

  function resize(nextCols, nextRows) {
    cols = Math.max(1, nextCols);
    rows = Math.max(1, nextRows);
    var total = cols * rows;
    chars = new Array(total);
    colors = new Array(total);
    clear();
  }

  function clear() {
    var total = cols * rows;
    for (var i = 0; i < total; i++) {
      chars[i] = '';
      colors[i] = '';
    }
  }

  function set(x, y, ch, color) {
    if (x < 0 || x >= cols || y < 0 || y >= rows || !ch || ch === ' ') return;
    var i = y * cols + x;
    chars[i] = ch;
    colors[i] = color;
  }

  function flush(offsetX, offsetY, cellW, cellH, fontCss, useColor, monoColor) {
    ctx.font = fontCss;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    if (!useColor) {
      ctx.fillStyle = monoColor;
      for (var y = 0; y < rows; y++) {
        var py = offsetY + y * cellH;
        var rowBase = y * cols;
        for (var x = 0; x < cols; x++) {
          var ch = chars[rowBase + x];
          if (ch) {
            ctx.fillText(ch, offsetX + x * cellW, py);
          }
        }
      }
      return;
    }

    // Reset active color bucket arrays without recreating the map
    for (var b = 0; b < activeColors.length; b++) {
      bucketMap[activeColors[b]].length = 0;
    }
    activeColors.length = 0;

    var total = cols * rows;
    for (var i = 0; i < total; i++) {
      var c = chars[i];
      if (!c) continue;
      var col = colors[i] || monoColor;
      var list = bucketMap[col];
      if (!list) {
        list = [];
        bucketMap[col] = list;
      }
      if (list.length === 0) {
        activeColors.push(col);
      }
      list.push(i);
    }

    for (var k = 0; k < activeColors.length; k++) {
      var colorKey = activeColors[k];
      var indices = bucketMap[colorKey];
      ctx.fillStyle = colorKey;
      for (var j = 0; j < indices.length; j++) {
        var idx = indices[j];
        var gx = idx % cols;
        var gy = (idx - gx) / cols;
        ctx.fillText(chars[idx], offsetX + gx * cellW, offsetY + gy * cellH);
      }
    }
  }

  return {
    resize: resize,
    clear: clear,
    set: set,
    flush: flush,
    getCols: function () { return cols; },
    getRows: function () { return rows; },
  };
}

export function createAsciiWallpaper(target, userOptions) {
  var container = typeof target === 'string'
    ? document.querySelector(target)
    : target;

  if (!container) {
    throw new Error('createAsciiWallpaper: target container not found');
  }

  var options = Object.assign({
    mode: 'fireplace',
    fps: 20,
    intensity: 1.0,
    windStrength: 0.9,
    color: true,
    respectReducedMotion: true,
    cols: 86,
    rows: 34,
    fontSize: 14,
    className: 'ascii-wallpaper',
  }, userOptions || {});

  var sceneRegistry = (userOptions && userOptions.scenes) || DEFAULT_SCENES;
  var modeKeys = Object.keys(sceneRegistry);
  if (!modeKeys.length) {
    throw new Error('createAsciiWallpaper: at least one scene is required');
  }
  if (!sceneRegistry[options.mode]) {
    options.mode = modeKeys[0];
  }

  var canvas = document.createElement('canvas');
  canvas.className = options.className;
  canvas.setAttribute('aria-hidden', 'true');
  container.appendChild(canvas);

  var ctx = canvas.getContext('2d', { alpha: true });
  var grid = createGridRenderer(ctx);

  var scenes = {};
  for (var mk = 0; mk < modeKeys.length; mk++) {
    var key = modeKeys[mk];
    scenes[key] = sceneRegistry[key](options);
  }

  var activeScene = scenes[options.mode];
  var width = 0;
  var height = 0;
  var dpr = 1;
  var fontSize = options.fontSize;
  var fontCss = fontSize + 'px ' + MONO_FONT_STACK;
  var cellW = 8;
  var cellH = 15;
  var offsetX = 0;
  var offsetY = 0;

  function measureAndLayout() {
    var rect = container.getBoundingClientRect();
    width = Math.max(320, Math.floor(rect.width || window.innerWidth));
    height = Math.max(240, Math.floor(rect.height || window.innerHeight));
    dpr = Math.min(2, window.devicePixelRatio || 1);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (options.mode === 'fireplace') {
      var sizeByW = (width * 0.94) / (options.cols * 0.64);
      var sizeByH = (height * 0.92) / (options.rows * 1.12);
      fontSize = clamp(Math.floor(Math.min(sizeByW, sizeByH)), 8, 26);
      fontCss = fontSize + 'px ' + MONO_FONT_STACK;
      ctx.font = fontCss;
      cellW = ctx.measureText('M').width || fontSize * 0.62;
      cellH = fontSize * 1.12;

      grid.resize(options.cols, options.rows);
      offsetX = Math.floor((width - options.cols * cellW) * 0.5);
      offsetY = Math.floor((height - options.rows * cellH) * 0.5);
    } else {
      fontSize = clamp(options.fontSize, 10, 22);
      fontCss = fontSize + 'px ' + MONO_FONT_STACK;
      ctx.font = fontCss;
      cellW = ctx.measureText('M').width || fontSize * 0.62;
      cellH = fontSize * 1.22;

      var fullCols = Math.max(30, Math.floor(width / cellW));
      var fullRows = Math.max(16, Math.floor(height / cellH));
      grid.resize(fullCols, fullRows);
      offsetX = Math.floor((width - fullCols * cellW) * 0.5);
      offsetY = Math.floor((height - fullRows * cellH) * 0.5);
      activeScene.onResize(fullCols, fullRows);
    }
  }

  function syncModeAttribute() {
    container.setAttribute('data-wallpaper-mode', options.mode);
    if (window.document && window.document.body) {
      window.document.body.setAttribute('data-wallpaper-mode', options.mode);
    }
  }

  function renderFrame() {
    ctx.clearRect(0, 0, width, height);

    if (activeScene.getSkyTint) {
      var tint = activeScene.getSkyTint();
      if (tint) {
        ctx.fillStyle = tint;
        ctx.fillRect(0, 0, width, height);
      }
    }

    activeScene.draw(grid);
    grid.flush(offsetX, offsetY, cellW, cellH, fontCss, options.color, activeScene.monoColor);
  }

  var rafId = 0;
  var running = false;
  var userWantsRunning = true;
  var pausedByVisibility = false;
  var lastTick = 0;
  var reducedMotion = false;

  if (options.respectReducedMotion && window.matchMedia) {
    reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function tick(ts) {
    if (!running) return;
    var interval = 1000 / Math.max(1, options.fps);
    if (!lastTick || ts - lastTick >= interval) {
      var dt = lastTick ? Math.min(0.1, (ts - lastTick) / 1000) : interval / 1000;
      lastTick = ts;
      activeScene.step(dt);
      renderFrame();
    }
    rafId = window.requestAnimationFrame(tick);
  }

  function startLoop() {
    if (running || pausedByVisibility) return;
    running = true;
    lastTick = 0;
    rafId = window.requestAnimationFrame(tick);
  }

  function stopLoop() {
    running = false;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function start() {
    userWantsRunning = true;
    startLoop();
  }

  function stop() {
    userWantsRunning = false;
    stopLoop();
  }

  function setMode(nextMode) {
    if (!sceneRegistry[nextMode]) return;
    if (options.mode === nextMode) return;
    options.mode = nextMode;
    activeScene = scenes[nextMode];
    syncModeAttribute();
    measureAndLayout();
    activeScene.reset();
    renderFrame();
  }

  function setOptions(next) {
    if (!next) return;
    var prevCols = options.cols;
    var prevRows = options.rows;
    var prevFontSize = options.fontSize;
    var modeChanged = next.mode && sceneRegistry[next.mode] && next.mode !== options.mode;

    Object.assign(options, next);
    if (modeChanged) {
      activeScene = scenes[options.mode];
      syncModeAttribute();
      measureAndLayout();
      activeScene.reset();
    } else if (
      options.cols !== prevCols ||
      options.rows !== prevRows ||
      options.fontSize !== prevFontSize
    ) {
      measureAndLayout();
      if (options.mode === 'fireplace') {
        activeScene.reset();
      }
    }
    renderFrame();
  }

  function trigger() {
    if (activeScene.trigger) {
      activeScene.trigger();
      if (!running) {
        renderFrame();
      }
    }
  }

  function onResize() {
    if (window.document && window.document.hidden) return;
    var rect = container.getBoundingClientRect();
    if (rect.width < 100 || rect.height < 100) return;
    measureAndLayout();
    renderFrame();
  }

  function onVisibilityChange() {
    if (window.document && window.document.hidden) {
      pausedByVisibility = true;
      stopLoop();
    } else {
      pausedByVisibility = false;
      var rect = container.getBoundingClientRect();
      if (rect.width >= 100 && rect.height >= 100) {
        measureAndLayout();
        renderFrame();
      }
      if (userWantsRunning && !reducedMotion) {
        startLoop();
      }
    }
  }

  syncModeAttribute();
  measureAndLayout();
  activeScene.step(0.05);
  renderFrame();

  window.addEventListener('resize', onResize, { passive: true });
  if (window.document) {
    window.document.addEventListener('visibilitychange', onVisibilityChange);
  }

  if (!reducedMotion) {
    startLoop();
  } else {
    userWantsRunning = false;
  }

  return {
    start: start,
    stop: stop,
    setMode: setMode,
    setOptions: setOptions,
    trigger: trigger,
    getState: function () {
      return {
        mode: options.mode,
        running: running,
        pausedByVisibility: pausedByVisibility,
        reducedMotion: reducedMotion,
        options: Object.assign({}, options),
      };
    },
    destroy: function () {
      stopLoop();
      window.removeEventListener('resize', onResize);
      if (window.document) {
        window.document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    },
  };
}
