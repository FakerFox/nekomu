// Offline Web Audio synthesizer for sudden mysterious cat vocalizations
// (trill, chirp/chatter, meow) with per-cat pitch variation and mouth sync.
let audioCtx = null,
  audioMaster = null,
  noiseBuf = null,
  soundOn = false,
  audioUnlocked = false,
  lastVoiceAt = -10;

function initAudio() {
  if (audioCtx) return audioCtx;
  try {
    const Ctx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!Ctx) return null;
    audioCtx = new Ctx();
    audioMaster = audioCtx.createGain();
    audioMaster.gain.value = 0.28;
    audioMaster.connect(audioCtx.destination);
    return audioCtx;
  } catch {
    audioCtx = null;
    audioMaster = null;
    return null;
  }
}

function getNoiseBuffer(ctx) {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const len = Math.max(1, Math.floor(ctx.sampleRate * 0.35));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  noiseBuf = buf;
  return buf;
}

function unlockAudio(create = false) {
  audioUnlocked = true;
  if (!audioCtx && !create && !soundOn) return;
  const ctx = initAudio();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') {
      const p = ctx.resume();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  } catch {}
}

function setSound(on) {
  soundOn = !!on;
  if (soundOn) unlockAudio(true);
  const btn = $('sound');
  if (btn) {
    btn.classList.toggle('on', soundOn);
    btn.setAttribute('aria-pressed', String(soundOn));
    const label = soundOn ? '猫の声：オン' : '猫の声：オフ';
    btn.title = label;
    btn.setAttribute('aria-label', label);
  }
}

function catPitch(c) {
  const id = c?.id ?? 0;
  const size = cl(c?.size || 1, 0.8, 1.15);
  const sizeFactor = 1 / Math.pow(size, 0.75);
  const hash = ((Math.sin((id + 1) * 12.9898) * 43758.5453) % 1 + 1) % 1;
  const idFactor = 0.91 + hash * 0.19;
  return cl(sizeFactor * idFactor, 0.82, 1.28);
}

function voiceGainFor(c) {
  if (!c) return 0.65;
  if (c === selected) return 1;
  const d = camera?.position ? camera.position.distanceTo(c.p) : 3;
  return cl(1.85 / max(1.15, d), 0.24, 0.82);
}

function formantBus(ctx, dest, f1Start, f1Mid, f1End, f2Start, f2Mid, f2End, q1, q2, now, dur) {
  const input = ctx.createGain();
  const f1 = ctx.createBiquadFilter();
  f1.type = 'bandpass';
  f1.Q.value = q1;
  f1.frequency.setValueAtTime(f1Start, now);
  f1.frequency.exponentialRampToValueAtTime(f1Mid, now + dur * 0.38);
  f1.frequency.exponentialRampToValueAtTime(f1End, now + dur);

  const f2 = ctx.createBiquadFilter();
  f2.type = 'bandpass';
  f2.Q.value = q2;
  f2.frequency.setValueAtTime(f2Start, now);
  f2.frequency.exponentialRampToValueAtTime(f2Mid, now + dur * 0.42);
  f2.frequency.exponentialRampToValueAtTime(f2End, now + dur);

  const g1 = ctx.createGain();
  g1.gain.value = 0.72;
  const g2 = ctx.createGain();
  g2.gain.value = 0.45;

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 4200;

  input.connect(f1);
  input.connect(f2);
  f1.connect(g1);
  f2.connect(g2);
  g1.connect(lp);
  g2.connect(lp);
  lp.connect(dest);
  return input;
}

function addBreath(ctx, dest, now, dur, level, centerFreq) {
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = centerFreq;
  bp.Q.value = 1.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(level, now + min(0.018, dur * 0.3));
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  src.connect(bp);
  bp.connect(g);
  g.connect(dest);
  src.start(now);
  src.stop(now + dur + 0.02);
}

