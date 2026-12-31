// Portfolio Quest renderer: every canvas draw (tiles, buildings,
// sprites, night overlay, labels, mini-map, guide arrow, proximity
// prompt) plus the per-frame render pass. Classic script (CSP: no
// modules/inline), loaded before game.js.
// create(S) -> { render, buildTerrain, drawMinimap } where S is the
// shared context game.js builds: constants/world objects by
// reference, mutable game state through getters/setters (S.night,
// S.visited, ...), the shared camera (game-camera.js) and callbacks
// into game logic. Drawing code moved verbatim from game.js; only
// bare state/camera identifiers became S.* / camera.*.
(function () {
  "use strict";
  function create(S) {
    var TILE = S.TILE, COLS = S.COLS, ROWS = S.ROWS, SCALE = S.SCALE;
    var WORLD_W = S.WORLD_W, WORLD_H = S.WORLD_H;
    var GRASS = S.GRASS, PATH = S.PATH, TREE = S.TREE, WATER = S.WATER,
        FLOWER = S.FLOWER, ROCK = S.ROCK;
    var ctx = S.ctx, camera = S.camera, player = S.player, grid = S.grid;
    var PLACES = S.PLACES, BONUS = S.BONUS, MFA = S.MFA, QUEST_ORDER = S.QUEST_ORDER;
    var BLDGS = S.BLDGS, LAMPS = S.LAMPS, ANIMALS = S.ANIMALS;
    var PLAY_ITEMS = S.PLAY_ITEMS, PLOTS = S.PLOTS, BALL = S.BALL, GOAL = S.GOAL;
    var ROOF = S.ROOF, minimapCtx = S.minimapCtx, minimapWrap = S.minimapWrap;
    var mulberry32 = S.mulberry32;
    var bldgH = S.bldgH, bldgHalf = S.bldgHalf, topTile = S.topTile;
    var buildingVisited = S.buildingVisited, placeById = S.placeById;
    var allFound = S.allFound, chestTile = S.chestTile;
    var mailboxCenter = S.mailboxCenter, nearestAnimal = S.nearestAnimal;
    var nearestPlace = S.nearestPlace, nearestPlayItem = S.nearestPlayItem;
    var playAnchor = S.playAnchor, playSeconds = S.playSeconds;
    var swingAngle = S.swingAngle, seesawAngle = S.seesawAngle;
    var riderPos = S.riderPos, onWater = S.onWater, ballDist = S.ballDist;
    var tourTarget = S.tourTarget, tourStops = S.tourStops;
    var FIREFLIES = null;
    var terrainCache = null;
    var lastMinimapAt = 0;
  function buildFireflies() {
    var r = mulberry32(99), out = [], guard = 0;
    while (out.length < 14 && guard++ < 2000) {
      var tx = Math.floor(r() * COLS), ty = Math.floor(r() * ROWS);
      var t = grid[ty][tx];
      if (t !== GRASS && t !== PATH && t !== FLOWER) continue;
      out.push({
        bx: tx * TILE + 8 + Math.floor(r() * 9) - 4,
        by: ty * TILE + 8 + Math.floor(r() * 9) - 4,
        rx: 6 + r() * 12, ry: 4 + r() * 8,
        sp: 0.3 + r() * 0.4, ph: r() * Math.PI * 2,
        bf: 0.8 + r() * 1.2, bp: r() * Math.PI * 2
      });
    }
    return out;
  }

  // ---- Drawing helpers (low-res pixel coords; the frame scales by SCALE*zoom) ----
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  }
  function wrapLines(text, font, maxWidth, maxLines) {
    ctx.font = font;
    var lines = [];
    String(text).split(/\n\s*\n/).forEach(function (para, pi, paras) {
      // A single newline is a hard break, so each bullet point starts on
      // its own line; a blank line still separates paragraphs.
      para.split(/\n/).forEach(function (seg) {
        var words = seg.split(/\s+/).filter(function (w) { return w.length > 0; });
        var line = "";
        words.forEach(function (word) {
          var test = line ? line + " " + word : word;
          if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
          else line = test;
        });
        if (line) lines.push(line);
      });
      if (pi < paras.length - 1) lines.push("");
    });
    if (maxLines && lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = lines[maxLines - 1].replace(/\.?$/, "…");
    }
    return lines;
  }
  function drawCatIcon(cat, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#f2ead8";
    ctx.strokeStyle = "#f2ead8";
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (cat === "school") {
      ctx.beginPath();
      ctx.moveTo(-s, -1); ctx.lineTo(0, -s * 0.6); ctx.lineTo(s, -1); ctx.lineTo(0, s * 0.6); ctx.closePath(); ctx.fill();
      ctx.fillRect(-s * 0.55, s * 0.1, s * 1.1, s * 0.5);
      ctx.beginPath(); ctx.moveTo(s, -1); ctx.lineTo(s, s * 0.8); ctx.stroke();
    } else if (cat === "work") {
      ctx.fillRect(-s * 0.85, -s * 0.4, s * 1.7, s * 1.05);
      ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.4); ctx.lineTo(-s * 0.4, -s * 0.75); ctx.lineTo(s * 0.4, -s * 0.75); ctx.lineTo(s * 0.4, -s * 0.4); ctx.stroke();
    } else if (cat === "projects") {
      ctx.fillRect(-s * 0.25, -s, s * 0.5, s * 0.5);
      ctx.beginPath();
      ctx.moveTo(-s * 0.25, -s * 0.5); ctx.lineTo(-s * 0.8, s * 0.8);
      ctx.quadraticCurveTo(0, s * 1.05, s * 0.8, s * 0.8); ctx.lineTo(s * 0.25, -s * 0.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#16202f";
      ctx.beginPath(); ctx.arc(-s * 0.15, s * 0.45, s * 0.14, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.3, s * 0.6, s * 0.11, 0, Math.PI * 2); ctx.fill();
    } else if (cat === "skills") {
      ctx.beginPath(); ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2); ctx.fill();
      for (var a = 0; a < 8; a++) {
        ctx.save(); ctx.rotate(a * Math.PI / 4);
        ctx.fillRect(-s * 0.14, -s, s * 0.28, s * 0.45);
        ctx.restore();
      }
    } else if (cat === "certs") {
      ctx.beginPath(); ctx.moveTo(-s * 0.5, -s); ctx.lineTo(0, s * 0.1); ctx.lineTo(s * 0.5, -s); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, s * 0.35, s * 0.5, 0, Math.PI * 2); ctx.fill();
    } else if (cat === "contact") {
      ctx.strokeRect(-s, -s * 0.6, s * 2, s * 1.2);
      ctx.beginPath(); ctx.moveTo(-s, -s * 0.6); ctx.lineTo(0, s * 0.2); ctx.lineTo(s, -s * 0.6); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-s, -s * 0.2); ctx.lineTo(0, -s); ctx.lineTo(s, -s * 0.2); ctx.closePath(); ctx.fill();
      ctx.fillRect(-s * 0.7, -s * 0.2, s * 1.4, s * 0.9);
    }
    ctx.restore();
  }
  function drawLabelPillScreen(cx, top, label, cat, visitedFlag, fontPx) {
    ctx.font = "bold " + fontPx + "px system-ui, sans-serif";
    var tw = ctx.measureText(label).width;
    var pw = 30 + tw + 10, ph = 24;
    var px = cx - pw / 2;
    // LED names: the pill stays dark and the letters themselves glow,
    // like lit sign letters, at night.
    ctx.fillStyle = "rgba(22,32,47,0.94)";
    rr(px, top, pw, ph, 2); ctx.fill();
    ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 2; ctx.stroke();
    drawCatIcon(cat, px + 15, top + ph / 2, 7);
    ctx.fillStyle = S.night ? "#fffbe8" : "#ffffff"; ctx.textAlign = "left";
    if (S.night) { ctx.save(); ctx.shadowColor = "rgba(255, 217, 122, 0.95)"; ctx.shadowBlur = 12; }
    ctx.fillText(label, px + 28, top + ph / 2 + 5);
    if (S.night) ctx.restore();
    if (visitedFlag) {
      var bx = px + pw + 12, by = top + ph / 2;
      ctx.fillStyle = "#f6d743";
      ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#16202f"; ctx.lineWidth = 2; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(bx - 5, by); ctx.lineTo(bx - 1.5, by + 4); ctx.lineTo(bx + 5, by - 4);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(cx, top - 14, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#c0392b"; ctx.font = "bold 14px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("!", cx, top - 14 + 5);
      ctx.textAlign = "left";
    }
  }
  function grassBase(sx, sy, tx, ty) {
    ctx.fillStyle = "#67b35c"; ctx.fillRect(sx, sy, TILE, TILE);
    var hash = (tx * 31 + ty * 17) % 6;
    ctx.fillStyle = "#4e9a48";
    ctx.fillRect(sx + 3, sy + 4, 1, 1);
    ctx.fillRect(sx + 11, sy + 9, 1, 1);
    if (hash % 2 === 0) ctx.fillRect(sx + 7, sy + 13, 1, 1);
    ctx.fillStyle = "#7cc46e";
    ctx.fillRect(sx + 13, sy + 3, 1, 1);
    if (hash % 3 === 0) ctx.fillRect(sx + 5, sy + 11, 1, 1);
    if (hash === 1) {
      ctx.fillStyle = "#4e9a48";
      ctx.fillRect(sx + 5, sy + 6, 1, 3);
      ctx.fillRect(sx + 8, sy + 5, 1, 4);
      ctx.fillRect(sx + 11, sy + 6, 1, 3);
    }
  }
  function drawTile(t, tx, ty) {
    var sx = tx * TILE, sy = ty * TILE;
    if (t === WATER) {
      ctx.fillStyle = "#4a90d9"; ctx.fillRect(sx, sy, TILE, TILE);
      ctx.fillStyle = "#7ab8e8";
      ctx.fillRect(sx + 3, sy + 7, 6, 1);
      ctx.fillRect(sx + 9, sy + 11, 4, 1);
      ctx.fillStyle = "#2f6fb0";
      if (ty > 0 && grid[ty - 1][tx] !== WATER) ctx.fillRect(sx, sy, TILE, 1);
      if (ty < ROWS - 1 && grid[ty + 1][tx] !== WATER) ctx.fillRect(sx, sy + TILE - 1, TILE, 1);
      if (tx > 0 && grid[ty][tx - 1] !== WATER) ctx.fillRect(sx, sy, 1, TILE);
      if (tx < COLS - 1 && grid[ty][tx + 1] !== WATER) ctx.fillRect(sx + TILE - 1, sy, 1, TILE);
      return;
    }
    grassBase(sx, sy, tx, ty);
    if (t === PATH) {
      ctx.fillStyle = "#e8cf8a"; ctx.fillRect(sx, sy, TILE, TILE);
      ctx.fillStyle = "#d9ba6e";
      ctx.fillRect(sx + 3, sy + 5, 1, 1);
      ctx.fillRect(sx + 10, sy + 11, 1, 1);
      ctx.fillRect(sx + 13, sy + 3, 1, 1);
      if ((tx + ty) % 3 === 0) ctx.fillRect(sx + 6, sy + 9, 1, 1);
    } else if (t === FLOWER) {
      ctx.fillStyle = "#e86a92";
      ctx.fillRect(sx + 4, sy + 4, 1, 1); ctx.fillRect(sx + 6, sy + 4, 1, 1);
      ctx.fillRect(sx + 5, sy + 3, 1, 1); ctx.fillRect(sx + 5, sy + 5, 1, 1);
      ctx.fillStyle = "#f6d743"; ctx.fillRect(sx + 5, sy + 4, 1, 1);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(sx + 11, sy + 10, 1, 1); ctx.fillRect(sx + 12, sy + 11, 1, 1);
      ctx.fillStyle = "#e86a92"; ctx.fillRect(sx + 11, sy + 11, 1, 1);
    }
  }
  function drawTree(gx, gy) {
    var cx = gx * TILE + 8, cy = gy * TILE + 8;
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(cx - 8, cy + 6, 16, 2);
    ctx.fillStyle = "#6b4a2f"; ctx.fillRect(cx - 1, cy + 2, 2, 6);
    ctx.fillStyle = "#2e7a2e";
    ctx.fillRect(cx - 7, cy - 13, 14, 3);
    ctx.fillRect(cx - 9, cy - 10, 18, 4);
    ctx.fillRect(cx - 8, cy - 6, 16, 3);
    ctx.fillStyle = "#256b26";
    ctx.fillRect(cx - 8, cy - 3, 16, 1);
    ctx.fillStyle = "#4ea84e";
    ctx.fillRect(cx - 6, cy - 12, 4, 2);
    ctx.fillRect(cx + 2, cy - 9, 3, 1);
  }
  function drawRock(gx, gy) {
    var cx = gx * TILE + 8, cy = gy * TILE + 8;
    ctx.fillStyle = "rgba(0,0,0,0.15)";
    ctx.fillRect(cx - 5, cy + 6, 10, 1);
    ctx.fillStyle = "#8d8d94";
    ctx.fillRect(cx - 5, cy + 2, 10, 4);
    ctx.fillStyle = "#a9a9b0";
    ctx.fillRect(cx - 3, cy + 2, 4, 2);
  }
  function drawBench(px, py) {
    ctx.fillStyle = "#6b4a2f";
    ctx.fillRect(px, py, 12, 2);
    ctx.fillRect(px + 1, py + 2, 2, 3);
    ctx.fillRect(px + 9, py + 2, 2, 3);
    ctx.fillStyle = "#8a5a3a";
    ctx.fillRect(px, py - 3, 12, 2);
  }
  function drawGoal() {
    var x = GOAL.x, y0 = GOAL.y0, y1 = GOAL.y1, d = GOAL.depth;
    // Net: faint box behind the mouth.
    ctx.fillStyle = "rgba(255,255,255,0.20)";
    ctx.fillRect(x, y0, d, y1 - y0);
    ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 0.6;
    for (var ny = y0 + 4; ny < y1; ny += 4) { ctx.beginPath(); ctx.moveTo(x, ny); ctx.lineTo(x + d, ny); ctx.stroke(); }
    for (var nx2 = x + 3; nx2 < x + d; nx2 += 3) { ctx.beginPath(); ctx.moveTo(nx2, y0); ctx.lineTo(nx2, y1); ctx.stroke(); }
    // Frame and posts.
    ctx.strokeStyle = "#f4f6f8"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + d, y0); ctx.lineTo(x + d, y1); ctx.lineTo(x, y1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(x, y0, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y1, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#3a3f4a"; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.arc(x, y0, 2.2, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y1, 2.2, 0, Math.PI * 2); ctx.stroke();
  }
  function drawGoalBanner(now) {
    // Confetti in world space, updated by age from the goal mouth.
    if (S.confetti.length) {
      var k = camera.zoom * SCALE;
      S.confetti = S.confetti.filter(function (c) { return c.age < c.life; });
      S.confetti.forEach(function (c) {
        var sx = (c.x - camera.camX) * k, sy = (c.y - camera.camY) * k;
        ctx.globalAlpha = Math.max(0, 1 - c.age / c.life);
        ctx.fillStyle = c.color;
        ctx.fillRect(sx, sy, c.size * k / 2, c.size * k / 2);
      });
      ctx.globalAlpha = 1;
    }
    if (now > S.goalBannerUntil) return;
    ctx.font = "bold 30px system-ui, sans-serif";
    var tw = ctx.measureText("Goal!").width;
    var pw = tw + 44, ph = 48, px = camera.VW / 2 - pw / 2, py = Math.max(76, camera.VH * 0.16);
    ctx.fillStyle = "rgba(22,32,47,0.94)";
    rr(px, py, pw, ph, 16); ctx.fill();
    ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = "#f6d743"; ctx.textAlign = "center";
    ctx.fillText("Goal!", camera.VW / 2, py + 34);
    ctx.textAlign = "left";
  }
  function drawBall() {
    var cx = BALL.x, cy = BALL.y, r = BALL.r;
    if (BALL.inWater) {
      if (!S.reducedMotion) cy += Math.sin(performance.now() / 400) * 0.8;
      var age = (performance.now() - BALL.splashAt) / 1000;
      ctx.lineWidth = 1;
      for (var ri = 0; ri < 2; ri++) {
        var rr = r + 2 + ri * 3 + (age < 0.9 && !S.reducedMotion ? age * 12 : 0);
        var alpha = age < 0.9 ? 0.55 * (1 - age / 0.9) : 0.30;
        ctx.strokeStyle = "rgba(255,255,255," + alpha.toFixed(3) + ")";
        ctx.beginPath(); ctx.ellipse(cx, BALL.y + r - 0.5, rr, rr * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath(); ctx.ellipse(cx, cy + r - 0.5, r, 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = "#22262e";
    // Centre pentagon patch, rotating as the ball rolls.
    ctx.beginPath();
    for (var i = 0; i < 5; i++) {
      var a = BALL.angle + i * Math.PI * 2 / 5 - Math.PI / 2;
      var px = cx + Math.cos(a) * 2.2, py = cy + Math.sin(a) * 2.2;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    // Outer patches at the rim, same rotation.
    for (var j = 0; j < 5; j++) {
      var b = BALL.angle + j * Math.PI * 2 / 5 + Math.PI / 5;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(b) * (r + 0.5), cy + Math.sin(b) * (r + 0.5), 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = "#3a3f4a"; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  }
  function drawSeesaw(px, py, angle) {
    ctx.fillStyle = "#3a3f4a";
    ctx.beginPath();
    ctx.moveTo(px, py + 6); ctx.lineTo(px + 5, py); ctx.lineTo(px + 10, py + 6); ctx.closePath(); ctx.fill();
    // Board as a stepped pixel line, so it stays chunky while it tilts.
    // At angle 0 this is exactly the old flat board.
    var cx = px + 5, tan = Math.tan(angle);
    ctx.fillStyle = "#2e9e5b";
    for (var xo = -13; xo <= 12; xo++) {
      var yo = Math.round(xo * tan);
      ctx.fillRect(cx + xo, py + yo - 1, 1, 2);
    }
    function seatAt(ox, oy) {
      var c = Math.cos(angle), s = Math.sin(angle);
      return { x: Math.round(ox * c - oy * s), y: Math.round(ox * s + oy * c) };
    }
    ctx.fillStyle = "#c0392b";
    var l = seatAt(-12, -2), r = seatAt(12, -2);
    ctx.fillRect(cx + l.x - 2, py + l.y - 1, 4, 2);
    ctx.fillRect(cx + r.x - 2, py + r.y - 1, 4, 2);
  }
  function drawRoundabout(cx, cy, angle) {
    ctx.fillStyle = "#c0392b";
    ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f2ead8";
    ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
    // Handles spin around the centre. At angle 0 these are exactly the
    // old north/south/east/west handles.
    ctx.fillStyle = "#3a3f4a";
    for (var k = 0; k < 4; k++) {
      var a = angle + k * Math.PI / 2;
      var hx = Math.round(cx + 8 * Math.cos(a)), hy = Math.round(cy + 8 * Math.sin(a));
      ctx.fillRect(hx - 1, hy - 1, 2, 2);
    }
  }
  function drawSwingSet(ox, oy, activeSeat, angle) {
    ctx.fillStyle = "#3a3f4a";
    ctx.fillRect(ox, oy, 2, 12); ctx.fillRect(ox + 18, oy, 2, 12);
    ctx.fillRect(ox, oy, 20, 2);
    // Two seats hang from the bar. The ridden seat swings as a pendulum:
    // chains stay vertical but shift with the seat, and the seat rises
    // slightly at the extremes. At angle 0 this is exactly the old set.
    var seats = [
      { pivot: ox + 5, color: "#c0392b" },
      { pivot: ox + 14, color: "#2e6fb0" }
    ];
    seats.forEach(function (s, i) {
      var dx = 0, top = oy + 8;
      if (i === activeSeat) { dx = Math.round(6 * Math.sin(angle)); top = Math.round(oy + 2 + 6 * Math.cos(angle)); }
      ctx.fillStyle = "#9aa0ab";
      ctx.fillRect(s.pivot - 2 + dx, oy + 2, 1, top - (oy + 2));
      ctx.fillRect(s.pivot + 2 + dx, oy + 2, 1, top - (oy + 2));
      ctx.fillStyle = s.color; ctx.fillRect(s.pivot - 3 + dx, top, 6, 2);
    });
  }
  function drawSlide(ox, oy) {
    ctx.fillStyle = "#3a3f4a";
    ctx.fillRect(ox, oy + 8, 4, 2); ctx.fillRect(ox + 3, oy + 5, 4, 2); ctx.fillRect(ox + 6, oy + 2, 4, 2);
    ctx.fillStyle = "#f6d743";
    ctx.fillRect(ox + 9, oy + 2, 3, 2); ctx.fillRect(ox + 11, oy + 4, 3, 2); ctx.fillRect(ox + 13, oy + 6, 3, 2); ctx.fillRect(ox + 15, oy + 8, 3, 2);
  }
  function drawSpringRider(cx, cy, active) {
    var rock = active && !S.reducedMotion ? Math.sin(playSeconds() * 5.2) * 2 : 0;
    ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(cx - 8, cy + 8, 16, 2);
    ctx.fillStyle = "#3a3f4a"; ctx.fillRect(cx - 6, cy + 7, 12, 2);
    ctx.strokeStyle = "#3a3f4a"; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy + 7); ctx.lineTo(cx + 4, cy + 4); ctx.lineTo(cx - 4, cy + 1); ctx.lineTo(cx + 3 + rock, cy - 2);
    ctx.stroke();
    // Little horse: body, neck/head, mane, tail, saddle, handle.
    ctx.fillStyle = "#2e6fb0";
    ctx.fillRect(cx - 8 + rock, cy - 7, 15, 6);
    ctx.fillRect(cx + 5 + rock, cy - 12, 5, 7);
    ctx.fillRect(cx + 8 + rock, cy - 10, 4, 3);
    ctx.fillStyle = "#f6d743"; ctx.fillRect(cx + 3 + rock, cy - 13, 3, 7);
    ctx.fillStyle = "#c0392b"; ctx.fillRect(cx - 3 + rock, cy - 9, 7, 3);
    ctx.fillStyle = "#3a3f4a";
    ctx.fillRect(cx - 10 + rock, cy - 8, 3, 5);
    ctx.fillRect(cx + 7 + rock, cy - 8, 5, 1);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(cx + 8 + rock, cy - 11, 1, 1);
  }
  function drawMonkeyBars(cx, cy, active) {
    // Tall frame: rungs at cy-19..cy-14, so the robot can hang below
    // them with hands overhead and feet clear of the ground (cy+12).
    ctx.fillStyle = "rgba(0,0,0,0.16)"; ctx.fillRect(cx - 18, cy + 12, 36, 2);
    ctx.fillStyle = "#3a3f4a";
    ctx.fillRect(cx - 18, cy - 19, 2, 31); ctx.fillRect(cx + 16, cy - 19, 2, 31);
    ctx.fillRect(cx - 18, cy - 21, 36, 2);
    ctx.fillStyle = "#9aa0ab";
    for (var i = 0; i < 6; i++) ctx.fillRect(cx - 15 + i * 6, cy - 19, 2, 5);
    ctx.fillStyle = "#c0392b";
    ctx.fillRect(cx - 18, cy - 22, 4, 2); ctx.fillRect(cx + 14, cy - 22, 4, 2);
  }
  function drawBasketball(cx, cy, active) {
    ctx.fillStyle = "rgba(0,0,0,0.16)"; ctx.fillRect(cx - 4, cy + 13, 18, 2);
    ctx.fillStyle = "#3a3f4a"; ctx.fillRect(cx + 9, cy - 8, 2, 21);
    ctx.fillStyle = "#f2ead8"; ctx.fillRect(cx + 1, cy - 14, 12, 9);
    ctx.strokeStyle = "#c0392b"; ctx.lineWidth = 1; ctx.strokeRect(cx + 4.5, cy - 11.5, 6, 5);
    ctx.strokeStyle = "#e07b2a"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx + 2, cy - 5, 5, 1.8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 2, cy - 4); ctx.lineTo(cx, cy + 1); ctx.lineTo(cx + 2, cy - 4);
    ctx.moveTo(cx + 6, cy - 4); ctx.lineTo(cx + 4, cy + 1); ctx.lineTo(cx + 2, cy - 4);
    ctx.stroke();
    // Ball rests by the robot, then arcs through the hoop on a loop.
    var bx = cx - 11, by = cy + 10;
    if (active) {
      if (S.reducedMotion) { bx = cx + 2; by = cy - 6; }
      else {
        var bt = (playSeconds() % 1.8) / 1.8;
        if (bt < 0.55) {
          var u = bt / 0.55;
          bx = cx - 11 + 13 * u;
          by = cy + 6 - Math.sin(u * Math.PI) * 13 + u * u * 2;
        } else if (bt < 0.75) { bx = cx + 2; by = cy - 4 + (bt - 0.55) / 0.2 * 12; }
        else { bx = cx - 4 + (bt - 0.75) / 0.25 * -7; by = cy + 10 - Math.abs(Math.sin((bt - 0.75) / 0.25 * Math.PI)) * 3; }
      }
    }
    ctx.fillStyle = "#e07b2a"; ctx.beginPath(); ctx.arc(bx, by, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#7a3d12"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(bx - 3.5, by); ctx.lineTo(bx + 3.5, by); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx, by - 3.5); ctx.lineTo(bx, by + 3.5); ctx.stroke();
  }
  function drawHopscotch(cx, cy) {
    var cells = [[0, 10], [-6, 3], [6, 3], [0, -4], [-6, -11], [6, -11]];
    ctx.fillStyle = "rgba(255,255,255,0.30)";
    cells.forEach(function (c) { ctx.fillRect(cx + c[0] - 5, cy + c[1] - 3, 10, 7); });
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.4;
    cells.forEach(function (c) { ctx.strokeRect(cx + c[0] - 5, cy + c[1] - 3, 10, 7); });
    ctx.fillStyle = "#3454e0"; ctx.font = "bold 6px system-ui, sans-serif"; ctx.textAlign = "center";
    cells.forEach(function (c, i) { ctx.fillText(String(i + 1), cx + c[0], cy + c[1] + 2); });
    ctx.textAlign = "left";
    ctx.fillStyle = "#c0392b"; ctx.beginPath(); ctx.arc(cx + 11, cy + 12, 2, 0, Math.PI * 2); ctx.fill();
  }
  function drawTrampoline(cx, cy, active) {
    var dip = active && !S.reducedMotion ? Math.max(0, Math.cos(playSeconds() * 3.4)) * 2 : 0;
    ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.beginPath(); ctx.ellipse(cx, cy + 9, 17, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#3a3f4a";
    ctx.fillRect(cx - 13, cy + 4, 2, 6); ctx.fillRect(cx + 11, cy + 4, 2, 6);
    ctx.fillStyle = "#2e6fb0"; ctx.beginPath(); ctx.ellipse(cx, cy + 3, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#17213a"; ctx.beginPath(); ctx.ellipse(cx, cy + 3 + dip * 0.4, 13, 4.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(cx, cy + 3, 15, 5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  function drawFlowerBed(px, py, w) {
    ctx.fillStyle = "#7a5c38"; ctx.fillRect(px, py, w, 6);
    ctx.fillStyle = "#e86a92";
    ctx.fillRect(px + 3, py + 1, 1, 1); ctx.fillRect(px + 9, py + 3, 1, 1); ctx.fillRect(px + 15, py + 1, 1, 1);
    ctx.fillStyle = "#f6d743";
    ctx.fillRect(px + 6, py + 2, 1, 1); ctx.fillRect(px + 12, py + 4, 1, 1);
  }
  function drawPlots() {
    PLOTS.forEach(function (p) {
      var ox = p.x0 * TILE, oy = p.y0 * TILE;
      var w = (p.x1 - p.x0 + 1) * TILE, h = (p.y1 - p.y0 + 1) * TILE;
      if (p.ground) { ctx.fillStyle = p.ground; ctx.fillRect(ox, oy, w, h); }
      if (p.kind === "play") {
        // Fenced playground: rails and posts around the sand. Each
        // playground has its own three games (see PLAY_ITEMS).
        ctx.strokeStyle = "#8a5a3a"; ctx.lineWidth = 1;
        ctx.strokeRect(ox + 1, oy + 1, w - 2, h - 2);
        ctx.fillStyle = "#8a5a3a";
        for (var fx = 0; fx <= w; fx += 16) { ctx.fillRect(ox + fx, oy, 2, 4); ctx.fillRect(ox + fx, oy + h - 4, 2, 4); }
        for (var fy = 0; fy <= h; fy += 16) { ctx.fillRect(ox, oy + fy, 4, 2); ctx.fillRect(ox + w - 4, oy + fy, 4, 2); }
        // Draw this playground's three games from PLAY_ITEMS, so each
        // plot shows exactly the games assigned to it above.
        PLAY_ITEMS.forEach(function (it) {
          if (it.plot !== p) return;
          var active = S.playing && S.playing.item === it;
          if (it.type === "swing") {
            if (it.seat !== 0) return; // one set, two seats
            var swSeat = active ? it.seat : (S.playing && S.playing.item.type === "swing" && S.playing.item.plot === p ? S.playing.item.seat : -1);
            drawSwingSet(ox + 8, oy + 10, swSeat, swSeat >= 0 ? swingAngle() : 0);
          } else if (it.type === "slide") drawSlide(it.ox, it.oy);
          else if (it.type === "seesaw") drawSeesaw(it.pivotX - 5, it.pivotY, active ? seesawAngle() : 0);
          else if (it.type === "roundabout") drawRoundabout(it.cx, it.cy, active && !S.reducedMotion ? playSeconds() * 2.5 : 0);
          else if (it.type === "springrider") drawSpringRider(it.cx, it.cy, active);
          else if (it.type === "monkeybars") drawMonkeyBars(it.cx, it.cy, active);
          else if (it.type === "basketball") drawBasketball(it.cx, it.cy, active);
          else if (it.type === "hopscotch") drawHopscotch(it.cx, it.cy);
          else if (it.type === "trampoline") drawTrampoline(it.cx, it.cy, active);
        });
      } else if (p.kind === "work") {
        drawBench(ox + 36, oy + 20);
      } else if (p.kind === "garden") {
        drawFlowerBed(ox + 6, oy + 8, 28);
        drawBench(ox + 12, oy + 22);
      } else if (p.kind === "court") {
        drawBench(ox + 10, oy + 8);
        drawFlowerBed(ox + 8, oy + h - 10, 24);
      }
    });
  }
  function drawLamp(gx, gy) {
    var cx = gx * TILE + 8, base = gy * TILE + 16;
    ctx.fillStyle = "#3a3f4a"; ctx.fillRect(cx - 1, base - 12, 2, 12);
    ctx.fillStyle = S.night ? "#ffd97a" : "#2b2f3a"; ctx.fillRect(cx - 3, base - 15, 6, 3);
    ctx.fillStyle = S.night ? "#fff275" : "#9aa0ab"; ctx.fillRect(cx - 1, base - 14, 2, 2);
  }
  // Hidden treasure chest: a golden chest in the far corner. Closed
  // until found; lid raised with gold spilling out once opened.
  function drawChest(cx, cy, open) {
    ctx.fillStyle = "rgba(0,0,0,0.20)";
    ctx.fillRect(cx - 10, cy + 8, 20, 2);
    if (open) {
      ctx.fillStyle = "#8a5a3a"; ctx.fillRect(cx - 9, cy - 2, 18, 10);
      ctx.fillStyle = "#fff275"; ctx.fillRect(cx - 7, cy - 2, 14, 3);
      ctx.fillStyle = "#e8b93c"; ctx.fillRect(cx - 9, cy - 2, 18, 1);
      ctx.fillStyle = "#6e4526"; ctx.fillRect(cx - 9, cy - 10, 18, 5);
      ctx.fillStyle = "#e8b93c"; ctx.fillRect(cx - 9, cy - 10, 18, 1);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 12, cy - 6, 1, 1); ctx.fillRect(cx + 11, cy - 4, 1, 1);
      ctx.fillRect(cx - 6, cy - 8, 1, 1); ctx.fillRect(cx + 5, cy - 12, 1, 1);
    } else {
      ctx.fillStyle = "#8a5a3a"; ctx.fillRect(cx - 9, cy - 6, 18, 14);
      ctx.fillStyle = "#6e4526"; ctx.fillRect(cx - 9, cy - 6, 18, 5);
      ctx.fillStyle = "#e8b93c";
      ctx.fillRect(cx - 9, cy - 1, 18, 1);
      ctx.fillRect(cx - 2, cy - 6, 4, 14);
      ctx.fillStyle = "#3a2a18"; ctx.fillRect(cx - 1, cy + 2, 2, 3);
    }
  }
  function drawDevWorkshop(b) {
    // Small bonus workshop: 3 tiles wide, blue roof, code window.
    var cx = b.x * TILE + 8, cy = b.y * TILE + 8;
    var H = bldgH(b), base = cy + 8, roofTop = base - H, wallTop = roofTop + 14;
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(cx - 26, base + 1, 52, 3);
    ctx.fillStyle = "#efe6cc"; ctx.fillRect(cx - 24, wallTop, 48, H - 14);
    for (var row = 0; row < (H - 14) / 4; row++) {
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      ctx.fillRect(cx - 24, wallTop + row * 4, 48, 1);
    }
    ctx.fillStyle = ROOF.devworkshop; ctx.fillRect(cx - 26, roofTop, 52, 14);
    ctx.fillStyle = "rgba(0,0,0,0.20)";
    for (var sx = 0; sx < 52; sx += 8) ctx.fillRect(cx - 26 + sx, roofTop, 1, 14);
    ctx.fillRect(cx - 26, roofTop + 13, 52, 1);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(cx - 26, roofTop, 52, 2);
    ctx.fillStyle = "rgba(0,0,0,0.30)";
    ctx.fillRect(cx - 24, wallTop, 48, 2);
    // Name on the roof band, two short lines.
    ctx.textAlign = "center";
    ctx.font = "bold 7px system-ui, sans-serif";
    ["Developer", "Workshop"].forEach(function (line, i) {
      ctx.lineWidth = 2; ctx.strokeStyle = "#17213a";
      ctx.strokeText(line, cx, roofTop + 7 + i * 7);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(line, cx, roofTop + 7 + i * 7);
    });
    ctx.textAlign = "left";
    // Code window: dark screen with bracket glyphs.
    ctx.fillStyle = "#f2ead8"; ctx.fillRect(cx - 21, wallTop + 3, 17, 13);
    ctx.fillStyle = S.night ? "#ffd97a" : "#17213a"; ctx.fillRect(cx - 20, wallTop + 4, 15, 11);
    ctx.fillStyle = S.night ? "#17213a" : "#7ee2a8";
    ctx.font = "bold 7px monospace";
    ctx.fillText("</>", cx - 19, wallTop + 12);
    // Door and steps.
    ctx.fillStyle = "#6b4a2f"; ctx.fillRect(cx + 6, base - 15, 11, 15);
    ctx.fillStyle = "rgba(0,0,0,0.30)"; ctx.fillRect(cx + 11, base - 13, 1, 11);
    ctx.fillStyle = "#f6d743"; ctx.fillRect(cx + 8, base - 8, 1, 1);
    ctx.fillStyle = "#b8a98a"; ctx.fillRect(cx + 3, base, 17, 2);
    ctx.fillStyle = "#a99a7d"; ctx.fillRect(cx + 1, base + 2, 21, 2);
    // Sign board with the projects icon, west of the door.
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(cx - 36, base + 8, 16, 2);
    ctx.fillStyle = "#6b4a2f"; ctx.fillRect(cx - 29, base + 2, 2, 6);
    ctx.fillStyle = "#2f3b4d"; ctx.fillRect(cx - 36, base - 10, 16, 12);
    ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 1;
    ctx.strokeRect(cx - 36, base - 10, 16, 12);
    drawCatIcon("projects", cx - 28, base - 4, 4);
    if (buildingVisited(b.bid)) {
      ctx.fillStyle = "#f6d743";
      ctx.beginPath(); ctx.arc(cx - 20, base - 10, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#16202f"; ctx.lineWidth = 1; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - 22, base - 10); ctx.lineTo(cx - 20.5, base - 8.5); ctx.lineTo(cx - 18, base - 12);
      ctx.stroke();
    }
  }
  function drawBuilding(b) {
    if (b.shape === "devworkshop") { drawDevWorkshop(b); return; }
    var cx = b.x * TILE + 8, cy = b.y * TILE + 8;
    var H = bldgH(b), base = cy + 8, roofTop = base - H, wallTop = roofTop + 20;
    var roof = ROOF[b.shape];
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(cx - 40, base + 1, 80, 3);
    // Brick walls: mortar lines with offset vertical joints, like the
    // buildings in the reference screenshots.
    ctx.fillStyle = "#efe6cc"; ctx.fillRect(cx - 36, wallTop, 72, H - 20);
    for (var row = 0; row < (H - 20) / 4; row++) {
      var wy = wallTop + row * 4;
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      ctx.fillRect(cx - 36, wy, 72, 1);
      ctx.fillStyle = "rgba(0,0,0,0.10)";
      var off = (row % 2) * 4;
      for (var jx = off; jx < 72; jx += 8) ctx.fillRect(cx - 36 + jx, wy, 1, 4);
    }
    // Roof, different for each building type.
    if (b.shape === "hall") {
      // Stepped pediment roof: narrow at the apex, wide at the eaves.
      for (var s = 0; s < 4; s++) {
        var w = 44 + s * 12, x = cx - w / 2, y = roofTop + s * 5;
        ctx.fillStyle = roof; ctx.fillRect(x, y, w, 5);
        if (s % 2) { ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(x, y, w, 5); }
      }
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(cx - 22, roofTop, 44, 2);
    } else if (b.shape === "house") {
      // Steep pitched roof: narrow at the apex, wide at the eaves, with a
      // chimney sitting on the right-hand slope.
      for (var p = 0; p < 6; p++) {
        var w2 = 20 + p * 12, x2 = cx - w2 / 2, y2 = roofTop + p * 3;
        ctx.fillStyle = roof; ctx.fillRect(x2, y2, w2, 4);
        if (p % 2) { ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(x2, y2, w2, 4); }
      }
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(cx - 10, roofTop, 20, 2);
      ctx.fillStyle = "#8a5a3a"; ctx.fillRect(cx + 26, roofTop + 10, 5, 9);
    } else {
      // Flat shaded roof with an overhang: bright ridge, darker bands
      // toward the eaves, staggered shingle ticks, and a shadow on the wall.
      ctx.fillStyle = roof; ctx.fillRect(cx - 40, roofTop, 80, 20);
      for (var band = 0; band < 4; band++) {
        var by = roofTop + band * 5;
        ctx.fillStyle = "rgba(0,0,0,0.20)";
        for (var sx = (band % 2) * 4; sx < 80; sx += 8) ctx.fillRect(cx - 40 + sx, by, 1, 5);
        ctx.fillRect(cx - 40, by + 4, 80, 1);
      }
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(cx - 40, roofTop, 80, 2);
      if (b.shape === "office") { ctx.fillStyle = "#8d8d94"; ctx.fillRect(cx - 10, roofTop - 5, 12, 5); }
      if (b.shape === "workshop") { ctx.fillStyle = "#8d8d94"; ctx.fillRect(cx - 10, roofTop - 4, 12, 4); }
    }
    ctx.fillStyle = "rgba(0,0,0,0.30)";
    ctx.fillRect(cx - 36, wallTop, 72, 2);
    // Windows with a cross frame, like the reference buildings.
    function win(wx, wy, w, h) {
      ctx.fillStyle = "#f2ead8"; ctx.fillRect(wx - 1, wy - 1, w + 2, h + 2);
      ctx.fillStyle = S.night ? "#ffd97a" : "#2a3a5e"; ctx.fillRect(wx, wy, w, h);
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.fillRect(wx + 6, wy, 1, h);
      ctx.fillRect(wx, wy + 6, w, 1);
      ctx.fillStyle = "#dfe9f5"; ctx.fillRect(wx + 1, wy + 1, 2, 2);
      ctx.fillStyle = "#b8a98a"; ctx.fillRect(wx - 1, wy + h + 1, w + 2, 1);
    }
    if (b.shape === "office") {
      [wallTop + 6, wallTop + 24].forEach(function (wy) {
        win(cx - 30, wy, 12, 12); win(cx - 6, wy, 12, 12); win(cx + 18, wy, 12, 12);
      });
    } else if (b.shape === "hall") {
      // Columns and two windows.
      ctx.fillStyle = "#f2ead8";
      [cx - 30, cx - 12, cx + 8, cx + 26].forEach(function (colX) {
        ctx.fillRect(colX, wallTop, 4, H - 20);
        ctx.fillRect(colX - 1, wallTop, 6, 2);
      });
      win(cx - 24, wallTop + 12, 10, 10); win(cx + 14, wallTop + 12, 10, 10);
    } else if (b.shape === "workshop") {
      // Wide workshop window and double doors.
      ctx.fillStyle = "#f2ead8"; ctx.fillRect(cx - 25, wallTop + 5, 50, 14);
      ctx.fillStyle = S.night ? "#ffd97a" : "#2a3a5e"; ctx.fillRect(cx - 24, wallTop + 6, 48, 12);
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.fillRect(cx - 8, wallTop + 6, 1, 12);
      ctx.fillRect(cx + 8, wallTop + 6, 1, 12);
      ctx.fillStyle = "#dfe9f5"; ctx.fillRect(cx - 23, wallTop + 7, 2, 2);
      ctx.fillStyle = "#6b4a2f";
      ctx.fillRect(cx - 12, base - 16, 12, 16);
      ctx.fillRect(cx, base - 16, 12, 16);
      ctx.fillStyle = "rgba(0,0,0,0.30)"; ctx.fillRect(cx - 1, base - 14, 2, 12);
      ctx.fillStyle = "#f6d743";
      ctx.fillRect(cx - 3, base - 9, 1, 1);
      ctx.fillRect(cx + 2, base - 9, 1, 1);
    } else if (b.shape === "school") {
      win(cx - 30, wallTop + 8, 12, 12); win(cx - 6, wallTop + 8, 12, 12); win(cx + 18, wallTop + 8, 12, 12);
      // Gold school flag, plus a blue work flag on City University,
      // which holds both a degree and a workplace.
      ctx.fillStyle = "#1a2233"; ctx.fillRect(cx + 28, roofTop - 10, 1, 10);
      ctx.fillStyle = "#c9a227"; ctx.fillRect(cx + 29, roofTop - 10, 7, 4);
      if (b.bid === "cityu") {
        ctx.fillStyle = "#1a2233"; ctx.fillRect(cx - 32, roofTop - 10, 1, 10);
        ctx.fillStyle = "#3454e0"; ctx.fillRect(cx - 39, roofTop - 10, 7, 4);
      }
    } else if (b.shape === "post") {
      // Striped awning, windows, and a mailbox.
      for (var ax = cx - 32; ax < cx + 32; ax += 8) {
        ctx.fillStyle = "#5a7a9a"; ctx.fillRect(ax, wallTop + 2, 4, 6);
        ctx.fillStyle = "#f2ead8"; ctx.fillRect(ax + 4, wallTop + 2, 4, 6);
      }
      win(cx - 30, wallTop + 12, 12, 12); win(cx + 18, wallTop + 12, 12, 12);
      ctx.fillStyle = "#2e6fb0"; ctx.fillRect(cx + 23, base - 10, 8, 10);
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1;
      ctx.strokeRect(cx + 23.5, base - 10.5, 7, 9);
      ctx.fillStyle = "#f6d743"; ctx.fillRect(cx + 23, base - 10, 8, 2);
      ctx.fillStyle = "#ffffff"; ctx.fillRect(cx + 25, base - 6, 4, 3);
      ctx.fillStyle = "#2e6fb0"; ctx.fillRect(cx + 26, base - 6, 2, 1);
      if (S.mailboxOpen) {
        // Door open, letter sticking out.
        ctx.fillStyle = "#f2ead8"; ctx.fillRect(cx + 25, base - 14, 4, 6);
        ctx.fillStyle = "#3454e0"; ctx.fillRect(cx + 25, base - 12, 4, 1);
      }
    } else {
      win(cx - 30, wallTop + 6, 12, 12); win(cx + 18, wallTop + 6, 12, 12);
    }
    // Door with panels and two steps (the workshop already has double doors).
    if (b.shape !== "workshop") {
      ctx.fillStyle = "#6b4a2f"; ctx.fillRect(cx - 6, base - 16, 12, 16);
      ctx.fillStyle = "rgba(0,0,0,0.30)"; ctx.fillRect(cx - 1, base - 14, 1, 12);
      ctx.fillStyle = "#f6d743"; ctx.fillRect(cx + 4, base - 9, 1, 1);
    }
    ctx.fillStyle = "#b8a98a"; ctx.fillRect(cx - 9, base, 18, 2);
    ctx.fillStyle = "#a99a7d"; ctx.fillRect(cx - 11, base + 2, 22, 2);
    // Sign board in front, like the shop signs in the reference.
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(cx - 46, base + 8, 16, 2);
    ctx.fillStyle = "#6b4a2f"; ctx.fillRect(cx - 39, base + 2, 2, 6);
    ctx.fillStyle = "#2f3b4d"; ctx.fillRect(cx - 46, base - 10, 16, 12);
    ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 1;
    ctx.strokeRect(cx - 46, base - 10, 16, 12);
    drawCatIcon(b.cat, cx - 38, base - 4, 4);
    // City University holds both a degree and a workplace, so it gets a
    // second sign on the other side showing the work icon.
    if (b.bid === "cityu") {
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.fillRect(cx + 30, base + 8, 16, 2);
      ctx.fillStyle = "#6b4a2f"; ctx.fillRect(cx + 37, base + 2, 2, 6);
      ctx.fillStyle = "#2f3b4d"; ctx.fillRect(cx + 30, base - 10, 16, 12);
      ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 1;
      ctx.strokeRect(cx + 30, base - 10, 16, 12);
      drawCatIcon("work", cx + 38, base - 4, 4);
    }
    // Visited tick on the sign, like the tick on visited project files:
    // a gold badge on the sign's top-right corner once the building's
    // place has been visited.
    if (buildingVisited(b.bid)) {
      ctx.fillStyle = "#f6d743";
      ctx.beginPath(); ctx.arc(cx - 30, base - 10, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#16202f"; ctx.lineWidth = 1; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - 32, base - 10); ctx.lineTo(cx - 30.5, base - 8.5); ctx.lineTo(cx - 28, base - 12);
      ctx.stroke();
    }
    // Name painted on the building itself: on the roof band for flat
    // roofs, on a nameplate at the top of the wall for the hall, and on
    // a centred wall plate for the house.
    ctx.textAlign = "center";
    if (b.shape === "hall") {
      ctx.fillStyle = "#17213a"; ctx.fillRect(cx - 36, wallTop, 72, 11);
      ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 1; ctx.strokeRect(cx - 36, wallTop, 72, 11);
      ctx.font = "bold 7px system-ui, sans-serif"; ctx.fillStyle = "#ffffff";
      ctx.fillText(b.label, cx, wallTop + 8);
    } else if (b.shape === "house") {
      ctx.fillStyle = "#17213a"; ctx.fillRect(cx - 20, wallTop + 2, 40, 10);
      ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 1; ctx.strokeRect(cx - 20, wallTop + 2, 40, 10);
      ctx.font = "bold 7px system-ui, sans-serif"; ctx.fillStyle = "#ffffff";
      ctx.fillText(b.label, cx, wallTop + 9);
    } else {
      var nameLines = wrapLines(b.label, "bold 7px system-ui, sans-serif", 74, 2);
      var nameY = nameLines.length > 1 ? roofTop + 8 : roofTop + 13;
      nameLines.forEach(function (line, i) {
        ctx.lineWidth = 2; ctx.strokeStyle = "#17213a";
        ctx.strokeText(line, cx, nameY + i * 9);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(line, cx, nameY + i * 9);
      });
    }
    ctx.textAlign = "left";
  }
  function drawFile(f) {
    var cx = f.x * TILE + 8, cy = f.y * TILE + 8;
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(cx - 7, cy + 7, 14, 2);
    if (f.id === "mfa" ? S.mfaVisited : S.visited[f.id]) ctx.globalAlpha = 0.55;
    ctx.fillStyle = "#fdfdf5"; ctx.fillRect(cx - 6, cy - 7, 12, 14);
    ctx.strokeStyle = "#1a2233"; ctx.lineWidth = 1;
    ctx.strokeRect(cx - 6, cy - 7, 12, 14);
    ctx.fillStyle = "#6a3fa0"; ctx.fillRect(cx - 6, cy - 7, 12, 3);
    ctx.fillStyle = "#e8e4da"; ctx.fillRect(cx + 3, cy - 7, 3, 3);
    ctx.fillStyle = "#9a9aa2";
    ctx.fillRect(cx - 4, cy - 1, 8, 1);
    ctx.fillRect(cx - 4, cy + 2, 8, 1);
    ctx.fillRect(cx - 4, cy + 5, 6, 1);
    ctx.globalAlpha = 1;
  }
  // The character is the pixel robot from the portfolio hero: dark navy
  // body, pale face screen, blue eyes, burnt-orange antenna bulb and
  // hand. It blinks on the same 9-second rhythm as the page robot, and
  // its antenna turns gold once the quest is complete.
  // Original pixel-style animals, each with a distinct silhouette.
  // Drawn facing right and mirrored by a.dir; bob/hop/flap freeze
  // under prefers-reduced-motion.
  function drawAnimal(a) {
    var t = S.reducedMotion ? 0 : a.phase;
    var hop = 0;
    if (!S.reducedMotion && a.moving) {
      if (a.kind === "rabbit") hop = Math.abs(Math.sin(t * 7)) * 3;
      else if (a.kind === "bird") hop = Math.abs(Math.sin(t * 9)) * 2 + 1;
      else if (a.kind === "duck") hop = Math.sin(t * 3) * 0.8;
      else hop = Math.abs(Math.sin(t * 8)) * 0.8;
    }
    var wag = S.reducedMotion ? 0 : Math.sin(t * 9) * 1.6;
    ctx.fillStyle = "rgba(0,0,0,0.20)";
    ctx.beginPath(); ctx.ellipse(a.x, a.y + 7, 8, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(Math.round(a.x), Math.round(a.y - hop));
    ctx.scale(a.dir, 1);
    function R(c, x, y, w, h) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
    if (a.kind === "cat") {
      R("#3a2a18", -6, 3, 2, 4); R("#3a2a18", 3, 3, 2, 4);
      R(a.color, -7, -3, 13, 7); R(a.color, 4, -8, 7, 7);
      R(a.color, 4, -11, 2, 3); R(a.color, 9, -11, 2, 3);
      R("#f2c49b", 5, -10, 1, 1); R("#f2c49b", 10, -10, 1, 1);
      R("#b45a18", -4, -3, 1, 5); R("#b45a18", -1, -3, 1, 5); R("#b45a18", 2, -3, 1, 5);
      ctx.strokeStyle = a.color; ctx.lineWidth = 2.4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-7, -1); ctx.quadraticCurveTo(-12, -3, -11, -9 + wag * 0.4); ctx.stroke();
      R("#17213a", 9, -6, 1.4, 1.8); R("#e86a92", 11, -4, 1.4, 1);
    } else if (a.kind === "dog") {
      R("#6e4526", -6, 3, 2.4, 4); R("#6e4526", 3, 3, 2.4, 4);
      R(a.color, -8, -4, 14, 8); R("#f2ead8", -2, -1, 7, 5);
      R(a.color, 4, -9, 8, 8); R("#f2ead8", 9, -5, 5, 4);
      R("#6e4526", 4, -10, 4, 7); // floppy ear
      ctx.strokeStyle = a.color; ctx.lineWidth = 2.6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(-12, -7 + wag); ctx.stroke();
      R("#17213a", 8, -7, 1.5, 1.8); R("#17213a", 13, -5, 1.8, 1.8);
      R("#c0392b", 4, -2, 3, 2); // collar
    } else if (a.kind === "duck") {
      R("#8a8d94", -8, -3, 14, 7); R("#f2ead8", -4, -1, 8, 4);
      R("#6e4526", -6, -4, 7, 3); // wing
      R(a.color, 4, -9, 7, 8); R("#f6d743", 10, -6, 5, 2.4);
      R("#ffffff", 4, -2, 3, 2);
      ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(-2, 6, 10, 2.2, 0, 0, Math.PI * 2); ctx.stroke();
      R("#17213a", 8, -7, 1.4, 1.6);
    } else if (a.kind === "bird") {
      var flap = S.reducedMotion || !a.moving ? 0 : Math.sin(t * 16) * 3;
      R("#2b4a8f", -11, -4, 6, 2.4); // tail
      R(a.color, -7, -6, 13, 8); R("#f2ead8", -1, -2, 7, 4);
      R(a.color, 3, -11, 7, 7);
      ctx.fillStyle = "#5b83e8";
      ctx.beginPath(); ctx.moveTo(-5, -5); ctx.lineTo(2, -8 - flap); ctx.lineTo(3, -1); ctx.closePath(); ctx.fill();
      R("#e07b2a", 10, -8, 4, 2);
      R("#17213a", 7, -9, 1.4, 1.6);
      R("#e07b2a", -2, 2, 1.2, 4); R("#e07b2a", 2, 2, 1.2, 4);
    } else if (a.kind === "rabbit") {
      R(a.color, -5, -14, 2.6, 9); R(a.color, -1, -15, 2.6, 10);
      R("#e8a0c0", -4.3, -13, 1.2, 6); R("#e8a0c0", -0.3, -14, 1.2, 7);
      R(a.color, -8, -4, 14, 8); R(a.color, 3, -8, 8, 8);
      R("#ffffff", -10, -3, 4, 4); // cottontail
      R("#d7dbe2", -2, -1, 7, 5);
      R("#8d939e", -6, 3, 6, 3); R("#8d939e", 3, 3, 5, 3);
      R("#17213a", 8, -6, 1.5, 1.8); R("#e86a92", 11, -4, 1.4, 1.2);
    } else { // fox
      R("#6e3418", -6, 3, 2.2, 4); R("#6e3418", 3, 3, 2.2, 4);
      R(a.color, -8, -4, 14, 8); R("#f2ead8", 0, -1, 6, 5);
      R(a.color, 4, -10, 8, 8); R("#f2ead8", 9, -5, 5, 4);
      R(a.color, 4, -14, 2.6, 5); R(a.color, 9, -14, 2.6, 5);
      R("#3a2a18", 4.6, -13, 1.2, 3); R("#3a2a18", 9.6, -13, 1.2, 3);
      ctx.strokeStyle = a.color; ctx.lineWidth = 4.4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-8, -2); ctx.quadraticCurveTo(-13, -1, -14, -6 + wag * 0.3); ctx.stroke();
      ctx.strokeStyle = "#f2ead8"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-13.4, -4.6 + wag * 0.3); ctx.lineTo(-14, -6 + wag * 0.3); ctx.stroke();
      R("#17213a", 8, -8, 1.5, 1.8); R("#17213a", 13, -5, 1.8, 1.8);
    }
    ctx.restore();
  }
  function drawPlayer() {
    var ox = player.x - 7, top = player.y - 10;
    var swim = onWater();
    var frame = (!S.reducedMotion && player.moving) ? Math.floor(player.dist / 9) % 2 : 0;
    var bob = !swim && player.moving ? frame : 0;
    var liftL = !swim && player.moving ? (frame === 0 ? 0 : 1) : 0;
    var liftR = !swim && player.moving ? (frame === 0 ? 1 : 0) : 0;
    var ty = top - bob;
    if (swim && !S.reducedMotion) ty += Math.round(Math.sin(performance.now() / 300));
    var gold = allFound();
    var now = performance.now() % 9000;
    var eyeH = (now > 8460 && now < 8820) ? 1 : 2;
    ctx.fillStyle = "rgba(0,0,0,0.20)";
    ctx.fillRect(player.x - 7, player.y + 8, 14, 2);
    var side = player.facing === "left" || player.facing === "right";
    var right = player.facing === "right";
    var hanging = !!(S.playing && S.playing.item && S.playing.item.type === "monkeybars");
    var hangPhase = S.reducedMotion ? 0 : playSeconds() * 6.2;
    // Antenna: navy stem, burnt-orange bulb (gold once the quest is done).
    // In profile the antenna leans toward the facing side.
    var antX = side ? (right ? ox + 8 : ox + 5) : ox + 6;
    ctx.fillStyle = "#17213a"; ctx.fillRect(antX, ty, 2, 2);
    // At night the antenna bulb glows yellow and pulses, like the robot
    // on the portfolio site does on dark backgrounds.
    if (S.night) {
      var pulse = S.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin((performance.now() % 2200) / 2200 * Math.PI * 2);
      var hg = ctx.createRadialGradient(antX + 1, ty - 1, 1, antX + 1, ty - 1, 14);
      hg.addColorStop(0, "rgba(255, 242, 117, " + (0.35 + 0.25 * pulse) + ")");
      hg.addColorStop(1, "rgba(255, 242, 117, 0)");
      ctx.fillStyle = hg;
      ctx.fillRect(antX - 13, ty - 15, 28, 28);
    }
    ctx.fillStyle = S.night ? "#fff275" : gold ? "#f6d743" : "#b0451f"; ctx.fillRect(antX - 1, ty - 3, 4, 3);
    // Head: navy frame. Front view keeps the full face screen and both eyes;
    // back view shows the plain panel; side view is a true profile with the
    // face on the leading side, one eye at the front edge, and an ear tab
    // on the trailing side.
    ctx.fillStyle = "#17213a"; ctx.fillRect(ox + 1, ty + 2, 12, 7);
    if (player.facing === "up") {
      ctx.fillStyle = "#e7ebfb"; ctx.fillRect(ox + 2, ty + 3, 10, 5);
      ctx.fillStyle = "#9aa0ab"; ctx.fillRect(ox + 4, ty + 4, 6, 2);
    } else if (side) {
      var faceX = right ? ox + 6 : ox + 2;
      var eyeX = right ? ox + 9 : ox + 3;
      ctx.fillStyle = "#e7ebfb"; ctx.fillRect(faceX, ty + 3, 6, 5);
      ctx.fillStyle = "#3454e0"; ctx.fillRect(eyeX, ty + 4, 2, eyeH);
      ctx.fillStyle = "#17213a"; ctx.fillRect(eyeX, ty + 7, 2, 1);
      ctx.fillStyle = "#2b3648"; ctx.fillRect(right ? ox : ox + 13, ty + 4, 1, 2);
    } else {
      ctx.fillStyle = "#e7ebfb"; ctx.fillRect(ox + 2, ty + 3, 10, 5);
      ctx.fillStyle = "#3454e0";
      ctx.fillRect(ox + 3, ty + 4, 2, eyeH); ctx.fillRect(ox + 9, ty + 4, 2, eyeH);
      ctx.fillStyle = "#17213a"; ctx.fillRect(ox + 6, ty + 7, 2, 1);
    }
    // Body: navy torso, blue chest panel, cream light. In profile the panel
    // sits on the leading side.
    ctx.fillStyle = "#17213a"; ctx.fillRect(ox + 2, ty + 9, 10, 5);
    if (player.facing === "up") {
      ctx.fillStyle = "#9aa0ab"; ctx.fillRect(ox + 4, ty + 10, 6, 2);
    } else if (side) {
      var panelX = right ? ox + 7 : ox + 2;
      ctx.fillStyle = "#3454e0"; ctx.fillRect(panelX, ty + 10, 5, 3);
      ctx.fillStyle = S.night ? "#fff275" : gold ? "#f6d743" : "#f5f1e7"; ctx.fillRect(panelX + 2, ty + 11, 2, 1);
    } else {
      ctx.fillStyle = "#3454e0"; ctx.fillRect(ox + 3, ty + 10, 8, 3);
      ctx.fillStyle = S.night ? "#fff275" : gold ? "#f6d743" : "#f5f1e7"; ctx.fillRect(ox + 6, ty + 11, 2, 1);
    }
    // Arms: on the monkey bars both arms reach overhead and grip the
    // rungs, alternating hand-over-hand along the bar. Petting uses
    // that same back-and-forth rhythm with ONE arm only, at normal
    // arm length. Otherwise, in profile the far arm is shaded dark
    // and the near arm swings with the walk, burnt-orange hand on
    // the visible arm.
    var petting = !hanging && !swim && S.petAnim && performance.now() < S.petAnim.until ? S.petAnim : null;
    if (petting) {
      var pa2 = petting.animal;
      // Rigid arm, exactly the normal idle arm: 2px wide, 4px long
      // (idle arm rect is 2x4 from ty+10). It never stretches — the
      // robot stepped close enough to reach, and the stroke is the
      // arm rotating back and forth at the monkey-bars rhythm
      // (6.2 rad/s), not extending. Segment to the hand centre is
      // 3px; the round cap and 2x2 hand make the total 4px, same
      // as idle. Static angle under reduced motion.
      var nearShX = pa2.x >= player.x ? ox + 13 : ox + 1;
      var farShX = pa2.x >= player.x ? ox + 1 : ox + 13;
      var shY = ty + 10;
      var baseAng2 = Math.atan2((pa2.y - 6) - shY, (pa2.x + pa2.dir * 2) - nearShX);
      var petElapsed = Math.max(0, performance.now() - petting.start - (petting.stepDur || 0));
      var petPhase = S.reducedMotion ? 0 : petElapsed / 1000 * 6.2;
      var armAng = baseAng2 + (S.reducedMotion ? 0 : Math.sin(petPhase) * 0.6);
      var handX2 = nearShX + Math.cos(armAng) * 3;
      var handY2 = shY + Math.sin(armAng) * 3;
      // Other arm stays in its normal idle position.
      ctx.fillStyle = "#2b3648"; ctx.fillRect(farShX - 1, ty + 10, 2, 4);
      ctx.lineCap = "round"; ctx.lineWidth = 2;
      ctx.strokeStyle = "#17213a";
      ctx.beginPath(); ctx.moveTo(nearShX, shY); ctx.lineTo(handX2, handY2); ctx.stroke();
      ctx.fillStyle = "#b0451f"; ctx.fillRect(handX2 - 1, handY2 - 1, 2, 2);
    } else if (hanging) {
      var hDir = right ? 1 : -1;
      var gripY = S.playing.item.cy - 18;
      var reach = Math.sin(hangPhase) * 4;
      var nearHandX = player.x + hDir * (3 + reach);
      var farHandX = player.x + hDir * (3 - reach);
      ctx.lineCap = "round"; ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#2b3648";
      ctx.beginPath(); ctx.moveTo(player.x - hDir * 2, ty + 10); ctx.lineTo(farHandX, gripY); ctx.stroke();
      ctx.strokeStyle = "#17213a";
      ctx.beginPath(); ctx.moveTo(player.x + hDir * 3, ty + 10); ctx.lineTo(nearHandX, gripY); ctx.stroke();
      ctx.fillStyle = "#8a3418"; ctx.fillRect(farHandX - 1, gripY - 1, 3, 3);
      ctx.fillStyle = "#b0451f"; ctx.fillRect(nearHandX - 1, gripY - 1, 3, 3);
    } else if (side) {
      var farX = right ? ox : ox + 12;
      var nearX = right ? ox + 12 : ox;
      var nearLift = right ? liftR : liftL;
      ctx.fillStyle = "#2b3648"; ctx.fillRect(farX, ty + 10, 2, 4);
      ctx.fillStyle = "#17213a"; ctx.fillRect(nearX, ty + 10 - nearLift, 2, 4);
      ctx.fillStyle = "#b0451f"; ctx.fillRect(nearX, ty + 13 - nearLift, 2, 1);
    } else {
      ctx.fillStyle = "#17213a";
      ctx.fillRect(ox, ty + 10 - liftL, 2, 4);
      ctx.fillRect(ox + 12, ty + 10 - liftR, 2, 4);
      ctx.fillStyle = "#b0451f"; ctx.fillRect(ox + 12, ty + 13 - liftR, 2, 1);
    }
    // Legs and feet, stepping with the walk cycle. In profile the far leg
    // is shaded dark and the near leg steps.
    if (side) {
      var legSwing = hanging && !S.reducedMotion ? Math.round(Math.sin(hangPhase) * 2) : 0;
      var farLegX = (right ? ox + 3 : ox + 8) + legSwing;
      var nearLegX = (right ? ox + 8 : ox + 3) + legSwing;
      var farLift = right ? liftL : liftR;
      var nearLegLift = right ? liftR : liftL;
      ctx.fillStyle = "#2b3648";
      ctx.fillRect(farLegX, ty + 14, 3, 3);
      ctx.fillStyle = "#17213a";
      ctx.fillRect(nearLegX, ty + 14, 3, 3);
      ctx.fillStyle = "#2b3648";
      ctx.fillRect(farLegX, ty + 17 - farLift, 3, 1);
      ctx.fillRect(nearLegX, ty + 17 - nearLegLift, 3, 1);
    } else {
      ctx.fillStyle = "#17213a";
      ctx.fillRect(ox + 3, ty + 14, 3, 3);
      ctx.fillRect(ox + 8, ty + 14, 3, 3);
      ctx.fillStyle = "#2b3648";
      ctx.fillRect(ox + 3, ty + 17 - liftL, 3, 1);
      ctx.fillRect(ox + 8, ty + 17 - liftR, 3, 1);
    }
    // Swimming: chest-deep — only the head stays above the water, and
    // the arms paddle on the surface instead of swinging like a walk.
    // The walk cycle is already switched off above while swimming.
    if (swim) {
      var wy = ty + 9;
      ctx.fillStyle = "rgba(74, 144, 217, 0.55)";
      ctx.fillRect(ox - 1, wy, 16, 12);
      // Breaststroke pull: both arms reach out together and draw back
      // in, instead of flapping up and down in opposite phases.
      var ext = S.reducedMotion ? 1 : Math.round(Math.sin(performance.now() / 280) + 1);
      ctx.fillStyle = "#17213a";
      ctx.fillRect(ox - 2 - ext, wy + 2, 3 + ext, 2);
      ctx.fillRect(ox + 12, wy + 2, 3 + ext, 2);
      ctx.fillStyle = "#b0451f";
      ctx.fillRect(ox - 2 - ext, wy + 2, 1, 2);
      ctx.fillRect(ox + 14 + ext, wy + 2, 1, 2);
      var ph = S.reducedMotion ? 0.3 : (performance.now() % 1200) / 1200;
      for (var r = 0; r < 2; r++) {
        var p = (ph + r * 0.5) % 1;
        ctx.strokeStyle = "rgba(255, 255, 255, " + (0.65 * (1 - p)).toFixed(2) + ")";
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(player.x, wy + 3, 11 + p * 7, 4 + p * 2, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }

  // ---- Mini-map: terrain, buildings, files, player, and the camera view ----
  var MINITILE = 5; // minimap pixels per world tile
  var minimapTerrain = null; // cached static terrain, redrawn never
  function drawMinimap() {
    var m = minimapCtx;
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.clearRect(0, 0, 220, 140);
    if (!minimapTerrain) {
      minimapTerrain = document.createElement("canvas");
      minimapTerrain.width = 220; minimapTerrain.height = 140;
      var tm = minimapTerrain.getContext("2d");
      for (var ty = 0; ty < ROWS; ty++) {
        for (var tx = 0; tx < COLS; tx++) {
          var t = grid[ty][tx];
          tm.fillStyle = t === PATH ? "#e3dbc5" : t === WATER ? "#6db3e8" : t === TREE ? "#2f7a3d" : t === ROCK ? "#9a9a9a" : t === FLOWER ? "#e8a0c0" : "#7fae6a";
          tm.fillRect(tx * MINITILE, ty * MINITILE, MINITILE, MINITILE);
        }
      }
    }
    m.drawImage(minimapTerrain, 0, 0);
    BLDGS.forEach(function (b) {
      m.fillStyle = buildingVisited(b.bid) ? "#d9a441" : "#17213a";
      m.fillRect((b.x - bldgHalf(b)) * MINITILE, topTile(b) * MINITILE, (b.w || 5) * MINITILE, (b.y - topTile(b) + 1) * MINITILE);
    });
    PLACES.forEach(function (p) {
      if (p.kind !== "file") return;
      m.fillStyle = S.visited[p.id] ? "#d9a441" : "#ffffff";
      m.fillRect(p.x * MINITILE, p.y * MINITILE, MINITILE, MINITILE);
    });
    // Building names, each placed to stay clear of its neighbours.
    var labelSide = { cityu: "above", bs: "above", certs: "aboveRight", skills: "left", house: "above", post: "right", aank: "below", devshop: "below" };
    var labelText = { cityu: "CityU", bs: "Informatics", certs: "Cert Hall", skills: "Skills", house: "My House", post: "Contact", aank: "Aankhijhyal", devshop: "Dev Shop" };
    m.font = "bold 9px system-ui, sans-serif";
    BLDGS.forEach(function (b) {
      var rx = (b.x - bldgHalf(b)) * MINITILE, rw = (b.w || 5) * MINITILE, rt = topTile(b) * MINITILE, rb = (b.y + 1) * MINITILE;
      var side = labelSide[b.bid], tx, ty;
      if (side === "above") { m.textAlign = "left"; tx = rx; ty = rt - 4; }
      else if (side === "aboveRight") { m.textAlign = "right"; tx = rx + rw; ty = rt - 4; }
      else if (side === "left") { m.textAlign = "right"; tx = rx - 2; ty = rt + (rb - rt) / 2 + 3; }
      else if (side === "right") { m.textAlign = "left"; tx = rx + rw + 2; ty = rt + (rb - rt) / 2 + 3; }
      else { m.textAlign = "left"; tx = rx; ty = rb + 12; }
      m.lineWidth = 3; m.strokeStyle = "#17213a";
      m.strokeText(labelText[b.bid], tx, ty);
      m.fillStyle = "#ffffff";
      m.fillText(labelText[b.bid], tx, ty);
    });
    // Guide route on the map, matching the arrow above the player: a
    // dashed gold line from the player to the next place in quest order,
    // with a pulsing ring on that place.
    var target = !S.dialog ? currentGuideTarget() : null;
    if (target) {
      var gx = target.x * MINITILE + MINITILE / 2, gy = target.y * MINITILE + MINITILE / 2;
      var qx = player.x / TILE * MINITILE, qy = player.y / TILE * MINITILE;
      // Route preview: player -> current stop -> remaining tour stops
      // (or next quest places), faint after the first leg.
      var preview = [];
      if (S.tourStep >= 0) preview = tourStops().slice(S.tourStep + 1);
      else preview = QUEST_ORDER.map(placeById).filter(function (p) { return p && !S.visited[p.id] && p.id !== target.id; }).slice(0, 2);
      m.strokeStyle = "rgba(246, 215, 67, 0.45)"; m.lineWidth = 1.5; m.setLineDash([2, 3]);
      m.beginPath(); m.moveTo(gx, gy);
      preview.forEach(function (p) { m.lineTo(p.x * MINITILE + MINITILE / 2, p.y * MINITILE + MINITILE / 2); });
      m.stroke();
      m.strokeStyle = "#f6d743"; m.lineWidth = 2; m.setLineDash([4, 3]);
      m.beginPath(); m.moveTo(qx, qy); m.lineTo(gx, gy); m.stroke();
      m.setLineDash([]);
      preview.forEach(function (p, i) {
        m.fillStyle = "#f6d743";
        m.beginPath(); m.arc(p.x * MINITILE + 2.5, p.y * MINITILE + 2.5, 3, 0, Math.PI * 2); m.fill();
        m.fillStyle = "#17213a"; m.font = "bold 6px system-ui, sans-serif"; m.textAlign = "center";
        m.fillText(String(i + 2), p.x * MINITILE + 2.5, p.y * MINITILE + 4.5);
      });
      m.strokeStyle = "#f6d743";
      m.beginPath(); m.arc(gx, gy, S.reducedMotion ? 5 : 5 + Math.sin(performance.now() / 300) * 1.5, 0, Math.PI * 2); m.stroke();
    }
    // Camera view rectangle.
    var vw = camera.VW / (camera.zoom * SCALE), vh = camera.VH / (camera.zoom * SCALE);
    m.strokeStyle = "#ffffff"; m.lineWidth = 1;
    m.strokeRect(camera.camX / TILE * MINITILE, camera.camY / TILE * MINITILE, vw / TILE * MINITILE, vh / TILE * MINITILE);
    // Player dot.
    var px = player.x / TILE * MINITILE, py = player.y / TILE * MINITILE;
    m.fillStyle = "#ff5a3c";
    m.beginPath(); m.arc(px, py, 3, 0, Math.PI * 2); m.fill();
    m.strokeStyle = "#ffffff"; m.lineWidth = 1; m.stroke();
    if (S.night) { m.fillStyle = "rgba(8, 14, 40, 0.5)"; m.fillRect(0, 0, 220, 140); }
    // Interactive-element markers, drawn after the night dim.
    PLOTS.forEach(function (p) {
      if (p.kind !== "play") return;
      var mx = (p.x0 + p.x1 + 1) / 2 * MINITILE, my = (p.y0 + 2) * MINITILE;
      m.strokeStyle = "#17213a"; m.lineWidth = 1;
      if (p.bid === "cityu") {
        m.fillStyle = "#f6d743";
        m.beginPath(); m.arc(mx, my, 3, 0, Math.PI * 2); m.fill(); m.stroke();
      } else if (p.bid === "bs") {
        m.fillStyle = "#2fd4c4";
        m.beginPath(); m.moveTo(mx, my - 4); m.lineTo(mx + 4, my); m.lineTo(mx, my + 4); m.lineTo(mx - 4, my); m.closePath(); m.fill(); m.stroke();
      } else {
        m.fillStyle = "#ff7aa2";
        m.fillRect(mx - 3, my - 3, 6, 6); m.strokeRect(mx - 3, my - 3, 6, 6);
      }
    });
    m.fillStyle = "#ffffff";
    m.beginPath(); m.arc(BALL.x / TILE * MINITILE, BALL.y / TILE * MINITILE, 3, 0, Math.PI * 2); m.fill();
    m.strokeStyle = "#17213a"; m.lineWidth = 1; m.stroke();
    var mmc = mailboxCenter();
    m.fillStyle = "#78beff";
    m.beginPath(); m.arc(mmc.x / TILE * MINITILE, mmc.y / TILE * MINITILE, 3, 0, Math.PI * 2); m.fill();
    m.strokeStyle = "#ffffff"; m.lineWidth = 1; m.stroke();
    ANIMALS.forEach(function (a) {
      m.fillStyle = a.color;
      m.beginPath(); m.arc(a.x / TILE * MINITILE, a.y / TILE * MINITILE, 2.4, 0, Math.PI * 2); m.fill();
      m.strokeStyle = "#ffffff"; m.lineWidth = 1; m.stroke();
    });
    var mct = chestTile();
    if (mct && !S.chestOpened && allFound()) {
      m.fillStyle = "#f6d743";
      m.beginPath(); m.arc(mct.x * MINITILE + 2.5, mct.y * MINITILE + 2.5, 4, 0, Math.PI * 2); m.fill();
      m.strokeStyle = "#17213a"; m.stroke();
    }
  }

  // Next place in quest order: the first one not visited yet. Both the
  // arrow above the player and the route on the mini-map point at it.
  function nextQuestTarget() {
    for (var i = 0; i < QUEST_ORDER.length; i++) {
      var p = placeById(QUEST_ORDER[i]);
      if (p && !S.visited[p.id]) return p;
    }
    // Quest done and treasure still hidden: the chest is the last step.
    if (allFound() && !S.chestOpened) {
      var chestT = chestTile();
      if (chestT) return { id: "chest", label: "Treasure chest", x: chestT.x, y: chestT.y };
    }
    return null;
  }
  function currentGuideTarget() { return tourTarget() || nextQuestTarget(); }


  // ---- Play affordances: signs and proximity prompt ----
  // Drawn in screen space after the night dimming, so interactive
  // elements stay readable day and night. Pulse is static under
  // prefers-reduced-motion.
  function playSign(cx, cy, label) {
    var k = camera.zoom * SCALE;
    var sx = (cx - camera.camX) * k, sy = (cy - camera.camY) * k;
    if (sx < -90 || sx > camera.VW + 90 || sy < -40 || sy > camera.VH + 40) return;
    ctx.font = "bold 11px system-ui, sans-serif";
    var tw = ctx.measureText(label).width;
    var pw = tw + 16, ph = 18;
    ctx.fillStyle = "rgba(22,32,47,0.92)";
    rr(sx - pw / 2, sy - ph / 2, pw, ph, 9); ctx.fill();
    ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
    ctx.fillText(label, sx, sy + 4);
    ctx.textAlign = "left";
  }
  function nearWaterTile() {
    var tx = Math.floor(player.x / TILE), ty = Math.floor(player.y / TILE);
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      var gx = tx + dx, gy = ty + dy;
      if (gx >= 0 && gy >= 0 && gx < COLS && gy < ROWS && grid[gy][gx] === WATER) return true;
    }
    return false;
  }
  function drawPlayAffordances(now) {
    var mc = mailboxCenter();
    var ct = chestTile();
    // Signs.
    PLOTS.forEach(function (p) {
      if (p.kind === "play") playSign((p.x0 + p.x1 + 1) / 2 * TILE, p.y0 * TILE - 8, p.name);
    });
    playSign(BALL.homeX, BALL.homeY - 20, "Soccer ball");
    playSign(BONUS.x * TILE + 8, BONUS.y * TILE - 34, "Developer Workshop \u00b7 Bonus");
    playSign(mc.x, mc.y - 20, "Mailbox");
    playSign(36 * TILE + 8, 9 * TILE - 14, "Pond \u2014 swim");
    playSign(6 * TILE + 8, 19 * TILE - 22, "Pond \u2014 swim");
    if (ct && !S.chestOpened && allFound()) playSign(ct.x * TILE + 8, ct.y * TILE - 14, "Treasure");
    // Heart after petting (the robot's arm stroke is in drawPlayer).
    ANIMALS.forEach(function (a) {
      if (performance.now() > a.happyUntil) return;
      var hx = (a.x - camera.camX) * camera.zoom * SCALE, hy = (a.y - 34 - camera.camY) * camera.zoom * SCALE;
      if (hx < -30 || hx > camera.VW + 30 || hy < -30 || hy > camera.VH + 30) return;
      ctx.fillStyle = "#ff7aa2";
      ctx.beginPath();
      ctx.moveTo(hx, hy + 7);
      ctx.bezierCurveTo(hx - 9, hy - 1, hx - 5, hy - 8, hx, hy - 3);
      ctx.bezierCurveTo(hx + 5, hy - 8, hx + 9, hy - 1, hx, hy + 7);
      ctx.fill();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.2; ctx.stroke();
    });
    if (S.petAnim && performance.now() >= S.petAnim.until) S.petAnim = null;
    // Proximity prompt: one unobtrusive pill, nearest interaction wins
    // in the same priority order as tryEnter.
    if (S.dialog || S.howtoOpen) { S.promptRect = null; return; }
    var prompt = null;
    var tap = S.coarsePointer;
    var nearAnimal = nearestAnimal(40), nearPlay = nearestPlayItem(40);
    var nearPlace = nearestPlace(48);
    var bd = ballDist();
    var playDist = nearPlay ? Math.hypot(playAnchor(nearPlay).x - player.x, playAnchor(nearPlay).y - player.y) : 1e9;
    var placeDist = nearPlace ? Math.hypot(nearPlace.x * TILE + 8 - player.x, nearPlace.y * TILE + 8 - player.y) : 1e9;
    var mailboxDist = Math.hypot(mc.x - player.x, mc.y - player.y);
    var chestDist = (ct && !S.chestOpened) ? Math.hypot(ct.x * TILE + 8 - player.x, ct.y * TILE + 8 - player.y) : 1e9;
    // Same decision order as tryEnter, so the prompt always names what
    // Space (or a tap) will actually do: ride, ball, pet, letter,
    // place, chest — nearest wins where tryEnter compares distances.
    if (S.playing) prompt = tap ? "Tap to hop off" : "Press Space to hop off";
    else if (nearPlay) {
      prompt = (nearAnimal && nearAnimal.dist < playDist)
        ? (tap ? "Tap to pet" : "Press Space to pet")
        : (tap ? "Tap to play" : "Press Space to play");
    }
    else if (bd <= 36 && bd <= playDist && (!nearAnimal || bd <= nearAnimal.dist) &&
             bd <= placeDist && bd <= mailboxDist && bd <= chestDist) {
      prompt = BALL.inWater ? (tap ? "Tap to retrieve ball" : "Press Space to retrieve ball") : (tap ? "Tap to kick" : "Press Space to kick");
    }
    else if (nearAnimal && nearAnimal.dist < placeDist && nearAnimal.dist < chestDist) {
      prompt = tap ? "Tap to pet" : "Press Space to pet";
    }
    else if (mailboxDist <= 36 && mailboxDist < placeDist && mailboxDist < chestDist) {
      prompt = tap ? "Tap mailbox to read the letter" : "Press Space to read the letter";
    }
    else if (nearPlace && placeDist <= chestDist) {
      prompt = tap ? "Tap to open" : "Press Space or tap to open";
    }
    else if (chestDist <= 48) prompt = tap ? "Tap the chest to open it" : "Press Space to open the chest";
    else if (onWater()) prompt = "Swimming \u2014 walk out at the edge";
    else if (nearWaterTile()) prompt = "Walk in to swim";
    if (!prompt) { S.promptRect = null; return; }
    ctx.font = "bold 14px system-ui, sans-serif";
    var tw = ctx.measureText(prompt).width;
    var pw = tw + 28, ph = 30;
    pw = Math.min(pw, camera.VW - 24);
    var px = Math.max(12, camera.VW / 2 - pw / 2);
    var py = camera.VH - (S.coarsePointer || camera.VW < 640 ? 168 : 92);
    if (camera.VW < 640 && !minimapWrap.classList.contains("collapsed")) py -= 112;
    py = Math.max(112, py);
    // Remember where the pill is so handleTap can run the prompted
    // action instead of tapping through to the world behind it.
    S.promptRect = [px, py, px + pw, py + ph];
    ctx.fillStyle = "rgba(22,32,47,0.94)";
    rr(px, py, pw, ph, 15); ctx.fill();
    ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
    ctx.fillText(prompt, px + pw / 2, py + 20);
    ctx.textAlign = "left";
  }

  // ---- Guide arrow: a pill above the player pointing at the next place in quest order ----
  function drawGuideArrow(now) {
    if (S.dialog || S.howtoOpen) return;
    var best = currentGuideTarget();
    if (!best) return;
    var k = camera.zoom * SCALE;
    var sx = (player.x - camera.camX) * k, sy = (player.y - camera.camY) * k;
    var label = (S.tourStep >= 0 ? "Tour " + (S.tourStep + 1) + "/" + tourStops().length + ": " : "Next: ") + best.label;
    ctx.setTransform(camera.DPR, 0, 0, camera.DPR, 0, 0);
    ctx.font = "bold 12px system-ui, sans-serif";
    var tw = ctx.measureText(label).width;
    var pw = tw + 34, ph = 24;
    var px = Math.max(8, Math.min(camera.VW - pw - 8, sx - pw / 2));
    var py = Math.max(8, sy - 66 + Math.sin(now / 300) * 2);
    ctx.fillStyle = "rgba(22,32,47,0.92)";
    rr(px, py, pw, ph, 12); ctx.fill();
    var ang = Math.atan2(best.y * TILE + 8 - player.y, best.x * TILE + 8 - player.x);
    ctx.save();
    ctx.translate(px + 14, py + 12);
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillStyle = "#f6d743";
    ctx.beginPath();
    ctx.moveTo(0, -7); ctx.lineTo(6, 6); ctx.lineTo(0, 3); ctx.lineTo(-6, 6);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "left";
    ctx.fillText(label, px + 24, py + 16);
  }


    // Cached static terrain (tiles + plots + goal): rendered once to
    // an offscreen canvas; each frame blits it instead of redrawing
    // ~1,200 tiles. Dynamic sprites still draw per frame. Called by
    // game.js at the same point the inline build used to run.
    function buildTerrain() {
      try {
        terrainCache = document.createElement("canvas");
        terrainCache.width = WORLD_W; terrainCache.height = WORLD_H;
        var mainCtx = ctx;
        ctx = terrainCache.getContext("2d");
        for (var cty = 0; cty < ROWS; cty++)
          for (var ctxX = 0; ctxX < COLS; ctxX++) drawTile(grid[cty][ctxX], ctxX, cty);
        ctx = mainCtx;
      } catch (e) { terrainCache = null; }
    }
    // Per-frame render pass (update stays in game.js frame()).
    function render(now) {
      var view = camera.update(player);
      var W = view.W, H = view.H, viewW = view.viewW, viewH = view.viewH;
    ctx.setTransform(camera.DPR, 0, 0, camera.DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.scale(camera.zoom * SCALE, camera.zoom * SCALE);
    ctx.translate(-camera.camX, -camera.camY);
    var x0 = Math.max(0, Math.floor(camera.camX / TILE)), x1 = Math.min(COLS - 1, Math.floor((camera.camX + viewW) / TILE));
    var y0 = Math.max(0, Math.floor(camera.camY / TILE)), y1 = Math.min(ROWS - 1, Math.floor((camera.camY + viewH) / TILE));
    if (terrainCache) {
      ctx.drawImage(terrainCache, 0, 0);
      drawPlots(); // playground items animate while in use
      drawGoal();
    } else {
      for (var ty = y0; ty <= y1; ty++) {
        for (var tx = x0; tx <= x1; tx++) drawTile(grid[ty][tx], tx, ty);
      }
      drawPlots();
      drawGoal();
    }
    var drawables = [];
    for (var dty = y0; dty <= y1; dty++) {
      for (var dtx = x0; dtx <= x1; dtx++) {
        if (grid[dty][dtx] === TREE) drawables.push({ y: dty, x: dtx, kind: "tree" });
        else if (grid[dty][dtx] === ROCK) drawables.push({ y: dty, x: dtx, kind: "rock" });
      }
    }
    BLDGS.forEach(function (b) { drawables.push({ y: b.y, x: b.x, kind: "building", b: b }); });
    PLACES.concat([MFA]).forEach(function (p) {
      if (p.kind === "file") drawables.push({ y: p.y, x: p.x, kind: "file", p: p });
    });
    LAMPS.forEach(function (l) { drawables.push({ y: l.y, x: l.x, kind: "lamp", l: l }); });
    ANIMALS.forEach(function (a) { drawables.push({ y: a.y / TILE, x: a.x / TILE, kind: "animal", a: a }); });
    drawables.push({ y: BALL.y / TILE, x: BALL.x / TILE, kind: "ball" });
    var chestT = chestTile();
    if (chestT) drawables.push({ y: chestT.y, x: chestT.x, kind: "chest" });
    var ride = riderPos();
    // While petting, the robot stands close enough that the animal
    // sprite would cover its short arm; draw it just in front.
    var petDrawY = (!ride && S.petAnim && now < S.petAnim.until) ? S.petAnim.animal.y / TILE + 0.01 : null;
    drawables.push({ y: petDrawY !== null ? petDrawY : (ride ? ride.y : player.y) / TILE, x: (ride ? ride.x : player.x) / TILE, kind: "player" });
    drawables.sort(function (a, c) { return (a.y - c.y) || (a.x - c.x); });
    drawables.forEach(function (d) {
      if (d.kind === "building") drawBuilding(d.b);
      else if (d.kind === "file") drawFile(d.p);
      else if (d.kind === "tree") drawTree(d.x, d.y);
      else if (d.kind === "rock") drawRock(d.x, d.y);
      else if (d.kind === "lamp") drawLamp(d.l.x, d.l.y);
      else if (d.kind === "animal") drawAnimal(d.a);
      else if (d.kind === "ball") drawBall();
      else if (d.kind === "chest") drawChest(d.x * TILE + 8, d.y * TILE + 8, S.chestOpened);
      else if (ride) {
        var sx = player.x, sy = player.y, sf = player.facing, sm = player.moving;
        player.x = ride.x; player.y = ride.y; player.moving = false;
        // On the roundabout the robot rides a handle around the disc,
        // so its facing follows its direction of travel: clockwise,
        // down, left, up, right, at the disc's own spin rate.
        if (S.playing.item.type === "roundabout" && !S.reducedMotion) {
          player.facing = ["down", "left", "up", "right"][Math.floor(playSeconds() * 2.5 / (Math.PI / 2)) % 4];
        } else if (S.playing.item.type === "monkeybars") {
          var dirRate = 1.7;
          player.facing = Math.cos(playSeconds() * dirRate) >= 0 ? "right" : "left";
        } else if (S.playing.item.type === "basketball") player.facing = "right";
        else player.facing = "down";
        drawPlayer();
        // Sitting must read as sitting, not standing on the bench: draw
        // the bench front over the robot's legs, so only head and torso
        // show above the seat.
        if (S.playing.item.type === "bench") drawBench(S.playing.item.bx - 6, S.playing.item.seatTop + 3);
        player.x = sx; player.y = sy; player.facing = sf; player.moving = sm;
      }
      else drawPlayer();
    });
    ctx.restore();
    // Screen-space labels (crisp text, constant size at any zoom).
    var k = camera.zoom * SCALE;
    // Night mode: dim the world, keep a warm pool of light around the
    // robot, and darken toward the edges. Labels, the guide arrow, and
    // dialogs are drawn after this, so they stay bright.
    if (S.night) {
      ctx.fillStyle = "rgba(8, 14, 40, 0.62)";
      ctx.fillRect(0, 0, W, H);
      var px = (player.x - camera.camX) * k, py = (player.y - camera.camY) * k;
      var glow = ctx.createRadialGradient(px, py, 24, px, py, 150);
      glow.addColorStop(0, "rgba(255, 214, 120, 0.22)");
      glow.addColorStop(0.55, "rgba(255, 214, 120, 0.06)");
      glow.addColorStop(1, "rgba(255, 214, 120, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(px - 150, py - 150, 300, 300);
      var vig = ctx.createRadialGradient(px, py, 90, px, py, Math.max(W, H) * 0.72);
      vig.addColorStop(0, "rgba(8, 14, 40, 0)");
      vig.addColorStop(1, "rgba(8, 14, 40, 0.68)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
      // Lampposts cast their own pools of light.
      LAMPS.forEach(function (l) {
        var sx = (l.x * TILE + 8 - camera.camX) * k, sy = (l.y * TILE + 8 - camera.camY) * k;
        if (sx < -80 || sx > W + 80 || sy < -80 || sy > H + 80) return;
        var lg = ctx.createRadialGradient(sx, sy, 4, sx, sy, 70);
        lg.addColorStop(0, "rgba(255, 214, 120, 0.30)");
        lg.addColorStop(1, "rgba(255, 214, 120, 0)");
        ctx.fillStyle = lg;
        ctx.fillRect(sx - 70, sy - 70, 140, 140);
      });
      // Lit building names, repainted on top of the dimming: the painted
      // boards sit under the overlay and wash out grey, so each board is
      // redrawn here with glowing letters, same geometry as the boards.
      BLDGS.forEach(function (b) {
        var cx = b.x * TILE + 8, cy = b.y * TILE + 8;
        var BH = bldgH(b), base = cy + 8, roofTop = base - BH, wallTop = roofTop + 20;
        var bcx = (cx - camera.camX) * k;
        if (bcx < -120 || bcx > W + 120) return;
        var font = "bold " + (7 * k) + "px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.font = font;
        function litText(txt, tx, ty) {
          ctx.fillStyle = "#ffffff";
          ctx.save(); ctx.shadowColor = "rgba(255, 217, 122, 1)"; ctx.shadowBlur = 18;
          ctx.fillText(txt, tx, ty);
          ctx.fillText(txt, tx, ty);
          ctx.restore();
          ctx.fillText(txt, tx, ty);
        }
        // The sign tick, repainted bright so the dimming does not wash
        // it out like it did the painted names.
        if (buildingVisited(b.bid)) {
          var tickOff = b.shape === "devworkshop" ? 20 : 30;
          var tx = (cx - tickOff - camera.camX) * k, ty = (base - 10 - camera.camY) * k;
          if (tx > -20 && tx < W + 20 && ty > -20 && ty < H + 20) {
            ctx.fillStyle = "#f6d743";
            ctx.beginPath(); ctx.arc(tx, ty, 4 * k, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#16202f"; ctx.lineWidth = 1 * k; ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(tx - 2 * k, ty); ctx.lineTo(tx - 0.5 * k, ty + 1.5 * k); ctx.lineTo(tx + 2 * k, ty - 2 * k);
            ctx.stroke();
          }
        }
        if (b.shape === "hall") {
          if ((wallTop + 11 - camera.camY) * k < -20 || (wallTop - camera.camY) * k > H + 20) return;
          litText(b.label, bcx, (wallTop + 8 - camera.camY) * k);
        } else if (b.shape === "house") {
          if ((wallTop + 12 - camera.camY) * k < -20 || (wallTop + 2 - camera.camY) * k > H + 20) return;
          litText(b.label, bcx, (wallTop + 9 - camera.camY) * k);
        } else {
          var nameLines = b.shape === "devworkshop" ? ["Developer", "Workshop"] : wrapLines(b.label, font, 74 * k, 2);
          var nameY = b.shape === "devworkshop" ? roofTop + 7 : (nameLines.length > 1 ? roofTop + 8 : roofTop + 13);
          var stripY = nameLines.length > 1 ? roofTop : roofTop + 4;
          var stripH = nameLines.length > 1 ? 20 : 12;
          if ((stripY + stripH - camera.camY) * k < -20 || (stripY - camera.camY) * k > H + 20) return;
          nameLines.forEach(function (line, i) {
            litText(line, bcx, (nameY + i * (b.shape === "devworkshop" ? 7 : 9) - camera.camY) * k);
          });
        }
      });
      // Fireflies: drifting, blinking sparks over the dark town.
      if (!FIREFLIES) FIREFLIES = buildFireflies();
      var ft = S.reducedMotion ? 0 : performance.now() / 1000;
      FIREFLIES.forEach(function (f) {
        var fx = (f.bx + Math.sin(ft * f.sp + f.ph) * f.rx - camera.camX) * k;
        var fy = (f.by + Math.cos(ft * f.sp * 0.8 + f.ph) * f.ry - camera.camY) * k;
        if (fx < -20 || fx > W + 20 || fy < -20 || fy > H + 20) return;
        var blink = Math.pow(Math.max(0, Math.sin(ft * f.bf + f.bp)), 2);
        if (blink < 0.05) return;
        var hg = ctx.createRadialGradient(fx, fy, 1, fx, fy, 12);
        hg.addColorStop(0, "rgba(230, 255, 150, " + (0.5 * blink) + ")");
        hg.addColorStop(1, "rgba(230, 255, 150, 0)");
        ctx.fillStyle = hg;
        ctx.fillRect(fx - 12, fy - 12, 24, 24);
        ctx.fillStyle = "#f2ffb0";
        ctx.fillRect(fx - 1, fy - 1, 2, 2);
      });
      ctx.textAlign = "left";
    }
    PLACES.concat([MFA]).forEach(function (p) {
      if (p.kind !== "file") return;
      var fx = p.x * TILE + 8, fy = p.y * TILE + 8;
      var lx = (fx - camera.camX) * k, ly = (fy - 22 - camera.camY) * k;
      if (lx > -160 && lx < W + 160 && ly > -40 && ly < H + 40) {
        drawLabelPillScreen(lx, ly, p.label, p.cat, p.id === "mfa" ? S.mfaVisited : !!S.visited[p.id], 12);
      }
    });
    drawPlayAffordances(now);
    drawGoalBanner(now);
    drawGuideArrow(now);
    // Mini-map at ~15fps is plenty and far cheaper than every frame.
    if (!minimapWrap.classList.contains("collapsed") && now - lastMinimapAt >= 66) {
      lastMinimapAt = now; drawMinimap();
    }
    }
    return { render: render, buildTerrain: buildTerrain, drawMinimap: drawMinimap };
  }
  window.QuestRenderer = { create: create };
})();
