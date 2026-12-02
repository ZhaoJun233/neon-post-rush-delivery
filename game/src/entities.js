import {
  ARENA,
  CHANNELS,
  COURIER_TUNING,
  PARCEL_TUNING,
  SENTINEL_TUNING,
} from './config.js';
import { randomInt, randomRange } from './random.js';
import { findSafeSpawnPoint } from './world.js';

let nextEntityId = 1;

export function resetEntityIds() {
  nextEntityId = 1;
}

export function createCourier() {
  return {
    x: (ARENA.left + ARENA.right) * 0.5,
    y: (ARENA.top + ARENA.bottom) * 0.5 + 32,
    vx: 0,
    vy: 0,
    angle: -Math.PI * 0.5,
    radius: COURIER_TUNING.radius,
    lives: COURIER_TUNING.startingLives,
    stack: [],
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 0,
    dashDirY: -1,
    afterimageTick: 0,
    invulnTimer: 0,
    pickupBounce: 0,
    nearestSentinelDist: 999,
    nearestSentinelAngle: 0,
    warningLevel: 0,
  };
}

export function triggerCourierDash(courier, moveVec, input) {
  if (courier.dashCooldown > 0 || courier.dashTimer > 0) return false;

  let dirX = moveVec.x;
  let dirY = moveVec.y;
  if (input && input.towardPointer) {
    const dx = input.pointerX - courier.x;
    const dy = input.pointerY - courier.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
      dirX = dx / dist;
      dirY = dy / dist;
    }
  } else if (dirX === 0 && dirY === 0) {
    dirX = Math.cos(courier.angle);
    dirY = Math.sin(courier.angle);
  }

  const len = Math.hypot(dirX, dirY) || 1;
  courier.dashDirX = dirX / len;
  courier.dashDirY = dirY / len;
  courier.angle = Math.atan2(courier.dashDirY, courier.dashDirX);
  courier.dashTimer = COURIER_TUNING.dashDuration;
  courier.dashCooldown = COURIER_TUNING.dashCooldown;
  courier.vx = courier.dashDirX * COURIER_TUNING.dashSpeed;
  courier.vy = courier.dashDirY * COURIER_TUNING.dashSpeed;
  courier.afterimageTick = 0;
  return true;
}

export function dropDecoysOnDash(courier) {
  let dropped = 0;
  const kept = [];
  for (const item of courier.stack) {
    if (item.isDecoy) {
      dropped += 1;
    } else {
      kept.push(item);
    }
  }
  courier.stack = kept;
  return dropped;
}

export function updateCourier(courier, moveVec, dt, onDashAfterimage) {
  if (courier.dashCooldown > 0) {
    courier.dashCooldown = Math.max(0, courier.dashCooldown - dt);
  }
  if (courier.invulnTimer > 0) {
    courier.invulnTimer = Math.max(0, courier.invulnTimer - dt);
  }
  if (courier.pickupBounce > 0) {
    courier.pickupBounce = Math.max(0, courier.pickupBounce - dt * 5.2);
  }

  const stackPenalty = COURIER_TUNING.stackSpeedPenalty[Math.min(3, courier.stack.length)];
  const maxSpeed = COURIER_TUNING.baseSpeed * stackPenalty;

  if (courier.dashTimer > 0) {
    courier.dashTimer = Math.max(0, courier.dashTimer - dt);
    courier.vx = courier.dashDirX * COURIER_TUNING.dashSpeed;
    courier.vy = courier.dashDirY * COURIER_TUNING.dashSpeed;
    courier.afterimageTick -= dt;
    if (courier.afterimageTick <= 0 && onDashAfterimage) {
      courier.afterimageTick = 0.032;
      onDashAfterimage(courier);
    }
  } else {
    if (moveVec.active) {
      courier.vx += moveVec.x * COURIER_TUNING.acceleration * dt;
      courier.vy += moveVec.y * COURIER_TUNING.acceleration * dt;
      const speed = Math.hypot(courier.vx, courier.vy);
      if (speed > maxSpeed) {
        courier.vx = (courier.vx / speed) * maxSpeed;
        courier.vy = (courier.vy / speed) * maxSpeed;
      }
      const targetAngle = Math.atan2(moveVec.y, moveVec.x);
      let diff = targetAngle - courier.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      courier.angle += diff * Math.min(1, dt * 18);
    } else {
      const decay = Math.exp(-COURIER_TUNING.friction * dt);
      courier.vx *= decay;
      courier.vy *= decay;
      if (Math.hypot(courier.vx, courier.vy) < 8) {
        courier.vx = 0;
        courier.vy = 0;
      }
    }
  }

  courier.x += courier.vx * dt;
  courier.y += courier.vy * dt;

  const pad = courier.radius + 8;
  if (courier.x < ARENA.left + pad) {
    courier.x = ARENA.left + pad;
    if (courier.vx < 0) courier.vx = 0;
  } else if (courier.x > ARENA.right - pad) {
    courier.x = ARENA.right - pad;
    if (courier.vx > 0) courier.vx = 0;
  }
  if (courier.y < ARENA.top + pad) {
    courier.y = ARENA.top + pad;
    if (courier.vy < 0) courier.vy = 0;
  } else if (courier.y > ARENA.bottom - pad) {
    courier.y = ARENA.bottom - pad;
    if (courier.vy > 0) courier.vy = 0;
  }

  for (const item of courier.stack) {
    item.timer -= dt;
  }
}