function synthTrill(ctx, dest, now, dur, pitch, level) {
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(level * 0.85, now + 0.025);
  env.gain.setValueAtTime(level * 0.8, now + dur * 0.72);
  env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  env.connect(dest);

  const bus = formantBus(
    ctx,
    env,
    480 * pitch,
    640 * pitch,
    780 * pitch,
    1350 * pitch,
    1650 * pitch,
    1900 * pitch,
    3.2,
    4.2,
    now,
    dur,
  );

  // Amplitude trill modulation (rolled-R purr texture).
  const amGain = ctx.createGain();
  amGain.gain.value = 0.72;
  amGain.connect(bus);

  const lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.value = 26 + Math.random() * 6;
  const amDepth = ctx.createGain();
  amDepth.gain.value = 0.28;
  lfo.connect(amDepth);
  amDepth.connect(amGain.gain);

  const fmDepth = ctx.createGain();
  fmDepth.gain.value = 24 * pitch;
  lfo.connect(fmDepth);

  const base = (315 + Math.random() * 45) * pitch;
  const top = (490 + Math.random() * 80) * pitch;

  const osc1 = ctx.createOscillator();
  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(base, now);
  osc1.frequency.exponentialRampToValueAtTime(top, now + dur * 0.85);
  osc1.frequency.exponentialRampToValueAtTime(top * 0.94, now + dur);
  fmDepth.connect(osc1.frequency);

  const osc2 = ctx.createOscillator();
  osc2.type = 'sawtooth';
  osc2.frequency.setValueAtTime(base, now);
  osc2.frequency.exponentialRampToValueAtTime(top, now + dur * 0.85);
  osc2.frequency.exponentialRampToValueAtTime(top * 0.94, now + dur);
  fmDepth.connect(osc2.frequency);

  const g2 = ctx.createGain();
  g2.gain.value = 0.28;
  osc1.connect(amGain);
  osc2.connect(g2);
  g2.connect(amGain);

  addBreath(ctx, env, now, dur * 0.6, level * 0.08, 1700 * pitch);

  lfo.start(now);
  osc1.start(now);
  osc2.start(now);
  const stopAt = now + dur + 0.03;
  lfo.stop(stopAt);
  osc1.stop(stopAt);
  osc2.stop(stopAt);
}

function synthChirp(ctx, dest, now, dur, pitch, level, pulses) {
  if (pulses > 1) {
    const step = dur / pulses;
    for (let i = 0; i < pulses; i++) {
      const t0 = now + i * step;
      const pd = step * 0.72;
      const pStart = (780 + Math.random() * 120) * pitch;
      const pEnd = (520 + Math.random() * 70) * pitch;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(level * 0.78, t0 + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + pd);
      env.connect(dest);

      const bus = formantBus(
        ctx,
        env,
        950 * pitch,
        1250 * pitch,
        820 * pitch,
        2150 * pitch,
        2450 * pitch,
        1850 * pitch,
        4.0,
        5.0,
        t0,
        pd,
      );

      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(pStart, t0);
      osc.frequency.exponentialRampToValueAtTime(pEnd, t0 + pd);
      osc.connect(bus);
      addBreath(ctx, env, t0, pd * 0.65, level * 0.16, 2600);

      osc.start(t0);
      osc.stop(t0 + pd + 0.02);
    }
    return;
  }

  // Single sudden "n-ah!" chirp.
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(level * 0.88, now + 0.016);
  env.gain.exponentialRampToValueAtTime(level * 0.55, now + dur * 0.55);
  env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  env.connect(dest);

  const bus = formantBus(
    ctx,
    env,
    620 * pitch,
    1120 * pitch,
    760 * pitch,
    1850 * pitch,
    2450 * pitch,
    1700 * pitch,
    3.6,
    4.6,
    now,
    dur,
  );

  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  const f0 = (520 + Math.random() * 60) * pitch;
  const fPeak = (780 + Math.random() * 140) * pitch;
  osc.frequency.setValueAtTime(f0, now);
  osc.frequency.exponentialRampToValueAtTime(fPeak, now + dur * 0.36);
  osc.frequency.exponentialRampToValueAtTime(f0 * 0.9, now + dur);
  osc.connect(bus);

  const sub = ctx.createOscillator();
  sub.type = 'triangle';
  sub.frequency.setValueAtTime(f0, now);
  sub.frequency.exponentialRampToValueAtTime(fPeak, now + dur * 0.36);
  sub.frequency.exponentialRampToValueAtTime(f0 * 0.9, now + dur);
  const subG = ctx.createGain();
  subG.gain.value = 0.55;
  sub.connect(subG);
  subG.connect(bus);

  addBreath(ctx, env, now, dur * 0.45, level * 0.14, 2300);

  osc.start(now);
  sub.start(now);
  osc.stop(now + dur + 0.03);
  sub.stop(now + dur + 0.03);
}

