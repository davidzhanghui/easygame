function flightAudio() {
  const music = new Audio('flight.mp3');
  music.preload = 'none';
  music.loop = true;
  music.volume = 0.42;
  let ac,
    master,
    noise,
    enabled = false;
  function sync(on, playing) {
    enabled = on;
    if (on && !ac && window.AudioContext) {
      try {
        ac = new AudioContext();
        master = ac.createGain();
        master.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      } catch {
        ac = null;
      }
    }
    if (ac) {
      master.gain.value = on ? 0.56 : 0;
      if (on && ac.state === 'suspended') ac.resume().catch(() => {});
    }
    if (on && playing) music.play().catch(() => {});
    else music.pause();
  }
  function emit(type, start, end, len, vol, delay = 0) {
    if (!enabled || !ac) return;
    const t = ac.currentTime + delay,
      g = ac.createGain();
    let source, filter;
    if (type === 'noise') {
      source = ac.createBufferSource();
      source.buffer = noise;
      filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      source.connect(filter);
      filter.connect(g);
    } else {
      source = ac.createOscillator();
      source.type = type;
      source.connect(g);
      filter = source;
    }
    filter.frequency.setValueAtTime(start, t);
    filter.frequency.exponentialRampToValueAtTime(end, t + len);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    g.connect(master);
    source.start(t);
    source.stop(t + len + 0.01);
  }
  function play(id) {
    switch (id) {
      case 'upgrade':
        emit('sine', 440, 1320, 0.21, 0.26);
        emit('triangle', 880, 1760, 0.26, 0.21, 0.1);
        break;
      case 'plasma':
        emit('sawtooth', 290, 50, 0.18, 0.09);
        emit('noise', 3400, 320, 0.19, 0.23);
        break;
      case 'fire':
        emit('triangle', 780, 86, 0.12, 0.14);
        emit('noise', 4200, 800, 0.07, 0.095);
        break;
      case 'boom':
        emit('noise', 2500, 90, 0.65, 0.65);
        emit('sine', 115, 29, 0.48, 0.52);
        break;
      case 'hit':
        emit('sawtooth', 215, 36, 0.31, 0.21);
        emit('noise', 6000, 130, 0.34, 0.62);
        break;
      case 'roll':
        emit('noise', 350, 6700, 0.7, 0.42);
        emit('sine', 84, 430, 0.49, 0.26);
        break;
      case 'missile':
        emit('noise', 6500, 320, 0.57, 0.42);
        emit('triangle', 120, 1250, 0.47, 0.24);
        break;
      case 'warning':
        for (let i = 0; i < 3; i++) emit('square', 540, 480, 0.2, 0.09, 0.29 * i);
        break;
      case 'loss':
        emit('triangle', 440, 68, 1.4, 0.41);
        break;
      case 'win':
      case 'pickup':
        (id === 'win' ? [294, 370, 440, 587, 880] : [660, 990]).forEach((f, i) =>
          emit('triangle', f, f, 0.46, 0.28, 0.115 * i),
        );
        break;
      default:
        emit('sine', 660, 990, 0.1, 0.16);
    }
  }
  return { sync, play };
}