export function spawnParcel(rng, courier, parcels, duration, allowDecoy) {
  const pos = findSafeSpawnPoint(rng, courier, parcels);
  const isDecoy = allowDecoy && rng() < 0.2;
  const channelIndex = isDecoy ? -1 : randomInt(rng, 0, CHANNELS.length - 1);
  const totalTime = isDecoy ? PARCEL_TUNING.decoyDuration : duration;
  const parcel = {
    id: nextEntityId++,
    x: pos.x,
    y: pos.y,
    channelIndex,
    isDecoy,
    timer: totalTime,
    maxTimer: totalTime,
    bobPhase: randomRange(rng, 0, Math.PI * 2),
    spinAngle: randomRange(rng, 0, Math.PI * 2),
    spawnScale: 0.15,
  };
  parcels.push(parcel);
  return parcel;
}

export function updateParcels(parcels, courier, dt, onParcelExpired) {
  for (let i = parcels.length - 1; i >= 0; i -= 1) {
    const parcel = parcels[i];
    parcel.timer -= dt;
    parcel.bobPhase += dt * 3.4;
    parcel.spinAngle += dt * 1.15;
    parcel.spawnScale = Math.min(1, parcel.spawnScale + dt * 5.2);
    if (parcel.timer <= 0) {
      parcels.splice(i, 1);
      if (!parcel.isDecoy && onParcelExpired) {
        onParcelExpired(parcel.x, parcel.y, parcel.channelIndex, false);
      }
    }
  }

  for (let i = courier.stack.length - 1; i >= 0; i -= 1) {
    const carried = courier.stack[i];
    if (carried.timer <= 0) {
      courier.stack.splice(i, 1);
      if (!carried.isDecoy && onParcelExpired) {
        onParcelExpired(courier.x, courier.y, carried.channelIndex, true);
      }
    }
  }
}

export function checkCourierParcelPickups(courier, parcels) {
  const picked = [];
  if (courier.stack.length >= COURIER_TUNING.maxStack) return picked;

  for (let i = parcels.length - 1; i >= 0; i -= 1) {
    if (courier.stack.length >= COURIER_TUNING.maxStack) break;
    const parcel = parcels[i];
    const dist = Math.hypot(courier.x - parcel.x, courier.y - parcel.y);
    if (dist <= PARCEL_TUNING.pickupRadius) {
      parcels.splice(i, 1);
      courier.stack.push(parcel);
      courier.pickupBounce = 1;
      picked.push(parcel);
    }
  }
  return picked;
}

export function deliverMatchingParcels(courier, channelIndex) {
  const delivered = [];
  const remaining = [];
  let hadDecoy = false;

  for (const item of courier.stack) {
    if (item.isDecoy) {
      hadDecoy = true;
    } else if (item.channelIndex === channelIndex) {
      delivered.push(item);
    } else {
      remaining.push(item);
    }
  }

  if (delivered.length === 0) {
    return { delivered: [], hadDecoy: false, stackBefore: courier.stack.length };
  }

  const stackBefore = courier.stack.length;
  courier.stack = hadDecoy ? remaining : remaining;
  return { delivered, hadDecoy, stackBefore };
}

function buildSentinelWaypoints(mode, index) {
  const l = ARENA.left + 128;
  const r = ARENA.right - 128;
  const t = ARENA.top + 112;
  const b = ARENA.bottom - 112;
  const cx = (ARENA.left + ARENA.right) * 0.5;
  const cy = (ARENA.top + ARENA.bottom) * 0.5;

  if (mode === 'loop') {
    const pts = [
      { x: l + 60, y: t + 20 },
      { x: r - 60, y: t + 20 },
      { x: r - 60, y: b - 20 },
      { x: l + 60, y: b - 20 },
    ];
    return index % 2 === 0 ? pts : pts.slice().reverse();
  }

  if (mode === 'cross') {
    if (index % 2 === 0) {
      return [
        { x: l + 40, y: t + 30 },
        { x: cx, y: cy },
        { x: r - 40, y: b - 30 },
        { x: r - 40, y: t + 30 },
        { x: cx, y: cy },
        { x: l + 40, y: b - 30 },
      ];
    }
    return [
      { x: cx, y: t + 25 },
      { x: r - 75, y: cy },
      { x: cx, y: b - 25 },
      { x: l + 75, y: cy },
    ];
  }

  return [
    { x: l + 90, y: cy - 115 },
    { x: r - 90, y: cy + 115 },
    { x: r - 90, y: cy - 115 },
    { x: l + 90, y: cy + 115 },
  ];
}