function synthMeow(ctx, dest, now, dur, pitch, level) {
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(level * 0.85, now + dur * 0.16);
  env.gain.linearRampToValueAtTime(level * 0.72, now + dur * 0.52);
  env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  env.connect(dest);

  // Vowel formant glide: /m-i/ -> /a/ -> /o-u/
  const bus = formantBus(
    ctx,
    env,
    440 * pitch,
    940 * pitch,
    540 * pitch,
    2250 * pitch,
    1720 * pitch,
    1180 * pitch,
    3.6,
    4.6,
    now,
    dur,
  );

  const vib = ctx.createOscillator();
  vib.type = 'sine';
  vib.frequency.value = 5.4 + Math.random() * 1.4;
  const vibG = ctx.createGain();
  vibG.gain.value = 9 * pitch;
  vib.connect(vibG);

  const fStart = (460 + Math.random() * 50) * pitch;
  const fPeak = (680 + Math.random() * 120) * pitch;
  const fEnd = (420 + Math.random() * 60) * pitch;

  const osc1 = ctx.createOscillator();
  osc1.type = 'sawtooth';
  osc1.frequency.setValueAtTime(fStart, now);
  osc1.frequency.exponentialRampToValueAtTime(fPeak, now + dur * 0.34);
  osc1.frequency.exponentialRampToValueAtTime(fEnd, now + dur);
  vibG.connect(osc1.frequency);

  const osc2 = ctx.createOscillator();
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(fStart, now);
  osc2.frequency.exponentialRampToValueAtTime(fPeak, now + dur * 0.34);
  osc2.frequency.exponentialRampToValueAtTime(fEnd, now + dur);
  vibG.connect(osc2.frequency);

  const g1 = ctx.createGain();
  g1.gain.value = 0.62;
  const g2 = ctx.createGain();
  g2.gain.value = 0.55;
  osc1.connect(g1);
  osc2.connect(g2);
  g1.connect(bus);
  g2.connect(bus);

  addBreath(ctx, env, now, dur * 0.32, level * 0.1, 2100);

  vib.start(now);
  osc1.start(now);
  osc2.start(now);
  const stopAt = now + dur + 0.03;
  vib.stop(stopAt);
  osc1.stop(stopAt);
  osc2.stop(stopAt);
}

function playVoiceNow(ctx, c, kind, dur, pulses) {
  if (!soundOn || paused || review || !audioMaster || ctx.state !== 'running') return;
  try {
    const now = ctx.currentTime + 0.01;
    const pitch = catPitch(c);
    const level = voiceGainFor(c);
    if (kind === 'trill') synthTrill(ctx, audioMaster, now, dur, pitch, level);
    else if (kind === 'chirp') synthChirp(ctx, audioMaster, now, dur, pitch, level, pulses);
    else synthMeow(ctx, audioMaster, now, dur, pitch, level);
  } catch {}
}

