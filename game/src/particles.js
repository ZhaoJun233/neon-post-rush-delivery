import { ARENA, CHANNELS } from './config.js';
import { randomRange } from './random.js';

export function createEffectsState() {
  return {
    particles: [],
    rings: [],
    afterimages: [],
    labels: [],
    shakeTime: 0,
    shakeMagnitude: 0,
    pulseAlpha: 0,
    pulseColor: '#22d3ee',
    hitFlashAlpha: 0,
    slowMoTimer: 0,
    banner: null,
  };
}

export function resetEffects(effects) {
  effects.particles = [];
  effects.rings = [];
  effects.afterimages = [];
  effects.labels = [];
  effects.shakeTime = 0;
  effects.shakeMagnitude = 0;
  effects.pulseAlpha = 0;
  effects.hitFlashAlpha = 0;
  effects.slowMoTimer = 0;
  effects.banner = null;
}

export function spawnDeliveryBurst(effects, rng, x, y, color, glow, count = 28) {
  for (let i = 0; i < count; i += 1) {
    const angle = randomRange(rng, 0, Math.PI * 2);
    const speed = randomRange(rng, 90, 390);
    effects.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: randomRange(rng, 4, 10),
      color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? glow : color,
      life: randomRange(rng, 0.35, 0.78),
      maxLife: 0.78,
      drag: 2.8,
      shape: i % 4 === 0 ? 'diamond' : 'circle',
      spin: randomRange(rng, -6, 6),
      angle: randomRange(rng, 0, Math.PI * 2),
    });
  }
  effects.rings.push({
    x,
    y,
    radius: 20,
    maxRadius: 112,
    color,
    life: 0.42,
    maxLife: 0.42,
    lineWidth: 6,
  });
  effects.pulseAlpha = 0.24;
  effects.pulseColor = color;
}

export function spawnPickupPop(effects, rng, x, y, color) {
  for (let i = 0; i < 12; i += 1) {
    const angle = (Math.PI * 2 * i) / 12 + randomRange(rng, -0.15, 0.15);
    const speed = randomRange(rng, 65, 175);
    effects.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: randomRange(rng, 3, 6),
      color: i % 3 === 0 ? '#ffffff' : color,
      life: 0.32,
      maxLife: 0.32,
      drag: 4.5,
      shape: 'circle',
      spin: 0,
      angle: 0,
    });
  }
  effects.rings.push({
    x,
    y,
    radius: 14,
    maxRadius: 56,
    color,
    life: 0.26,
    maxLife: 0.26,
    lineWidth: 4,
  });
}

export function spawnDashAfterimage(effects, x, y, angle, stackColors) {
  effects.afterimages.push({
    x,
    y,
    angle,
    stackColors: stackColors.slice(),
    life: 0.26,
    maxLife: 0.26,
  });
}

export function spawnDeathScatter(effects, rng, x, y) {
  for (let i = 0; i < 42; i += 1) {
    const angle = randomRange(rng, 0, Math.PI * 2);
    const speed = randomRange(rng, 110, 460);
    effects.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: randomRange(rng, 5, 12),
      color: i % 3 === 0 ? '#ffe66d' : i % 2 === 0 ? '#ff1e56' : '#ff6b8a',
      life: randomRange(rng, 0.45, 0.92),
      maxLife: 0.92,
      drag: 2.2,
      shape: 'diamond',
      spin: randomRange(rng, -9, 9),
      angle: randomRange(rng, 0, Math.PI * 2),
    });
  }
  effects.rings.push({
    x,
    y,
    radius: 18,
    maxRadius: 150,
    color: '#ff1e56',
    life: 0.5,
    maxLife: 0.5,
    lineWidth: 8,
  });
  effects.hitFlashAlpha = 0.72;
  effects.shakeTime = 0.42;
  effects.shakeMagnitude = 14;
}

export function spawnNearMissSparks(effects, rng, x, y) {
  for (let i = 0; i < 14; i += 1) {
    const angle = randomRange(rng, 0, Math.PI * 2);
    const speed = randomRange(rng, 90, 240);
    effects.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: randomRange(rng, 3, 6),
      color: i % 2 === 0 ? '#ffe14d' : '#22d3ee',
      life: 0.36,
      maxLife: 0.36,
      drag: 3.4,
      shape: 'diamond',
      spin: 5,
      angle: 0,
    });
  }
}

