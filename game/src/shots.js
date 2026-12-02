import { ARENA, CHANNELS, COURIER_TUNING } from './config.js';
import {
  createCourier,
  resetEntityIds,
  spawnSentinel,
  updateSentinels,
} from './entities.js';
import {
  resetEffects,
  showAnnouncementBanner,
  spawnDashAfterimage,
  spawnDeathScatter,
  spawnDeliveryBurst,
  spawnFloatingLabel,
  spawnNearMissSparks,
  spawnWaveConfetti,
} from './particles.js';
import { createSeededRandom } from './random.js';
import { resetScoreForNewRun, startWaveScoring } from './scoring.js';
import { configureWaveWorld, createWorldState } from './world.js';

export function parseScreenshotQuery(search) {
  const params = new URLSearchParams(search || '');
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
  return { shot, seed };
}

function makeStagedParcel(id, x, y, channelIndex, timer, maxTimer, isDecoy = false) {
  return {
    id,
    x,
    y,
    channelIndex,
    isDecoy,
    timer,
    maxTimer,
    bobPhase: id * 1.1,
    spinAngle: id * 0.45,
    spawnScale: 1,
  };
}

export function stageScreenshotScene(state, shotName, seed = 1) {
  const rng = createSeededRandom(seed);
  resetEntityIds();
  state.rng = rng;
  state.world = createWorldState(rng);
  state.courier = createCourier();
  state.parcels = [];
  state.sentinels = [];
  resetScoreForNewRun(state.scoring);
  resetEffects(state.effects);

  if (shotName === 'start') {
    state.mode = 'start';
    configureWaveWorld(state.world, rng, 1);
    startWaveScoring(state.scoring, 1, 5);
    state.scoring.highScore = 18450;
    state.world.time = 1.6;

    state.courier.x = 395;
    state.courier.y = 485;
    state.courier.angle = -0.68;
    state.courier.vx = 140;
    state.courier.vy = -120;
    state.courier.stack = [makeStagedParcel(10, 0, 0, 0, 12.2, 15.5)];

    state.world.gates[0].glowBoost = 0.9;
    state.parcels.push(makeStagedParcel(11, 865, 515, 1, 11.4, 15.5));
    state.parcels.push(makeStagedParcel(12, 225, 365, 3, 13.8, 15.5));

    const sentinel = spawnSentinel(rng, state.world.waveConfig, 0, true);
    sentinel.x = 1020;
    sentinel.y = 395;
    state.sentinels.push(sentinel);
    updateSentinels(state.sentinels, state.courier, 0.016, null);
    return true;
  }

  if (shotName === 'play') {
    state.mode = 'playing';
    configureWaveWorld(state.world, rng, 4);
    startWaveScoring(state.scoring, 4, 10);
    state.scoring.score = 14850;
    state.scoring.highScore = 18450;
    state.scoring.combo = 6;
    state.scoring.bestCombo = 6;
    state.scoring.comboTimer = 3.85;
    state.scoring.waveDeliveries = 8;
    state.scoring.totalDeliveries = 29;
    state.world.time = 8.4;

    state.world.gates[0].x = 760;
    state.world.gates[1].glowBoost = 0.95;

    state.courier.lives = 2;
    state.courier.x = 745;
    state.courier.y = 458;
    state.courier.angle = -0.22;
    state.courier.dashDirX = Math.cos(-0.22);
    state.courier.dashDirY = Math.sin(-0.22);
    state.courier.dashTimer = 0.12;
    state.courier.dashCooldown = 0.72;
    state.courier.vx = state.courier.dashDirX * COURIER_TUNING.dashSpeed;
    state.courier.vy = state.courier.dashDirY * COURIER_TUNING.dashSpeed;
    state.courier.stack = [
      makeStagedParcel(21, 0, 0, 1, 8.8, 12.5),
      makeStagedParcel(22, 0, 0, 0, 9.6, 12.5),
      makeStagedParcel(23, 0, 0, 3, 10.9, 12.5),
    ];

    const stackColors = [CHANNELS[1].color, CHANNELS[0].color, CHANNELS[3].color];
    spawnDashAfterimage(state.effects, 630, 484, -0.22, stackColors);
    state.effects.afterimages[0].life = 0.1;
    spawnDashAfterimage(state.effects, 672, 474, -0.22, stackColors);
    state.effects.afterimages[1].life = 0.17;
    spawnDashAfterimage(state.effects, 710, 466, -0.22, stackColors);
    state.effects.afterimages[2].life = 0.23;

    state.parcels.push(makeStagedParcel(24, 325, 330, 0, 7.2, 12.5));
    state.parcels.push(makeStagedParcel(25, 455, 625, 2, 3.1, 12.5));
    state.parcels.push(makeStagedParcel(26, 985, 615, 3, 9.9, 12.5));

    const closeSentinel = spawnSentinel(rng, state.world.waveConfig, 0, true);
    closeSentinel.x = 645;
    closeSentinel.y = 376;
    closeSentinel.boostTimer = 0.6;
    const farSentinel = spawnSentinel(rng, state.world.waveConfig, 1, true);
    farSentinel.x = 340;
    farSentinel.y = 530;
    const thirdSentinel = spawnSentinel(rng, state.world.waveConfig, 2, true);
    thirdSentinel.x = 975;
    thirdSentinel.y = 285;
    state.sentinels.push(closeSentinel, farSentinel, thirdSentinel);
    updateSentinels(state.sentinels, state.courier, 0.016, null);

    spawnDeliveryBurst(
      state.effects,
      rng,
      ARENA.right - 34,
      455,
      CHANNELS[1].color,
      CHANNELS[1].glow,
      32,
    );
    for (let i = 0; i < 6; i += 1) {
      for (const p of state.effects.particles) {
        p.x += p.vx * 0.022;
        p.y += p.vy * 0.022;
      }
    }
    spawnFloatingLabel(state.effects, ARENA.right - 134, 398, '+1,350!', '#ffe14d', 38, '×3 STACK • COMBO ×6');
    spawnNearMissSparks(state.effects, rng, 678, 418);
    spawnFloatingLabel(state.effects, 610, 310, 'NEAR MISS +150', '#22d3ee', 20);
    return true;
  }

  if (shotName === 'clear') {
    state.mode = 'wave_clear';
    configureWaveWorld(state.world, rng, 6);
    startWaveScoring(state.scoring, 6, 12);
    state.scoring.score = 29400;
    state.scoring.highScore = 29400;
    state.scoring.isNewHigh = true;
    state.scoring.combo = 8;
    state.scoring.bestCombo = 8;
    state.scoring.comboTimer = 4.6;
    state.scoring.waveDeliveries = 12;
    state.scoring.totalDeliveries = 48;
    state.world.time = 14.2;

    state.courier.lives = 3;
    state.courier.x = 640;
    state.courier.y = 622;
    state.courier.angle = -Math.PI * 0.5;
    state.courier.stack = [];

    state.parcels.push(makeStagedParcel(31, 255, 275, 0, 6.4, 9.8));
    state.parcels.push(makeStagedParcel(32, 1020, 285, 1, 5.1, 9.8));
    state.parcels.push(makeStagedParcel(33, 275, 625, 2, 7.8, 9.8));
    state.parcels.push(makeStagedParcel(34, 1015, 625, 3, 4.4, 9.8));

    const s1 = spawnSentinel(rng, state.world.waveConfig, 0, true);
    s1.x = 188;
    s1.y = 458;
    const s2 = spawnSentinel(rng, state.world.waveConfig, 1, true);
    s2.x = 1092;
    s2.y = 465;
    state.sentinels.push(s1, s2);
    updateSentinels(state.sentinels, state.courier, 0.016, null);

    spawnWaveConfetti(state.effects, rng, 110);
    spawnDeliveryBurst(state.effects, rng, 640, ARENA.bottom - 30, CHANNELS[2].color, CHANNELS[2].glow, 26);
    for (let step = 0; step < 5; step += 1) {
      for (const p of state.effects.particles) {
        p.x += p.vx * 0.025;
        p.y += p.vy * 0.025;
      }
    }
    showAnnouncementBanner(
      state.effects,
      'WAVE 6 CLEAR!',
      'RUSH BONUS +1,500  •  PERFECT WAVE +1,000',
      '#ffe14d',
      2.4,
    );
    return true;
  }

  if (shotName === 'end') {
    state.mode = 'gameover';
    configureWaveWorld(state.world, rng, 7);
    startWaveScoring(state.scoring, 7, 12);
    state.scoring.score = 36850;
    state.scoring.highScore = 36850;
    state.scoring.isNewHigh = true;
    state.scoring.combo = 0;
    state.scoring.bestCombo = 9;
    state.scoring.waveDeliveries = 7;
    state.scoring.totalDeliveries = 55;
    state.world.time = 21.3;

    state.courier.lives = 0;
    state.courier.x = 265;
    state.courier.y = 355;
    state.courier.invulnTimer = 0;

    const killer = spawnSentinel(rng, state.world.waveConfig, 0, true);
    killer.x = 298;
    killer.y = 338;
    const other = spawnSentinel(rng, state.world.waveConfig, 1, true);
    other.x = 1015;
    other.y = 335;
    state.sentinels.push(killer, other);
    updateSentinels(state.sentinels, state.courier, 0.016, null);

    spawnDeathScatter(state.effects, rng, 282, 348);
    state.effects.hitFlashAlpha = 0.28;
    state.effects.shakeTime = 0;
    for (let step = 0; step < 6; step += 1) {
      for (const p of state.effects.particles) {
        p.x += p.vx * 0.025;
        p.y += p.vy * 0.025;
      }
    }
    return true;
  }

  return false;
}
