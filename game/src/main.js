import {
  ARENA,
  CHANNELS,
  COURIER_TUNING,
  WAVE_TIMING,
} from './config.js';
import {
  createSoundEngine,
  playCourierHit,
  playDashWhoosh,
  playDeliveryChime,
  playGameOverChord,
  playNearMissSpark,
  playParcelExpire,
  playPickupPop,
  playTwistAlert,
  playWaveClearFanfare,
  toggleMute,
  unlockAudio,
} from './audio.js';
import {
  checkCourierParcelPickups,
  checkCourierSentinelCollision,
  createCourier,
  deliverMatchingParcels,
  dropDecoysOnDash,
  notifySentinelsOfDash,
  resetEntityIds,
  spawnParcel,
  spawnSentinel,
  triggerCourierDash,
  updateCourier,
  updateParcels,
  updateSentinels,
} from './entities.js';
import {
  bindInputListeners,
  clearFrameActions,
  consumeDashTrigger,
  createInputState,
  getMoveVector,
} from './input.js';
import {
  createEffectsState,
  resetEffects,
  showAnnouncementBanner,
  spawnDashAfterimage,
  spawnDeathScatter,
  spawnDeliveryBurst,
  spawnFloatingLabel,
  spawnNearMissSparks,
  spawnPickupPop,
  spawnWaveConfetti,
  triggerScreenShake,
  triggerSlowMotion,
  updateEffects,
} from './particles.js';
import { createSeededRandom } from './random.js';
import { renderGameFrame } from './render.js';
import {
  applyDecoyBreakPenalty,
  applyParcelExpiryPenalty,
  awardNearMissBonus,
  awardWaveClearBonuses,
  createScoreState,
  recordLifeLost,
  resetScoreForNewRun,
  scoreDeliveryBatch,
  startWaveScoring,
  updateComboTimer,
} from './scoring.js';
import { parseScreenshotQuery, stageScreenshotScene } from './shots.js';
import {
  checkGateIntersection,
  configureWaveWorld,
  createWorldState,
  getGateChannel,
  updateGates,
} from './world.js';

function createGameState() {
  const rng = createSeededRandom(20261201);
  return {
    mode: 'start',
    rng,
    world: createWorldState(rng),
    courier: createCourier(),
    parcels: [],
    sentinels: [],
    scoring: createScoreState(),
    effects: createEffectsState(),
    input: createInputState(),
    sound: createSoundEngine(),
    waveClearTimer: 0,
    parcelSpawnCooldown: 0,
    attractAngle: 0,
    frozenShot: false,
  };
}

function setupAttractScene(state) {
  state.mode = 'start';
  resetEntityIds();
  state.rng = createSeededRandom(20261201);
  state.world = createWorldState(state.rng);
  configureWaveWorld(state.world, state.rng, 1);
  state.courier = createCourier();
  state.parcels = [];
  state.sentinels = [];
  resetEffects(state.effects);
  startWaveScoring(state.scoring, 1, 5);
  state.scoring.score = 0;

  spawnParcel(state.rng, state.courier, state.parcels, 15.5, false);
  const carried = spawnParcel(state.rng, state.courier, [], 15.5, false);
  carried.channelIndex = 0;
  state.courier.stack.push(carried);
  state.sentinels.push(spawnSentinel(state.rng, state.world.waveConfig, 0, true));
}

