import {
  ARENA,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CHANNELS,
  COURIER_TUNING,
  FONTS,
  GATE_TUNING,
  HUD_HEIGHT,
  PALETTE,
  PARCEL_TUNING,
} from './config.js';
import { getGateChannel } from './world.js';

function drawOutlinedText(ctx, text, x, y, options = {}) {
  const {
    font = `900 32px ${FONTS.display}`,
    fill = '#ffffff',
    stroke = PALETTE.hudOutline,
    lineWidth = 7,
    align = 'center',
    baseline = 'middle',
    glow = null,
    glowBlur = 14,
  } = options;

  ctx.save();
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = glowBlur;
  }
  if (lineWidth > 0) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = stroke;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawShapeIcon(ctx, shape, x, y, radius, fill, stroke = '#070b1a', lineWidth = 2.5) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();

  if (shape === 'circle') {
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
  } else if (shape === 'triangle') {
    ctx.moveTo(0, -radius * 1.12);
    ctx.lineTo(radius * 1.05, radius * 0.88);
    ctx.lineTo(-radius * 1.05, radius * 0.88);
    ctx.closePath();
  } else if (shape === 'square') {
    const half = radius * 0.88;
    ctx.rect(-half, -half, half * 2, half * 2);
  } else if (shape === 'diamond') {
    ctx.moveTo(0, -radius * 1.15);
    ctx.lineTo(radius * 1.15, 0);
    ctx.lineTo(0, radius * 1.15);
    ctx.lineTo(-radius * 1.15, 0);
    ctx.closePath();
  } else {
    ctx.moveTo(-radius * 0.8, -radius * 0.8);
    ctx.lineTo(radius * 0.8, radius * 0.8);
    ctx.moveTo(radius * 0.8, -radius * 0.8);
    ctx.lineTo(-radius * 0.8, radius * 0.8);
    ctx.lineWidth = Math.max(3.5, lineWidth + 1);
    ctx.strokeStyle = fill;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.fillStyle = fill;
  ctx.fill();
  if (lineWidth > 0) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCityBackdrop(ctx, world) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  skyGrad.addColorStop(0, PALETTE.skyTop);
  skyGrad.addColorStop(0.55, '#0b0e24');
  skyGrad.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  for (const b of world.city.buildings) {
    ctx.fillStyle = b.layer === 'side' ? '#0d132c' : PALETTE.cityFar;
    ctx.fillRect(b.x, b.y, b.width, b.height);
    if (b.layer === 'side') {
      ctx.strokeStyle = 'rgba(72, 108, 198, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(b.x, b.y, b.width, b.height);
    }
  }

  for (const w of world.city.windows) {
    const twinkle = 0.2 + 0.3 * (0.5 + 0.5 * Math.sin(world.time * w.speed + w.phase));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = w.color;
    ctx.fillRect(w.x, w.y, 5, 7);
  }
  ctx.globalAlpha = 1;
}

function traceChamferedRect(ctx, x, y, w, h, cut) {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h - cut);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
}