export function spawnSentinel(rng, waveConfig, index, immediate = false) {
  const mode = waveConfig.centerCrossing
    ? index === 0
      ? 'cross'
      : index % 2 === 1
        ? 'loop'
        : 'figure'
    : 'loop';
  const waypoints = buildSentinelWaypoints(mode, index);
  const entryEdge = index % 4;
  const entryX =
    entryEdge === 0
      ? ARENA.left + 26
      : entryEdge === 1
        ? ARENA.right - 26
        : randomRange(rng, ARENA.left + 180, ARENA.right - 180);
  const entryY =
    entryEdge === 2
      ? ARENA.top + 26
      : entryEdge === 3
        ? ARENA.bottom - 26
        : randomRange(rng, ARENA.top + 140, ARENA.bottom - 140);

  let speed = Math.min(
    SENTINEL_TUNING.maxSpeed,
    SENTINEL_TUNING.baseSpeed + (waveConfig.waveNumber - 1) * SENTINEL_TUNING.speedPerWave,
  );
  if (waveConfig.turboSentinels) speed = Math.min(SENTINEL_TUNING.maxSpeed + 35, speed * 1.24);

  const startWp = waypoints[index % waypoints.length];
  return {
    id: nextEntityId++,
    x: immediate ? startWp.x : entryX,
    y: immediate ? startWp.y : entryY,
    vx: 0,
    vy: 0,
    radius: SENTINEL_TUNING.radius,
    speed,
    waypoints,
    waypointIndex: (index + 1) % waypoints.length,
    entryTimer: immediate ? 0 : SENTINEL_TUNING.entryWarningSeconds,
    active: immediate,
    eyeAngle: 0,
    spinPhase: randomRange(rng, 0, Math.PI * 2),
    boostTimer: 0,
    dashReactive: Boolean(waveConfig.dashReactiveSentinels),
    nearMissAwarded: false,
  };
}

export function notifySentinelsOfDash(sentinels, courier) {
  for (const s of sentinels) {
    if (!s.active || !s.dashReactive) continue;
    const dist = Math.hypot(s.x - courier.x, s.y - courier.y);
    if (dist <= SENTINEL_TUNING.dashReactRange) {
      s.boostTimer = SENTINEL_TUNING.dashBoostDuration;
    }
  }
}

export function updateSentinels(sentinels, courier, dt, onNearMiss) {
  let nearestDist = 9999;
  let nearestAngle = 0;

  for (const s of sentinels) {
    s.spinPhase += dt * 3.1;
    if (!s.active) {
      s.entryTimer -= dt;
      if (s.entryTimer <= 0) {
        s.entryTimer = 0;
        s.active = true;
      }
      continue;
    }

    if (s.boostTimer > 0) {
      s.boostTimer = Math.max(0, s.boostTimer - dt);
    }
    const currentSpeed = s.boostTimer > 0 ? s.speed * SENTINEL_TUNING.dashBoostFactor : s.speed;

    const target = s.waypoints[s.waypointIndex];
    const dx = target.x - s.x;
    const dy = target.y - s.y;
    const distToWp = Math.hypot(dx, dy);
    if (distToWp < 12) {
      s.waypointIndex = (s.waypointIndex + 1) % s.waypoints.length;
    } else {
      s.vx = (dx / distToWp) * currentSpeed;
      s.vy = (dy / distToWp) * currentSpeed;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }

    const toCourierX = courier.x - s.x;
    const toCourierY = courier.y - s.y;
    const courierDist = Math.hypot(toCourierX, toCourierY);
    s.eyeAngle = Math.atan2(toCourierY, toCourierX);

    if (courierDist < nearestDist) {
      nearestDist = courierDist;
      nearestAngle = Math.atan2(s.y - courier.y, s.x - courier.x);
    }

    if (
      !s.nearMissAwarded &&
      courier.invulnTimer <= 0 &&
      courierDist > SENTINEL_TUNING.hitRadius + 4 &&
      courierDist <= COURIER_TUNING.nearMissDistance
    ) {
      s.nearMissAwarded = true;
      if (onNearMiss) {
        onNearMiss((courier.x + s.x) * 0.5, (courier.y + s.y) * 0.5, s);
      }
    }
  }

  courier.nearestSentinelDist = nearestDist;
  courier.nearestSentinelAngle = nearestAngle;
  if (nearestDist <= COURIER_TUNING.warningDangerDistance) {
    courier.warningLevel = 2;
  } else if (nearestDist <= COURIER_TUNING.warningSafeDistance) {
    courier.warningLevel = 1;
  } else {
    courier.warningLevel = 0;
  }
}

export function checkCourierSentinelCollision(courier, sentinels) {
  if (courier.invulnTimer > 0) return null;
  for (const s of sentinels) {
    if (!s.active) continue;
    const dist = Math.hypot(courier.x - s.x, courier.y - s.y);
    if (dist <= SENTINEL_TUNING.hitRadius) {
      return s;
    }
  }
  return null;
}
