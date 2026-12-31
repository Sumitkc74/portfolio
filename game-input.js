// Portfolio Quest input: keyboard, joystick, drag-to-look pan,
// pinch/wheel zoom and tap hit-testing. Classic script (CSP: no
// modules/inline), loaded before game.js.
// create(S) -> { keys, joy, clearKeys, clearMovement, joyEnd }.
// keys/joy are owned here and shared by reference with game.js
// (frame movement + PortfolioQuest.keysDown); clearKeys empties the
// same object instead of replacing it. S is the shared context
// game.js builds (state getters/setters, shared camera, callbacks
// into game logic). Handler code moved verbatim from game.js; only
// bare state/camera identifiers became S.* / camera.*.
(function () {
  "use strict";
  function create(S) {
    var TILE = S.TILE, SCALE = S.SCALE;
    var camera = S.camera, canvas = S.canvas, player = S.player;
    var PLACES = S.PLACES, BONUS = S.BONUS, BLDGS = S.BLDGS;
    var ANIMALS = S.ANIMALS, PLAY_ITEMS = S.PLAY_ITEMS, BALL = S.BALL;
    var joystickEl = S.joystickEl, joyKnob = S.joyKnob;
    var dialogBodyEl = S.dialogBodyEl, dialogActionsEl = S.dialogActionsEl;
    var dialogEl = S.dialogEl, placesToggle = S.placesToggle;
    var SFX = S.SFX, unlockAudio = S.unlockAudio, bldgH = S.bldgH;
    var chestTile = S.chestTile, mailboxCenter = S.mailboxCenter;
    var playAnchor = S.playAnchor, focusEl = S.focusEl;
    var enterPlace = S.enterPlace, enterChest = S.enterChest;
    var petAnimal = S.petAnimal, mountPlay = S.mountPlay;
    var stopPlaying = S.stopPlaying, kickBall = S.kickBall;
    var toggleMailbox = S.toggleMailbox, tryEnter = S.tryEnter;
    var closeDialog = S.closeDialog, dialogAdvance = S.dialogAdvance;
    var doDialogAction = S.doDialogAction, hideHowto = S.hideHowto;
    var showHowto = S.showHowto, setPlacesOpen = S.setPlacesOpen;
    var toggleQuest = S.toggleQuest, setNight = S.setNight;
    var keys = {};
    var joy = { x: 0, y: 0, active: false };
    function clearKeys() { Object.keys(keys).forEach(function (k) { keys[k] = false; }); }
  // ---- Input: keyboard ----
  var KEYMAP = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
  document.addEventListener("keydown", function (e) {
    unlockAudio();
    if (S.howtoOpen) {
      // Enter/Space activate the focused how-to button natively
      // (Start playing vs Start short tour); never just dismiss.
      if ((e.code === "Space" || e.code === "Enter") &&
          e.target && e.target.closest && e.target.closest("button, a")) return;
      if (e.code === "Tab") {
        e.preventDefault();
        var hBtns = [document.getElementById("howtoTour"), document.getElementById("howtoStart")].filter(Boolean);
        var hi = hBtns.indexOf(document.activeElement);
        var hn = e.shiftKey ? (hi <= 0 ? hBtns[hBtns.length - 1] : hBtns[hi - 1])
          : (hi === -1 || hi === hBtns.length - 1 ? hBtns[0] : hBtns[hi + 1]);
        if (hn) hn.focus();
        return;
      }
      if (e.code === "Escape" || e.code === "KeyH") { e.preventDefault(); hideHowto(); }
      else if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = false; }
      return;
    }
    if (S.placesOpen) {
      if (e.code === "Escape") { e.preventDefault(); setPlacesOpen(false); if (placesToggle) placesToggle.focus(); }
      else if (e.code !== "Tab" && !(e.target && e.target.closest && e.target.closest("button, a"))) e.preventDefault();
      return;
    }
    if (S.dialog) {
      // Movement never leaks to the game while a dialog is open, but
      // arrow/Page/Home/End keys scroll the dialog text normally;
      // Space/Enter activate the focused link/button natively.
      if (e.code === "ArrowDown" || e.code === "ArrowUp" || e.code === "PageDown" ||
          e.code === "PageUp" || e.code === "Home" || e.code === "End") {
        keys.up = keys.down = false;
        if (dialogBodyEl) {
          e.preventDefault();
          var amt = e.code === "ArrowDown" ? 60 : e.code === "ArrowUp" ? -60
            : e.code === "PageDown" ? dialogBodyEl.clientHeight * 0.9
            : e.code === "PageUp" ? -dialogBodyEl.clientHeight * 0.9 : 0;
          if (e.code === "Home") dialogBodyEl.scrollTop = 0;
          else if (e.code === "End") dialogBodyEl.scrollTop = dialogBodyEl.scrollHeight;
          else dialogBodyEl.scrollTop += amt;
        }
        return;
      }
      if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = false; e.preventDefault(); return; }
      if (e.code === "Escape") { e.preventDefault(); closeDialog(); }
      else if (e.code === "Tab") {
        e.preventDefault();
        var focusables = dialogActionsEl ? Array.prototype.slice.call(dialogActionsEl.children) : [];
        if (!focusables.length) { focusEl(dialogEl); return; }
        var idx = focusables.indexOf(document.activeElement);
        var next = e.shiftKey
          ? (idx <= 0 ? focusables[focusables.length - 1] : focusables[idx - 1])
          : (idx === -1 || idx === focusables.length - 1 ? focusables[0] : focusables[idx + 1]);
        focusEl(next);
      }
      else if ((e.code === "Space" || e.code === "Enter") &&
               !(e.target && e.target.closest && e.target.closest("button, a"))) {
        e.preventDefault(); dialogAdvance();
      }
      else if (e.code === "KeyB" && S.dialog.mode === "details") doDialogAction("back");
      else if (e.code === "KeyL" && (S.dialog.b.demo || S.dialog.b.source || S.dialog.b.github || S.dialog.b.link)) {
        SFX.demo(); window.open(S.dialog.b.demo || S.dialog.b.source || S.dialog.b.github || S.dialog.b.link, "_blank");
      }
      return;
    }
    // Let Space/Enter activate a focused HUD button or link natively
    // instead of treating them as "enter nearest place".
    if ((e.code === "Space" || e.code === "Enter") && e.target && e.target.closest && e.target.closest("button, a")) return;
    if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
    else if (e.code === "Escape" && S.playing) { e.preventDefault(); stopPlaying(); }
    else if (e.code === "Space" || e.code === "KeyE") { e.preventDefault(); tryEnter(); }
    else if (e.code === "KeyQ") { toggleQuest(); }
    else if (e.code === "KeyH") { showHowto(); }
    else if (e.code === "KeyC") { camera.pan.x = 0; camera.pan.y = 0; }
    else if (e.code === "KeyN") { setNight(!S.night); }
    else if (e.key === "+" || e.key === "=") { camera.setZoom(camera.zoom * 1.25); }
    else if (e.key === "-") { camera.setZoom(camera.zoom / 1.25); }
    else if (e.key === "0") { camera.setZoom(1); }
  });
  document.addEventListener("keyup", function (e) { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; });
  // Losing focus must never leave movement stuck on.
  function clearMovement() { clearKeys(); joyEnd(); player.moving = false; }
  window.addEventListener("blur", clearMovement);
  document.addEventListener("visibilitychange", function () { if (document.hidden) clearMovement(); });

  // ---- Input: joystick (touch, bottom-left corner only) + taps + pinch ----
  var joyPointer = null, joyCenter = { x: 0, y: 0 }, joyStart = null;
  var panPointer = null, panLast = null, panning = false, panStart = null, panMoved = 0; // drag-to-look camera
  function joyShow(x, y) {
    // Bottom-left corner only: the base stays inside a 200px corner zone,
    // so it never blocks the middle of the screen.
    var cx = Math.max(62, Math.min(Math.min(240, camera.VW * 0.48), x));
    var cy = Math.max(camera.VH - Math.min(240, camera.VH * 0.45), Math.min(camera.VH - 62, y));
    joyCenter = { x: cx, y: cy };
    joystickEl.style.left = (cx - 54) + "px";
    joystickEl.style.top = (cy - 54) + "px";
    joystickEl.style.display = "block";
  }
  function joyUpdate(clientX, clientY) {
    var dx = clientX - joyCenter.x, dy = clientY - joyCenter.y;
    var mag = Math.hypot(dx, dy), max = 42;
    if (mag > max) { dx = dx / mag * max; dy = dy / mag * max; mag = max; }
    joyKnob.style.transform = "translate(" + dx + "px," + dy + "px)";
    var vx = dx / max, vy = dy / max;
    if (Math.hypot(vx, vy) < 0.22) { joy.x = 0; joy.y = 0; }
    else { joy.x = vx; joy.y = vy; }
    joy.active = true;
  }
  function joyEnd() {
    joyPointer = null; joyStart = null; joy.x = 0; joy.y = 0; joy.active = false;
    joyKnob.style.transform = "translate(0px,0px)";
    joystickEl.style.display = "none";
  }
  var tapPointers = {};
  var pinch = null;
  var pinched = false; // a pinch-camera.zoom happened: releases must not count as taps
  canvas.addEventListener("pointerdown", function (e) {
    if (e.preventDefault) e.preventDefault();
    // Clicking the game screen takes keyboard focus back from any HUD
    // button, so Space plays the game instead of re-pressing it.
    focusEl(canvas);
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    tapPointers[e.pointerId] = { x: e.clientX, y: e.clientY, t: performance.now() };
    var ids = Object.keys(tapPointers);
    if (ids.length === 2) {
      if (joyPointer !== null) joyEnd();
      panPointer = null; panning = false;
      pinched = true;
      var a = tapPointers[ids[0]], b2 = tapPointers[ids[1]];
      pinch = { dist: Math.hypot(a.x - b2.x, a.y - b2.y), zoom: camera.zoom };
      return;
    }
    if (!S.dialog && e.pointerType !== "mouse" && e.clientX < Math.min(240, camera.VW * 0.48) && e.clientY > camera.VH - Math.min(240, camera.VH * 0.45)) {
      joyPointer = e.pointerId;
      joyStart = { x: e.clientX, y: e.clientY };
      joyShow(e.clientX, e.clientY);
      joyUpdate(e.clientX, e.clientY);
    } else if (!S.dialog) {
      // Mouse anywhere, or touch outside the joystick corner: drag to
      // look around, tap to open. A drag becomes a camera pan, never a tap.
      panPointer = e.pointerId;
      panLast = { x: e.clientX, y: e.clientY };
      panStart = { x: e.clientX, y: e.clientY };
      panMoved = 0;
      panning = false;
    }
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!tapPointers[e.pointerId]) return;
    tapPointers[e.pointerId] = { x: e.clientX, y: e.clientY, t: tapPointers[e.pointerId].t };
    if (e.pointerId === joyPointer) { joyUpdate(e.clientX, e.clientY); return; }
    if (e.pointerId === panPointer && panLast) {
      var dx = e.clientX - panLast.x, dy = e.clientY - panLast.y;
      if (panStart) panMoved = Math.max(panMoved, Math.hypot(e.clientX - panStart.x, e.clientY - panStart.y));
      if (!panning && Math.hypot(dx, dy) > 10) panning = true;
      if (panning) {
        camera.panBy(dx, dy);
      }
      panLast = { x: e.clientX, y: e.clientY };
      return;
    }
    var ids = Object.keys(tapPointers);
    if (pinch && ids.length === 2) {
      var a = tapPointers[ids[0]], b2 = tapPointers[ids[1]];
      var dist = Math.hypot(a.x - b2.x, a.y - b2.y);
      if (pinch.dist > 0) camera.setZoom(pinch.zoom * dist / pinch.dist);
    }
  });
  function endPointer(e) {
    var start = tapPointers[e.pointerId];
    delete tapPointers[e.pointerId];
    if (Object.keys(tapPointers).length < 2) pinch = null;
    var wasJoy = e.pointerId === joyPointer;
    if (wasJoy) {
      var moved = start ? Math.hypot(e.clientX - start.x, e.clientY - start.y) : 999;
      joyEnd();
      if (start && moved <= 14 && performance.now() - start.t <= 800) handleTap(e.clientX, e.clientY);
      return;
    }
    var wasPanPointer = e.pointerId === panPointer;
    var wasPan = wasPanPointer && (panning || panMoved > 8);
    if (wasPanPointer) { panPointer = null; panning = false; }
    if (wasPan) return;
    // A release after scrolling or pinch-zooming is not a tap, so it
    // never opens (or visits) a building.
    if (pinched) { if (Object.keys(tapPointers).length === 0) pinched = false; return; }
    if (!start) return;
    var moved2 = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (moved2 <= 14 && performance.now() - start.t <= 800) handleTap(e.clientX, e.clientY);
  }
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", function (e) {
    delete tapPointers[e.pointerId];
    if (Object.keys(tapPointers).length < 2) pinch = null;
    if (Object.keys(tapPointers).length === 0) pinched = false;
    if (e.pointerId === joyPointer) joyEnd();
    if (e.pointerId === panPointer) { panPointer = null; panning = false; }
  });
  canvas.addEventListener("wheel", function (e) {
    e.preventDefault();
    camera.setZoom(camera.zoom * (e.deltaY < 0 ? 1.1 : 0.9));
  }, { passive: false });
  // Tap box half-extents per play item, sized to the sprite: a bench
  // is a small target, the wide rides a bigger one. The old uniform
  // 60x60 world-px box (anchor +-20 plus touch padding) made items
  // overlap each other and the scenery behind the prompt pill, and
  // the first box in list order won regardless of where the tap fell.
  function playTapHalf(it) {
    switch (it.type) {
      case "bench": return [11, 8];
      case "swing": return [11, 13];
      case "seesaw": return [17, 11];
      case "slide": return [15, 15];
      case "monkeybars": return [19, 15];
      case "trampoline": case "roundabout": return [17, 13];
      case "springrider": return [13, 13];
      default: return [15, 13]; // basketball, hopscotch
    }
  }
  function handleTap(sx, sy) {
    unlockAudio();
    if (S.howtoOpen) return;
    if (S.dialog) return; // HTML S.dialog above the canvas handles its own taps
    // The prompt pill is drawn on the canvas, so a tap on it would
    // otherwise map to the world behind it (tapping "Tap to play" by
    // the Classic playground landed on the house-garden bench's tap
    // box and sat the player down there). Run the prompted action —
    // the same nearest-wins decision Space makes — instead.
    if (S.promptRect && sx >= S.promptRect[0] && sx <= S.promptRect[2] &&
        sy >= S.promptRect[1] && sy <= S.promptRect[3]) { tryEnter(); return; }
    var wp = camera.screenToWorld(sx, sy), wx = wp.x, wy = wp.y;
    if (S.playing) { stopPlaying(); return; }
    var tapPad = S.coarsePointer ? 6 : 0;
    if (Math.hypot(wx - BALL.x, wy - BALL.y) <= 13 + tapPad) {
      kickBall(BALL.x - player.x, BALL.y - player.y);
      return;
    }
    // Animals: nearest sprite centre wins where boxes overlap.
    var bestAnimal = null, bestAnimalD = 1e9;
    for (var ai = 0; ai < ANIMALS.length; ai++) {
      var an = ANIMALS[ai];
      if (wx >= an.x - 11 - tapPad && wx <= an.x + 11 + tapPad &&
          wy >= an.y - 13 - tapPad && wy <= an.y + 8 + tapPad) {
        var ad = Math.hypot(wx - an.x, wy - (an.y - 3));
        if (ad < bestAnimalD) { bestAnimalD = ad; bestAnimal = an; }
      }
    }
    if (bestAnimal) { petAnimal(bestAnimal); return; }
    // Play items: the item whose anchor is nearest the tap point
    // wins, and only mounts when the player is within prompt range
    // (40, as in tryEnter) — tapping a far ride does nothing instead
    // of teleporting onto it. The tap is consumed either way, so it
    // cannot fall through to a building behind the ride.
    var playPad = S.coarsePointer ? 4 : 0;
    var bestPlay = null, bestPlayD = 1e9;
    for (var i = 0; i < PLAY_ITEMS.length; i++) {
      var it = PLAY_ITEMS[i];
      var a = playAnchor(it), half = playTapHalf(it);
      if (wx >= a.x - half[0] - playPad && wx <= a.x + half[0] + playPad &&
          wy >= a.y - half[1] - playPad && wy <= a.y + half[1] + playPad) {
        var pd = Math.hypot(wx - a.x, wy - a.y);
        if (pd < bestPlayD) { bestPlayD = pd; bestPlay = it; }
      }
    }
    if (bestPlay) {
      var ba = playAnchor(bestPlay);
      if (Math.hypot(ba.x - player.x, ba.y - player.y) <= 40) mountPlay(bestPlay);
      return;
    }
    var mc = mailboxCenter();
    if (wx >= mc.x - 11 - tapPad && wx <= mc.x + 13 + tapPad && wy >= mc.y - 12 - tapPad && wy <= mc.y + 12 + tapPad) { toggleMailbox(); return; }
    // Buildings: nearest centre wins where sprite boxes overlap
    // (the small workshop's box touches Aankhijhyal's).
    var bestBldg = null, bestBldgD = 1e9;
    for (var bi = 0; bi < BLDGS.length; bi++) {
      var b = BLDGS[bi], cx = b.x * TILE + 8, cy = b.y * TILE + 8, H = bldgH(b);
      var tapL = b.w ? 28 : 52, tapR = b.w ? 28 : 44;
      if (wx >= cx - tapL && wx <= cx + tapR && wy >= cy + 8 - H - 10 && wy <= cy + 12) {
        var bd2 = Math.hypot(wx - cx, wy - cy);
        if (bd2 < bestBldgD) { bestBldgD = bd2; bestBldg = b; }
      }
    }
    if (bestBldg) {
      var entry = bestBldg.bid === "devshop" ? BONUS : null;
      for (var j = 0; !entry && j < PLACES.length; j++) if (PLACES[j].bid === bestBldg.bid) { entry = PLACES[j]; break; }
      if (entry) enterPlace(entry);
      return;
    }
    // Project files: nearest centre wins where boxes overlap.
    var bestFile = null, bestFileD = 1e9;
    for (var k = 0; k < PLACES.length; k++) {
      var p = PLACES[k];
      if (p.kind !== "file") continue;
      var fx = p.x * TILE + 8, fy = p.y * TILE + 8;
      if (wx >= fx - 14 - tapPad && wx <= fx + 14 + tapPad &&
          wy >= fy - 14 - tapPad && wy <= fy + 12 + tapPad) {
        var fd = Math.hypot(wx - fx, wy - fy);
        if (fd < bestFileD) { bestFileD = fd; bestFile = p; }
      }
    }
    if (bestFile) { enterPlace(bestFile); return; }
    var ct = chestTile();
    if (ct && !S.chestOpened) {
      var ccx = ct.x * TILE + 8, ccy = ct.y * TILE + 8;
      if (wx >= ccx - 14 - tapPad && wx <= ccx + 14 + tapPad &&
          wy >= ccy - 14 - tapPad && wy <= ccy + 12 + tapPad) { enterChest(); return; }
    }
  }


    // Stop iOS Safari page pinch/scroll gestures; game pinch is
    // handled on the canvas. Panels that scroll are exempt.
    document.addEventListener("touchmove", function (e) {
      var t = e.target;
      if (t && t.closest && t.closest("#howto, #questPanel, #placesPanel, #dialogBody, #payoffToast")) return;
      if (e.preventDefault) e.preventDefault();
    }, { passive: false });
    document.addEventListener("gesturestart", function (e) { if (e.preventDefault) e.preventDefault(); });
    return { keys: keys, joy: joy, clearKeys: clearKeys,
             clearMovement: clearMovement, joyEnd: joyEnd };
  }
  window.QuestInput = { create: create };
})();