function setupWaveEntities(state, waveNumber) {
  const profile = configureWaveWorld(state.world, state.rng, waveNumber);
  startWaveScoring(state.scoring, waveNumber, profile.deliveryTarget);
  state.parcels = [];
  state.parcelSpawnCooldown = 0.2;

  for (let i = 0; i < Math.min(2, profile.maxParcels); i += 1) {
    spawnParcel(state.rng, state.courier, state.parcels, profile.parcelDuration, false);
  }

  for (const s of state.sentinels) {
    s.nearMissAwarded = false;
    s.dashReactive = profile.dashReactiveSentinels;
    s.speed = Math.min(285, 138 + (waveNumber - 1) * 14) * (profile.turboSentinels ? 1.24 : 1);
  }

  while (state.sentinels.length < profile.sentinelCount) {
    const idx = state.sentinels.length;
    const immediate = waveNumber === 1 && idx === 0;
    state.sentinels.push(spawnSentinel(state.rng, profile, idx, immediate));
  }

  if (profile.isRushWave) {
    showAnnouncementBanner(
      state.effects,
      `WAVE ${waveNumber} — RUSH!`,
      'PARCEL STORM • SHORT TIMERS • BONUS PAYOUT',
      '#ffbe0b',
      WAVE_TIMING.bannerDuration,
    );
    playTwistAlert(state.sound);
  } else if (profile.twist) {
    showAnnouncementBanner(
      state.effects,
      `WAVE ${waveNumber} — ${profile.twist.title}`,
      profile.twist.subtitle,
      '#22d3ee',
      WAVE_TIMING.bannerDuration,
    );
    playTwistAlert(state.sound);
  } else if (waveNumber === 3) {
    showAnnouncementBanner(
      state.effects,
      'WAVE 3 — MOVING GATE!',
      'TOP GATE SLIDES • SENTINELS CROSS CENTER',
      '#22d3ee',
      WAVE_TIMING.bannerDuration,
    );
    playTwistAlert(state.sound);
  } else if (waveNumber === 2) {
    showAnnouncementBanner(
      state.effects,
      'WAVE 2',
      'DOUBLE PARCELS • STACK FOR ×2 BONUS',
      '#2ee87c',
      1.8,
    );
  }
}

export function startNewRun(state) {
  resetEntityIds();
  state.rng = createSeededRandom(Date.now() & 0xfffffff);
  state.world = createWorldState(state.rng);
  state.courier = createCourier();
  state.parcels = [];
  state.sentinels = [];
  resetScoreForNewRun(state.scoring);
  resetEffects(state.effects);
  state.waveClearTimer = 0;
  state.mode = 'playing';
  setupWaveEntities(state, 1);
}

function handleCourierDelivery(state, gate) {
  const { delivered, hadDecoy, stackBefore } = deliverMatchingParcels(
    state.courier,
    gate.channelIndex,
  );
  if (delivered.length === 0) return;

  const channel = getGateChannel(gate);
  gate.glowBoost = 1;

  if (hadDecoy) {
    const penalty = applyDecoyBreakPenalty(state.scoring);
    spawnFloatingLabel(state.effects, state.courier.x, state.courier.y - 44, `DECOY -${penalty}`, '#cbd5e1', 22);
  }

  const result = scoreDeliveryBatch(
    state.scoring,
    delivered.length,
    stackBefore,
    hadDecoy,
  );

  spawnDeliveryBurst(
    state.effects,
    state.rng,
    gate.x,
    gate.y,
    channel.color,
    channel.glow,
    24 + delivered.length * 10,
  );
  triggerScreenShake(state.effects, 4.5 + delivered.length * 2, 0.14);
  playDeliveryChime(state.sound, result.combo, delivered.length);

  const sub =
    result.stackBonus >= 2
      ? `×${result.stackBonus} STACK${result.combo >= 2 ? ` • COMBO ×${result.combo}` : ''}`
      : result.combo >= 2
        ? `COMBO ×${result.combo}`
        : '';
  spawnFloatingLabel(
    state.effects,
    gate.x + (gate.edge === 'left' ? 76 : gate.edge === 'right' ? -76 : 0),
    gate.y + (gate.edge === 'top' ? 56 : gate.edge === 'bottom' ? -56 : 0),
    `+${result.points.toLocaleString('en-US')}`,
    result.stackBonus >= 3 ? '#ffe14d' : channel.glow,
    result.stackBonus >= 3 ? 36 : 29,
    sub,
  );

  if (state.scoring.waveDeliveries >= state.scoring.waveTarget) {
    triggerWaveClear(state);
  }
}

