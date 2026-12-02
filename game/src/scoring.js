import { SCORING_TUNING } from './config.js';

export function createScoreState() {
  return {
    score: 0,
    highScore: 0,
    isNewHigh: false,
    combo: 0,
    bestCombo: 0,
    comboTimer: 0,
    comboMaxTime: SCORING_TUNING.comboWindowSeconds,
    wave: 1,
    waveDeliveries: 0,
    waveTarget: 5,
    totalDeliveries: 0,
    waveLostLife: false,
    waveExpiredParcel: false,
    perfectWaves: 0,
    lastDeliveryPoints: 0,
  };
}

export function resetScoreForNewRun(scoring) {
  scoring.score = 0;
  scoring.isNewHigh = false;
  scoring.combo = 0;
  scoring.bestCombo = 0;
  scoring.comboTimer = 0;
  scoring.wave = 1;
  scoring.waveDeliveries = 0;
  scoring.waveTarget = 5;
  scoring.totalDeliveries = 0;
  scoring.waveLostLife = false;
  scoring.waveExpiredParcel = false;
  scoring.perfectWaves = 0;
  scoring.lastDeliveryPoints = 0;
}

export function startWaveScoring(scoring, waveNumber, deliveryTarget) {
  scoring.wave = waveNumber;
  scoring.waveDeliveries = 0;
  scoring.waveTarget = deliveryTarget;
  scoring.waveLostLife = false;
  scoring.waveExpiredParcel = false;
}

function addPoints(scoring, delta) {
  scoring.score = Math.max(0, Math.round(scoring.score + delta));
  if (scoring.score > scoring.highScore) {
    scoring.highScore = scoring.score;
    scoring.isNewHigh = true;
  }
}

export function scoreDeliveryBatch(scoring, deliveredCount, stackSizeBefore, hadDecoy) {
  if (deliveredCount <= 0) return { points: 0, stackBonus: 1, combo: scoring.combo };

  let baseSum = 0;
  let peakMultiplier = 1;
  if (hadDecoy) {
    baseSum = deliveredCount * SCORING_TUNING.baseDelivery;
    peakMultiplier = 1;
  } else {
    for (let i = 0; i < deliveredCount; i += 1) {
      const slotIndex = Math.max(0, Math.min(2, stackSizeBefore - 1 - i));
      const mult = SCORING_TUNING.stackMultipliers[slotIndex];
      if (mult > peakMultiplier) peakMultiplier = mult;
      baseSum += SCORING_TUNING.baseDelivery * mult;
    }
  }

  scoring.combo += deliveredCount;
  if (scoring.combo > scoring.bestCombo) {
    scoring.bestCombo = scoring.combo;
  }
  scoring.comboTimer = scoring.comboMaxTime;

  const comboFactor = 1 + Math.max(0, scoring.combo - 1) * SCORING_TUNING.comboBonusPerStep;
  const totalPoints = Math.round(baseSum * comboFactor);

  addPoints(scoring, totalPoints);
  scoring.waveDeliveries += deliveredCount;
  scoring.totalDeliveries += deliveredCount;
  scoring.lastDeliveryPoints = totalPoints;

  return {
    points: totalPoints,
    stackBonus: peakMultiplier,
    combo: scoring.combo,
  };
}

export function awardNearMissBonus(scoring) {
  const bonus = SCORING_TUNING.nearMissBonus;
  addPoints(scoring, bonus);
  return bonus;
}

export function applyParcelExpiryPenalty(scoring) {
  scoring.waveExpiredParcel = true;
  scoring.combo = 0;
  scoring.comboTimer = 0;
  addPoints(scoring, -SCORING_TUNING.expiryPenalty);
  return SCORING_TUNING.expiryPenalty;
}

export function applyDecoyBreakPenalty(scoring) {
  addPoints(scoring, -SCORING_TUNING.decoyPenalty);
  return SCORING_TUNING.decoyPenalty;
}

export function recordLifeLost(scoring) {
  scoring.waveLostLife = true;
  scoring.combo = 0;
  scoring.comboTimer = 0;
}

export function awardWaveClearBonuses(scoring, isRushWave) {
  const isPerfect = !scoring.waveLostLife && !scoring.waveExpiredParcel;
  let perfectBonus = 0;
  let rushBonus = 0;
  if (isPerfect) {
    perfectBonus = SCORING_TUNING.perfectWaveBonus;
    scoring.perfectWaves += 1;
    addPoints(scoring, perfectBonus);
  }
  if (isRushWave) {
    rushBonus = SCORING_TUNING.rushClearBonus;
    addPoints(scoring, rushBonus);
  }
  return {
    isPerfect,
    perfectBonus,
    rushBonus,
    totalBonus: perfectBonus + rushBonus,
  };
}

export function updateComboTimer(scoring, dt) {
  if (scoring.combo <= 0) return;
  scoring.comboTimer -= dt;
  if (scoring.comboTimer <= 0) {
    scoring.combo = 0;
    scoring.comboTimer = 0;
  }
}
