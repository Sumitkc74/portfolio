// Portfolio Quest audio: tiny WebAudio synth, no audio files.
// create(isOn) -> { SFX, unlockAudio }; every entry point is a no-op
// when sound is off or WebAudio is unavailable/throws.
(function () {
  "use strict";
  function create(isOn) {
    var audioCtx = null, noiseBuf = null;
  function unlockAudio() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    } catch (e) {}
  }
  function tone(freq, start, dur, type, vol, endFreq) {
    if (!isOn()) return;
    unlockAudio();
    if (!audioCtx) return;
    try {
      var t = audioCtx.currentTime + (start || 0);
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t);
      if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol || 0.15, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t); o.stop(t + dur + 0.05);
    } catch (e) {}
  }
  function noiseHit(dur, vol, cutoff) {
    if (!isOn()) return;
    unlockAudio();
    if (!audioCtx) return;
    try {
      if (!noiseBuf) {
        noiseBuf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * 0.3), audioCtx.sampleRate);
        var d = noiseBuf.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      var src = audioCtx.createBufferSource(); src.buffer = noiseBuf;
      var f = audioCtx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = cutoff || 1200;
      var g = audioCtx.createGain(); var t = audioCtx.currentTime;
      g.gain.setValueAtTime(vol || 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f); f.connect(g); g.connect(audioCtx.destination);
      src.start(t); src.stop(t + dur);
    } catch (e) {}
  }
  var SFX = {
    visit: function () { tone(523.25, 0, 0.18, "sine", 0.15); tone(783.99, 0.09, 0.25, "sine", 0.15); },
    chest: function () { [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, i * 0.1, 0.3, "triangle", 0.16); }); },
    reward: function () { [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach(function (f, i) { tone(f, i * 0.09, 0.28, "triangle", 0.16); }); },
    mail: function () { tone(880, 0, 0.12, "sine", 0.14); tone(1174.66, 0.08, 0.18, "sine", 0.14); },
    click: function () { tone(1200, 0, 0.05, "square", 0.05); },
    mount: function () { tone(300, 0, 0.16, "sine", 0.14, 700); },
    kick: function () { tone(190, 0, 0.12, "sine", 0.2, 70); noiseHit(0.06, 0.08, 900); },
    bounce: function (speed) { tone(150, 0, 0.09, "sine", Math.min(0.16, 0.04 + speed / 900), 80); },
    splash: function () { noiseHit(0.3, 0.12, 1200); },
    goal: function () { noiseHit(0.35, 0.08, 3200); [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, 0.08 + i * 0.09, 0.32, "triangle", 0.16); }); },
    open: function () { tone(659.25, 0, 0.12, "sine", 0.1); tone(987.77, 0.06, 0.16, "sine", 0.09); },
    close: function () { tone(987.77, 0, 0.1, "sine", 0.08); tone(659.25, 0.05, 0.14, "sine", 0.08); },
    page: function () { noiseHit(0.08, 0.05, 2400); },
    demo: function () { tone(587.33, 0, 0.12, "sine", 0.12); tone(880, 0.08, 0.2, "sine", 0.12); },
    step: function () { noiseHit(0.05, 0.035, 700); },
    quest: function () { tone(523.25, 0, 0.1, "triangle", 0.1); tone(659.25, 0.07, 0.16, "triangle", 0.1); },
    zoomIn: function () { tone(700, 0, 0.1, "sine", 0.07, 1050); },
    zoomOut: function () { tone(1050, 0, 0.1, "sine", 0.07, 700); },
    night: function () { tone(880, 0, 0.18, "sine", 0.09, 440); },
    day: function () { tone(440, 0, 0.18, "sine", 0.09, 880); },
    share: function () { tone(783.99, 0, 0.12, "sine", 0.11); tone(1174.66, 0.08, 0.2, "sine", 0.11); },
    springrider: function () { tone(420, 0, 0.18, "sine", 0.13, 760); tone(760, 0.14, 0.16, "sine", 0.1, 480); },
    monkeybars: function () { tone(660, 0, 0.08, "triangle", 0.1); tone(740, 0.09, 0.08, "triangle", 0.1); tone(830, 0.18, 0.12, "triangle", 0.1); },
    basketball: function () { tone(180, 0, 0.1, "sine", 0.16, 90); tone(1046.5, 0.28, 0.18, "triangle", 0.12); noiseHit(0.12, 0.05, 2600); },
    hopscotch: function () { [523.25, 587.33, 659.25, 783.99].forEach(function (f, i) { tone(f, i * 0.09, 0.12, "triangle", 0.11); }); },
    trampoline: function () { tone(260, 0, 0.22, "sine", 0.14, 880); },
    animal: function (kind) {
      if (kind === "cat") { tone(720, 0, 0.16, "sine", 0.11, 980); tone(980, 0.13, 0.18, "sine", 0.09, 640); }
      else if (kind === "dog") { noiseHit(0.09, 0.1, 900); tone(240, 0, 0.1, "square", 0.07, 160); noiseHit(0.09, 0.08, 900); }
      else if (kind === "duck") { tone(420, 0, 0.12, "square", 0.07, 260); tone(420, 0.16, 0.12, "square", 0.06, 260); }
      else if (kind === "bird") { tone(1320, 0, 0.08, "sine", 0.09, 1760); tone(1560, 0.1, 0.1, "sine", 0.09, 2093); }
      else if (kind === "rabbit") { tone(880, 0, 0.1, "sine", 0.07); tone(1046.5, 0.09, 0.14, "sine", 0.07); }
      else { tone(980, 0, 0.1, "triangle", 0.1, 1320); tone(1320, 0.11, 0.14, "triangle", 0.09, 880); }
    }
  };
    return { SFX: SFX, unlockAudio: unlockAudio };
  }
  window.QuestAudio = { create: create };
})();
