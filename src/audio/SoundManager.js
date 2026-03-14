// Procedural sound effects using Web Audio API — no external files needed.
// Each sound is synthesized from oscillators, noise, and filters.

let ctx = null;

function getCtx() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  }
  // Resume if suspended (browser autoplay policy)
  if (ctx.state === 'suspended') {
    ctx.resume();
  }
  return ctx;
}

// --- Utility helpers ---

function createNoise(ac, duration) {
  const size = ac.sampleRate * duration;
  const buffer = ac.createBuffer(1, size, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  const source = ac.createBufferSource();
  source.buffer = buffer;
  return source;
}

function playEnvelope(gainNode, ac, peakTime, peakGain, decayEnd, startTime) {
  const g = gainNode.gain;
  g.setValueAtTime(0, startTime);
  g.linearRampToValueAtTime(peakGain, startTime + peakTime);
  g.exponentialRampToValueAtTime(0.001, startTime + decayEnd);
}

// --- Sound Effects ---

export function playPunchHit() {
  const ac = getCtx();
  const now = ac.currentTime;

  // Short punchy thud — low frequency burst + noise click
  const osc = ac.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, now);
  osc.frequency.exponentialRampToValueAtTime(50, now + 0.1);

  const oscGain = ac.createGain();
  playEnvelope(oscGain, ac, 0.005, 0.6, 0.1, now);

  // Noise for the "crack"
  const noise = createNoise(ac, 0.08);
  const noiseFilter = ac.createBiquadFilter();
  noiseFilter.type = 'highpass';
  noiseFilter.frequency.value = 1000;
  const noiseGain = ac.createGain();
  playEnvelope(noiseGain, ac, 0.002, 0.3, 0.06, now);

  osc.connect(oscGain).connect(ac.destination);
  noise.connect(noiseFilter).connect(noiseGain).connect(ac.destination);

  osc.start(now);
  osc.stop(now + 0.12);
  noise.start(now);
  noise.stop(now + 0.08);
}

export function playKickHit() {
  const ac = getCtx();
  const now = ac.currentTime;

  // Heavier than punch — deeper thud + longer tail
  const osc = ac.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(100, now);
  osc.frequency.exponentialRampToValueAtTime(30, now + 0.15);

  const oscGain = ac.createGain();
  playEnvelope(oscGain, ac, 0.005, 0.7, 0.15, now);

  // Mid crack
  const noise = createNoise(ac, 0.1);
  const noiseFilter = ac.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.frequency.value = 800;
  noiseFilter.Q.value = 2;
  const noiseGain = ac.createGain();
  playEnvelope(noiseGain, ac, 0.003, 0.35, 0.08, now);

  osc.connect(oscGain).connect(ac.destination);
  noise.connect(noiseFilter).connect(noiseGain).connect(ac.destination);

  osc.start(now);
  osc.stop(now + 0.2);
  noise.start(now);
  noise.stop(now + 0.1);
}

export function playWhiff() {
  const ac = getCtx();
  const now = ac.currentTime;

  // Quick "whoosh" — filtered noise sweep
  const noise = createNoise(ac, 0.12);
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(2000, now);
  filter.frequency.exponentialRampToValueAtTime(500, now + 0.1);
  filter.Q.value = 3;

  const gain = ac.createGain();
  playEnvelope(gain, ac, 0.01, 0.15, 0.12, now);

  noise.connect(filter).connect(gain).connect(ac.destination);
  noise.start(now);
  noise.stop(now + 0.12);
}

export function playFartCharge() {
  const ac = getCtx();
  const now = ac.currentTime;

  // Small bubbly blip — rising pitch
  const osc = ac.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(200 + Math.random() * 100, now);
  osc.frequency.linearRampToValueAtTime(400 + Math.random() * 200, now + 0.06);

  const gain = ac.createGain();
  playEnvelope(gain, ac, 0.01, 0.12, 0.06, now);

  osc.connect(gain).connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.07);
}

