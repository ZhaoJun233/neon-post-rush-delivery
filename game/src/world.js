import {
  ARENA,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CHANNELS,
  GATE_TUNING,
  HUD_HEIGHT,
  PARCEL_TUNING,
  TWIST_CATALOG,
} from './config.js';
import { randomInt, randomRange, shuffleWithRandom } from './random.js';

export function buildCityBackdrop(rng) {
  const buildings = [];
  const windows = [];

  for (let x = 0; x < CANVAS_WIDTH; x += randomInt(rng, 46, 78)) {
    const width = randomInt(rng, 40, 72);
    const height = randomInt(rng, 72, 134);
    buildings.push({ x, y: 0, width, height, layer: 'top' });
    const cols = Math.floor((width - 14) / 11);
    const rows = Math.floor((height - 22) / 13);
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (rng() > 0.3) continue;
        windows.push({
          x: x + 8 + c * 11,
          y: 12 + r * 13,
          color: rng() < 0.45 ? '#38bdf8' : rng() < 0.78 ? '#fbbf24' : '#c084fc',
          phase: randomRange(rng, 0, Math.PI * 2),
          speed: randomRange(rng, 0.7, 1.8),
        });
      }
    }
  }

  for (let side = 0; side < 2; side += 1) {
    const isLeft = side === 0;
    let y = HUD_HEIGHT + 10;
    while (y < CANVAS_HEIGHT - 30) {
      const h = randomInt(rng, 88, 148);
      const w = randomInt(rng, 44, 62);
      const bx = isLeft ? 6 : CANVAS_WIDTH - 6 - w;
      buildings.push({ x: bx, y, width: w, height: Math.min(h, CANVAS_HEIGHT - 16 - y), layer: 'side' });
      const cols = Math.max(2, Math.floor((w - 14) / 12));
      const rows = Math.max(2, Math.floor((h - 20) / 16));
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          if (rng() > 0.34) continue;
          const wy = y + 12 + r * 16;
          if (wy > CANVAS_HEIGHT - 26) continue;
          windows.push({
            x: bx + 8 + c * 12,
            y: wy,
            color: rng() < 0.5 ? '#22d3ee' : rng() < 0.8 ? '#ffbe0b' : '#c084fc',
            phase: randomRange(rng, 0, Math.PI * 2),
            speed: randomRange(rng, 0.6, 1.5),
          });
        }
      }
      y += h + randomInt(rng, 10, 22);
    }
  }

  return { buildings, windows };
}

export function createGates() {
  const cx = (ARENA.left + ARENA.right) * 0.5;
  const cy = (ARENA.top + ARENA.bottom) * 0.5;
  return [
    {
      edge: 'top',
      channelIndex: 0,
      x: cx,
      y: ARENA.top,
      span: GATE_TUNING.span,
      moving: false,
      direction: 1,
      speed: GATE_TUNING.slideSpeed,
      minPos: ARENA.left + GATE_TUNING.slidePadding,
      maxPos: ARENA.right - GATE_TUNING.slidePadding,
      pulse: 0,
      glowBoost: 0,
    },
    {
      edge: 'right',
      channelIndex: 1,
      x: ARENA.right,
      y: cy,
      span: GATE_TUNING.span,
      moving: false,
      direction: 1,
      speed: GATE_TUNING.slideSpeed * 0.85,
      minPos: ARENA.top + GATE_TUNING.slidePadding,
      maxPos: ARENA.bottom - GATE_TUNING.slidePadding,
      pulse: 0.7,
      glowBoost: 0,
    },
    {
      edge: 'bottom',
      channelIndex: 2,
      x: cx,
      y: ARENA.bottom,
      span: GATE_TUNING.span,
      moving: false,
      direction: -1,
      speed: GATE_TUNING.slideSpeed,
      minPos: ARENA.left + GATE_TUNING.slidePadding,
      maxPos: ARENA.right - GATE_TUNING.slidePadding,
      pulse: 1.4,
      glowBoost: 0,
    },
    {
      edge: 'left',
      channelIndex: 3,
      x: ARENA.left,
      y: cy,
      span: GATE_TUNING.span,
      moving: false,
      direction: -1,
      speed: GATE_TUNING.slideSpeed * 0.85,
      minPos: ARENA.top + GATE_TUNING.slidePadding,
      maxPos: ARENA.bottom - GATE_TUNING.slidePadding,
      pulse: 2.1,
      glowBoost: 0,
    },
  ];
}

