/* 海绵宝宝大战僵尸 · 比奇堡保卫战 — Web Audio 音效与热带海底 BGM */
(function () {
  'use strict';

  var ac = null, master = null, sfxBus = null, bgmBus = null, noiseBuf = null;
  var bgmTimer = null, bgmStep = 0, bgmPlaying = false;
  var A = window.AMG_AUDIO || { vol: 0.8, muted: false, save: function () {} };

  function ensure() {
    if (!ac) {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain();
        master.connect(ac.destination);
        sfxBus = ac.createGain();
        sfxBus.gain.value = 0.9;
        sfxBus.connect(master);
        bgmBus = ac.createGain();
        bgmBus.gain.value = 0.24;
        bgmBus.connect(master);
        applyVol();
      } catch (e) {
        ac = null;
        return null;
      }
    }
    if (ac.state === 'suspended') {
      try { ac.resume(); } catch (e) {}
    }
    return ac;
  }

  function applyVol() {
    if (master) master.gain.value = A.muted ? 0 : (A.vol != null ? A.vol : 0.8);
  }

  function getNoise() {
    if (!noiseBuf && ac) {
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }

  function tone(f, dur, opt) {
    opt = opt || {};
    if (A.muted || !ensure()) return;
    var t = ac.currentTime + (opt.delay || 0);
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = opt.type || 'sine';
    o.frequency.setValueAtTime(f, t);
    if (opt.to) o.frequency.exponentialRampToValueAtTime(Math.max(20, opt.to), t + dur);
    var v = opt.vol == null ? 0.12 : opt.vol;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (opt.attack || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(opt.bus || sfxBus);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  function noise(dur, opt) {
    opt = opt || {};
    if (A.muted || !ensure()) return;
    var buf = getNoise();
    if (!buf) return;
    var t = ac.currentTime + (opt.delay || 0);
    var s = ac.createBufferSource(), g = ac.createGain(), node = s;
    s.buffer = buf;
    if (opt.hp) {
      var h = ac.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = opt.hp;
      node.connect(h); node = h;
    }
    if (opt.lp) {
      var l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = opt.lp;
      node.connect(l); node = l;
    }
    g.gain.setValueAtTime(opt.vol == null ? 0.12 : opt.vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    node.connect(g);
    g.connect(sfxBus);
    s.start(t);
    s.stop(t + dur + 0.03);
  }

  function sfx(name) {
    if (A.muted || !ensure()) return;
    switch (name) {
      case 'click':
        tone(560, 0.06, { type: 'triangle', to: 720, vol: 0.08 });
        break;
      case 'plant':
        // Bubble bloop + sand thud
        tone(260, 0.11, { type: 'sine', to: 520, vol: 0.14 });
        tone(140, 0.08, { type: 'triangle', to: 90, vol: 0.10 });
        break;
      case 'shovel':
        noise(0.12, { hp: 500, lp: 2200, vol: 0.14 });
        tone(220, 0.09, { type: 'sawtooth', to: 110, vol: 0.07 });
        break;
      case 'energy':
        // Bright tropical chime
        tone(660, 0.12, { type: 'triangle', vol: 0.12 });
        tone(880, 0.14, { type: 'triangle', vol: 0.11, delay: 0.06 });
        tone(1320, 0.16, { type: 'sine', vol: 0.09, delay: 0.12 });
        break;
      case 'bubble':
        // Playful bubble pop
        tone(340, 0.08, { type: 'sine', to: 740, vol: 0.08 });
        break;
      case 'ice':
        tone(780, 0.09, { type: 'sine', to: 1180, vol: 0.07 });
        break;
      case 'fire':
        noise(0.09, { hp: 300, lp: 1600, vol: 0.09 });
        tone(280, 0.09, { type: 'sawtooth', to: 160, vol: 0.07 });
        break;
      case 'clarinet':
        // Squidward quirky clarinet honk
        tone(392, 0.16, { type: 'sawtooth', to: 415, vol: 0.07 });
        tone(311, 0.14, { type: 'square', to: 293, vol: 0.05, delay: 0.04 });
        break;
      case 'hit':
        tone(220, 0.05, { type: 'triangle', to: 120, vol: 0.07 });
        break;
      case 'armor':
        tone(920, 0.06, { type: 'square', to: 520, vol: 0.06 });
        break;
      case 'chomp':
        noise(0.07, { hp: 400, lp: 1800, vol: 0.09 });
        tone(150, 0.06, { type: 'sawtooth', to: 90, vol: 0.07 });
        break;
      case 'punch':
        noise(0.10, { lp: 900, vol: 0.16 });
        tone(160, 0.12, { type: 'triangle', to: 55, vol: 0.16 });
        break;
      case 'zap':
        // Jellyfish electric shock
        for (var i = 0; i < 4; i++) {
          tone(900 - i * 140, 0.12, { type: 'sawtooth', to: 260, vol: 0.12, delay: i * 0.045 });
        }
        noise(0.28, { hp: 700, lp: 4500, vol: 0.18 });
        break;
      case 'boom':
        noise(0.32, { lp: 700, vol: 0.22 });
        tone(120, 0.3, { type: 'sawtooth', to: 36, vol: 0.18 });
        break;
      case 'boat':
        // Boatmobile honk + engine zoom
        tone(280, 0.15, { type: 'sawtooth', to: 360, vol: 0.14 });
        tone(360, 0.22, { type: 'sawtooth', to: 520, vol: 0.12, delay: 0.12 });
        noise(0.35, { lp: 1200, vol: 0.10, delay: 0.08 });
        break;
      case 'wave':
        // Ship bell / foghorn warning
        tone(196, 0.28, { type: 'sawtooth', to: 185, vol: 0.12 });
        tone(261.6, 0.34, { type: 'triangle', to: 246, vol: 0.12, delay: 0.22 });
        break;
      case 'win':
        var wNotes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
        for (var j = 0; j < wNotes.length; j++) {
          tone(wNotes[j], 0.18, { type: 'triangle', vol: 0.14, delay: j * 0.11 });
        }
        break;
      case 'lose':
        var lNotes = [392, 349.23, 311.13, 261.63];
        for (var k = 0; k < lNotes.length; k++) {
          tone(lNotes[k], 0.26, { type: 'sawtooth', vol: 0.11, delay: k * 0.18 });
        }
        break;
    }
  }

  // Cheerful tropical Hawaiian/ukulele-style underwater BGM loop
  var MELODY = [
    523.25, 0, 659.25, 587.33, 523.25, 0, 783.99, 0,
    659.25, 587.33, 523.25, 440.00, 392.00, 0, 440.00, 523.25,
    587.33, 0, 659.25, 783.99, 880.00, 0, 783.99, 659.25,
    587.33, 523.25, 440.00, 493.88, 523.25, 0, 0, 0
  ];
  var BASS = [
    130.81, 0, 196.00, 0, 130.81, 0, 196.00, 0,
    174.61, 0, 220.00, 0, 196.00, 0, 146.83, 0,
    146.83, 0, 220.00, 0, 174.61, 0, 130.81, 0,
    196.00, 0, 146.83, 0, 130.81, 0, 196.00, 0
  ];

  function startBgm() {
    if (bgmPlaying) return;
    bgmPlaying = true;
    bgmStep = 0;
    bgmTimer = setInterval(function () {
      if (!bgmPlaying || A.muted || !ac || ac.state !== 'running') return;
      var i = bgmStep % MELODY.length;
      if (MELODY[i]) {
        tone(MELODY[i], 0.18, { type: 'triangle', vol: 0.16, bus: bgmBus });
      }
      if (BASS[i]) {
        tone(BASS[i], 0.24, { type: 'sine', vol: 0.22, bus: bgmBus });
      }
      bgmStep++;
    }, 215);
  }

  function stopBgm() {
    bgmPlaying = false;
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  function setVol(v) {
    A.vol = Math.max(0, Math.min(1, v));
    applyVol();
    if (A.save) A.save();
  }

  function toggleMute() {
    A.muted = !A.muted;
    applyVol();
    if (A.save) A.save();
    return A.muted;
  }

  window.SBZ_AUDIO = {
    ensure: ensure,
    sfx: sfx,
    startBgm: startBgm,
    stopBgm: stopBgm,
    setVol: setVol,
    toggleMute: toggleMute,
    isMuted: function () { return !!A.muted; },
    getVol: function () { return A.vol != null ? A.vol : 0.8; }
  };
})();