export function playFartReady() {
  const ac = getCtx();
  const now = ac.currentTime;

  // Rising chime — "meter full!" ding
  for (let i = 0; i < 3; i++) {
    const osc = ac.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = 500 + i * 200;

    const gain = ac.createGain();
    const t = now + i * 0.08;
    playEnvelope(gain, ac, 0.01, 0.2, 0.15, t);

    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  }
}

export function playUltimateFart(type = 'classic', intensity = 3) {
  const ac = getCtx();
  const now = ac.currentTime;

  // Scale volume and duration by intensity (1-5)
  const vol = 0.15 + intensity * 0.08;  // 0.23 to 0.55
  const dur = 1.0 + intensity * 0.3;    // 1.3 to 2.5 seconds

  // --- TYPE-SPECIFIC SOUND PROFILES ---
  if (type === 'silent') {
    // Silent but deadly — barely audible hiss, then sudden bass thud
    const hiss = createNoise(ac, dur);
    const hissFilter = ac.createBiquadFilter();
    hissFilter.type = 'highpass';
    hissFilter.frequency.value = 3000;
    const hissGain = ac.createGain();
    hissGain.gain.setValueAtTime(0, now);
    hissGain.gain.linearRampToValueAtTime(vol * 0.3, now + 0.5);
    hissGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    hiss.connect(hissFilter).connect(hissGain).connect(ac.destination);
    hiss.start(now); hiss.stop(now + dur);
    // Delayed impact thud
    const thud = ac.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(40, now + dur * 0.6);
    thud.frequency.linearRampToValueAtTime(20, now + dur);
    const thudGain = ac.createGain();
    thudGain.gain.setValueAtTime(0, now);
    thudGain.gain.setValueAtTime(0, now + dur * 0.6);
    thudGain.gain.linearRampToValueAtTime(vol * 0.6, now + dur * 0.65);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    thud.connect(thudGain).connect(ac.destination);
    thud.start(now + dur * 0.6); thud.stop(now + dur);
    return;
  }

  if (type === 'explosive' || type === 'thunder') {
    // Big boom — sharp attack, heavy bass, noise blast
    const boom = ac.createOscillator();
    boom.type = 'sawtooth';
    boom.frequency.setValueAtTime(type === 'thunder' ? 80 : 60, now);
    boom.frequency.exponentialRampToValueAtTime(15, now + dur * 0.8);
    const boomGain = ac.createGain();
    boomGain.gain.setValueAtTime(0, now);
    boomGain.gain.linearRampToValueAtTime(vol * 1.2, now + 0.03);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    const boomFilter = ac.createBiquadFilter();
    boomFilter.type = 'lowpass';
    boomFilter.frequency.value = 250;
    boom.connect(boomFilter).connect(boomGain).connect(ac.destination);

    const blast = createNoise(ac, dur);
    const blastFilter = ac.createBiquadFilter();
    blastFilter.type = 'lowpass';
    blastFilter.frequency.setValueAtTime(5000, now);
    blastFilter.frequency.exponentialRampToValueAtTime(100, now + dur);
    const blastGain = ac.createGain();
    blastGain.gain.setValueAtTime(0, now);
    blastGain.gain.linearRampToValueAtTime(vol * 0.8, now + 0.05);
    blastGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.8);
    blast.connect(blastFilter).connect(blastGain).connect(ac.destination);

    boom.start(now); boom.stop(now + dur);
    blast.start(now); blast.stop(now + dur);

    if (type === 'thunder') {
      // Add crackling high-freq
      const crackle = createNoise(ac, dur * 0.5);
      const crackleFilter = ac.createBiquadFilter();
      crackleFilter.type = 'highpass';
      crackleFilter.frequency.value = 2000;
      const crackleGain = ac.createGain();
      crackleGain.gain.setValueAtTime(0, now);
      crackleGain.gain.linearRampToValueAtTime(vol * 0.4, now + 0.02);
      crackleGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.5);
      crackle.connect(crackleFilter).connect(crackleGain).connect(ac.destination);
      crackle.start(now); crackle.stop(now + dur * 0.5);
    }
    return;
  }

  if (type === 'fire') {
    // Roaring whoosh — rising then sustained
    const roar = createNoise(ac, dur);
    const roarFilter = ac.createBiquadFilter();
    roarFilter.type = 'bandpass';
    roarFilter.frequency.setValueAtTime(300, now);
    roarFilter.frequency.linearRampToValueAtTime(1500, now + 0.3);
    roarFilter.frequency.linearRampToValueAtTime(800, now + dur);
    roarFilter.Q.value = 2;
    const roarGain = ac.createGain();
    roarGain.gain.setValueAtTime(0, now);
    roarGain.gain.linearRampToValueAtTime(vol * 0.9, now + 0.2);
    roarGain.gain.setValueAtTime(vol * 0.7, now + dur * 0.6);
    roarGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    roar.connect(roarFilter).connect(roarGain).connect(ac.destination);

    const crackle = ac.createOscillator();
    crackle.type = 'square';
    crackle.frequency.setValueAtTime(120, now);
    crackle.frequency.linearRampToValueAtTime(60, now + dur);
    const crLfo = ac.createOscillator();
    crLfo.type = 'sine'; crLfo.frequency.value = 25;
    const crLfoG = ac.createGain(); crLfoG.gain.value = 40;
    crLfo.connect(crLfoG).connect(crackle.frequency);
    const crGain = ac.createGain();
    crGain.gain.setValueAtTime(0, now);
    crGain.gain.linearRampToValueAtTime(vol * 0.3, now + 0.3);
    crGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.8);
    crackle.connect(crGain).connect(ac.destination);

    roar.start(now); roar.stop(now + dur);
    crackle.start(now); crackle.stop(now + dur);
    crLfo.start(now); crLfo.stop(now + dur);
    return;
  }

  if (type === 'ice') {
    // Crystalline shimmer — high pitched, airy
    const shimmer = ac.createOscillator();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(800, now);
    shimmer.frequency.linearRampToValueAtTime(400, now + dur);
    const shimGain = ac.createGain();
    shimGain.gain.setValueAtTime(0, now);
    shimGain.gain.linearRampToValueAtTime(vol * 0.3, now + 0.1);
    shimGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    shimmer.connect(shimGain).connect(ac.destination);

    const wind = createNoise(ac, dur);
    const windFilter = ac.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 4000;
    windFilter.Q.value = 1;
    const windGain = ac.createGain();
    windGain.gain.setValueAtTime(0, now);
    windGain.gain.linearRampToValueAtTime(vol * 0.5, now + 0.2);
    windGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    wind.connect(windFilter).connect(windGain).connect(ac.destination);

    // Tinkling
    for (let i = 0; i < 4; i++) {
      const tink = ac.createOscillator();
      tink.type = 'sine';
      tink.frequency.value = 1200 + Math.random() * 800;
      const tGain = ac.createGain();
      const t = now + i * 0.3;
      tGain.gain.setValueAtTime(0, t);
      tGain.gain.linearRampToValueAtTime(vol * 0.15, t + 0.01);
      tGain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      tink.connect(tGain).connect(ac.destination);
      tink.start(t); tink.stop(t + 0.3);
    }
    shimmer.start(now); shimmer.stop(now + dur);
    wind.start(now); wind.stop(now + dur);
    return;
  }

  if (type === 'sparkle') {
    // Magical chime — ascending notes with shimmer
    for (let i = 0; i < 6; i++) {
      const note = ac.createOscillator();
      note.type = 'sine';
      note.frequency.value = 400 + i * 150;
      const nGain = ac.createGain();
      const t = now + i * 0.15;
      nGain.gain.setValueAtTime(0, t);
      nGain.gain.linearRampToValueAtTime(vol * 0.25, t + 0.02);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      note.connect(nGain).connect(ac.destination);
      note.start(t); note.stop(t + 0.5);
    }
    // Sparkle noise
    const sparkNoise = createNoise(ac, dur);
    const spFilter = ac.createBiquadFilter();
    spFilter.type = 'highpass'; spFilter.frequency.value = 5000;
    const spGain = ac.createGain();
    spGain.gain.setValueAtTime(0, now);
    spGain.gain.linearRampToValueAtTime(vol * 0.2, now + 0.3);
    spGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    sparkNoise.connect(spFilter).connect(spGain).connect(ac.destination);
    sparkNoise.start(now); sparkNoise.stop(now + dur);
    // Low fart undertone for comedy
    const poot = ac.createOscillator();
    poot.type = 'sawtooth';
    poot.frequency.setValueAtTime(70, now + 0.5);
    poot.frequency.linearRampToValueAtTime(40, now + dur);
    const pGain = ac.createGain();
    pGain.gain.setValueAtTime(0, now);
    pGain.gain.setValueAtTime(0, now + 0.5);
    pGain.gain.linearRampToValueAtTime(vol * 0.2, now + 0.6);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    poot.connect(pGain).connect(ac.destination);
    poot.start(now + 0.5); poot.stop(now + dur);
    return;
  }

  // --- CLASSIC / WET / TOXIC (default fart sound with variations) ---
  const bassFreq = type === 'wet' ? 70 : type === 'toxic' ? 40 : 50;
  const lfoSpeed = type === 'wet' ? 20 : type === 'toxic' ? 8 : 12;
  const wetness = type === 'wet' ? 1.5 : type === 'toxic' ? 0.5 : 1.0;

  // 1. Deep rumble
  const bass = ac.createOscillator();
  bass.type = 'sawtooth';
  bass.frequency.setValueAtTime(bassFreq, now);
  bass.frequency.linearRampToValueAtTime(bassFreq * 0.5, now + dur * 0.8);
  const bassGain = ac.createGain();
  bassGain.gain.setValueAtTime(0, now);
  bassGain.gain.linearRampToValueAtTime(vol, now + 0.1);
  bassGain.gain.setValueAtTime(vol, now + dur * 0.6);
  bassGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.9);
  const bassFilter = ac.createBiquadFilter();
  bassFilter.type = 'lowpass';
  bassFilter.frequency.value = 180;
  bass.connect(bassFilter).connect(bassGain).connect(ac.destination);

  // 2. Bubbly layer
  const wet = ac.createOscillator();
  wet.type = 'sawtooth';
  wet.frequency.setValueAtTime(90, now);
  wet.frequency.linearRampToValueAtTime(45, now + dur * 0.7);
  const wetLfo = ac.createOscillator();
  wetLfo.type = 'sine';
  wetLfo.frequency.setValueAtTime(lfoSpeed, now);
  wetLfo.frequency.linearRampToValueAtTime(lfoSpeed * 0.5, now + dur * 0.7);
  const wetLfoGain = ac.createGain();
  wetLfoGain.gain.value = 50 * wetness;
  wetLfo.connect(wetLfoGain).connect(wet.frequency);
  const wetGain = ac.createGain();
  wetGain.gain.setValueAtTime(0, now);
  wetGain.gain.linearRampToValueAtTime(vol * 0.8 * wetness, now + 0.15);
  wetGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.8);
  const wetFilter = ac.createBiquadFilter();
  wetFilter.type = 'bandpass';
  wetFilter.frequency.value = 200;
  wetFilter.Q.value = 4;
  wet.connect(wetFilter).connect(wetGain).connect(ac.destination);

  // 3. Squelchy mid
  const squelch = ac.createOscillator();
  squelch.type = 'square';
  squelch.frequency.setValueAtTime(180, now + 0.2);
  squelch.frequency.linearRampToValueAtTime(80, now + dur * 0.6);
  const sqLfo = ac.createOscillator();
  sqLfo.type = 'sine';
  sqLfo.frequency.value = 18 * wetness;
  const sqLfoGain = ac.createGain();
  sqLfoGain.gain.value = 60 * wetness;
  sqLfo.connect(sqLfoGain).connect(squelch.frequency);
  const sqGain = ac.createGain();
  sqGain.gain.setValueAtTime(0, now);
  sqGain.gain.linearRampToValueAtTime(vol * 0.4 * wetness, now + 0.3);
  sqGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.7);
  const sqFilter = ac.createBiquadFilter();
  sqFilter.type = 'bandpass';
  sqFilter.frequency.value = 350;
  sqFilter.Q.value = 5;
  squelch.connect(sqFilter).connect(sqGain).connect(ac.destination);

  // 4. Noise blast
  const noise = createNoise(ac, dur);
  const noiseFilter = ac.createBiquadFilter();
  noiseFilter.type = 'lowpass';
  noiseFilter.frequency.setValueAtTime(200, now);
  noiseFilter.frequency.linearRampToValueAtTime(2500, now + 0.3);
  noiseFilter.frequency.exponentialRampToValueAtTime(150, now + dur * 0.8);
  const noiseGain = ac.createGain();
  noiseGain.gain.setValueAtTime(0, now);
  noiseGain.gain.linearRampToValueAtTime(vol * 0.5, now + 0.15);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.9);
  noise.connect(noiseFilter).connect(noiseGain).connect(ac.destination);

  // 5. Splutter ending
  const splut = ac.createOscillator();
  splut.type = 'sawtooth';
  splut.frequency.setValueAtTime(70, now + dur * 0.55);
  splut.frequency.linearRampToValueAtTime(35, now + dur);
  const splutLfo = ac.createOscillator();
  splutLfo.type = 'sine';
  splutLfo.frequency.value = 30;
  const splutLfoGain = ac.createGain();
  splutLfoGain.gain.value = 35 * wetness;
  splutLfo.connect(splutLfoGain).connect(splut.frequency);
  const splutGain = ac.createGain();
  splutGain.gain.setValueAtTime(0, now);
  splutGain.gain.setValueAtTime(0, now + dur * 0.55);
  splutGain.gain.linearRampToValueAtTime(vol * 0.6, now + dur * 0.62);
  splutGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  const splutFilter = ac.createBiquadFilter();
  splutFilter.type = 'bandpass';
  splutFilter.frequency.value = 250;
  splutFilter.Q.value = 3;
  splut.connect(splutFilter).connect(splutGain).connect(ac.destination);

  bass.start(now); bass.stop(now + dur);
  wet.start(now); wet.stop(now + dur * 0.85);
  wetLfo.start(now); wetLfo.stop(now + dur * 0.85);
  squelch.start(now + 0.2); squelch.stop(now + dur * 0.7);
  sqLfo.start(now + 0.2); sqLfo.stop(now + dur * 0.7);
  noise.start(now); noise.stop(now + dur * 0.9);
  splut.start(now + dur * 0.55); splut.stop(now + dur);
  splutLfo.start(now + dur * 0.55); splutLfo.stop(now + dur);
}