function triggerWaveClear(state) {
  state.mode = 'wave_clear';
  state.waveClearTimer = WAVE_TIMING.clearDuration;
  const bonuses = awardWaveClearBonuses(state.scoring, state.world.isRushWave);
  spawnWaveConfetti(state.effects, state.rng, 96);
  triggerSlowMotion(state.effects, WAVE_TIMING.slowMoDuration);
  playWaveClearFanfare(state.sound);

  const parts = [];
  if (bonuses.rushBonus > 0) parts.push(`RUSH BONUS +${bonuses.rushBonus.toLocaleString('en-US')}`);
  if (bonuses.isPerfect) parts.push(`PERFECT WAVE +${bonuses.perfectBonus.toLocaleString('en-US')}`);
  const subtitle = parts.length > 0 ? parts.join('  •  ') : `GET READY FOR WAVE ${state.scoring.wave + 1}`;
  showAnnouncementBanner(
    state.effects,
    `WAVE ${state.scoring.wave} CLEAR!`,
    subtitle,
    bonuses.isPerfect ? '#ffe14d' : '#2ee87c',
    WAVE_TIMING.clearDuration,
  );
}

function handleCourierHit(state) {
  state.courier.lives -= 1;
  state.courier.invulnTimer = COURIER_TUNING.invulnerableDuration;
  state.courier.stack = [];
  recordLifeLost(state.scoring);
  spawnDeathScatter(state.effects, state.rng, state.courier.x, state.courier.y);
  playCourierHit(state.sound);

  if (state.courier.lives <= 0) {
    state.mode = 'gameover';
    playGameOverChord(state.sound);
  } else {
    spawnFloatingLabel(
      state.effects,
      state.courier.x,
      state.courier.y - 36,
      'SENTINEL HIT!',
      '#ff4d6d',
      28,
      `${state.courier.lives} ${state.courier.lives === 1 ? 'LIFE' : 'LIVES'} LEFT`,
    );
  }
}

function updateAttractMode(state, dt) {
  state.attractAngle += dt * 0.72;
  const cx = (ARENA.left + ARENA.right) * 0.5;
  const cy = (ARENA.top + ARENA.bottom) * 0.5 + 24;
  const targetX = cx + Math.cos(state.attractAngle) * 290;
  const targetY = cy + Math.sin(state.attractAngle * 1.35) * 145;
  const dx = targetX - state.courier.x;
  const dy = targetY - state.courier.y;
  const len = Math.hypot(dx, dy) || 1;
  const move = { x: dx / len, y: dy / len, active: true };

  updateGates(state.world, dt);
  updateCourier(state.courier, move, dt * 0.62, null);
  for (const item of state.courier.stack) {
    item.timer = Math.max(8, item.timer);
  }
  for (const parcel of state.parcels) {
    parcel.bobPhase += dt * 3;
    parcel.spinAngle += dt;
    parcel.timer = parcel.maxTimer * 0.72;
  }
  updateSentinels(state.sentinels, state.courier, dt * 0.65, null);
  updateEffects(state.effects, dt, dt);
}

