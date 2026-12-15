const MarketAudio = (() => {
  let ctx = null;

  function ensureCtx() {
    if (!MarketState.get().soundEnabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function beep(freq, dur, type = 'sine', vol = 0.1, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime + delay);
    gain.gain.setValueAtTime(vol, c.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + delay + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(c.currentTime + delay);
    osc.stop(c.currentTime + delay + dur);
  }

  return {
    buy: () => {
      beep(587.33, 0.08, 'triangle', 0.12, 0);
      beep(880, 0.14, 'triangle', 0.12, 0.07);
    },
    sell: () => {
      beep(523.25, 0.08, 'sine', 0.12, 0);
      beep(392.0, 0.14, 'sine', 0.12, 0.07);
    },
    crash: () => {
      beep(320, 0.18, 'sawtooth', 0.15, 0);
      beep(210, 0.22, 'sawtooth', 0.15, 0.14);
      beep(130, 0.3, 'square', 0.12, 0.28);
    },
    alert: () => beep(760, 0.08, 'sine', 0.08, 0)
  };
})();