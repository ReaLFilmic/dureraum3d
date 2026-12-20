import { WORLD_CONFIG } from '../data/tourSpots.js';

/**
 * 절차적 Web Audio API 사운드스케이프
 * - 첫 사용자 클릭 시 오디오 컨텍스트 활성화 (M 키 음소거 토글)
 * - 위치 기반 믹싱: 수영강 강물/바람, 전면 도로 앰비언스, 야외극장 시네마틱 패드,
 *   실내 진입 시 로우패스 필터 감쇠, 재질별 발소리(석재/잔디/금속)
 */

export function createSoundscape() {
  let ctx = null;
  let master = null;
  let lowpass = null;
  let riverGain = null;
  let roadGain = null;
  let theaterGain = null;
  let muted = false;
  let ready = false;
  let stepAccum = 0;

  function makeNoiseBuffer(audioCtx) {
    const len = audioCtx.sampleRate * 2;
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  function unlock() {
    if (ready) {
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC();
      lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 18000;

      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.35;
      lowpass.connect(master);
      master.connect(ctx.destination);

      const noiseBuf = makeNoiseBuffer(ctx);

      // 1) 수영강 강물 / 바람
      const rSrc = ctx.createBufferSource();
      rSrc.buffer = noiseBuf; rSrc.loop = true;
      const rFilter = ctx.createBiquadFilter();
      rFilter.type = 'bandpass'; rFilter.frequency.value = 460; rFilter.Q.value = 0.7;
      riverGain = ctx.createGain(); riverGain.gain.value = 0.04;
      rSrc.connect(rFilter); rFilter.connect(riverGain); riverGain.connect(lowpass);
      rSrc.start();

      // 2) 전면 도로 원거리 도시 앰비언스
      const dSrc = ctx.createBufferSource();
      dSrc.buffer = noiseBuf; dSrc.loop = true;
      const dFilter = ctx.createBiquadFilter();
      dFilter.type = 'lowpass'; dFilter.frequency.value = 210;
      roadGain = ctx.createGain(); roadGain.gain.value = 0.05;
      dSrc.connect(dFilter); dFilter.connect(roadGain); roadGain.connect(lowpass);
      dSrc.start();

      // 3) 야외극장 잔잔한 시네마틱 패드 화음
      theaterGain = ctx.createGain(); theaterGain.gain.value = 0.0;
      theaterGain.connect(lowpass);
      for (const freq of [130.81, 196.0, 261.63, 329.63]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const og = ctx.createGain();
        og.gain.value = 0.018;
        osc.connect(og); og.connect(theaterGain);
        osc.start();
      }

      ready = true;
    } catch {
      // 일부 제한 환경에서는 무음으로 안전 폴백
    }
  }

  function playFootstep(surface = 'stone') {
    if (!ready || muted || !ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    if (surface === 'metal') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(195 + Math.random() * 45, t);
      osc.frequency.exponentialRampToValueAtTime(85, t + 0.07);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    } else if (surface === 'grass') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(90 + Math.random() * 25, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.06);
      g.gain.setValueAtTime(0.045, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    } else {
      osc.type = 'square';
      osc.frequency.setValueAtTime(135 + Math.random() * 35, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.045);
      g.gain.setValueAtTime(0.032, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    }
    osc.connect(g);
    g.connect(lowpass);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  function toggleMute() {
    muted = !muted;
    if (master && ctx) {
      master.gain.setTargetAtTime(muted ? 0 : 0.35, ctx.currentTime, 0.08);
    }
    return muted;
  }

  function update(dt, playerPos, indoorFactor, horizontalSpeed, surface, onGround) {
    if (!ready || !ctx) return;
    const t = ctx.currentTime;

    // 위치 기반 사운드 믹싱
    const distRiver = Math.max(0, Math.abs(playerPos.z + 180) - 62);
    const rv = Math.max(0.015, (1 - Math.min(1, distRiver / 160)) * 0.24);
    riverGain.gain.setTargetAtTime(rv, t, 0.2);

    const distRoad = Math.abs(playerPos.z - WORLD_CONFIG.roadZ);
    const rd = Math.max(0.01, (1 - Math.min(1, distRoad / 110)) * 0.16);
    roadGain.gain.setTargetAtTime(rd, t, 0.2);

    const distTheater = Math.hypot(playerPos.x - 28, playerPos.z + 10);
    const th = (1 - Math.min(1, distTheater / 52)) * 0.45;
    theaterGain.gain.setTargetAtTime(Math.max(0, th), t, 0.35);

    // 실내 진입 시 로우패스 필터 감쇠
    const cutoff = 18000 * (1 - indoorFactor * 0.86) + 950 * indoorFactor;
    lowpass.frequency.setTargetAtTime(cutoff, t, 0.15);

    // 발소리 트리거
    if (onGround && horizontalSpeed > 1.2) {
      stepAccum += horizontalSpeed * dt;
      if (stepAccum > 2.35) {
        stepAccum = 0;
        playFootstep(surface);
      }
    }
  }

  return {
    unlock,
    toggleMute,
    isMuted: () => muted,
    update,
  };
}