function updatePlayingMode(state, dt, rawDt) {
  const moveVec = getMoveVector(state.input);
  const dashTrigger = consumeDashTrigger(state.input);

  if (dashTrigger.triggered) {
    const dashed = triggerCourierDash(state.courier, moveVec, {
      towardPointer: dashTrigger.towardPointer,
      pointerX: state.input.pointerX,
      pointerY: state.input.pointerY,
    });
    if (dashed) {
      playDashWhoosh(state.sound);
      notifySentinelsOfDash(state.sentinels, state.courier);
      const droppedDecoys = dropDecoysOnDash(state.courier);
      if (droppedDecoys > 0) {
        spawnFloatingLabel(state.effects, state.courier.x, state.courier.y - 30, 'DECOY DROPPED!', '#cbd5e1', 20);
      }
    }
  }

  updateGates(state.world, dt);
  updateCourier(state.courier, moveVec, dt, (courier) => {
    const colors = courier.stack.map((item) =>
      item.isDecoy ? '#8b95a8' : CHANNELS[item.channelIndex].color,
    );
    spawnDashAfterimage(state.effects, courier.x, courier.y, courier.angle, colors);
  });

  const picked = checkCourierParcelPickups(state.courier, state.parcels);
  for (const parcel of picked) {
    const color = parcel.isDecoy ? '#cbd5e1' : CHANNELS[parcel.channelIndex].color;
    spawnPickupPop(state.effects, state.rng, parcel.x, parcel.y, color);
    playPickupPop(state.sound, state.courier.stack.length);
  }

  updateParcels(state.parcels, state.courier, dt, (x, y) => {
    const penalty = applyParcelExpiryPenalty(state.scoring);
    playParcelExpire(state.sound);
    spawnFloatingLabel(state.effects, x, y, `EXPIRED -${penalty}`, '#ff6b8a', 20);
  });

  const targetParcels = state.world.waveConfig.maxParcels;
  const activeRealCount = state.parcels.length;
  state.parcelSpawnCooldown -= dt;
  if (activeRealCount < targetParcels && state.parcelSpawnCooldown <= 0) {
    spawnParcel(
      state.rng,
      state.courier,
      state.parcels,
      state.world.waveConfig.parcelDuration,
      state.world.waveConfig.spawnDecoys,
    );
    state.parcelSpawnCooldown = state.world.isRushWave ? 0.38 : 0.72;
  }

  const touchedGate = checkGateIntersection(
    state.world.gates,
    state.courier.x,
    state.courier.y,
    state.courier.radius,
  );
  if (touchedGate) {
    handleCourierDelivery(state, touchedGate);
  }

  updateSentinels(state.sentinels, state.courier, dt, (mx, my) => {
    const bonus = awardNearMissBonus(state.scoring);
    spawnNearMissSparks(state.effects, state.rng, mx, my);
    spawnFloatingLabel(state.effects, mx, my - 18, `NEAR MISS +${bonus}`, '#22d3ee', 19);
    playNearMissSpark(state.sound);
  });

  if (state.mode === 'playing') {
    const hitSentinel = checkCourierSentinelCollision(state.courier, state.sentinels);
    if (hitSentinel) {
      handleCourierHit(state);
    }
  }

  updateComboTimer(state.scoring, dt);
  updateEffects(state.effects, dt, rawDt);
}

function stepGame(state, rawDt) {
  if (state.input.mutePressed) {
    toggleMute(state.sound);
  }

  if (state.mode === 'start') {
    if (state.input.startPressed) {
      startNewRun(state);
    } else {
      updateAttractMode(state, rawDt);
    }
    clearFrameActions(state.input);
    return;
  }

  if (state.mode === 'paused') {
    if (state.input.pausePressed) {
      state.mode = 'playing';
    } else if (state.input.restartPressed) {
      startNewRun(state);
    }
    clearFrameActions(state.input);
    return;
  }

  if (state.mode === 'gameover') {
    if (state.input.restartPressed) {
      startNewRun(state);
    } else {
      updateEffects(state.effects, rawDt * 0.5, rawDt);
      state.world.time += rawDt;
    }
    clearFrameActions(state.input);
    return;
  }

  if (state.input.pausePressed && state.mode === 'playing') {
    state.mode = 'paused';
    clearFrameActions(state.input);
    return;
  }

  const timeScale = state.effects.slowMoTimer > 0 ? WAVE_TIMING.slowMoScale : 1;
  const simDt = rawDt * timeScale;

  if (state.mode === 'wave_clear') {
    updateGates(state.world, simDt);
    updateSentinels(state.sentinels, state.courier, simDt, null);
    updateEffects(state.effects, rawDt, rawDt);
    state.waveClearTimer -= rawDt;
    if (state.waveClearTimer <= 0) {
      state.mode = 'playing';
      setupWaveEntities(state, state.scoring.wave + 1);
    }
    clearFrameActions(state.input);
    return;
  }

  updatePlayingMode(state, simDt, rawDt);
  clearFrameActions(state.input);
}

function bootNeonPost() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const state = createGameState();
  bindInputListeners(canvas, state.input, () => unlockAudio(state.sound));

  const shotRequest = parseScreenshotQuery(window.location.search);
  if (shotRequest && stageScreenshotScene(state, shotRequest.shot, shotRequest.seed)) {
    state.frozenShot = true;
    renderGameFrame(ctx, state);
    window.__NEON_POST_READY__ = true;
    return;
  }

  setupAttractScene(state);
  let lastTimestamp = performance.now();

  function frame(now) {
    const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
    lastTimestamp = now;
    stepGame(state, rawDt);
    renderGameFrame(ctx, state);
    window.requestAnimationFrame(frame);
  }

  window.__NEON_POST_READY__ = true;
  window.requestAnimationFrame(frame);
}

bootNeonPost();
