// Portfolio Quest camera: zoom, free pan, viewport size and the
// world->screen transform. Classic script (CSP: no modules/inline),
// loaded before game.js. create(opts) -> camera object; game.js,
// game-renderer.js and game-input.js all share that one object, so
// camera.zoom / camera.pan / camera.camX are the single source.
(function () {
  "use strict";
  function create(opts) {
    var canvas = opts.canvas, zoomLabel = opts.zoomLabel, SFX = opts.sfx;
    var WORLD_W = opts.worldW, WORLD_H = opts.worldH, SCALE = opts.scale;
    var lastZoomSound = 0;
    var camera = {
      zoom: 1,
      pan: { x: 0, y: 0 }, // free camera offset, set by dragging the map
      camX: 0, camY: 0,
      VW: window.innerWidth || 800, VH: window.innerHeight || 600, DPR: 1,
      setZoom: function (z) {
        var old = camera.zoom;
        camera.zoom = Math.max(0.6, Math.min(2.5, z));
        if (zoomLabel) zoomLabel.textContent = Math.round(camera.zoom * 100) + "%";
        var nowMs = performance.now();
        if (camera.zoom !== old && nowMs - lastZoomSound > 140) {
          lastZoomSound = nowMs;
          if (camera.zoom > old) SFX.zoomIn(); else SFX.zoomOut();
        }
      },
      center: function () { camera.pan.x = 0; camera.pan.y = 0; },
      clampPan: function () {
        camera.pan.x = Math.max(-WORLD_W, Math.min(WORLD_W, camera.pan.x));
        camera.pan.y = Math.max(-WORLD_H, Math.min(WORLD_H, camera.pan.y));
      },
      // Drag-to-look: screen-pixel drag moves the pan the other way.
      panBy: function (dx, dy) {
        camera.pan.x -= dx / (camera.zoom * SCALE);
        camera.pan.y -= dy / (camera.zoom * SCALE);
        camera.clampPan();
      },
      // Mini-map click: pan so the clicked world point is centred.
      focusOn: function (wx, wy, player) {
        camera.pan.x = wx - player.x;
        camera.pan.y = wy - player.y;
        camera.clampPan();
      },
      screenToWorld: function (sx, sy) {
        return { x: camera.camX + sx / (camera.zoom * SCALE),
                 y: camera.camY + sy / (camera.zoom * SCALE) };
      },
      // Per-frame: clamp the view to the world (with the 64px margin
      // the town border uses) around player + pan. Returns the view
      // size the renderer needs for culling.
      update: function (player) {
        var viewW = camera.VW / (camera.zoom * SCALE);
        var viewH = camera.VH / (camera.zoom * SCALE);
        var totalW = WORLD_W + 128, totalH = WORLD_H + 128;
        var focusX = player.x + camera.pan.x, focusY = player.y + camera.pan.y;
        camera.camX = viewW >= totalW ? -64 + (totalW - viewW) / 2
          : Math.max(-64, Math.min(totalW - 64 - viewW, focusX - viewW / 2));
        camera.camY = viewH >= totalH ? -64 + (totalH - viewH) / 2
          : Math.max(-64, Math.min(totalH - 64 - viewH, focusY - viewH / 2));
        return { W: camera.VW, H: camera.VH, viewW: viewW, viewH: viewH };
      },
      resize: function () {
        var vv = window.visualViewport;
        camera.VW = Math.round(vv && vv.width ? vv.width : window.innerWidth);
        camera.VH = Math.round(vv && vv.height ? vv.height : window.innerHeight);
        camera.DPR = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(camera.VW * camera.DPR);
        canvas.height = Math.round(camera.VH * camera.DPR);
        canvas.style.width = camera.VW + "px";
        canvas.style.height = camera.VH + "px";
      }
    };
    window.addEventListener("resize", camera.resize);
    window.addEventListener("orientationchange", function () { setTimeout(camera.resize, 60); });
    if (window.visualViewport && window.visualViewport.addEventListener) {
      window.visualViewport.addEventListener("resize", camera.resize);
    }
    camera.resize();
    return camera;
  }
  window.QuestCamera = { create: create };
})();