export function drawArenaFloor(ctx, world, effects) {
  const cx = (ARENA.left + ARENA.right) * 0.5;
  const cy = (ARENA.top + ARENA.bottom) * 0.5;

  ctx.save();
  traceChamferedRect(ctx, ARENA.left, ARENA.top, ARENA.width, ARENA.height, ARENA.cornerCut);
  const floorGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, ARENA.width * 0.65);
  floorGrad.addColorStop(0, PALETTE.floorCenter);
  floorGrad.addColorStop(1, PALETTE.floorBase);
  ctx.fillStyle = floorGrad;
  ctx.fill();
  ctx.clip();

  ctx.strokeStyle = PALETTE.floorGrid;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  for (let x = ARENA.left + ARENA.gridStep; x < ARENA.right; x += ARENA.gridStep) {
    ctx.moveTo(x, ARENA.top);
    ctx.lineTo(x, ARENA.bottom);
  }
  for (let y = ARENA.top + ARENA.gridStep; y < ARENA.bottom; y += ARENA.gridStep) {
    ctx.moveTo(ARENA.left, y);
    ctx.lineTo(ARENA.right, y);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(84, 126, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 28, cy);
  ctx.lineTo(cx + 28, cy);
  ctx.moveTo(cx, cy - 28);
  ctx.lineTo(cx, cy + 28);
  ctx.stroke();

  if (effects.pulseAlpha > 0) {
    ctx.fillStyle = effects.pulseColor;
    ctx.globalAlpha = effects.pulseAlpha * 0.22;
    ctx.fillRect(ARENA.left, ARENA.top, ARENA.width, ARENA.height);
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  ctx.save();
  traceChamferedRect(ctx, ARENA.left, ARENA.top, ARENA.width, ARENA.height, ARENA.cornerCut);
  ctx.lineWidth = 4;
  ctx.strokeStyle = world.isRushWave ? '#ffbe0b' : PALETTE.floorBorder;
  ctx.shadowColor = world.isRushWave ? '#ffbe0b' : PALETTE.floorRimGlow;
  ctx.shadowBlur = world.isRushWave ? 18 : 12;
  ctx.stroke();
  ctx.restore();
}

export function drawGates(ctx, world, courier) {
  const carriedChannels = new Set();
  for (const item of courier.stack) {
    if (!item.isDecoy) carriedChannels.add(item.channelIndex);
  }

  for (const gate of world.gates) {
    const channel = getGateChannel(gate);
    const matchesCarried = carriedChannels.has(gate.channelIndex);
    const pulse = 0.5 + 0.5 * Math.sin(gate.pulse);
    const intensity = Math.min(1, 0.45 + pulse * 0.25 + (matchesCarried ? 0.42 : 0) + gate.glowBoost * 0.55);

    const horizontal = gate.edge === 'top' || gate.edge === 'bottom';
    const thick = GATE_TUNING.thickness;
    const span = gate.span;

    if (gate.moving) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      if (horizontal) {
        ctx.moveTo(gate.minPos - span * 0.3, gate.y);
        ctx.lineTo(gate.maxPos + span * 0.3, gate.y);
      } else {
        ctx.moveTo(gate.x, gate.minPos - span * 0.3);
        ctx.lineTo(gate.x, gate.maxPos + span * 0.3);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      if (horizontal) {
        ctx.fillStyle = channel.glow;
        for (const dir of [-1, 1]) {
          const ax = gate.x + dir * (span * 0.5 + 16);
          ctx.beginPath();
          ctx.moveTo(ax + dir * 9, gate.y);
          ctx.lineTo(ax - dir * 3, gate.y - 7);
          ctx.lineTo(ax - dir * 3, gate.y + 7);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }

    const rx = horizontal ? gate.x - span * 0.5 : gate.edge === 'left' ? gate.x - thick * 0.4 : gate.x - thick * 0.6;
    const ry = horizontal ? (gate.edge === 'top' ? gate.y - thick * 0.4 : gate.y - thick * 0.6) : gate.y - span * 0.5;
    const rw = horizontal ? span : thick;
    const rh = horizontal ? thick : span;

    ctx.save();
    const inwardX = gate.edge === 'left' ? 1 : gate.edge === 'right' ? -1 : 0;
    const inwardY = gate.edge === 'top' ? 1 : gate.edge === 'bottom' ? -1 : 0;

    const padX = horizontal ? gate.x - span * 0.44 : gate.edge === 'left' ? ARENA.left + 4 : ARENA.right - 42;
    const padY = horizontal ? (gate.edge === 'top' ? ARENA.top + 4 : ARENA.bottom - 42) : gate.y - span * 0.44;
    const padW = horizontal ? span * 0.88 : 38;
    const padH = horizontal ? 38 : span * 0.88;

    ctx.fillStyle = channel.color;
    ctx.globalAlpha = matchesCarried ? 0.22 + pulse * 0.14 : 0.11;
    ctx.fillRect(padX, padY, padW, padH);
    ctx.globalAlpha = 1;

    ctx.shadowColor = channel.color;
    ctx.shadowBlur = matchesCarried ? 32 : 18;
    ctx.fillStyle = channel.dark;
    ctx.strokeStyle = channel.color;
    ctx.lineWidth = matchesCarried ? 5.5 : 4;

    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, 10);
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = channel.glow;
    ctx.globalAlpha = 0.25 + intensity * 0.35;
    ctx.beginPath();
    ctx.roundRect(rx + 5, ry + 5, rw - 10, rh - 10, 6);
    ctx.fill();
    ctx.globalAlpha = 1;

    const badgeX = gate.x + inwardX * 2;
    const badgeY = gate.y + inwardY * 2;
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, 22, 0, Math.PI * 2);
    ctx.fillStyle = '#070c1e';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = channel.color;
    ctx.stroke();

    drawShapeIcon(ctx, channel.shape, badgeX, badgeY, 11, channel.glow, '#060916', 2);

    if (matchesCarried) {
      const chevDist = 36 + pulse * 7;
      const cx = gate.x + inwardX * chevDist;
      const cy = gate.y + inwardY * chevDist;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.atan2(-inwardY, -inwardX));
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-7, -9);
      ctx.lineTo(4, 0);
      ctx.lineTo(-7, 9);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }
}