export function createWorldState(rng) {
  return {
    city: buildCityBackdrop(rng),
    gates: createGates(),
    activeTwist: null,
    isRushWave: false,
    waveConfig: getWaveProfile(1),
    time: 0,
  };
}

export function getWaveProfile(waveNumber) {
  const isRushWave = waveNumber >= 6 && waveNumber % 3 === 0;
  let twist = null;
  if (waveNumber >= 4 && !isRushWave) {
    const twistIndex = (waveNumber - 4) % TWIST_CATALOG.length;
    twist = TWIST_CATALOG[twistIndex];
  }

  let maxParcels = 1;
  if (waveNumber === 1) maxParcels = 1;
  else if (waveNumber === 2) maxParcels = 2;
  else if (waveNumber === 3) maxParcels = 3;
  else if (isRushWave) maxParcels = Math.min(5, 4 + Math.floor(waveNumber / 6));
  else maxParcels = Math.min(4, 3 + Math.floor((waveNumber - 3) / 3));

  let sentinelCount = 1;
  if (waveNumber === 1) sentinelCount = 1;
  else if (waveNumber === 2 || waveNumber === 3) sentinelCount = 2;
  else if (isRushWave) sentinelCount = Math.min(4, 2 + Math.floor((waveNumber - 2) / 3));
  else sentinelCount = Math.min(5, 2 + Math.floor((waveNumber - 1) / 2));

  const deliveryTarget = isRushWave
    ? 10 + Math.floor(waveNumber / 3) * 2
    : Math.min(14, 4 + waveNumber * 2 - (waveNumber === 1 ? 1 : 0));

  let parcelDuration = Math.max(
    PARCEL_TUNING.minDuration,
    PARCEL_TUNING.baseDuration - (waveNumber - 1) * 0.85,
  );
  if (isRushWave) parcelDuration = PARCEL_TUNING.rushDuration;
  if (twist && twist.id === 'short_timers') parcelDuration = Math.max(7.6, parcelDuration * 0.78);

  const movingGateCount = waveNumber < 3 ? 0 : waveNumber < 5 ? 1 : 2;
  const centerCrossing = waveNumber >= 3;

  return {
    waveNumber,
    isRushWave,
    twist,
    maxParcels,
    sentinelCount,
    deliveryTarget,
    parcelDuration,
    movingGateCount,
    centerCrossing,
    turboSentinels: Boolean(twist && twist.id === 'turbo_sentinels'),
    dashReactiveSentinels: Boolean(twist && twist.id === 'dash_hunters'),
    spawnDecoys: Boolean(twist && twist.id === 'decoy_parcels'),
    swapGates: Boolean(twist && twist.id === 'gate_swap'),
  };
}