export function playKO() {
  const ac = getCtx();
  const now = ac.currentTime;

  // Descending boom — dramatic KO thud
  const osc = ac.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(200, now);
  osc.frequency.exponentialRampToValueAtTime(20, now + 0.5);

  const gain = ac.createGain();
  playEnvelope(gain, ac, 0.01, 0.7, 0.5, now);

  // Noise hit
  const noise = createNoise(ac, 0.3);
  const nf = ac.createBiquadFilter();
  nf.type = 'lowpass';
  nf.frequency.value = 600;
  const ng = ac.createGain();
  playEnvelope(ng, ac, 0.005, 0.4, 0.3, now);

  osc.connect(gain).connect(ac.destination);
  noise.connect(nf).connect(ng).connect(ac.destination);

  osc.start(now);
  osc.stop(now + 0.6);
  noise.start(now);
  noise.stop(now + 0.3);
}

export function playFightAnnounce() {
  const ac = getCtx();
  const now = ac.currentTime;

  // Dramatic brass-like stab
  const freqs = [220, 330, 440];
  freqs.forEach((f, i) => {
    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = f;

    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2000, now);
    filter.frequency.exponentialRampToValueAtTime(400, now + 0.4);

    const gain = ac.createGain();
    playEnvelope(gain, ac, 0.01, 0.15, 0.4, now);

    osc.connect(filter).connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.45);
  });
}

