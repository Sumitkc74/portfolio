// Portfolio Quest v7 — classic top-down pixel-art style, built from scratch.
// The character is the pixel robot from Sumit's own portfolio hero
// (dark navy body, pale face screen, blue eyes, burnt-orange antenna bulb
// and hand), redrawn as a small game sprite. All buildings sit close to
// the spawn crossroads, each building type looks different, the player
// can never walk through a building, and the camera can be dragged to
// look around without moving the character. Dialogs are accessible
// HTML over the map (real heading, text, links and buttons), showing a
// short overview first and the full description only on "See details".
(function () {
  "use strict";

  var TILE = 16, COLS = 44, ROWS = 28, SCALE = 3;
  var WORLD_W = COLS * TILE, WORLD_H = ROWS * TILE;
  var GRASS = 0, PATH = 1, TREE = 2, WATER = 3, FLOWER = 4, ROCK = 5;

  var mulberry32 = window.QuestWorld.mulberry32;
  var CATS = window.QuestWorld.CATS, svgEl = window.QuestWorld.svgEl;
  var ROOF = window.QuestWorld.ROOF, BLDG_H = window.QuestWorld.BLDG_H, BLDGS = window.QuestWorld.BLDGS;
  var CHEST_SPOTS = window.QuestWorld.CHEST_SPOTS;
  // Work-yard soccer ball: a kickable toy, not scenery. It rolls with
  // friction, bounces off solid things, and never blocks the player.
  var BALL = { x: 11 * TILE + 8, y: 14 * TILE + 8, vx: 0, vy: 0, r: 5.5,
    homeX: 11 * TILE + 8, homeY: 14 * TILE + 8, angle: 0, stuckT: 0,
    lastKick: 0, lastBounce: 0, inWater: false, waterT: 0, splashAt: 0 };
  // Small goal at the east end of the work yard, mouth facing west
  // toward the ball's home spot. Posts bounce the ball; crossing the
  // line between them scores.
  var GOAL = { x: 14.6 * TILE, y0: 14 * TILE + 3, y1: 15 * TILE + 13, depth: 10 };
  var goalBannerUntil = 0, confetti = [];
  function bldgH(b) { return BLDG_H[b.shape]; }
  var PLACES = window.QuestPlaces.PLACES, BONUS = window.QuestPlaces.BONUS,
      QUEST_ORDER = window.QuestPlaces.QUEST_ORDER, MFA = window.QuestPlaces.MFA,
      dialogFor = window.QuestPlaces.dialogFor;
  var ANIMALS = window.QuestWorld.ANIMALS;
  ANIMALS.forEach(function (a, i) {
    a.x = a.home[0] * TILE + 8; a.y = a.home[1] * TILE + 8;
    a.tx = a.x; a.ty = a.y; a.wait = 0.6 + i * 0.7; a.dir = i % 2 ? -1 : 1;
    a.phase = i * 1.37; a.moving = false; a.happyUntil = 0; a.followUntil = 0; a.returning = false;
  });
  // Shared project data (project-data.js) wins for links/screenshots,
  // so the game cannot drift from the portfolio cards.
  try {
    var shared = window.PORTFOLIO_PROJECTS || {};
    PLACES.concat([MFA]).forEach(function (p) {
      var s = shared[p.id];
      if (!s) return;
      if (s.demo) p.demo = s.demo;
      if (s.github) p.github = s.github;
      if (s.caseStudy) { p.link = s.caseStudy; p.linkLabel = "Case study"; }
      if (s.shot) { p.shot = s.shot; p.shotAlt = s.shotAlt || p.label; }
    });
  } catch (e) {}
  function placeById(id) {
    for (var i = 0; i < PLACES.length; i++) if (PLACES[i].id === id) return PLACES[i];
    if (id === "mfa") return MFA;
    return null;
  }
  // ---- Map ----
  var grid = [];
  for (var y = 0; y < ROWS; y++) { grid[y] = []; for (var x = 0; x < COLS; x++) grid[y][x] = GRASS; }
  // Full sprite footprint of a building: 5 tiles wide, from its roof top
  // row down to its centre row. Scatter keeps clear of it plus the front
  // row, and the player can never walk through it.
  function topTile(b) { return Math.floor((b.y * TILE + 16 - bldgH(b)) / TILE); }
  function bldgHalf(b) { return Math.floor((b.w || 5) / 2); }
  function inFootprint(b, tx, ty) {
    var half = bldgHalf(b);
    if (tx < b.x - half || tx > b.x + half || ty < topTile(b) || ty > b.y) return false;
    if (ty === topTile(b)) {
      // The top row is only a thin strip of roof at its bottom edge on
      // flat roofs (4–8 px), so the whole row looks like open ground
      // behind the building and stays walkable. Stepped and pitched
      // roofs narrow toward the top, so only their top-row corner tiles
      // look open; the middle columns stay solid up there.
      if (b.shape === "hall" || b.shape === "house") return tx !== b.x - half && tx !== b.x + half;
      return false;
    }
    return true;
  }
  // Scatter keeps a full tile of open ground around every building, so
  // no tree, rock, or flower ever sits right against a building surface
  // and pinches shut the way around it.
  function nearBuilding(x, y) {
    for (var i = 0; i < BLDGS.length; i++) {
      var b = BLDGS[i];
      if (x >= b.x - bldgHalf(b) - 1 && x <= b.x + bldgHalf(b) + 1 && y >= topTile(b) - 1 && y <= b.y + 2) return true;
    }
    return false;
  }
  function onFile(x, y) {
    if (MFA.x === x && MFA.y === y) return true;
    for (var i = 0; i < PLACES.length; i++) {
      var p = PLACES[i];
      if (p.kind === "file" && p.x === x && p.y === y) return true;
    }
    return false;
  }
  for (var px = 0; px < COLS; px++) grid[13][px] = PATH;
  for (var px = 0; px < COLS; px++) grid[21][px] = PATH; // south street
  for (var py = 0; py < ROWS; py++) grid[py][22] = PATH;
  function pond(cx, cy, rx, ry) {
    for (var ty = 0; ty < ROWS; ty++) for (var tx = 0; tx < COLS; tx++) {
      if (grid[ty][tx] !== GRASS) continue;
      var dx = (tx - cx) / rx, dy = (ty - cy) / ry;
      if (dx * dx + dy * dy <= 1) grid[ty][tx] = WATER;
    }
  }
  pond(36, 9, 4, 2.5); // moved east so columns 30-31 stay open beside Informatics
  pond(6, 19, 2.5, 2.0); // moved west so column 9 stays open beside the workshop
  var rand = mulberry32(23);
  // Keep a clear ring of open grass around every lake, so the player can
  // always pass beside the water without squeezing through trees or rocks.
  function nearWater(tx, ty) {
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      var nx = tx + dx, ny = ty + dy;
      if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && grid[ny][nx] === WATER) return true;
    }
    return false;
  }
  // Open lanes between the buildings: the front sidewalks along both
  // streets, the gaps between neighbouring plots, and the house-aank gap.
  // Scatter never blocks these, so the way between any two buildings
  // always stays open. Every building stands north of its street, front
  // yard on the sidewalk row, road beyond it.
  function onLane(tx, ty) {
    if (ty === 12 && tx >= 5 && tx <= 30) return true; // north front sidewalk
    if (ty === 20 && tx >= 9 && tx <= 39) return true; // south front sidewalk
    if ((tx === 12 || tx === 13) && ty >= 8 && ty <= 12) return true; // certs-cityu gap
    if ((tx === 21 || tx === 23) && ty >= 8 && ty <= 12) return true; // cityu-bs gap beside the avenue
    if (tx === 23 && ty >= 16 && ty <= 20) return true; // house-aank gap
    return false;
  }
  // Yard plots: each building gets its own ground beside the road.
  // Schools get playgrounds, the workshop a work yard, the house a
  // garden, and the hall and post office paved courtyards. Plots are
  // drawn ground, never block, and scatter keeps clear of them.
  var PLOTS = [
    { bid: "certs", x0: 6, y0: 4, x1: 10, y1: 7, ground: "#b8b0a0", kind: "court" },
    { bid: "cityu", x0: 14, y0: 4, x1: 20, y1: 7, ground: "#e0c98f", kind: "play", name: "Classic playground" },
    { bid: "bs", x0: 24, y0: 4, x1: 30, y1: 7, ground: "#e0c98f", kind: "play", name: "Adventure playground" },
    // Third playground across the south street from Aankhijhyal and
    // Contact, clear of the Spam Detection file (27,25), the fox
    // (38,25), and the treasure spot (30,27). Scatter and animals
    // keep out via onPlot.
    { bid: "park", x0: 30, y0: 22, x1: 36, y1: 25, ground: "#e0c98f", kind: "play", name: "Park playground" },
    { bid: "skills", x0: 10, y0: 14, x1: 14, y1: 15, ground: "#b09a72", kind: "work" },
    { bid: "house", x0: 17, y0: 14, x1: 21, y1: 16, ground: null, kind: "garden" },
    { bid: "post", x0: 34, y0: 14, x1: 38, y1: 15, ground: "#b8b0a0", kind: "court" }
  ];
  // Playable items: three playgrounds, three games each.
  // Classic (City University): swings, slide, seesaw.
  // Adventure (Informatics): spring rider, monkey bars, trampoline.
  // Park (south street, by Aankhijhyal/Contact): roundabout, basketball, hopscotch.
  // Benches sit in the other yards and courtyards. Items never block;
  // they are entered with Space/tap like places.
  var PLAY_ITEMS = [];
  PLOTS.forEach(function (p) {
    var ox = p.x0 * TILE, oy = p.y0 * TILE;
    if (p.kind === "play" && p.bid === "cityu") {
      var sx = ox + 8, sy = oy + 10;
      PLAY_ITEMS.push({ type: "swing", label: "Swings", plot: p, seat: 0, pivotX: sx + 5, pivotY: sy + 2, seatTop: sy + 8 });
      PLAY_ITEMS.push({ type: "swing", label: "Swings", plot: p, seat: 1, pivotX: sx + 14, pivotY: sy + 2, seatTop: sy + 8 });
      PLAY_ITEMS.push({ type: "slide", label: "Slide", plot: p, ox: ox + 48, oy: oy + 14 });
      var px = ox + 80, py = oy + 40;
      PLAY_ITEMS.push({ type: "seesaw", label: "Seesaw", plot: p, pivotX: px + 5, pivotY: py });
    } else if (p.kind === "play" && p.bid === "bs") {
      PLAY_ITEMS.push({ type: "springrider", label: "Spring rider", plot: p, cx: ox + 22, cy: oy + 32 });
      PLAY_ITEMS.push({ type: "monkeybars", label: "Monkey bars", plot: p, cx: ox + 56, cy: oy + 24 });
      PLAY_ITEMS.push({ type: "trampoline", label: "Trampoline", plot: p, cx: ox + 90, cy: oy + 34 });
    } else if (p.kind === "play") {
      PLAY_ITEMS.push({ type: "roundabout", label: "Roundabout", plot: p, cx: ox + 22, cy: oy + 34 });
      PLAY_ITEMS.push({ type: "basketball", label: "Basketball hoop", plot: p, cx: ox + 56, cy: oy + 26 });
      PLAY_ITEMS.push({ type: "hopscotch", label: "Hopscotch", plot: p, cx: ox + 90, cy: oy + 34 });
    } else if (p.kind === "work") {
      PLAY_ITEMS.push({ type: "bench", plot: p, bx: ox + 42, seatTop: oy + 17 });
    } else if (p.kind === "garden") {
      PLAY_ITEMS.push({ type: "bench", plot: p, bx: ox + 18, seatTop: oy + 19 });
    } else if (p.kind === "court") {
      PLAY_ITEMS.push({ type: "bench", plot: p, bx: ox + 16, seatTop: oy + 5 });
    }
  });
  var playing = null; // { item, t0, side } while riding or sitting
  function playSeconds() { return playing ? (performance.now() - playing.t0) / 1000 : 0; }
  function swingAngle() { return reducedMotion ? 0 : 0.9 * Math.sin(playSeconds() * 2.8); }
  function seesawAngle() { return reducedMotion ? 0 : 0.16 * Math.sin(playSeconds() * 2.2); }
  function playAnchor(it) {
    if (it.type === "swing") return { x: it.pivotX, y: it.seatTop - 4 };
    if (it.type === "seesaw") return { x: it.pivotX, y: it.pivotY - 8 };
    if (it.type === "bench") return { x: it.bx, y: it.seatTop - 4 };
    if (it.type === "slide") return { x: it.ox + 6, y: it.oy + 6 };
    return { x: it.cx, y: it.cy };
  }
  function riderPos() {
    if (!playing) return null;
    var it = playing.item;
    if (it.type === "swing") {
      var a = swingAngle();
      return { x: it.pivotX + 6 * Math.sin(a), y: it.pivotY + 6 * Math.cos(a) - 4 };
    }
    if (it.type === "seesaw") {
      var b = seesawAngle(), s = playing.side;
      return { x: it.pivotX + s * 12 * Math.cos(b), y: it.pivotY + s * 12 * Math.sin(b) - 8 };
    }
    if (it.type === "bench") return { x: it.bx, y: it.seatTop - 4 };
    if (it.type === "roundabout") {
      // Ride the edge, not the centre: the robot stands on a handle
      // (radius 8, same as the disc's handles) and is carried around
      // the disc as it spins.
      var th = reducedMotion ? 0 : playSeconds() * 2.5;
      return { x: it.cx + 8 * Math.cos(th), y: it.cy + 8 * Math.sin(th) };
    }
    if (it.type === "springrider") {
      if (reducedMotion) return { x: it.cx, y: it.cy - 5 };
      var sp = playSeconds() * 5.2;
      return { x: it.cx + Math.sin(sp) * 2, y: it.cy - 5 - Math.abs(Math.sin(sp)) * 3 };
    }
    if (it.type === "monkeybars") {
      // Hanging pose: head just below the rungs (cy-19), feet at
      // about cy+6, clear of the ground at cy+12.
      if (reducedMotion) return { x: it.cx, y: it.cy - 2 };
      var mb = Math.sin(playSeconds() * 1.7);
      return { x: it.cx + mb * 14, y: it.cy - 2 + Math.abs(Math.sin(playSeconds() * 3.4)) * 1.5 };
    }
    if (it.type === "basketball") {
      if (reducedMotion) return { x: it.cx - 11, y: it.cy + 9 };
      var bt = playSeconds() % 1.8;
      var jump = bt < 0.45 ? Math.sin(bt / 0.45 * Math.PI) * 5 : 0;
      return { x: it.cx - 11, y: it.cy + 9 - jump };
    }
    if (it.type === "hopscotch") {
      var cells = [[0, 10], [-6, 3], [6, 3], [0, -4], [-6, -11], [6, -11], [0, -4], [6, 3], [-6, 3], [0, 10]];
      if (reducedMotion) return { x: it.cx, y: it.cy + 4 };
      var ht = playSeconds() * 2.1, hi = Math.floor(ht) % cells.length, hf = ht - Math.floor(ht);
      var ha = cells[hi], hb = cells[(hi + 1) % cells.length];
      return {
        x: it.cx + ha[0] + (hb[0] - ha[0]) * hf,
        y: it.cy + ha[1] + (hb[1] - ha[1]) * hf - Math.sin(hf * Math.PI) * 5
      };
    }
    if (it.type === "trampoline") {
      if (reducedMotion) return { x: it.cx, y: it.cy - 4 };
      return { x: it.cx, y: it.cy - 4 - Math.abs(Math.sin(playSeconds() * 3.4)) * 15 };
    }
    var t = Math.min(playSeconds() / 1.1, 1), e = t * t;
    return { x: it.ox + 11 + 10 * e, y: it.oy - 5 + 10 * e };
  }
  function nearestPlayItem(maxDist) {
    var best = null, bestDist = 1e9;
    PLAY_ITEMS.forEach(function (it) {
      var a = playAnchor(it);
      var d = Math.hypot(a.x - player.x, a.y - player.y);
      if (d < bestDist) { bestDist = d; best = it; }
    });
    return bestDist <= maxDist ? best : null;
  }
  function mountPlay(it) {
    var side = 1;
    if (it.type === "seesaw") side = player.x < it.pivotX ? -1 : 1;
    playing = { item: it, t0: performance.now(), side: side };
    var rest = playAnchor(it);
    if (it.type === "seesaw") rest = { x: it.pivotX + side * 12, y: it.pivotY - 8 };
    player.x = rest.x; player.y = rest.y; player.facing = "down"; player.moving = false;
    if (SFX[it.type]) SFX[it.type](); else SFX.mount();
  }
  function stopPlaying() {
    if (playing) { var r = riderPos(); if (r) { player.x = r.x; player.y = r.y; } }
    playing = null;
    SFX.click();
  }
  // Fireflies: only at night, drifting over open ground and blinking.
  // Positions are seeded, so the same fireflies return every visit.
  function onPlot(tx, ty) {
    for (var i = 0; i < PLOTS.length; i++) {
      var p = PLOTS[i];
      if (tx >= p.x0 && tx <= p.x1 && ty >= p.y0 && ty <= p.y1) return true;
    }
    return false;
  }
  // Lampposts line every road at equal 8-tile spacing: Main Street on
  // its north sidewalk, South Street on its north sidewalk, and the
  // avenue on its west side (one east-side lamp where the house stands).
  // At night their heads glow and each casts a pool of light.
  var LAMPS = [
    { x: 2, y: 12 }, { x: 10, y: 12 }, { x: 18, y: 12 }, { x: 26, y: 12 }, { x: 34, y: 12 }, { x: 42, y: 12 },
    { x: 2, y: 20 }, { x: 10, y: 20 }, { x: 18, y: 20 }, { x: 26, y: 20 }, { x: 34, y: 20 }, { x: 42, y: 20 },
    { x: 21, y: 2 }, { x: 21, y: 10 }, { x: 23, y: 18 }, { x: 21, y: 26 }
  ];
  function nearLamp(tx, ty) {
    for (var i = 0; i < LAMPS.length; i++) {
      if (Math.abs(LAMPS[i].x - tx) <= 1 && Math.abs(LAMPS[i].y - ty) <= 1) return true;
    }
    return false;
  }
  // Every blocking obstacle keeps a gap around it: no tree or rock ever
  // spawns touching another tree or rock, so there is always a way
  // through between any two obstacles. Flowers do not block and are
  // exempt.
  function nearObstacle(tx, ty) {
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      var nx = tx + dx, ny = ty + dy;
      if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && (grid[ny][nx] === TREE || grid[ny][nx] === ROCK)) return true;
    }
    return false;
  }
  function scatter(tile, count) {
    var placed = 0, guard = 0;
    while (placed < count && guard++ < 8000) {
      var tx = Math.floor(rand() * COLS), ty = Math.floor(rand() * ROWS);
      if (grid[ty][tx] !== GRASS || nearBuilding(tx, ty) || onFile(tx, ty) || nearWater(tx, ty) || onLane(tx, ty) || onPlot(tx, ty) || nearLamp(tx, ty) || CHEST_SPOTS.some(function (s) { return s.x === tx && s.y === ty; })) continue;
      if ((tile === TREE || tile === ROCK) && nearObstacle(tx, ty)) continue;
      if (Math.max(Math.abs(tx - 22), Math.abs(ty - 13)) <= 2) continue;
      grid[ty][tx] = tile; placed++;
    }
  }
  scatter(TREE, 70); scatter(ROCK, 16); scatter(FLOWER, 60);
  function buildingAt(tx, ty) {
    for (var i = 0; i < BLDGS.length; i++) if (inFootprint(BLDGS[i], tx, ty)) return BLDGS[i];
    return null;
  }
  function isBlocked(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return true;
    var t = grid[ty][tx];
    if (t === TREE || t === WATER || t === ROCK) return true;
    if (buildingAt(tx, ty)) return true;
    return false;
  }
  function collides(px, py) {
    var hw = 5, vt = 6, vb = 6;
    return hit(px - hw, py - vt) || hit(px + hw, py - vt) || hit(px - hw, py + vb) || hit(px + hw, py + vb);
    function hit(x, y) {
      var tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
      if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return true;
      if (grid[ty][tx] === WATER) return false; // ponds are swimmable
      return isBlocked(tx, ty);
    }
  }
  function onWater() {
    var tx = Math.floor(player.x / TILE), ty = Math.floor(player.y / TILE);
    return tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS && grid[ty][tx] === WATER;
  }

  // ---- Sound: tiny WebAudio synth, no audio files (nothing for the
  // site's security rules to block). Sounds are event-only, never a
  // loop, and the Sound button mutes them.
  var reducedMotion = false;
  try { reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var soundOn = false; // muted by default
  try { soundOn = localStorage.getItem("portfolioQuestSound") === "1"; } catch (e) {}
  var questAudio = window.QuestAudio.create(function () { return soundOn; });
  var SFX = questAudio.SFX, unlockAudio = questAudio.unlockAudio;

  // ---- State ----
  var player = { x: 22 * TILE + 8, y: 13 * TILE + 8, facing: "up", dist: 0, moving: false };
  var keys = null, joy = null; // owned by game-input.js, wired below
  var night = false;
  try { night = localStorage.getItem("portfolioQuestNight") === "1"; } catch (e) {}
  // Progress persists in localStorage, so it survives refresh and
  // returning later; the Reset button clears it. Saves left in
  // sessionStorage by the earlier session-only version are migrated
  // across once, then dropped.
  var PROGRESS_KEYS = ["portfolioQuestV6", "portfolioQuestV6Reward", "portfolioQuestChest", "portfolioQuestChestSpot", "portfolioQuestChestLast"];
  try {
    PROGRESS_KEYS.forEach(function (k) {
      var old = sessionStorage.getItem(k);
      if (old !== null && localStorage.getItem(k) === null) localStorage.setItem(k, old);
      sessionStorage.removeItem(k);
    });
  } catch (e) {}
  var SAVE_VERSION = window.QuestStorage.SAVE_VERSION;
  var visited = {};
  try { visited = window.QuestStorage.parseVisited(localStorage.getItem("portfolioQuestV6"), PLACES); }
  catch (e) { visited = {}; }
  // Bonus workshop visit, tracked separately so it can never inflate
  // the 15-place quest count or the share text.
  var bonusVisited = false;
  try { bonusVisited = localStorage.getItem("portfolioQuestBonus") === "1"; } catch (e) {}
  var mfaVisited = false;
  try { mfaVisited = localStorage.getItem("portfolioQuestMfa") === "1"; } catch (e) {}
  var puzzleSolved = false;
  try { puzzleSolved = localStorage.getItem("portfolioQuestPuzzle") === "1"; } catch (e) {}
  // First-featured-project payoff: shown once per progress, when the
  // first project dialog closes. Progress that already includes a
  // project (from before this payoff existed) counts as shown, so it
  // never fires late as a "first" project that is not one.
  var payoffShown = false;
  try { payoffShown = localStorage.getItem("portfolioQuestFirstProjectPayoff") === "1"; } catch (e) {}
  if (!payoffShown && PLACES.some(function (pl) { return pl.cat === "projects" && visited[pl.id]; })) {
    payoffShown = true;
    try { localStorage.setItem("portfolioQuestFirstProjectPayoff", "1"); } catch (e) {}
  }
  function saveProgress() {
    try { localStorage.setItem("portfolioQuestV6", window.QuestStorage.serializeVisited(visited)); } catch (e) { /* ignore */ }
  }
  var dialog = null;
  // Screen rect of the canvas-drawn proximity prompt pill, refreshed
  // every frame it is drawn (null when no prompt shows). Tapping the
  // pill must run the prompted action, never tap through to whatever
  // world object happens to sit behind it on screen.
  var promptRect = null;
  var rewardPending = false, rewardShown = false;
  try { rewardShown = localStorage.getItem("portfolioQuestV6Reward") === "1"; } catch (e) {}
  var chestOpened = false;
  try { chestOpened = localStorage.getItem("portfolioQuestChest") === "1"; } catch (e) {}
  var chestSpot = null, chestLast = null;
  try {
    var ss = localStorage.getItem("portfolioQuestChestSpot");
    if (ss) { var parts = ss.split(","); chestSpot = { x: +parts[0], y: +parts[1] }; }
    var sl = localStorage.getItem("portfolioQuestChestLast");
    if (sl) { var pl = sl.split(","); chestLast = { x: +pl[0], y: +pl[1] }; }
  } catch (e) {}
  function saveChestSpot() { try { localStorage.setItem("portfolioQuestChestSpot", chestSpot.x + "," + chestSpot.y); } catch (e) {} }
  // The chest's tile for this completion: the picked spot once the
  // quest is done, never the previous completion's spot.
  function chestTile() {
    if (chestSpot) return chestSpot;
    if (!allFound()) return null;
    var pool = CHEST_SPOTS.filter(function (s) { return !chestLast || s.x !== chestLast.x || s.y !== chestLast.y; });
    if (!pool.length) pool = CHEST_SPOTS.slice();
    chestSpot = pool[Math.floor(Math.random() * pool.length)];
    saveChestSpot();
    return chestSpot;
  }
  var mailboxOpen = false;
  function allFound() { return PLACES.every(function (p) { return visited[p.id]; }); }

  // ---- DOM ----
  var canvas = document.getElementById("gameCanvas");
  // CSS-pixel viewport + device pixel ratio (capped for perf). All
  // screen-space drawing uses VW/VH; the backing store is VW*DPR.
  var ctx = canvas.getContext("2d");
  var counterLinesEl = document.getElementById("counterLines");
  var totalVisitedEl = document.getElementById("totalVisited");
  var totalBuildingsEl = document.getElementById("totalBuildings");
  var questPanel = document.getElementById("questPanel");
  var visitedCounterEl = document.getElementById("visitedCounter");
  var placesPanel = document.getElementById("placesPanel");
  var placesListEl = document.getElementById("placesList");
  var placesToggle = document.getElementById("placesToggle");
  var placesOpen = false;
  var placeBtns = {};
  var joystickEl = document.getElementById("joystick");
  var joyKnob = document.getElementById("joyKnob");
  var zoomLabel = document.getElementById("zoomLabel");
  var minimapWrap = document.getElementById("minimapWrap");
  var minimap = document.getElementById("minimap");
  var minimapCtx = minimap.getContext("2d");
  var minimapToggle = document.getElementById("minimapToggle");
  var howtoEl = document.getElementById("howto");
  var loadMsgEl = document.getElementById("loadScreen");
  var howtoOpen = false;
  var dialogBackdropEl = document.getElementById("dialogBackdrop");
  var dialogEl = document.getElementById("gameDialog");
  var dialogTitleEl = document.getElementById("dialogTitle");
  var dialogBodyEl = document.getElementById("dialogBody");
  var dialogHintEl = document.getElementById("dialogHint");
  var dialogActionsEl = document.getElementById("dialogActions");
  var dialogTrophyEl = document.getElementById("dialogTrophy");
  var payoffToastEl = document.getElementById("payoffToast");
  var petToastEl = document.getElementById("petToast");
  var petToastTimer = null;
  var petAnim = null; // { animal, start, until } robot arm-stroke animation
  var srAnnouncerEl = document.getElementById("srAnnouncer");
  var pendingOpener = null; // element focus returns to when a dialog closes
  var pendingPlacesBtn = null; // Places button to reopen the list on close
  var howtoOpener = null;
  // ---- Shared context for camera / renderer / input modules ----
  // game-camera.js owns zoom/pan/viewport; game-renderer.js draws;
  // game-input.js owns keys/joy and all keyboard/pointer handlers.
  // S passes constants and world objects by reference, mutable game
  // state through getters/setters (so resets/reassignments in this
  // file are always seen), and callbacks into the game logic below
  // (function declarations hoist, so forward references are safe).
  var camera = window.QuestCamera.create({
    canvas: canvas, zoomLabel: zoomLabel, sfx: SFX,
    worldW: WORLD_W, worldH: WORLD_H, scale: SCALE
  });
  var coarsePointer = false;
  try { coarsePointer = window.matchMedia("(pointer: coarse)").matches; } catch (e) {}
  var questCtx = {
    TILE: TILE, COLS: COLS, ROWS: ROWS, SCALE: SCALE,
    WORLD_W: WORLD_W, WORLD_H: WORLD_H,
    GRASS: GRASS, PATH: PATH, TREE: TREE, WATER: WATER, FLOWER: FLOWER, ROCK: ROCK,
    camera: camera, canvas: canvas, ctx: ctx, player: player, grid: grid,
    PLACES: PLACES, BONUS: BONUS, MFA: MFA, QUEST_ORDER: QUEST_ORDER,
    BLDGS: BLDGS, LAMPS: LAMPS, ANIMALS: ANIMALS, PLAY_ITEMS: PLAY_ITEMS,
    PLOTS: PLOTS, BALL: BALL, GOAL: GOAL, ROOF: ROOF,
    minimapCtx: minimapCtx, minimapWrap: minimapWrap,
    joystickEl: joystickEl, joyKnob: joyKnob,
    dialogBodyEl: dialogBodyEl, dialogActionsEl: dialogActionsEl,
    dialogEl: dialogEl, placesToggle: placesToggle,
    SFX: SFX, unlockAudio: unlockAudio, mulberry32: mulberry32,
    coarsePointer: coarsePointer,
    bldgH: bldgH, bldgHalf: bldgHalf, topTile: topTile,
    buildingVisited: buildingVisited, placeById: placeById,
    allFound: allFound, chestTile: chestTile, mailboxCenter: mailboxCenter,
    nearestAnimal: nearestAnimal, nearestPlace: nearestPlace,
    nearestPlayItem: nearestPlayItem, playAnchor: playAnchor,
    playSeconds: playSeconds, swingAngle: swingAngle, seesawAngle: seesawAngle,
    riderPos: riderPos, onWater: onWater, ballDist: ballDist,
    tourTarget: tourTarget, tourStops: tourStops,
    enterPlace: enterPlace, enterChest: enterChest, petAnimal: petAnimal,
    mountPlay: mountPlay, stopPlaying: stopPlaying, kickBall: kickBall,
    toggleMailbox: toggleMailbox, tryEnter: tryEnter,
    closeDialog: closeDialog, dialogAdvance: dialogAdvance,
    doDialogAction: doDialogAction, hideHowto: hideHowto, showHowto: showHowto,
    setPlacesOpen: setPlacesOpen, toggleQuest: toggleQuest,
    setNight: setNight, focusEl: focusEl,
    get visited() { return visited; }, set visited(v) { visited = v; },
    get dialog() { return dialog; }, set dialog(v) { dialog = v; },
    get howtoOpen() { return howtoOpen; }, set howtoOpen(v) { howtoOpen = v; },
    get placesOpen() { return placesOpen; }, set placesOpen(v) { placesOpen = v; },
    get night() { return night; }, set night(v) { night = v; },
    get playing() { return playing; }, set playing(v) { playing = v; },
    get petAnim() { return petAnim; }, set petAnim(v) { petAnim = v; },
    get promptRect() { return promptRect; }, set promptRect(v) { promptRect = v; },
    get chestOpened() { return chestOpened; }, set chestOpened(v) { chestOpened = v; },
    get mailboxOpen() { return mailboxOpen; }, set mailboxOpen(v) { mailboxOpen = v; },
    get mfaVisited() { return mfaVisited; }, set mfaVisited(v) { mfaVisited = v; },
    get goalBannerUntil() { return goalBannerUntil; },
    set goalBannerUntil(v) { goalBannerUntil = v; },
    get confetti() { return confetti; }, set confetti(v) { confetti = v; },
    get reducedMotion() { return reducedMotion; },
    get tourStep() { return tourStep; }
  };
  var renderer = window.QuestRenderer.create(questCtx);
  var input = window.QuestInput.create(questCtx);
  keys = input.keys; joy = input.joy;
  function showHowto() {
    howtoOpen = true; howtoEl.hidden = false; input.clearKeys();
    var ae = document.activeElement;
    if (ae && ae !== document.body && ae.id !== "howtoStart" && ae.id !== "howtoTour") howtoOpener = ae;
    var start = document.getElementById("howtoStart");
    if (start) start.focus();
  }
  function hideHowto() {
    howtoOpen = false; howtoEl.hidden = true;
    try { localStorage.setItem("portfolioQuestHowTo", "1"); } catch (e) { /* ignore */ }
    if (howtoOpener && document.contains(howtoOpener)) howtoOpener.focus();
    else if (canvas) canvas.focus();
    howtoOpener = null;
  }
  document.getElementById("howtoStart").addEventListener("click", hideHowto);
  document.getElementById("howtoBtn").addEventListener("click", showHowto);
  minimapToggle.addEventListener("click", function () {
    var collapsed = minimapWrap.classList.toggle("collapsed");
    minimapToggle.textContent = collapsed ? "+" : "−";
  });
  minimap.addEventListener("click", function (e) {
    // Clicking the mini-map moves the camera there.
    var r = minimap.getBoundingClientRect();
    var wx = (e.clientX - r.left) / r.width * WORLD_W;
    var wy = (e.clientY - r.top) / r.height * WORLD_H;
    camera.focusOn(wx, wy, player);
  });
  totalBuildingsEl.textContent = String(PLACES.length);
  var countSpans = {};
  CATS.forEach(function (cat) {
    var line = document.createElement("div");
    line.className = "counter-line";
    var name = document.createElement("span");
    var ci = document.createElement("span");
    ci.className = "ci";
    ci.appendChild(svgEl(cat.id, "#f6d743"));
    name.appendChild(ci);
    name.appendChild(document.createTextNode(cat.label));
    var count = document.createElement("span");
    count.className = "count";
    countSpans[cat.id] = count;
    line.appendChild(name); line.appendChild(count);
    counterLinesEl.appendChild(line);
  });
  function catTotals() {
    var totals = {};
    CATS.forEach(function (c) { totals[c.id] = { found: 0, total: 0 }; });
    PLACES.forEach(function (p) {
      totals[p.cat].total++;
      if (visited[p.id]) totals[p.cat].found++;
    });
    return totals;
  }
  function renderCounters() {
    var totals = catTotals(), all = 0;
    CATS.forEach(function (c) {
      countSpans[c.id].textContent = totals[c.id].found + "/" + totals[c.id].total;
      all += totals[c.id].found;
    });
    totalVisitedEl.textContent = String(all);
    var estEl = document.getElementById("questEstimate");
    if (estEl) {
      var left = PLACES.length - all;
      estEl.textContent = left === 0 ? "Quest complete. Short tour: about 1\u20132 minutes."
        : "About " + Math.max(1, Math.round(left * 0.75)) + " more minutes for the full quest (" +
          left + " places left). Short tour: about 1\u20132 minutes.";
    }
    if (visitedCounterEl) {
      visitedCounterEl.textContent = all + "/" + PLACES.length;
      visitedCounterEl.setAttribute("aria-label", "Visited " + all + " of " + PLACES.length + " places");
    }
    return all;
  }
  function buildingVisited(bid) {
    if (bid === "cityu") return !!visited.ms;
    if (bid === "devshop") return bonusVisited;
    return !!visited[bid];
  }

  // ---- Accessible HTML dialogs (v65) ----
  // Every dialog (place/project, workshop bonus, contact, chest and
  // completion rewards, mailbox letter, animal) is real DOM over the
  // map: heading, text, and real links/buttons, built only with
  // createElement/textContent for Trusted Types/CSP. Focus moves into
  // the dialog on open, Tab cycles inside it, Esc closes, and focus
  // returns to whatever opened it (a Places item's toggle, or canvas).
  function announce(msg) { if (srAnnouncerEl) srAnnouncerEl.textContent = msg; }
  // ---- Short tour (optional guided route, about 1-2 minutes) ----
  // Workshop -> Learn to Drive -> CarePolicyGuard -> Experience ->
  // Resume/Contact. Only steers the gold arrow/mini-map objective;
  // stops can be skipped, the tour ended anytime, and free
  // exploration / the full 15-place hunt are untouched.
  var tourStep = -1; // -1 = off, otherwise current stop index
  var tourBtnEl = document.getElementById("tourBtn");
  var hintEl = document.getElementById("hint");
  var defaultHint = hintEl ? hintEl.textContent : "";
  var tourBarEl = document.getElementById("tourBar");
  var tourBarTextEl = document.getElementById("tourBarText");
  function tourStops() {
    return [BONUS, placeById("drive"), placeById("care"), placeById("aank"), placeById("post")];
  }
  function tourLabel(t) {
    return t.id === "aank" ? "Professional Experience" : t.id === "post" ? "R\u00e9sum\u00e9 and Contact" : t.label;
  }
  function tourTarget() { return tourStep >= 0 ? tourStops()[tourStep] : null; }
  function renderTour() {
    var t = tourTarget(), n = tourStops().length;
    if (tourBtnEl) {
      tourBtnEl.textContent = t ? "Exit tour" : "Short tour";
      tourBtnEl.setAttribute("aria-label", t ? "Exit short tour" : "Start short tour");
      tourBtnEl.setAttribute("aria-pressed", t ? "true" : "false");
    }
    if (tourBarEl) tourBarEl.hidden = !t;
    if (t && tourBarTextEl) tourBarTextEl.textContent =
      "Tour " + (tourStep + 1) + "/" + n + ": " + tourLabel(t);
    if (hintEl) hintEl.textContent = t
      ? "Short tour " + (tourStep + 1) + "/" + n + ": follow the gold arrow to " + tourLabel(t) + " \u00b7 Skip or exit anytime"
      : defaultHint;
  }
  function startTour() {
    tourStep = 0;
    hideHowto();
    camera.center();
    renderTour();
    announce("Short tour started, 5 stops. Follow the gold arrow to the Developer Workshop.");
    focusEl(canvas);
  }
  function endTour(msg) {
    tourStep = -1;
    renderTour();
    if (msg) announce(msg);
  }
  function tourNext(skipped) {
    tourStep++;
    if (tourStep >= tourStops().length) {
      endTour("Short tour complete. Keep exploring, or open Places for the full quest.");
      if (hintEl) hintEl.textContent = "Short tour complete \u2014 keep exploring, or visit all 15 places.";
    } else {
      renderTour();
      announce((skipped ? "Stop skipped. " : "Tour stop done. ") + "Next: " + tourLabel(tourTarget()) + ".");
    }
  }
  function tourAdvance(entry) {
    var t = tourTarget();
    if (!t || entry.id !== t.id) return;
    tourNext(false);
  }
  var tourSkipEl = document.getElementById("tourSkip");
  var tourEndEl = document.getElementById("tourEnd");
  if (tourSkipEl) tourSkipEl.addEventListener("click", function () {
    if (tourStep >= 0) { tourNext(true); focusEl(canvas); }
  });
  if (tourEndEl) tourEndEl.addEventListener("click", function () {
    endTour("Short tour ended. Free exploration continues."); focusEl(canvas);
  });
  if (tourBtnEl) tourBtnEl.addEventListener("click", function () {
    if (tourStep >= 0) { endTour("Short tour exited."); focusEl(canvas); }
    else startTour();
  });
  var howtoTourEl = document.getElementById("howtoTour");
  if (howtoTourEl) howtoTourEl.addEventListener("click", startTour);
  renderTour();

  function focusEl(el) { if (el && typeof el.focus === "function") el.focus(); }
  function clearChildren(el) { while (el && el.firstChild) el.removeChild(el.firstChild); }
  function dialogActionDefs() {
    var b = dialog.b;
    if (dialog.mode === "overview" && b.contact) {
      return [{ label: "Email", href: "mailto:sumitkc74@gmail.com" },
        { label: "LinkedIn", href: b.linkedin }, { label: "GitHub", href: b.github },
        { label: dialog.copyLabel || "Copy email", action: "copyemail" },
        { label: "Close", action: "close" }];
    }
    if (dialog.mode === "puzzle") {
      return [{ label: "Share one nearest-wins order", action: "puzzle-right" },
        { label: "Remove the prompt", action: "puzzle-wrong" },
        { label: "Pet from farther away", action: "puzzle-wrong" },
        { label: "Back", action: "back" }];
    }
    if (dialog.mode === "puzzleDone") {
      return [{ label: "Back", action: "back", gold: true }, { label: "Close", action: "close" }];
    }
    if (dialog.mode === "overview") {
      var defs = [{ label: "See details", action: "details", gold: true }];
      if (b.bonus && b.source) defs.push({ label: puzzleSolved ? "Debug puzzle \u2713" : "Try debug puzzle", action: "puzzle", gold: true });
      if (b.demo) defs.push({ label: "Live Demo", href: b.demo, gold: true });
      if (b.link && /case-study/.test(b.link)) defs.push({ label: "Case Study", href: b.link, gold: true });
      if (b.source) defs.push({ label: "Source", href: b.source, gold: true });
      if (b.github) defs.push({ label: "GitHub", href: b.github, gold: true });
      defs.push({ label: "Close", action: "close" });
      return defs;
    }
    if (dialog.mode === "details") {
      var ddefs = [{ label: "Back", action: "back" }];
      if (b.demo) ddefs.push({ label: "Live Demo", href: b.demo, gold: true });
      if (b.source) ddefs.push({ label: "Source", href: b.source, gold: true });
      if (b.github) ddefs.push({ label: "GitHub", href: b.github, gold: true });
      if (b.link) ddefs.push({ label: b.linkLabel || "Open link", href: b.link, gold: true });
      ddefs.push({ label: "Close", action: "close" });
      return ddefs;
    }
    if (dialog.mode === "letter") return [{ label: "Close", action: "close" }];
    // Reward dialogs (Portfolio Master and the treasure chest).
    return [{ label: "View r\u00e9sum\u00e9", href: "Sumit_KC_Resume.pdf", gold: true },
      { label: "Get in touch", href: "mailto:sumitkc74@gmail.com", gold: true },
      { label: dialog.shareLabel || "Copy share link", action: "share", gold: true },
      { label: "Close", action: "close" }];
  }
  function renderDialogBody() {
    clearChildren(dialogBodyEl);
    var b = dialog.b;
    if (b.shot && (dialog.mode === "overview" || dialog.mode === "details")) {
      var shot = document.createElement("img");
      shot.className = "dialog-shot";
      shot.setAttribute("src", b.shot);
      shot.setAttribute("alt", b.shotAlt || b.title || "");
      shot.setAttribute("loading", "lazy");
      shot.setAttribute("decoding", "async");
      shot.setAttribute("width", "960"); shot.setAttribute("height", "540");
      dialogBodyEl.appendChild(shot);
    }
    var text = dialog.puzzleText || (dialog.mode === "overview" ? (b.overview || b.body) : b.body);
    var list = null;
    String(text || "").split("\n").forEach(function (line) {
      var trimmed = line.trim();
      if (!trimmed) { list = null; return; }
      if (trimmed.charAt(0) === "\u2022") {
        if (!list) { list = document.createElement("ul"); dialogBodyEl.appendChild(list); }
        var li = document.createElement("li");
        li.textContent = trimmed.replace(/^\u2022\s*/, "");
        list.appendChild(li);
      } else if (dialog.mode === "details" && trimmed.length <= 40 && !/[.!?]$/.test(trimmed)) {
        list = null;
        var h = document.createElement("h3");
        h.textContent = trimmed;
        dialogBodyEl.appendChild(h);
      } else {
        list = null;
        var para = document.createElement("p");
        para.textContent = trimmed;
        dialogBodyEl.appendChild(para);
      }
    });
  }
  function renderDialog() {
    if (!dialog || !dialogEl) return;
    var b = dialog.b;
    dialogTitleEl.textContent = b.title || "";
    if (dialogTrophyEl) dialogTrophyEl.hidden = !b.trophy;
    renderDialogBody();
    dialogHintEl.textContent = dialog.mode === "puzzle" ? "Optional puzzle \u00b7 Esc to close"
      : dialog.mode === "overview"
      ? (b.contact ? "Use the buttons below \u00b7 Esc to close" : "See details for more \u00b7 Esc to close")
      : dialog.mode === "details" ? "Back for the overview \u00b7 Esc to close"
      : "Esc to close";
    clearChildren(dialogActionsEl);
    dialogActionDefs().forEach(function (def) {
      var el;
      if (def.href) {
        el = document.createElement("a");
        el.setAttribute("href", def.href);
        if (def.href.indexOf("mailto:") !== 0) {
          el.setAttribute("target", "_blank");
          el.setAttribute("rel", "noopener");
        }
        el.addEventListener("click", function () { SFX.demo(); });
      } else {
        el = document.createElement("button");
        el.type = "button";
        el.addEventListener("click", function () { doDialogAction(def.action); });
        if (def.action === "copyemail") dialog.copyBtn = el;
        if (def.action === "share") dialog.shareBtn = el;
      }
      el.className = "dialog-btn" + (def.gold || def.href ? " dialog-btn-gold" : "");
      el.textContent = def.label;
      dialogActionsEl.appendChild(el);
    });
    if (dialogBackdropEl) dialogBackdropEl.hidden = false;
  }
  function showDialog(state) {
    var opener = pendingOpener;
    pendingOpener = null;
    if (!opener) {
      var ae = document.activeElement;
      opener = (ae && ae !== document.body && ae.tagName && /^(BUTTON|A)$/.test(ae.tagName)) ? ae : canvas;
    }
    state.opener = opener;
    state.placesBtn = pendingPlacesBtn;
    pendingPlacesBtn = null;
    dialog = state;
    input.clearKeys();
    renderDialog();
    announce((state.b.title || "Dialog") + " opened");
    focusEl(dialogEl);
    input.joyEnd();
  }
  function hideDialogDom() { if (dialogBackdropEl) dialogBackdropEl.hidden = true; }
  function showPayoff() {
    if (payoffShown) return;
    payoffShown = true;
    try { localStorage.setItem("portfolioQuestFirstProjectPayoff", "1"); } catch (e) {}
    if (payoffToastEl) { payoffToastEl.hidden = false; armPayoffTimer(); }
    announce("First project found. R\u00e9sum\u00e9 and contact are here anytime.");
    SFX.reward();
    if (!reducedMotion) {
      confetti = [];
      var cols = ["#f6d743", "#ff7aa2", "#4db6e2", "#7ed37e", "#ffffff"];
      for (var ci = 0; ci < 40; ci++) confetti.push({
        x: player.x, y: player.y - 10,
        vx: (Math.random() - 0.5) * 110, vy: -40 - Math.random() * 80,
        life: 1.0 + Math.random() * 0.6, age: 0, color: cols[ci % cols.length],
        size: 1.6 + Math.random() * 1.8 });
    }
  }
  var payoffTimer = null;
  function hidePayoff() {
    if (payoffTimer) { clearTimeout(payoffTimer); payoffTimer = null; }
    if (payoffToastEl) payoffToastEl.hidden = true;
  }
  // The banner dismisses itself after 15s (paused while hovered or
  // focused, so the buttons stay reachable); resume/contact remain
  // available at the Contact building and on the portfolio page.
  function armPayoffTimer() {
    if (payoffTimer) clearTimeout(payoffTimer);
    payoffTimer = setTimeout(hidePayoff, 15000);
  }
  if (dialogBackdropEl) dialogBackdropEl.addEventListener("click", function (e) {
    if (e.target === dialogBackdropEl) closeDialog();
  });
  var payoffDismissEl = document.getElementById("payoffDismiss");
  if (payoffDismissEl) payoffDismissEl.addEventListener("click", function () { hidePayoff(); SFX.click(); focusEl(canvas); });
  if (payoffToastEl) {
    payoffToastEl.addEventListener("mouseenter", function () {
      if (payoffTimer) { clearTimeout(payoffTimer); payoffTimer = null; }
    });
    payoffToastEl.addEventListener("mouseleave", function () {
      if (!payoffToastEl.hidden) armPayoffTimer();
    });
    payoffToastEl.addEventListener("focusin", function () {
      if (payoffTimer) { clearTimeout(payoffTimer); payoffTimer = null; }
    });
    payoffToastEl.addEventListener("focusout", function () {
      if (!payoffToastEl.hidden) armPayoffTimer();
    });
  }
  ["payoffResume", "payoffContact"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener("click", function () { SFX.demo(); });
  });
  function openDialog(entry, firstProject) {
    SFX.open();
    showDialog({ b: dialogFor(entry), mode: "overview", firstProject: !!firstProject });
  }
  function nearestAnimal(maxDist) {
    var best = null, bestDist = 1e9;
    ANIMALS.forEach(function (a) {
      var d = Math.hypot(a.x - player.x, a.y - player.y);
      if (d < bestDist) { bestDist = d; best = a; }
    });
    return bestDist <= maxDist ? { animal: best, dist: bestDist } : null;
  }
  function petAnimal(a) {
    var now = performance.now();
    a.happyUntil = now + 2800;
    ANIMALS.forEach(function (o) { if (o !== a) { o.followUntil = 0; o.returning = true; } });
    a.dir = player.x >= a.x ? 1 : -1;
    // The robot turns to face the animal so its arm reaches toward it.
    var pdx = a.x - player.x, pdy = a.y - player.y;
    if (Math.abs(pdy) > Math.abs(pdx)) player.facing = pdy < 0 ? "up" : "down";
    else player.facing = pdx < 0 ? "left" : "right";
    // Step right in beside the animal first: the petting arm is
    // exactly the normal idle arm length and never stretches, so the
    // robot goes close enough for that arm to reach the animal's
    // back. Spot: 10px to the robot's current side, slightly above
    // the animal's centre so the shoulder lines up with its back.
    // A spot must be walkable and dry (never inside a building or
    // the pond); if both sides are blocked, stay put.
    var sideSign = player.x >= a.x ? 1 : -1;
    var stepTo = null;
    function dryOk(px, py) {
      if (collides(px, py)) return false;
      var txx = Math.floor(px / TILE), tyy = Math.floor(py / TILE);
      return txx >= 0 && tyy >= 0 && txx < COLS && tyy < ROWS && grid[tyy][txx] !== WATER;
    }
    var sides = [sideSign, -sideSign];
    for (var si = 0; si < sides.length && !stepTo; si++) {
      var candX = a.x + sides[si] * 10, candY = a.y - 3;
      if (Math.hypot(player.x - candX, player.y - candY) <= 2) { stepTo = null; sideSign = sides[si]; break; }
      var midX = (player.x + candX) / 2, midY = (player.y + candY) / 2;
      if (dryOk(candX, candY) && dryOk(midX, midY)) { stepTo = { x: candX, y: candY }; sideSign = sides[si]; }
    }
    a.dir = sideSign;
    player.facing = sideSign > 0 ? "left" : "right";
    if (stepTo && reducedMotion) { player.x = stepTo.x; player.y = stepTo.y; stepTo = null; }
    // After petting, the animal follows briefly, then heads home. It
    // holds still while being petted so the step-in lands beside it.
    a.followUntil = now + 20000;
    a.petHoldUntil = now + 1600;
    a.returning = false;
    a.wait = 0;
    petAnim = { animal: a, start: now, until: now + 1600,
      fromX: player.x, fromY: player.y,
      toX: stepTo ? stepTo.x : player.x, toY: stepTo ? stepTo.y : player.y,
      stepDur: stepTo ? 300 : 0 };
    SFX.animal(a.kind);
    if (petToastEl) {
      petToastEl.textContent = a.note;
      petToastEl.hidden = false;
      if (petToastTimer) clearTimeout(petToastTimer);
      petToastTimer = setTimeout(function () { petToastEl.hidden = true; }, 3400);
    }
    announce(a.note);
  }
  function animalTileOk(a, tx, ty) {
    if (tx < 1 || ty < 1 || tx >= COLS - 1 || ty >= ROWS - 1) return false;
    if (Math.hypot(tx - a.home[0], ty - a.home[1]) > a.radius) return false;
    if (buildingAt(tx, ty) || onFile(tx, ty)) return false;
    for (var i = 0; i < LAMPS.length; i++) if (LAMPS[i].x === tx && LAMPS[i].y === ty) return false;
    var t = grid[ty][tx];
    if (a.kind === "duck") return t === WATER;
    if (t !== GRASS && t !== PATH && t !== FLOWER) return false;
    // Keep out of the playgrounds and courtyards; the cat may use the
    // house garden, and the dog/bird may use the paths by their homes.
    for (var j = 0; j < PLOTS.length; j++) {
      var p = PLOTS[j];
      if (tx >= p.x0 && tx <= p.x1 && ty >= p.y0 && ty <= p.y1) {
        return a.kind === "cat" && p.bid === "house";
      }
    }
    return true;
  }
  function updateAnimals(dt) {
    if (reducedMotion) { ANIMALS.forEach(function (a) { a.moving = false; }); return; }
    ANIMALS.forEach(function (a) {
      a.phase += dt;
      var nowMs = performance.now();
      if (a.petHoldUntil && nowMs < a.petHoldUntil) { a.moving = false; return; }
      if (a.followUntil && nowMs > a.followUntil) { a.followUntil = 0; a.returning = true; }
      if (a.followUntil || a.returning) {
        var hx = a.home[0] * TILE + 8, hy = a.home[1] * TILE + 8;
        var gx = a.returning ? hx : player.x, gy = a.returning ? hy : player.y;
        var gdx = gx - a.x, gdy = gy - a.y, gd = Math.hypot(gdx, gdy);
        var stopAt = a.returning ? 3 : 20;
        if (gd <= stopAt) {
          a.moving = false;
          if (a.returning) { a.returning = false; a.tx = a.x; a.ty = a.y; a.wait = 1; }
          return;
        }
        if (!a.returning && gd > 190) { a.followUntil = 0; a.returning = true; a.moving = false; return; }
        var fstep = Math.min(gd - stopAt, Math.max(a.speed * 2.4, 44) * dt);
        var fnx = a.x + gdx / gd * fstep, fny = a.y + gdy / gd * fstep;
        function followTileOk(px, py) {
          var tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
          if (tx < 1 || ty < 1 || tx >= COLS - 1 || ty >= ROWS - 1) return false;
          if (buildingAt(tx, ty)) return false;
          var t = grid[ty][tx];
          if (a.kind === "duck") return t === WATER;
          return t !== WATER && t !== TREE && t !== ROCK;
        }
        if (followTileOk(fnx, fny)) { a.x = fnx; a.y = fny; }
        else if (followTileOk(fnx, a.y)) a.x = fnx;
        else if (followTileOk(a.x, fny)) a.y = fny;
        else { a.moving = false; return; }
        a.moving = true;
        if (Math.abs(gdx) > 1) a.dir = gdx > 0 ? 1 : -1;
        return;
      }
      if (a.wait > 0) { a.wait -= dt; a.moving = false; return; }
      var dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
      if (d < 2) {
        a.moving = false;
        a.wait = 1.2 + Math.random() * 3.2;
        for (var tries = 0; tries < 24; tries++) {
          var tx = Math.round(a.home[0] + (Math.random() * 2 - 1) * a.radius);
          var ty = Math.round(a.home[1] + (Math.random() * 2 - 1) * a.radius);
          if (animalTileOk(a, tx, ty)) { a.tx = tx * TILE + 8; a.ty = ty * TILE + 8; break; }
        }
        return;
      }
      var step = Math.min(d, a.speed * dt);
      var nx = a.x + dx / d * step, ny = a.y + dy / d * step;
      if (!animalTileOk(a, Math.floor(nx / TILE), Math.floor(ny / TILE))) {
        a.tx = a.x; a.ty = a.y; a.wait = 0.8; a.moving = false; return;
      }
      a.x = nx; a.y = ny; a.moving = true;
      if (Math.abs(dx) > 1) a.dir = dx > 0 ? 1 : -1;
    });
  }
  // ---- Soccer ball ----
  function ballDist() { return Math.hypot(BALL.x - player.x, BALL.y - player.y); }
  function kickBall(dx, dy) {
    var now = performance.now();
    if (now - BALL.lastKick < 250) return;
    var len = Math.hypot(dx, dy);
    if (len < 0.01) {
      var f = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[player.facing] || [0, 1];
      dx = f[0]; dy = f[1]; len = 1;
    }
    // A kick in the pond is stronger, so the ball can be retrieved
    // out of the water instead of dying against the drag.
    var speed = BALL.inWater ? 195 : reducedMotion ? 90 : 175;
    BALL.vx = dx / len * speed;
    BALL.vy = dy / len * speed;
    BALL.stuckT = 0;
    BALL.lastKick = now;
    SFX.kick();
    if (BALL.inWater) { BALL.splashAt = now; SFX.splash(); }
  }
  function ballPointBlocked(x, y) {
    if (x < BALL.r || y < BALL.r || x > WORLD_W - BALL.r || y > WORLD_H - BALL.r) return true;
    var tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    var t = grid[ty][tx];
    if (t === TREE || t === ROCK) return true; // water: ball splashes in
    if (buildingAt(tx, ty)) return true;
    for (var i = 0; i < LAMPS.length; i++) {
      if (Math.hypot(LAMPS[i].x * TILE + 8 - x, LAMPS[i].y * TILE + 8 - y) < BALL.r + 2) return true;
    }
    // Goal posts and net back bounce the ball; the mouth is open.
    if (Math.hypot(GOAL.x - x, GOAL.y0 - y) < BALL.r + 1.6) return true;
    if (Math.hypot(GOAL.x - x, GOAL.y1 - y) < BALL.r + 1.6) return true;
    if (x > GOAL.x + GOAL.depth - BALL.r && y > GOAL.y0 && y < GOAL.y1) return true;
    for (var j = 0; j < PLAY_ITEMS.length; j++) {
      var it = PLAY_ITEMS[j];
      if (it.type !== "bench") continue;
      if (x > it.bx - 6 - BALL.r && x < it.bx + 6 + BALL.r &&
          y > it.seatTop - 3 - BALL.r && y < it.seatTop + 5 + BALL.r) return true;
    }
    return false;
  }
  function ballBlocked(x, y) {
    var r = BALL.r - 1;
    return ballPointBlocked(x, y) || ballPointBlocked(x - r, y) ||
      ballPointBlocked(x + r, y) || ballPointBlocked(x, y - r) ||
      ballPointBlocked(x, y + r);
  }
  function resetBall() {
    BALL.x = BALL.homeX; BALL.y = BALL.homeY;
    BALL.vx = 0; BALL.vy = 0; BALL.stuckT = 0;
    BALL.inWater = false; BALL.waterT = 0; BALL.splashAt = 0;
  }
  function ballInWater(x, y) {
    var tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    return tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS && grid[ty][tx] === WATER;
  }
  // Nearest shore tile centre, so a floating ball drifts to the edge
  // where it can be kicked back out; it never stays lost mid-pond.
  function nearestShore() {
    var best = null, bestD = 1e18;
    for (var ty = 0; ty < ROWS; ty++) for (var tx = 0; tx < COLS; tx++) {
      if (grid[ty][tx] === WATER || grid[ty][tx] === TREE || grid[ty][tx] === ROCK) continue;
      var cx = tx * TILE + 8, cy = ty * TILE + 8;
      var d = (cx - BALL.x) * (cx - BALL.x) + (cy - BALL.y) * (cy - BALL.y);
      if (d < bestD) { bestD = d; best = { x: cx, y: cy }; }
    }
    return best;
  }
  function updateBall(dt) {
    var inW = ballInWater(BALL.x, BALL.y);
    if (inW !== BALL.inWater) {
      BALL.inWater = inW;
      BALL.splashAt = performance.now();
      SFX.splash();
      if (inW) { BALL.vx *= 0.35; BALL.vy *= 0.35; BALL.waterT = 0; }
    }
    var speed = Math.hypot(BALL.vx, BALL.vy);
    if (inW) {
      BALL.waterT += dt;
      if (BALL.waterT > 30) { resetBall(); return; } // never lost
      if (speed < 30) {
        var shore = nearestShore();
        if (shore) {
          var sdx = shore.x - BALL.x, sdy = shore.y - BALL.y;
          var slen = Math.hypot(sdx, sdy) || 1;
          BALL.vx += sdx / slen * 45 * dt;
          BALL.vy += sdy / slen * 45 * dt;
          speed = Math.hypot(BALL.vx, BALL.vy);
        }
      }
    } else BALL.waterT = 0;
    if (ballBlocked(BALL.x, BALL.y) && speed === 0) { resetBall(); return; }
    if (speed < 6 && !inW) { BALL.vx = 0; BALL.vy = 0; return; }
    var startX = BALL.x, startY = BALL.y;
    var steps = Math.max(1, Math.ceil(speed * dt / 4));
    var sdt = dt / steps;
    for (var i = 0; i < steps; i++) {
      var nx = BALL.x + BALL.vx * sdt;
      // Goal: centre crosses the line between the posts, west to east.
      if (BALL.x < GOAL.x && nx >= GOAL.x && BALL.y > GOAL.y0 + 2 && BALL.y < GOAL.y1 - 2) {
        goalBannerUntil = performance.now() + 2600;
        SFX.goal();
        if (!reducedMotion) {
          confetti = [];
          var cols = ["#f6d743", "#ff7aa2", "#4db6e2", "#7ed37e", "#ffffff"];
          for (var ci = 0; ci < 70; ci++) confetti.push({
            x: GOAL.x, y: (GOAL.y0 + GOAL.y1) / 2,
            vx: (Math.random() - 0.5) * 130, vy: -40 - Math.random() * 90,
            life: 1.1 + Math.random() * 0.7, age: 0, color: cols[ci % cols.length],
            size: 1.6 + Math.random() * 1.8 });
        }
        resetBall();
        return;
      }
      if (ballBlocked(nx, BALL.y)) {
        if (Math.abs(BALL.vx) > 35 && performance.now() - BALL.lastBounce > 120) {
          BALL.lastBounce = performance.now(); SFX.bounce(Math.abs(BALL.vx));
        }
        BALL.vx = -BALL.vx * 0.72;
      } else BALL.x = nx;
      var ny = BALL.y + BALL.vy * sdt;
      if (ballBlocked(BALL.x, ny)) {
        if (Math.abs(BALL.vy) > 35 && performance.now() - BALL.lastBounce > 120) {
          BALL.lastBounce = performance.now(); SFX.bounce(Math.abs(BALL.vy));
        }
        BALL.vy = -BALL.vy * 0.72;
      } else BALL.y = ny;
    }
    BALL.angle += Math.hypot(BALL.vx, BALL.vy) / BALL.r * dt;
    var friction = Math.exp(-(inW ? 3.0 : reducedMotion ? 2.2 : 1.35) * dt);
    BALL.vx *= friction; BALL.vy *= friction;
    if (Math.hypot(BALL.vx, BALL.vy) < 6 && !inW) { BALL.vx = 0; BALL.vy = 0; }
    // Wedged in a corner or somehow out of bounds: send it home.
    if (BALL.x < 0 || BALL.y < 0 || BALL.x > WORLD_W || BALL.y > WORLD_H) { resetBall(); return; }
    if (speed > 20 && Math.hypot(BALL.x - startX, BALL.y - startY) < 0.4) {
      BALL.stuckT += dt;
      if (BALL.stuckT > 1.2) resetBall();
    } else BALL.stuckT = 0;
  }
  function closeDialog() {
    if (!dialog) { hideDialogDom(); return; }
    var closing = dialog;
    dialog = null;
    hideDialogDom();
    input.clearKeys();
    // Visiting everything earns the Portfolio Master reward, shown once
    // the last detail panel closes.
    if (rewardPending && !rewardShown) {
      rewardPending = false; rewardShown = true;
      try { localStorage.setItem("portfolioQuestV6Reward", "1"); } catch (e) {}
      SFX.reward();
      pendingOpener = closing.opener;
      pendingPlacesBtn = closing.placesBtn || null;
      showDialog({ b: { title: "Portfolio Master!", trophy: true,
        body: "You visited all 15 places \u2014 every school, workplace, project file, skill hall, certificate, and home. Your robot's antenna turned gold. See Sumit's resume, or reach out by email." },
        mode: "reward" });
      return;
    }
    SFX.close();
    if (closing.placesBtn) {
      // Opened from Places: reopen the list and focus that place's
      // button so several projects can be browsed in a row.
      setPlacesOpen(true);
      focusEl(closing.placesBtn);
    } else {
      focusEl(closing.opener || canvas);
    }
    if (closing.firstProject) showPayoff();
  }
  // Keyboard-focusable list of all 15 places: real buttons that open
  // the same dialogs as walking up to a place, for visitors who cannot
  // or do not want to navigate the canvas.
  function renderPlaces() {
    QUEST_ORDER.forEach(function (id) {
      var btn = placeBtns[id];
      if (!btn) return;
      var p = placeById(id);
      btn.textContent = (visited[id] ? "\u2713 " : "\u25cb ") + p.label;
      btn.classList.toggle("visited", !!visited[id]);
      btn.setAttribute("aria-label", p.label + (visited[id] ? ", visited" : ", not visited yet"));
    });
    if (placeBtns.devshop) {
      placeBtns.devshop.textContent = (bonusVisited ? "\u2713 " : "\u25cb ") + BONUS.label + " — Bonus";
      placeBtns.devshop.classList.toggle("visited", !!bonusVisited);
      placeBtns.devshop.setAttribute("aria-label", BONUS.label + ", bonus project, not part of the 15-place quest" + (bonusVisited ? ", visited" : ""));
    }
    if (placeBtns.mfa) {
      placeBtns.mfa.textContent = (mfaVisited ? "\u2713 " : "\u25cb ") + MFA.label + " — Bonus";
      placeBtns.mfa.classList.toggle("visited", !!mfaVisited);
      placeBtns.mfa.setAttribute("aria-label", MFA.label + ", bonus project, not part of the 15-place quest" + (mfaVisited ? ", visited" : ""));
    }
  }
  function setPlacesOpen(open) {
    placesOpen = open;
    if (placesPanel) placesPanel.classList.toggle("hidden", !open);
    if (placesToggle) placesToggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) renderPlaces();
  }
  if (placesListEl) {
    var PLACE_GROUPS = [
      ["Projects", ["care", "drive", "parallax", "mealmate", "ecovate", "linguo", "spam", "mfa", "devshop"]],
      ["Work", ["aank", "ta"]],
      ["Education", ["ms", "bs"]],
      ["Skills and certs", ["skills", "certs"]],
      ["Home and contact", ["house", "post"]]
    ];
    PLACE_GROUPS.forEach(function (group) {
      var head = document.createElement("h3");
      head.className = "places-group";
      head.textContent = group[0];
      placesListEl.appendChild(head);
      group[1].forEach(function (id) {
        var p = id === "devshop" ? BONUS : placeById(id);
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "place-btn";
        btn.setAttribute("data-place", id);
        btn.addEventListener("click", function () {
          setPlacesOpen(false);
          pendingOpener = btn;
          pendingPlacesBtn = btn;
          enterPlace(p);
        });
        placeBtns[id] = btn;
        placesListEl.appendChild(btn);
      });
    });
    renderPlaces();
  }
  if (placesToggle) placesToggle.addEventListener("click", function () { setPlacesOpen(!placesOpen); SFX.click(); });
  function renderQuest() {
    // The quest log is just the visited totals now; the checklist is gone.
    renderCounters();
    renderPlaces();
  }
  renderQuest();
  var resetArmedUntil = 0, resetBtnEl = document.getElementById("resetBtn");
  resetBtnEl.addEventListener("click", function () {
    if (Date.now() > resetArmedUntil) {
      resetArmedUntil = Date.now() + 4000;
      resetBtnEl.textContent = "Confirm reset?";
      announce("Press Reset again to confirm clearing quest progress.");
      setTimeout(function () {
        if (Date.now() > resetArmedUntil) resetBtnEl.textContent = "Reset";
      }, 4100);
      return;
    }
    resetArmedUntil = 0; resetBtnEl.textContent = "Reset";
    visited = {}; rewardPending = false; rewardShown = false; bonusVisited = false; mfaVisited = false; puzzleSolved = false;
    payoffShown = false; hidePayoff(); tourStep = -1; renderTour();
    try { localStorage.removeItem("portfolioQuestFirstProjectPayoff"); } catch (e) {}
    try { localStorage.removeItem("portfolioQuestBonus"); localStorage.removeItem("portfolioQuestMfa"); localStorage.removeItem("portfolioQuestPuzzle"); } catch (e) {}
    if (chestSpot) { try { localStorage.setItem("portfolioQuestChestLast", chestSpot.x + "," + chestSpot.y); } catch (e) {} chestLast = chestSpot; }
    chestSpot = null; chestOpened = false;
    try {
      localStorage.removeItem("portfolioQuestChest"); localStorage.removeItem("portfolioQuestChestSpot");
      localStorage.removeItem("portfolioQuestV6Reward");
      PROGRESS_KEYS.forEach(function (k) { sessionStorage.removeItem(k); });
    } catch (e) {}
    saveProgress(); closeDialog(); renderQuest();
  });
  // The visited totals live inside the quest log now; one panel, not two.
  var questToggleEl = document.getElementById("questToggle");
  function syncQuestToggle() {
    if (questToggleEl) questToggleEl.setAttribute("aria-expanded",
      questPanel.classList.contains("hidden") ? "false" : "true");
  }
  function toggleQuest() { questPanel.classList.toggle("hidden"); syncQuestToggle(); SFX.quest(); }
  questToggleEl.addEventListener("click", toggleQuest);
  var nightInit = true;
  function setNight(on) {
    if (!nightInit && on !== night) { if (on) SFX.night(); else SFX.day(); }
    night = on;
    try { localStorage.setItem("portfolioQuestNight", on ? "1" : "0"); } catch (e) { /* ignore */ }
    document.body.classList.toggle("night", on);
    var btn = document.getElementById("nightToggle");
    if (btn) { btn.textContent = on ? "Day" : "Night"; btn.setAttribute("aria-pressed", on ? "true" : "false"); }
  }
  document.getElementById("nightToggle").addEventListener("click", function (e) { setNight(!night); e.currentTarget.blur(); focusEl(canvas); });
  setNight(night); nightInit = false;
  var soundBtn = document.getElementById("soundToggle");
  function renderSoundBtn() {
    if (soundBtn) { soundBtn.textContent = soundOn ? "Mute" : "Sound"; soundBtn.setAttribute("aria-pressed", soundOn ? "true" : "false"); }
  }
  if (soundBtn) soundBtn.addEventListener("click", function (e) {
    soundOn = !soundOn;
    try { localStorage.setItem("portfolioQuestSound", soundOn ? "1" : "0"); } catch (e) {}
    renderSoundBtn();
    e.currentTarget.blur(); focusEl(canvas);
  });
  renderSoundBtn();
  // Every HUD button gives a tiny click. The sound button's own toggle
  // runs first, so muting stays silent and unmuting clicks.
  ["howtoBtn", "tourBtn", "howtoTour", "resetBtn", "soundToggle", "centerBtn", "minimapToggle", "howtoStart", "zoomLabel", "backLink"].forEach(function (id) {
    var b = document.getElementById(id);
    if (b) b.addEventListener("click", function () { SFX.click(); });
  });
  if (camera.VW <= 900) questPanel.classList.add("hidden");
  syncQuestToggle();

  document.getElementById("zoomIn").addEventListener("click", function () { camera.setZoom(camera.zoom * 1.25); });
  document.getElementById("zoomOut").addEventListener("click", function () { camera.setZoom(camera.zoom / 1.25); });
  document.getElementById("centerBtn").addEventListener("click", function () { camera.center(); });
  zoomLabel.addEventListener("click", function () { camera.setZoom(1); });

  function nearestPlace(maxDist) {
    var best = null, bestDist = 1e9;
    PLACES.concat([BONUS, MFA]).forEach(function (p) {
      var d = Math.hypot(p.x * TILE + 8 - player.x, p.y * TILE + 8 - player.y);
      if (d < bestDist) { bestDist = d; best = p; }
    });
    return bestDist <= maxDist ? best : null;
  }
  function enterPlace(entry) {
    if (entry.bonus) {
      if (entry.id === "mfa") {
        mfaVisited = true;
        try { localStorage.setItem("portfolioQuestMfa", "1"); } catch (e) {}
      } else {
        bonusVisited = true;
        try { localStorage.setItem("portfolioQuestBonus", "1"); } catch (e) {}
      }
      renderQuest();
      SFX.visit();
      tourAdvance(entry);
      openDialog(entry);
      return;
    }
    var firstProject = entry.cat === "projects" &&
      !PLACES.some(function (pl) { return pl.cat === "projects" && visited[pl.id]; });
    if (entry.bid === "cityu") { visited.ms = true; visited.ta = true; }
    else visited[entry.id] = true;
    saveProgress(); renderQuest();
    SFX.visit();
    if (allFound()) rewardPending = true;
    tourAdvance(entry);
    openDialog(entry, firstProject);
  }
  function enterChest() {
    chestOpened = true;
    try { localStorage.setItem("portfolioQuestChest", "1"); } catch (e) {}
    SFX.chest();
    showDialog({ b: { title: "Hidden Treasure!", trophy: true,
      body: "You found the hidden treasure! You explored every place in Sumit's town \u2014 schools, workplaces, projects, skills, certificates, home, and contact. The real treasure is the whole story. Thanks for playing!" },
      mode: "reward" });
  }
  function mailboxCenter() {
    var post = null;
    for (var i = 0; i < BLDGS.length; i++) if (BLDGS[i].bid === "post") { post = BLDGS[i]; break; }
    var cx = post.x * TILE + 8, base = post.y * TILE + 16;
    return { x: cx + 27, y: base - 4 };
  }
  function toggleMailbox() {
    mailboxOpen = !mailboxOpen;
    if (mailboxOpen) {
      SFX.mail();
      showDialog({ b: { title: "You've got mail!",
        body: "A letter from Sumit: Hello, traveller! Thanks for visiting my little town. Every building and file here is a piece of my story \u2014 school, work, projects, and home. Enjoy exploring, and don't miss the hidden treasure. \u2014 Sumit" },
        mode: "letter" });
    }
  }
  function tryEnter() {
    if (playing) { stopPlaying(); return; }
    var it = nearestPlayItem(40);
    var animalHit = nearestAnimal(40);
    if (it && animalHit) {
      var ia = playAnchor(it);
      if (animalHit.dist < Math.hypot(ia.x - player.x, ia.y - player.y)) { petAnimal(animalHit.animal); return; }
    }
    if (it) { mountPlay(it); return; }
    var p = nearestPlace(48);
    var mc = mailboxCenter();
    var mDist = Math.hypot(mc.x - player.x, mc.y - player.y);
    var pDist = p ? Math.hypot(p.x * TILE + 8 - player.x, p.y * TILE + 8 - player.y) : 1e9;
    var ct = chestTile();
    var cDist = (ct && !chestOpened) ? Math.hypot(ct.x * TILE + 8 - player.x, ct.y * TILE + 8 - player.y) : 1e9;
    // Nearest interaction wins, so a chest near a place never hijacks it.
    var bd = ballDist();
    var playD = it ? Math.hypot(playAnchor(it).x - player.x, playAnchor(it).y - player.y) : 1e9;
    if (bd <= 36 && bd <= playD && (!animalHit || bd <= animalHit.dist) &&
        bd <= pDist && bd <= mDist && bd <= cDist) {
      kickBall(BALL.x - player.x, BALL.y - player.y);
      return;
    }
    if (animalHit && animalHit.dist < pDist && animalHit.dist < cDist) { petAnimal(animalHit.animal); return; }
    if (mDist <= 36 && mDist < pDist && mDist < cDist) { toggleMailbox(); return; }
    if (p && pDist <= cDist) { enterPlace(p); return; }
    if (cDist <= 48) { enterChest(); return; }
  }

  // Keyboard input: game-input.js
  function dialogAdvance() {
    if (!dialog) return;
    if (dialog.mode === "overview" && !dialog.b.contact) doDialogAction("details");
    else closeDialog();
  }
  function visitedCount() { return Object.keys(visited).length; }
  function copyShareLink() {
    var text = "I visited " + visitedCount() + "/15 places in Sumit K C's Portfolio Quest: " + window.location.href;
    function done() { if (dialog) { dialog.shareLabel = "Link copied!"; if (dialog.shareBtn) dialog.shareBtn.textContent = "Link copied!"; } SFX.share(); }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { if (dialog) { dialog.shareLabel = "Copy failed"; if (dialog.shareBtn) dialog.shareBtn.textContent = "Copy failed"; } });
        return;
      }
    } catch (e) {}
    if (dialog) { dialog.shareLabel = "Copy unavailable"; if (dialog.shareBtn) dialog.shareBtn.textContent = "Copy unavailable"; }
  }
  function copyEmail() {
    function done() { if (dialog) { dialog.copyLabel = "Email copied!"; if (dialog.copyBtn) dialog.copyBtn.textContent = "Email copied!"; } SFX.share(); }
    function failed() { if (dialog) { dialog.copyLabel = "Copy failed"; if (dialog.copyBtn) dialog.copyBtn.textContent = "Copy failed"; } }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText("sumitkc74@gmail.com").then(done, function () { fallbackCopyEmail(done, failed); });
        return;
      }
    } catch (e) {}
    fallbackCopyEmail(done, failed);
  }
  function fallbackCopyEmail(done, failed) {
    try {
      var ta = document.createElement("textarea");
      ta.value = "sumitkc74@gmail.com";
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand && document.execCommand("copy");
      document.body.removeChild(ta);
      if (ok) done(); else failed();
    } catch (e) { failed(); }
  }
  function doDialogAction(act) {
    if (!dialog) return;
    if (act === "details") { dialog.mode = "details"; SFX.page(); renderDialog(); focusEl(dialogEl); announce(dialog.b.title + " details"); }
    else if (act === "back") { dialog.mode = "overview"; dialog.puzzleText = null; SFX.page(); renderDialog(); focusEl(dialogEl); }
    else if (act === "puzzle") { dialog.mode = "puzzle"; dialog.puzzleText = "Debug puzzle (optional)\nBug report: the prompt says \u201cPress Space to pet\u201d, but pressing Space opens a nearby building instead. What is the fix?"; SFX.page(); renderDialog(); focusEl(dialogEl); announce("Debug puzzle opened"); }
    else if (act === "puzzle-wrong") { dialog.puzzleText = "Debug puzzle (optional)\nNot quite \u2014 that hides the symptom or changes the range, but the prompt and Space can still disagree. Try again: what makes them always agree?"; SFX.click(); renderDialog(); focusEl(dialogEl); announce("Not quite, try again"); }
    else if (act === "puzzle-right") { dialog.mode = "puzzleDone"; puzzleSolved = true; try { localStorage.setItem("portfolioQuestPuzzle", "1"); } catch (e) {} dialog.puzzleText = "Solved \u2713\nThe prompt and the Space/tap handler share the same nearest-wins decision order (ride, ball, pet, mailbox, place, chest), so the prompt never promises a different action than the one that happens. That is the technical decision behind this Workshop \u2014 and the quest still stays 15 places."; SFX.reward(); renderDialog(); focusEl(dialogEl); announce("Puzzle solved"); }
    else if (act === "demo") { if (dialog.b.demo) { SFX.demo(); window.open(dialog.b.demo, "_blank"); } }
    else if (act === "github") { if (dialog.b.github) { SFX.demo(); window.open(dialog.b.github, "_blank"); } }
    else if (act === "link") { if (dialog.b.link) { SFX.demo(); window.open(dialog.b.link, "_blank"); } }
    else if (act === "resume") { SFX.click(); window.open("Sumit_KC_Resume.pdf", "_blank"); }
    else if (act === "email") { SFX.click(); window.location.href = "mailto:sumitkc74@gmail.com"; }
    else if (act === "linkedin") { if (dialog.b.linkedin) { SFX.demo(); window.open(dialog.b.linkedin, "_blank"); } }
    else if (act === "copyemail") { copyEmail(); }
    else if (act === "source") { if (dialog.b.source) { SFX.demo(); window.open(dialog.b.source, "_blank"); } }
    else if (act === "share") { copyShareLink(); }
    else if (act === "close") closeDialog();
  }

  // Joystick / drag-pan / pinch / tap input: game-input.js

  // Drawing, mini-map, guide arrow and proximity prompt: game-renderer.js

  if (camera.VW <= 500) camera.setZoom(0.8); // wider view on portrait phones
  if (camera.VH <= 500 && camera.VW > 640) { minimapWrap.classList.add("collapsed"); minimapToggle.textContent = "+"; }

  // Mini-map starts collapsed on narrow screens; the How to play popup
  // shows once, on first open, and can be reopened any time.
  if (camera.VW <= 640) { minimapWrap.classList.add("collapsed"); minimapToggle.textContent = "+"; }
  var howtoSeen = false;
  try { howtoSeen = localStorage.getItem("portfolioQuestHowTo") === "1"; } catch (e) {}
  if (!howtoSeen) showHowto();

  renderer.buildTerrain();

  // Map reachability: BFS from spawn over walkable tiles (water is
  // swimmable). Every place front/file must be reachable.
  function reachableTiles() {
    var seen = {}, queue = [[22, 13]];
    seen["22,13"] = true;
    while (queue.length) {
      var cur = queue.shift();
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = cur[0] + d[0], ny = cur[1] + d[1], key = nx + "," + ny;
        if (seen[key] || nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) return;
        if (grid[ny][nx] !== WATER && isBlocked(nx, ny)) return;
        seen[key] = true; queue.push([nx, ny]);
      });
    }
    return seen;
  }
  function placeReachable(seen, p) {
    // A place counts reachable if its tile or any neighbour is.
    for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++)
      if (seen[(p.x + dx) + "," + (p.y + dy)]) return true;
    return false;
  }
  // Small read-mostly API for automated tests and debugging.
  window.PortfolioQuest = {
    places: PLACES, bonus: BONUS, mfa: MFA, questOrder: QUEST_ORDER,
    tourStops: function () { return tourStops().map(function (p) { return p.id; }); },
    tourStep: function () { return tourStep; },
    visited: function () { return Object.keys(visited); },
    player: function () { return { x: player.x, y: player.y, moving: player.moving }; },
    keysDown: function () { return Object.keys(keys).filter(function (k) { return keys[k]; }); },
    soundOn: function () { return soundOn; },
    chest: function () { var t = chestTile(); return { spot: t ? { x: t.x, y: t.y } : null, opened: chestOpened }; },
    isBlocked: isBlocked, collides: collides,
    unreachable: function () {
      var seen = reachableTiles();
      return PLACES.concat([BONUS, MFA]).filter(function (p) { return !placeReachable(seen, p); })
        .map(function (p) { return p.id; });
    },
    teleport: function (tx, ty) { player.x = tx * TILE + 8; player.y = ty * TILE + 8; camera.center(); }
  };

  // ---- Loop ----
  var last = performance.now();
  var lastStepDist = 0;
  var wasSwim = false;
  function frame(now) {
    // Pause work while the tab is hidden; rAF already throttles, this
    // also stops updates if a frame is delivered anyway.
    if (document.hidden) { last = now; requestAnimationFrame(frame); return; }
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    player.moving = false;
    confetti.forEach(function (c) { c.age += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 150 * dt; });
    if (!dialog && !howtoOpen) { updateAnimals(dt); updateBall(dt); }
    // A slide is a short ride that ends by itself at the bottom.
    if (playing && playing.item.type === "slide" && playSeconds() >= 1.1) stopPlaying();
    if (!dialog && !howtoOpen && !playing) {
      var dx = 0, dy = 0;
      if (keys.left) dx -= 1;
      if (keys.right) dx += 1;
      if (keys.up) dy -= 1;
      if (keys.down) dy += 1;
      if (dx !== 0 || dy !== 0) {
        var len = Math.hypot(dx, dy);
        dx /= len; dy /= len;
      } else if (joy.active && (joy.x !== 0 || joy.y !== 0)) {
        dx = joy.x; dy = joy.y;
      }
      if (dx !== 0 || dy !== 0) {
        if (Math.abs(dy) > Math.abs(dx)) player.facing = dy < 0 ? "up" : "down";
        else player.facing = dx < 0 ? "left" : "right";
        var step = (onWater() ? 40 : 70) * dt;
        var nx = player.x + dx * step;
        var movedX = false, movedY = false;
        if (!collides(nx, player.y)) { player.dist += Math.abs(nx - player.x); player.x = nx; movedX = true; }
        var ny = player.y + dy * step;
        if (!collides(player.x, ny)) { player.dist += Math.abs(ny - player.y); player.y = ny; movedY = true; }
        // Walking into the ball kicks it; it never blocks the player.
        if ((movedX || movedY) && ballDist() < BALL.r + 7) kickBall(dx, dy);
        player.moving = movedX || movedY;
        if (player.moving && player.dist - lastStepDist >= 26) { lastStepDist = player.dist; SFX.step(); }
      }
      player.x = Math.max(8, Math.min(WORLD_W - 8, player.x));
      player.y = Math.max(8, Math.min(WORLD_H - 8, player.y));
    }
    // Petting step-in: a quick walk to right beside the animal, then
    // the short one-hand stroke (drawn in drawPlayer) takes over.
    if (petAnim && petAnim.stepDur > 0 && !petAnim.stepDone && !dialog && !howtoOpen) {
      var stepT = Math.min(1, (now - petAnim.start) / petAnim.stepDur);
      var ease = stepT * stepT * (3 - 2 * stepT);
      var prevX = player.x, prevY = player.y;
      player.x = petAnim.fromX + (petAnim.toX - petAnim.fromX) * ease;
      player.y = petAnim.fromY + (petAnim.toY - petAnim.fromY) * ease;
      player.dist += Math.hypot(player.x - prevX, player.y - prevY);
      player.moving = stepT < 1;
      if (stepT >= 1) petAnim.stepDone = true;
    }
    var swimNow = onWater();
    if (swimNow && !wasSwim) SFX.splash();
    wasSwim = swimNow;
    renderer.render(now);
    // First fully drawn frame: the game is alive, so the static
    // loading screen can go away. If the script died before this,
    // the screen stays as the failure notice.
    if (loadMsgEl) loadMsgEl.hidden = true;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