export function configureWaveWorld(world, rng, waveNumber) {
  const profile = getWaveProfile(waveNumber);
  world.waveConfig = profile;
  world.activeTwist = profile.twist;
  world.isRushWave = profile.isRushWave;

  const cx = (ARENA.left + ARENA.right) * 0.5;
  const cy = (ARENA.top + ARENA.bottom) * 0.5;

  if (profile.swapGates) {
    const shuffled = shuffleWithRandom(rng, [0, 1, 2, 3]);
    if (shuffled.every((val, idx) => val === world.gates[idx].channelIndex)) {
      const first = shuffled[0];
      shuffled[0] = shuffled[1];
      shuffled[1] = first;
    }
    world.gates.forEach((gate, idx) => {
      gate.channelIndex = shuffled[idx];
    });
  } else if (waveNumber === 1) {
    world.gates.forEach((gate, idx) => {
      gate.channelIndex = idx;
    });
  }

  world.gates.forEach((gate, idx) => {
    gate.moving = false;
    gate.glowBoost = 0;
    if (gate.edge === 'top' || gate.edge === 'bottom') {
      gate.x = cx;
    } else {
      gate.y = cy;
    }
    if (profile.movingGateCount >= 1 && idx === 0) {
      gate.moving = true;
      gate.speed = GATE_TUNING.slideSpeed + Math.min(60, (waveNumber - 3) * 12);
    }
    if (profile.movingGateCount >= 2 && idx === 2) {
      gate.moving = true;
      gate.speed = GATE_TUNING.slideSpeed + Math.min(55, (waveNumber - 5) * 10);
    }
  });

  return profile;
}

export function updateGates(world, dt) {
  world.time += dt;
  for (const gate of world.gates) {
    gate.pulse += dt * 2.8;
    if (gate.glowBoost > 0) {
      gate.glowBoost = Math.max(0, gate.glowBoost - dt * 2.2);
    }
    if (!gate.moving) continue;
    if (gate.edge === 'top' || gate.edge === 'bottom') {
      gate.x += gate.direction * gate.speed * dt;
      if (gate.x <= gate.minPos) {
        gate.x = gate.minPos;
        gate.direction = 1;
      } else if (gate.x >= gate.maxPos) {
        gate.x = gate.maxPos;
        gate.direction = -1;
      }
    } else {
      gate.y += gate.direction * gate.speed * dt;
      if (gate.y <= gate.minPos) {
        gate.y = gate.minPos;
        gate.direction = 1;
      } else if (gate.y >= gate.maxPos) {
        gate.y = gate.maxPos;
        gate.direction = -1;
      }
    }
  }
}

export function findSafeSpawnPoint(rng, courier, parcels) {
  const margin = PARCEL_TUNING.edgeMargin;
  let fallback = {
    x: (ARENA.left + ARENA.right) * 0.5,
    y: (ARENA.top + ARENA.bottom) * 0.5,
  };

  for (let attempt = 0; attempt < 40; attempt += 1) {
    const x = randomRange(rng, ARENA.left + margin, ARENA.right - margin);
    const y = randomRange(rng, ARENA.top + margin, ARENA.bottom - margin);
    fallback = { x, y };

    const courierDist = Math.hypot(x - courier.x, y - courier.y);
    if (courierDist < PARCEL_TUNING.safeCourierMargin) continue;

    let tooClose = false;
    for (const p of parcels) {
      if (Math.hypot(x - p.x, y - p.y) < PARCEL_TUNING.minParcelSpacing) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) return { x, y };
  }
  return fallback;
}

export function checkGateIntersection(gates, x, y, radius) {
  const depth = GATE_TUNING.deliveryDepth + radius * 0.45;
  for (const gate of gates) {
    const halfSpan = gate.span * 0.5 + radius * 0.35;
    if (gate.edge === 'top') {
      if (y <= ARENA.top + depth && Math.abs(x - gate.x) <= halfSpan) return gate;
    } else if (gate.edge === 'bottom') {
      if (y >= ARENA.bottom - depth && Math.abs(x - gate.x) <= halfSpan) return gate;
    } else if (gate.edge === 'left') {
      if (x <= ARENA.left + depth && Math.abs(y - gate.y) <= halfSpan) return gate;
    } else if (gate.edge === 'right') {
      if (x >= ARENA.right - depth && Math.abs(y - gate.y) <= halfSpan) return gate;
    }
  }
  return null;
}

export function getGateChannel(gate) {
  return CHANNELS[gate.channelIndex];
}