export function playWin() {
  const ac = getCtx();
  const now = ac.currentTime;

  // Victory fanfare — ascending notes
  const notes = [330, 392, 494, 587, 660];
  notes.forEach((f, i) => {
    const osc = ac.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = f;

    const gain = ac.createGain();
    const t = now + i * 0.12;
    playEnvelope(gain, ac, 0.01, 0.2, 0.25, t);

    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.3);
  });
}

export function playLose() {
  const ac = getCtx();
  const now = ac.currentTime;

  // Sad descending tones
  const notes = [330, 294, 247, 220];
  notes.forEach((f, i) => {
    const osc = ac.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = f;

    const gain = ac.createGain();
    const t = now + i * 0.2;
    playEnvelope(gain, ac, 0.01, 0.18, 0.35, t);

    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.4);
  });
}

export function playFartApocalypse() {
  const ac = getCtx();
  const now = ac.currentTime;
  const dur = 4.0;

  // 1. Massive dual bass — two detuned subs for earthquake feel
  for (const freq of [30, 35]) {
    const bass = ac.createOscillator();
    bass.type = 'sawtooth';
    bass.frequency.setValueAtTime(freq, now);
    bass.frequency.linearRampToValueAtTime(10, now + dur);
    const bassGain = ac.createGain();
    bassGain.gain.setValueAtTime(0, now);
    bassGain.gain.linearRampToValueAtTime(0.6, now + 0.05);
    bassGain.gain.setValueAtTime(0.5, now + dur * 0.7);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    const f = ac.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 120;
    bass.connect(f).connect(bassGain).connect(ac.destination);
    bass.start(now); bass.stop(now + dur);
  }

  // 2. Noise explosion — sharp attack, sustained rumble
  const noise = createNoise(ac, dur);
  const nf = ac.createBiquadFilter();
  nf.type = 'lowpass';
  nf.frequency.setValueAtTime(8000, now);
  nf.frequency.exponentialRampToValueAtTime(200, now + dur);
  const ng = ac.createGain();
  ng.gain.setValueAtTime(0, now);
  ng.gain.linearRampToValueAtTime(0.7, now + 0.03);
  ng.gain.setValueAtTime(0.5, now + 1.0);
  ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
  noise.connect(nf).connect(ng).connect(ac.destination);
  noise.start(now); noise.stop(now + dur);

  // 3. Rumbling LFO wobble
  const rumble = ac.createOscillator();
  rumble.type = 'square';
  rumble.frequency.setValueAtTime(50, now);
  rumble.frequency.linearRampToValueAtTime(20, now + dur);
  const rLfo = ac.createOscillator();
  rLfo.type = 'sine'; rLfo.frequency.value = 8;
  const rLfoG = ac.createGain(); rLfoG.gain.value = 30;
  rLfo.connect(rLfoG).connect(rumble.frequency);
  const rg = ac.createGain();
  rg.gain.setValueAtTime(0, now);
  rg.gain.linearRampToValueAtTime(0.4, now + 0.2);
  rg.gain.exponentialRampToValueAtTime(0.001, now + dur);
  rumble.connect(rg).connect(ac.destination);
  rumble.start(now); rumble.stop(now + dur);
  rLfo.start(now); rLfo.stop(now + dur);

  // 4. Descending doom tone
  const doom = ac.createOscillator();
  doom.type = 'sine';
  doom.frequency.setValueAtTime(200, now + 1.0);
  doom.frequency.linearRampToValueAtTime(40, now + dur);
  const dg = ac.createGain();
  dg.gain.setValueAtTime(0, now);
  dg.gain.setValueAtTime(0, now + 1.0);
  dg.gain.linearRampToValueAtTime(0.3, now + 1.2);
  dg.gain.exponentialRampToValueAtTime(0.001, now + dur);
  doom.connect(dg).connect(ac.destination);
  doom.start(now + 1.0); doom.stop(now + dur);
}

// Resume audio context on first user interaction (autoplay policy)
function unlockAudio() {
  getCtx();
  document.removeEventListener('touchstart', unlockAudio);
  document.removeEventListener('click', unlockAudio);
  document.removeEventListener('keydown', unlockAudio);
}
document.addEventListener('touchstart', unlockAudio, { once: true });
document.addEventListener('click', unlockAudio, { once: true });
document.addEventListener('keydown', unlockAudio, { once: true });