export function spawnWaveConfetti(effects, rng, count = 88) {
  for (let i = 0; i < count; i += 1) {
    const channel = CHANNELS[i % CHANNELS.length];
    const x = randomRange(rng, ARENA.left + 40, ARENA.right - 40);
    const y = randomRange(rng, ARENA.top + 10, ARENA.bottom - 120);
    effects.particles.push({
      x,
      y,
      vx: randomRange(rng, -190, 190),
      vy: randomRange(rng, -240, 110),
      size: randomRange(rng, 6, 13),
      color: i % 5 === 0 ? '#ffffff' : channel.color,
      life: randomRange(rng, 1.1, 2.2),
      maxLife: 2.2,
      drag: 1.25,
      gravity: 165,
      shape: 'rect',
      spin: randomRange(rng, -8, 8),
      angle: randomRange(rng, 0, Math.PI * 2),
    });
  }
}

export function spawnFloatingLabel(effects, x, y, text, color = '#ffe14d', size = 28, subtext = '') {
  effects.labels.push({
    x,
    y,
    vy: -68,
    text,
    subtext,
    color,
    size,
    life: 1.05,
    maxLife: 1.05,
  });
}

export function showAnnouncementBanner(effects, title, subtitle, accentColor, duration = 2.4) {
  effects.banner = {
    title,
    subtitle,
    accentColor,
    timer: duration,
    duration,
  };
}

export function triggerScreenShake(effects, magnitude, duration) {
  effects.shakeMagnitude = Math.max(effects.shakeMagnitude, magnitude);
  effects.shakeTime = Math.max(effects.shakeTime, duration);
}

export function triggerSlowMotion(effects, duration) {
  effects.slowMoTimer = Math.max(effects.slowMoTimer, duration);
}

export function updateEffects(effects, dt, rawDt) {
  for (let i = effects.particles.length - 1; i >= 0; i -= 1) {
    const p = effects.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      effects.particles.splice(i, 1);
      continue;
    }
    const damp = Math.exp(-(p.drag || 2.5) * dt);
    p.vx *= damp;
    p.vy *= damp;
    if (p.gravity) p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.angle += p.spin * dt;
  }

  for (let i = effects.rings.length - 1; i >= 0; i -= 1) {
    const ring = effects.rings[i];
    ring.life -= dt;
    if (ring.life <= 0) {
      effects.rings.splice(i, 1);
      continue;
    }
    const t = 1 - ring.life / ring.maxLife;
    ring.radius = 16 + (ring.maxRadius - 16) * (1 - Math.pow(1 - t, 3));
  }

  for (let i = effects.afterimages.length - 1; i >= 0; i -= 1) {
    const ghost = effects.afterimages[i];
    ghost.life -= dt;
    if (ghost.life <= 0) {
      effects.afterimages.splice(i, 1);
    }
  }

  for (let i = effects.labels.length - 1; i >= 0; i -= 1) {
    const label = effects.labels[i];
    label.life -= dt;
    if (label.life <= 0) {
      effects.labels.splice(i, 1);
      continue;
    }
    label.y += label.vy * dt;
    label.vy *= Math.exp(-1.9 * dt);
  }

  if (effects.shakeTime > 0) {
    effects.shakeTime = Math.max(0, effects.shakeTime - rawDt);
    if (effects.shakeTime === 0) effects.shakeMagnitude = 0;
  }
  if (effects.pulseAlpha > 0) {
    effects.pulseAlpha = Math.max(0, effects.pulseAlpha - rawDt * 1.15);
  }
  if (effects.hitFlashAlpha > 0) {
    effects.hitFlashAlpha = Math.max(0, effects.hitFlashAlpha - rawDt * 1.8);
  }
  if (effects.slowMoTimer > 0) {
    effects.slowMoTimer = Math.max(0, effects.slowMoTimer - rawDt);
  }
  if (effects.banner) {
    effects.banner.timer -= rawDt;
    if (effects.banner.timer <= 0) {
      effects.banner = null;
    }
  }
}