function synthVoice(c, kind, dur, pulses) {
  if (!soundOn || paused || review) return;
  const ctx = audioCtx || (audioUnlocked ? initAudio() : null);
  if (!ctx || !audioMaster) return;
  if (ctx.state === 'running') {
    playVoiceNow(ctx, c, kind, dur, pulses);
  } else if (ctx.state === 'suspended' && audioUnlocked) {
    try {
      const p = ctx.resume();
      if (p && typeof p.then === 'function') {
        p.then(() => playVoiceNow(ctx, c, kind, dur, pulses)).catch(() => {});
      }
    } catch {}
  }
}

function resetVoice(c) {
  c.voiceUntil = 0;
  c.voiceSince = 0;
  c.voiceDur = 0;
  c.voiceKind = null;
  c.voicePulses = 1;
  c.voiceNext = t + rn(6, 18);
}

function speak(c, kind = 'chirp', force = false) {
  if (!c) return;
  const pulses = kind === 'chirp' && rand() < 0.45 ? (rand() < 0.5 ? 2 : 3) : 1;
  const dur =
    kind === 'trill'
      ? rn(0.24, 0.34)
      : kind === 'chirp'
        ? pulses > 1
          ? pulses * 0.088 + 0.04
          : rn(0.16, 0.23)
        : rn(0.34, 0.52);
  c.voiceKind = kind;
  c.voiceSince = t;
  c.voiceDur = dur;
  c.voiceUntil = t + dur;
  c.voicePulses = pulses;
  if (force || t - lastVoiceAt > 0.42) {
    lastVoiceAt = t;
    synthVoice(c, kind, dur, pulses);
  }
}

const VOICE_IDLE_MODES = new Set(['wait', 'walk', 'sit', 'loaf', 'sideSit', 'perch', 'stare', 'greet']);

function voiceTick(c, dt) {
  if (c.id >= residents() || c === passenger || c.flight) return;
  if (c.voiceUntil > t || t < (c.voiceNext || 0)) return;
  if (!VOICE_IDLE_MODES.has(c.mode)) return;
  if (c.curl > 0.05 || c.stretch > 0.05 || c.wash > 0.02 || c.groom > 0.02) return;
  if (c.stance === 'cat' && c.mode !== 'stare') return;
  const rate = c.mode === 'stare' ? 0.16 : c.mode === 'greet' ? 0.22 : 0.045;
  if (rand() < dt * rate) {
    const r = rand();
    let kind;
    if (c.mode === 'stare') kind = r < 0.72 ? 'chirp' : 'trill';
    else if (c.mode === 'greet') kind = r < 0.58 ? 'meow' : 'trill';
    else if (c.mode === 'walk') kind = r < 0.58 ? 'trill' : 'chirp';
    else kind = r < 0.45 ? 'chirp' : r < 0.85 ? 'trill' : 'meow';
    speak(c, kind);
    c.voiceNext = t + rn(14, 34);
  }
}

function voiceFrame(c) {
  if (!c.voiceUntil || t >= c.voiceUntil) return null;
  const u = cl((t - (c.voiceSince || 0)) / max(0.05, c.voiceDur || 0.25));
  const env = sm(0, 0.15, u) * sm(1, 0.72, u);
  let mouth;
  if (c.voiceKind === 'trill') {
    mouth = env * (0.28 + 0.14 * sin(u * PI * 7));
  } else if (c.voiceKind === 'chirp' && (c.voicePulses || 1) > 1) {
    mouth = max(0, sin(u * PI * c.voicePulses)) * 0.46 * sm(0, 0.08, u) * sm(1, 0.9, u);
  } else if (c.voiceKind === 'meow') {
    mouth = env * (0.4 + 0.18 * sin(u * PI));
  } else {
    mouth = env * 0.42;
  }
  const lift = env * (c.voiceKind === 'meow' ? 1 : c.voiceKind === 'trill' ? 0.75 : 0.85);
  return { lift, mouth };
}

if (typeof window !== 'undefined') {
  const onGesture = () => unlockAudio(false);
  window.addEventListener('pointerdown', onGesture, { passive: true });
  window.addEventListener('keydown', onGesture, { passive: true });
}