export function drawParcels(ctx, parcels) {
  for (const parcel of parcels) {
    const channel = parcel.isDecoy ? null : CHANNELS[parcel.channelIndex];
    const ratio = Math.max(0, Math.min(1, parcel.timer / parcel.maxTimer));
    const urgent = ratio < 0.28;
    const bobY = Math.sin(parcel.bobPhase) * 3.5;
    const scale = parcel.spawnScale * (urgent ? 1 + Math.sin(parcel.bobPhase * 5) * 0.06 : 1);
    const x = parcel.x;
    const y = parcel.y + bobY;

    const fillColor = parcel.isDecoy ? PALETTE.decoyFill : channel.color;
    const glowColor = parcel.isDecoy ? PALETTE.decoyGlow : channel.glow;
    const darkColor = parcel.isDecoy ? PALETTE.decoyCore : channel.dark;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const ringRadius = PARCEL_TUNING.radius + 11;
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
    ctx.strokeStyle = urgent ? '#ff244e' : glowColor;
    ctx.lineWidth = urgent ? 6 : 5;
    ctx.lineCap = 'round';
    ctx.shadowColor = urgent ? '#ff244e' : fillColor;
    ctx.shadowBlur = urgent ? 18 : 12;
    ctx.stroke();

    ctx.shadowColor = fillColor;
    ctx.shadowBlur = 18;
    ctx.save();
    ctx.rotate(Math.sin(parcel.spinAngle) * 0.14);
    const size = PARCEL_TUNING.radius * 1.65;
    ctx.fillStyle = darkColor;
    ctx.strokeStyle = fillColor;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.roundRect(-size * 0.5, -size * 0.5, size, size, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = fillColor;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(-size * 0.38, -size * 0.38, size * 0.76, size * 0.76);
    ctx.globalAlpha = 1;
    ctx.restore();

    ctx.shadowBlur = 0;
    drawShapeIcon(
      ctx,
      parcel.isDecoy ? 'cross' : channel.shape,
      0,
      0,
      9.5,
      parcel.isDecoy ? '#e2e8f0' : '#ffffff',
      '#050915',
      2.2,
    );

    if (parcel.isDecoy) {
      drawOutlinedText(ctx, 'DECOY', 0, ringRadius + 13, {
        font: `900 11px ${FONTS.display}`,
        fill: '#cbd5e1',
        lineWidth: 4,
      });
    }

    ctx.restore();
  }
}

export function drawSentinels(ctx, sentinels, time) {
  for (const s of sentinels) {
    if (!s.active) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 18);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.strokeStyle = PALETTE.sentinelBody;
      ctx.fillStyle = 'rgba(255, 30, 86, 0.24)';
      ctx.shadowColor = PALETTE.sentinelBody;
      ctx.shadowBlur = 22;
      ctx.lineWidth = 4;
      const r = 24 + pulse * 14;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawOutlinedText(ctx, '!', 0, 1, {
        font: `900 26px ${FONTS.display}`,
        fill: '#ffe66d',
        lineWidth: 5,
      });
      ctx.restore();
      continue;
    }

    ctx.save();
    ctx.translate(s.x, s.y);

    ctx.save();
    ctx.rotate(s.eyeAngle);
    const coneGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 115);
    coneGrad.addColorStop(0, 'rgba(255, 30, 86, 0.30)');
    coneGrad.addColorStop(1, 'rgba(255, 30, 86, 0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 115, -0.36, 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const outerRadius = s.radius + 9;
    if (s.boostTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#ff6699';
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(0, 0, outerRadius + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.rotate(s.spinPhase * 0.55);
    ctx.beginPath();
    const spikes = 8;
    for (let i = 0; i < spikes * 2; i += 1) {
      const a = (i * Math.PI) / spikes;
      const r = i % 2 === 0 ? outerRadius : s.radius * 0.68;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = PALETTE.sentinelCore;
    ctx.strokeStyle = PALETTE.sentinelBody;
    ctx.lineWidth = 4.5;
    ctx.shadowColor = PALETTE.sentinelBody;
    ctx.shadowBlur = s.boostTimer > 0 ? 34 : 22;
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(-s.spinPhase * 0.35);
    ctx.beginPath();
    ctx.moveTo(0, -s.radius * 0.92);
    ctx.lineTo(s.radius * 0.92, 0);
    ctx.lineTo(0, s.radius * 0.92);
    ctx.lineTo(-s.radius * 0.92, 0);
    ctx.closePath();
    ctx.fillStyle = '#38061c';
    ctx.strokeStyle = PALETTE.sentinelEdge;
    ctx.lineWidth = 3;
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.shadowBlur = 12;
    ctx.shadowColor = PALETTE.sentinelEye;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.sentinelEye;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#19030d';
    ctx.stroke();

    const pupilX = Math.cos(s.eyeAngle) * 3.6;
    const pupilY = Math.sin(s.eyeAngle) * 3.6;
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(pupilX, pupilY, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#1b030e';
    ctx.fill();

    ctx.restore();
  }
}

export function drawWarningRing(ctx, courier, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * (courier.warningLevel === 2 ? 18 : 7));
  let color = PALETTE.warnSafe;
  let alpha = 0.34;
  let width = 3;
  let radius = 47;

  if (courier.warningLevel === 1) {
    color = PALETTE.warnCaution;
    alpha = 0.68 + pulse * 0.22;
    width = 4;
    radius = 49 + pulse * 2;
  } else if (courier.warningLevel === 2) {
    color = PALETTE.warnDanger;
    alpha = 0.88 + pulse * 0.12;
    width = 5.5;
    radius = 51 + pulse * 4;
  }

  ctx.save();
  ctx.translate(courier.x, courier.y);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.shadowColor = color;
  ctx.shadowBlur = courier.warningLevel === 2 ? 24 : 10;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  if (courier.warningLevel >= 1) {
    ctx.rotate(courier.nearestSentinelAngle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(radius + 14, 0);
    ctx.lineTo(radius + 2, -8);
    ctx.lineTo(radius + 2, 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawDashCooldownArc(ctx, courier) {
  const ready = courier.dashCooldown <= 0;
  const ratio = ready ? 1 : 1 - courier.dashCooldown / COURIER_TUNING.dashCooldown;

  ctx.save();
  ctx.translate(courier.x, courier.y);
  const arcRadius = 35;
  ctx.beginPath();
  ctx.arc(0, 0, arcRadius, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
  ctx.strokeStyle = ready ? 'rgba(45, 212, 191, 0.72)' : '#7de8f8';
  ctx.lineWidth = ready ? 2.5 : 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

export function drawCarriedStack(ctx, courier) {
  if (courier.stack.length === 0) return;

  const bounce = Math.sin(courier.pickupBounce * Math.PI) * 7;
  const baseX = courier.x;
  const baseY = courier.y - 24 - bounce;

  for (let i = 0; i < courier.stack.length; i += 1) {
    const item = courier.stack[i];
    const channel = item.isDecoy ? null : CHANNELS[item.channelIndex];
    const fill = item.isDecoy ? PALETTE.decoyFill : channel.color;
    const glow = item.isDecoy ? PALETTE.decoyGlow : channel.glow;
    const dark = item.isDecoy ? PALETTE.decoyCore : channel.dark;
    const y = baseY - i * 21;
    const w = 26;
    const h = 19;

    ctx.save();
    ctx.translate(baseX, y);
    ctx.shadowColor = fill;
    ctx.shadowBlur = 12;
    ctx.fillStyle = dark;
    ctx.strokeStyle = fill;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 5);
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    drawShapeIcon(ctx, item.isDecoy ? 'cross' : channel.shape, 0, 0, 5.8, '#ffffff', '#050814', 1.5);

    const timeRatio = Math.max(0, Math.min(1, item.timer / item.maxTimer));
    ctx.fillStyle = timeRatio < 0.25 ? '#ff244e' : glow;
    ctx.fillRect(-w * 0.42, h * 0.5 - 3, w * 0.84 * timeRatio, 2.5);
    ctx.restore();
  }

  const stackCount = courier.stack.length;
  const hasDecoy = courier.stack.some((item) => item.isDecoy);
  const badgeText = hasDecoy ? 'DECOY!' : `×${stackCount}`;
  const badgeColor = hasDecoy
    ? '#cbd5e1'
    : stackCount >= 3
      ? '#ffe14d'
      : stackCount === 2
        ? '#7bf7b0'
        : '#ffffff';

  if (stackCount >= 2 || hasDecoy) {
    drawOutlinedText(ctx, badgeText, courier.x + 40, baseY - (stackCount - 1) * 10, {
      font: `900 ${stackCount >= 3 ? 28 : 23}px ${FONTS.display}`,
      fill: badgeColor,
      lineWidth: 6,
      glow: badgeColor,
      glowBlur: 14,
      align: 'left',
    });
  }
}

export function drawCourier(ctx, courier, effects, time) {
  for (const ghost of effects.afterimages) {
    const alpha = (ghost.life / ghost.maxLife) * 0.55;
    ctx.save();
    ctx.translate(ghost.x, ghost.y);
    ctx.rotate(ghost.angle);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#22d3ee';
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.lineTo(-17, -15);
    ctx.lineTo(-11, 0);
    ctx.lineTo(-17, 15);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (courier.dashTimer > 0) {
    ctx.save();
    const tailLen = 118;
    const tx = courier.x - courier.dashDirX * tailLen;
    const ty = courier.y - courier.dashDirY * tailLen;
    const streakGrad = ctx.createLinearGradient(courier.x, courier.y, tx, ty);
    streakGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    streakGrad.addColorStop(0.35, 'rgba(45, 212, 191, 0.75)');
    streakGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.strokeStyle = streakGrad;
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(courier.x, courier.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.restore();
  }

  drawWarningRing(ctx, courier, time);
  drawDashCooldownArc(ctx, courier);

  const blinkSkip = courier.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0;
  if (!blinkSkip) {
    ctx.save();
    ctx.translate(courier.x, courier.y);
    ctx.rotate(courier.angle);

    const speed = Math.hypot(courier.vx, courier.vy);
    const flameLen = courier.dashTimer > 0 ? 34 : 10 + (speed / COURIER_TUNING.baseSpeed) * 14;
    ctx.fillStyle = courier.dashTimer > 0 ? '#ffffff' : '#22d3ee';
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(-14, -7);
    ctx.lineTo(-14 - flameLen, 0);
    ctx.lineTo(-14, 7);
    ctx.closePath();
    ctx.fill();

    ctx.shadowColor = PALETTE.courierTrim;
    ctx.shadowBlur = 20;
    ctx.fillStyle = PALETTE.courierBody;
    ctx.strokeStyle = PALETTE.courierTrim;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(25, 0);
    ctx.quadraticCurveTo(8, -16, -16, -16);
    ctx.lineTo(-11, 0);
    ctx.lineTo(-16, 16);
    ctx.quadraticCurveTo(8, 16, 25, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.courierCore;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(0, -6.5);
    ctx.lineTo(-3, 0);
    ctx.lineTo(0, 6.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#7de8f8';
    ctx.beginPath();
    ctx.arc(8, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawCarriedStack(ctx, courier);
}

export function drawEffects(ctx, effects) {
  for (const ring of effects.rings) {
    const alpha = Math.max(0, ring.life / ring.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = ring.lineWidth * alpha;
    ctx.shadowColor = ring.color;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const p of effects.particles) {
    const alpha = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.6)));
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 10;

    if (p.shape === 'rect') {
      ctx.fillRect(-p.size * 0.65, -p.size * 0.35, p.size * 1.3, p.size * 0.7);
    } else if (p.shape === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.75, 0);
      ctx.lineTo(0, p.size);
      ctx.lineTo(-p.size * 0.75, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  for (const label of effects.labels) {
    const alpha = Math.max(0, Math.min(1, label.life / (label.maxLife * 0.45)));
    ctx.save();
    ctx.globalAlpha = alpha;
    drawOutlinedText(ctx, label.text, label.x, label.y, {
      font: `900 ${label.size}px ${FONTS.display}`,
      fill: label.color,
      lineWidth: 6,
      glow: label.color,
      glowBlur: 14,
    });
    if (label.subtext) {
      drawOutlinedText(ctx, label.subtext, label.x, label.y + label.size * 0.72, {
        font: `900 14px ${FONTS.display}`,
        fill: '#ffffff',
        lineWidth: 4,
      });
    }
    ctx.restore();
  }

  if (effects.hitFlashAlpha > 0) {
    const vig = ctx.createRadialGradient(
      CANVAS_WIDTH * 0.5,
      CANVAS_HEIGHT * 0.5,
      CANVAS_WIDTH * 0.25,
      CANVAS_WIDTH * 0.5,
      CANVAS_HEIGHT * 0.5,
      CANVAS_WIDTH * 0.62,
    );
    vig.addColorStop(0, 'rgba(255, 20, 60, 0)');
    vig.addColorStop(1, `rgba(255, 20, 60, ${effects.hitFlashAlpha.toFixed(3)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }
}

function drawLifeCourierIcon(ctx, x, y, alive) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI * 0.5);
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  if (alive) {
    ctx.fillStyle = PALETTE.courierBody;
    ctx.strokeStyle = PALETTE.courierTrim;
    ctx.lineWidth = 2.8;
    ctx.shadowColor = PALETTE.courierTrim;
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.strokeStyle = 'rgba(166, 182, 224, 0.35)';
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHud(ctx, scoring, courier, world, soundMuted) {
  ctx.save();
  const hudGrad = ctx.createLinearGradient(0, 0, 0, HUD_HEIGHT);
  hudGrad.addColorStop(0, 'rgba(5, 8, 22, 0.94)');
  hudGrad.addColorStop(1, 'rgba(8, 13, 34, 0.78)');
  ctx.fillStyle = hudGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, HUD_HEIGHT);

  ctx.strokeStyle = 'rgba(110, 148, 255, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, HUD_HEIGHT);
  ctx.lineTo(CANVAS_WIDTH, HUD_HEIGHT);
  ctx.stroke();
  ctx.restore();

  const scoreText = scoring.score.toLocaleString('en-US');
  drawOutlinedText(ctx, 'SCORE', CANVAS_WIDTH * 0.5, 16, {
    font: `900 14px ${FONTS.display}`,
    fill: PALETTE.hudMuted,
    lineWidth: 4,
  });
  drawOutlinedText(ctx, scoreText, CANVAS_WIDTH * 0.5, 50, {
    font: `900 50px ${FONTS.mono}`,
    fill: '#ffffff',
    lineWidth: 8,
    glow: '#38bdf8',
    glowBlur: 18,
  });

  if (scoring.combo >= 2) {
    const comboY = 90;
    const comboRatio = Math.max(0, Math.min(1, scoring.comboTimer / scoring.comboMaxTime));
    const comboColor = scoring.combo >= 5 ? '#ffe14d' : '#22d3ee';

    drawOutlinedText(ctx, `COMBO ×${scoring.combo}`, CANVAS_WIDTH * 0.5, comboY, {
      font: `900 24px ${FONTS.display}`,
      fill: comboColor,
      lineWidth: 6,
      glow: comboColor,
      glowBlur: 16,
    });

    const barW = 220;
    const barH = 9;
    const barX = CANVAS_WIDTH * 0.5 - barW * 0.5;
    const barY = 107;
    ctx.save();
    ctx.fillStyle = 'rgba(7, 11, 26, 0.94)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 4.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = comboColor;
    ctx.shadowColor = comboColor;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.roundRect(barX + 1.5, barY + 1.5, Math.max(0, (barW - 3) * comboRatio), barH - 3, 3);
    ctx.fill();
    ctx.restore();
  }

  const leftX = 38;
  drawOutlinedText(ctx, `WAVE ${scoring.wave}`, leftX, 38, {
    font: `900 36px ${FONTS.display}`,
    fill: world.isRushWave ? PALETTE.hudGold : '#ffffff',
    lineWidth: 6,
    align: 'left',
    glow: world.isRushWave ? PALETTE.hudGold : '#22d3ee',
    glowBlur: 12,
  });

  if (world.isRushWave) {
    drawOutlinedText(ctx, 'RUSH', leftX + 184, 38, {
      font: `900 18px ${FONTS.display}`,
      fill: '#ff4d6d',
      lineWidth: 5,
      align: 'left',
      glow: '#ff4d6d',
      glowBlur: 10,
    });
  } else if (world.activeTwist) {
    drawOutlinedText(ctx, world.activeTwist.title.replace('TWIST: ', ''), leftX + 184, 40, {
      font: `900 14px ${FONTS.display}`,
      fill: '#ffe14d',
      lineWidth: 4,
      align: 'left',
    });
  }

  const maxIcons = Math.min(14, scoring.waveTarget);
  const doneCount = Math.min(maxIcons, scoring.waveDeliveries);
  for (let i = 0; i < maxIcons; i += 1) {
    const ix = leftX + i * 24;
    const iy = 80;
    const filled = i < doneCount;
    const chan = CHANNELS[i % CHANNELS.length];
    ctx.save();
    ctx.fillStyle = filled ? chan.color : 'rgba(255, 255, 255, 0.08)';
    ctx.strokeStyle = filled ? '#ffffff' : 'rgba(166, 182, 224, 0.42)';
    ctx.lineWidth = filled ? 2 : 1.5;
    if (filled) {
      ctx.shadowColor = chan.color;
      ctx.shadowBlur = 9;
    }
    ctx.beginPath();
    ctx.roundRect(ix, iy, 18, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawOutlinedText(ctx, `${scoring.waveDeliveries}/${scoring.waveTarget}`, leftX + maxIcons * 24 + 10, 89, {
    font: `900 17px ${FONTS.mono}`,
    fill: PALETTE.hudMuted,
    lineWidth: 4,
    align: 'left',
  });

  const rightX = CANVAS_WIDTH - 40;
  for (let i = 0; i < COURIER_TUNING.startingLives; i += 1) {
    const lx = rightX - 18 - (COURIER_TUNING.startingLives - 1 - i) * 38;
    drawLifeCourierIcon(ctx, lx, 36, i < courier.lives);
  }

  drawOutlinedText(ctx, `BEST ${scoring.highScore.toLocaleString('en-US')}`, rightX, 79, {
    font: `900 20px ${FONTS.mono}`,
    fill: PALETTE.hudGold,
    lineWidth: 5,
    align: 'right',
  });

  drawOutlinedText(ctx, soundMuted ? '[M] MUTED   [P] PAUSE' : '[M] SOUND   [P] PAUSE', rightX, 105, {
    font: `700 12px ${FONTS.display}`,
    fill: 'rgba(166, 182, 224, 0.72)',
    lineWidth: 3,
    align: 'right',
  });
}

export function drawBanner(ctx, banner) {
  if (!banner) return;
  const cx = CANVAS_WIDTH * 0.5;
  const cy = ARENA.top + ARENA.height * 0.43;

  ctx.save();
  const boxW = 696;
  const boxH = banner.subtitle ? 150 : 108;
  ctx.fillStyle = 'rgba(6, 10, 26, 0.88)';
  ctx.strokeStyle = banner.accentColor;
  ctx.lineWidth = 4.5;
  ctx.shadowColor = banner.accentColor;
  ctx.shadowBlur = 28;
  ctx.beginPath();
  ctx.roundRect(cx - boxW * 0.5, cy - boxH * 0.5, boxW, boxH, 18);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  drawOutlinedText(ctx, banner.title, cx, banner.subtitle ? cy - 22 : cy, {
    font: `900 54px ${FONTS.display}`,
    fill: '#ffffff',
    lineWidth: 9,
    glow: banner.accentColor,
    glowBlur: 22,
  });

  if (banner.subtitle) {
    drawOutlinedText(ctx, banner.subtitle, cx, cy + 34, {
      font: `900 22px ${FONTS.display}`,
      fill: PALETTE.hudGold,
      lineWidth: 6,
      glow: PALETTE.hudGold,
      glowBlur: 12,
    });
  }
}

export function drawStartOverlay(ctx, time, highScore) {
  const cx = CANVAS_WIDTH * 0.5;
  const titleY = 290;

  ctx.save();
  ctx.fillStyle = 'rgba(5, 8, 22, 0.28)';
  ctx.fillRect(ARENA.left, ARENA.top, ARENA.width, ARENA.height);
  ctx.restore();

  drawOutlinedText(ctx, 'NEON POST', cx, titleY, {
    font: `900 94px ${FONTS.display}`,
    fill: '#ffffff',
    lineWidth: 12,
    glow: '#22d3ee',
    glowBlur: 32,
  });

  drawOutlinedText(ctx, 'RUSH DELIVERY', cx, titleY + 60, {
    font: `900 29px ${FONTS.display}`,
    fill: PALETTE.hudGold,
    lineWidth: 7,
    glow: '#ff4d6d',
    glowBlur: 16,
  });

  const pillY = 594;
  const pulse = 0.5 + 0.5 * Math.sin(time * 4.5);
  ctx.save();
  const pillW = 470;
  const pillH = 64;
  ctx.fillStyle = 'rgba(8, 16, 40, 0.92)';
  ctx.strokeStyle = '#2dd4bf';
  ctx.lineWidth = 4;
  ctx.shadowColor = '#2dd4bf';
  ctx.shadowBlur = 16 + pulse * 14;
  ctx.beginPath();
  ctx.roundRect(cx - pillW * 0.5, pillY - pillH * 0.5, pillW, pillH, 32);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  drawOutlinedText(ctx, 'PRESS ENTER TO START', cx, pillY + 1, {
    font: `900 30px ${FONTS.display}`,
    fill: '#ffffff',
    lineWidth: 6,
    glow: '#2dd4bf',
    glowBlur: 12,
  });

  drawOutlinedText(
    ctx,
    'MOVE: ARROWS / WASD   •   DASH: SPACE / CLICK   •   MATCH COLOR + SHAPE GATE',
    cx,
    pillY + 58,
    {
      font: `900 16px ${FONTS.display}`,
      fill: '#d9e6ff',
      lineWidth: 5,
    },
  );

  if (highScore > 0) {
    drawOutlinedText(ctx, `SESSION HIGH SCORE: ${highScore.toLocaleString('en-US')}`, cx, pillY + 86, {
      font: `900 16px ${FONTS.mono}`,
      fill: PALETTE.hudGold,
      lineWidth: 4,
    });
  }
}

export function drawPauseOverlay(ctx) {
  const cx = CANVAS_WIDTH * 0.5;
  const cy = ARENA.top + ARENA.height * 0.5;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 18, 0.68)';
  ctx.fillRect(0, HUD_HEIGHT, CANVAS_WIDTH, CANVAS_HEIGHT - HUD_HEIGHT);
  ctx.restore();

  drawOutlinedText(ctx, 'PAUSED', cx, cy - 22, {
    font: `900 72px ${FONTS.display}`,
    fill: '#ffffff',
    lineWidth: 10,
    glow: '#22d3ee',
    glowBlur: 24,
  });
  drawOutlinedText(ctx, 'PRESS P TO RESUME   •   PRESS R TO RESTART', cx, cy + 44, {
    font: `900 22px ${FONTS.display}`,
    fill: PALETTE.hudGold,
    lineWidth: 5,
  });
}

export function drawGameOverOverlay(ctx, scoring, time) {
  const cx = CANVAS_WIDTH * 0.5;

  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 20, 0.68)';
  ctx.fillRect(0, HUD_HEIGHT, CANVAS_WIDTH, CANVAS_HEIGHT - HUD_HEIGHT);
  ctx.restore();

  drawOutlinedText(ctx, 'GAME OVER', cx, 230, {
    font: `900 84px ${FONTS.display}`,
    fill: '#ff4d6d',
    lineWidth: 11,
    glow: '#ff1e56',
    glowBlur: 28,
  });

  drawOutlinedText(ctx, 'FINAL SCORE', cx, 308, {
    font: `900 24px ${FONTS.display}`,
    fill: '#cfe0ff',
    lineWidth: 5,
  });

  drawOutlinedText(ctx, scoring.score.toLocaleString('en-US'), cx, 386, {
    font: `900 96px ${FONTS.mono}`,
    fill: PALETTE.hudGold,
    lineWidth: 12,
    glow: '#ffbe0b',
    glowBlur: 32,
  });

  const panelW = 720;
  const panelH = 128;
  const panelY = 516;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 16, 38, 0.92)';
  ctx.strokeStyle = 'rgba(90, 140, 255, 0.55)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(cx - panelW * 0.5, panelY - panelH * 0.5, panelW, panelH, 16);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const stats = [
    { label: 'WAVE REACHED', value: `${scoring.wave}`, color: '#22d3ee' },
    { label: 'BEST COMBO', value: `×${Math.max(1, scoring.bestCombo)}`, color: '#ffe14d' },
    { label: 'DELIVERIES', value: `${scoring.totalDeliveries}`, color: '#2ee87c' },
  ];

  stats.forEach((stat, idx) => {
    const sx = cx - 230 + idx * 230;
    drawOutlinedText(ctx, stat.label, sx, panelY - 26, {
      font: `900 16px ${FONTS.display}`,
      fill: PALETTE.hudMuted,
      lineWidth: 4,
    });
    drawOutlinedText(ctx, stat.value, sx, panelY + 22, {
      font: `900 44px ${FONTS.mono}`,
      fill: stat.color,
      lineWidth: 7,
      glow: stat.color,
      glowBlur: 12,
    });
  });

  const bestLabel = scoring.isNewHigh
    ? `NEW SESSION HIGH: ${scoring.highScore.toLocaleString('en-US')}`
    : `SESSION HIGH: ${scoring.highScore.toLocaleString('en-US')}`;
  drawOutlinedText(ctx, bestLabel, cx, 610, {
    font: `900 20px ${FONTS.mono}`,
    fill: scoring.isNewHigh ? '#2ee87c' : PALETTE.hudGold,
    lineWidth: 5,
  });

  const pulse = 0.5 + 0.5 * Math.sin(time * 5);
  const btnW = 490;
  const btnH = 66;
  const btnY = 690;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 24, 46, 0.94)';
  ctx.strokeStyle = '#2dd4bf';
  ctx.lineWidth = 4;
  ctx.shadowColor = '#2dd4bf';
  ctx.shadowBlur = 14 + pulse * 14;
  ctx.beginPath();
  ctx.roundRect(cx - btnW * 0.5, btnY - btnH * 0.5, btnW, btnH, 33);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  drawOutlinedText(ctx, 'PRESS R TO PLAY AGAIN', cx, btnY + 1, {
    font: `900 30px ${FONTS.display}`,
    fill: '#ffffff',
    lineWidth: 6,
    glow: '#2dd4bf',
    glowBlur: 12,
  });
}

export function renderGameFrame(ctx, state) {
  const { world, courier, parcels, sentinels, scoring, effects, mode, sound } = state;

  ctx.save();
  if (effects.shakeTime > 0 && effects.shakeMagnitude > 0) {
    const shakeX = Math.sin(world.time * 73) * effects.shakeMagnitude;
    const shakeY = Math.cos(world.time * 91) * effects.shakeMagnitude;
    ctx.translate(shakeX, shakeY);
  }

  drawCityBackdrop(ctx, world);
  drawArenaFloor(ctx, world, effects);
  drawGates(ctx, world, courier);
  drawParcels(ctx, parcels);
  drawSentinels(ctx, sentinels, world.time);
  drawCourier(ctx, courier, effects, world.time);
  drawEffects(ctx, effects);
  ctx.restore();

  drawHud(ctx, scoring, courier, world, sound.muted);

  if (mode === 'playing' || mode === 'wave_clear') {
    drawBanner(ctx, effects.banner);
  } else if (mode === 'start') {
    drawStartOverlay(ctx, world.time, scoring.highScore);
  } else if (mode === 'paused') {
    drawPauseOverlay(ctx);
  } else if (mode === 'gameover') {
    drawGameOverOverlay(ctx, scoring, world.time);
  }
}
