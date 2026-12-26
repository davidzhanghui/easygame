'use strict';
// effects.mp3 由 Sound 生成的原创拟音分段剪辑、变速和分层混合。
// [开始时间, 时长]，单位秒。共用一个已解码的音频缓冲，避免连击时反复加载。
const Sounds = (() => {
  const cues = {
    blade: [0, 0.34],
    arrow: [0.44, 0.3633],
    bolt: [0.9033, 0.5909],
    hit: [1.5942, 0.1619],
    hurt: [1.8562, 0.4945],
    fire: [2.4507, 1.0765],
    ice: [3.6271, 0.5786],
    wind: [4.3057, 0.8161],
    pick: [5.2218, 0.3893],
    ok: [5.7111, 0.3788],
    bad: [6.1899, 0.6235],
    potion: [6.9134, 0.9286],
    warp: [7.942, 1.2457],
    menu: [9.2877, 0.1368],
    pop: [9.5245, 0.2437],
    lvup: [9.8682, 2.0894],
  };
  const skills = {
    w1: ['wind', 'blade'],
    w2: ['blade', 'hurt'],
    w3: ['hurt', 'warp'],
    w4: ['hurt', 'fire'],
    m1: ['fire'],
    m2: ['ice'],
    m3: ['warp', 'ok'],
    m4: ['fire', 'hurt'],
    a1: ['arrow', 'arrow'],
    a2: ['arrow', 'bolt'],
    a3: ['wind'],
    a4: ['wind', 'arrow'],
  };
  let ac, master, buffer, loading;
  const last = new Map();
  // 预取音频，用离线上下文解码。真正的播放上下文等用户操作后再创建。
  function preload() {
    const Decoder = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (loading || (!Decoder && !ac)) return;
    loading = fetch('effects.mp3')
      .then((r) => {
        if (!r.ok) throw Error('Audio file unavailable');
        return r.arrayBuffer();
      })
      .then((data) => (ac || new Decoder(1, 1, 24000)).decodeAudioData(data))
      .then((b) => {
        buffer = b;
      })
      .catch(() => {
        loading = null;
      });
  }
  preload();
  const state = {
    vol: 0.7,
    play,
    sync,
    skill(id) {
      skills[id].forEach((name, i) => play(name, i * 0.095, i ? 0.82 : 1));
    },
  };
  function sync() {
    const level = G.mute || document.hidden ? 0 : state.vol * AUD.vol * 0.52;
    if (master && Math.abs(master.gain.value - level) > 0.00001)
      master.gain.setTargetAtTime(level, ac.currentTime, 0.008);
  }
  function unlock() {
    if (!window.AudioContext && !window.webkitAudioContext) return;
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain();
      master.connect(ac.destination);
      sync();
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    preload();
  }
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, unlock, true);
  document.addEventListener('visibilitychange', sync);
  function play(name, delay = 0, rate = 1) {
    if (G.mute || !state.vol || !ac || document.hidden) return;
    if (!buffer) {
      const at = performance.now();
      loading?.then(() => {
        if (buffer && (name === 'warp' || performance.now() - at < 500)) play(name, delay, rate);
      });
      return;
    }
    const t = ac.currentTime + delay;
    if (t - last.get(name) < 0.07) return;
    last.set(name, t);
    const clip = ac.createBufferSource(),
      gain = ac.createGain();
    const [offset, duration] = cues[name];
    clip.buffer = buffer;
    clip.playbackRate.value = rate * (1 + Math.random() * 0.06 - 0.03);
    gain.gain.value = { hit: 0.39, pick: 0.55, pop: 0.55, menu: 0.57, lvup: 0.68 }[name] ?? 0.82;
    clip.connect(gain);
    gain.connect(master);
    clip.start(t, offset, duration);
  }
  return state;
})();
const sfx = Sounds.play;
