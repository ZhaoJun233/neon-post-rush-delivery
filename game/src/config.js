export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

export const HUD_HEIGHT = 126;

export const ARENA = {
  left: 76,
  top: 150,
  right: CANVAS_WIDTH - 76,
  bottom: CANVAS_HEIGHT - 44,
  width: CANVAS_WIDTH - 152,
  height: CANVAS_HEIGHT - 194,
  cornerCut: 26,
  gridStep: 56,
};

export const PALETTE = {
  skyTop: '#050818',
  skyBottom: '#130f2e',
  cityFar: '#0b1026',
  cityNear: '#101633',
  floorBase: '#0b1126',
  floorCenter: '#121a38',
  floorGrid: 'rgba(104, 140, 255, 0.11)',
  floorBorder: '#3b4e8c',
  floorRimGlow: 'rgba(66, 214, 255, 0.22)',
  courierBody: '#fff8ec',
  courierTrim: '#2dd4bf',
  courierCore: '#0d2233',
  sentinelBody: '#ff1e56',
  sentinelEdge: '#ff6699',
  sentinelCore: '#210412',
  sentinelEye: '#ffe66d',
  warnSafe: '#2dd4bf',
  warnCaution: '#fbbf24',
  warnDanger: '#ff244e',
  hudText: '#ffffff',
  hudGold: '#ffe14d',
  hudMuted: '#a6b6e0',
  hudOutline: '#060916',
  decoyFill: '#8b95a8',
  decoyGlow: '#cbd5e1',
  decoyCore: '#1e2430',
};

export const CHANNELS = [
  {
    id: 'coral',
    name: 'CORAL',
    shape: 'circle',
    color: '#ff4d6d',
    glow: '#ff85a1',
    dark: '#4a0b1d',
  },
  {
    id: 'amber',
    name: 'AMBER',
    shape: 'triangle',
    color: '#ffbe0b',
    glow: '#ffe066',
    dark: '#4a3102',
  },
  {
    id: 'green',
    name: 'GREEN',
    shape: 'square',
    color: '#2ee87c',
    glow: '#7bf7b0',
    dark: '#073b1d',
  },
  {
    id: 'cyan',
    name: 'CYAN',
    shape: 'diamond',
    color: '#22d3ee',
    glow: '#80ecfa',
    dark: '#063340',
  },
];

export const COURIER_TUNING = {
  radius: 21,
  baseSpeed: 375,
  stackSpeedPenalty: [1.0, 0.92, 0.84, 0.76],
  acceleration: 3100,
  friction: 8.6,
  maxStack: 3,
  dashSpeed: 880,
  dashDuration: 0.19,
  dashCooldown: 1.15,
  invulnerableDuration: 2.1,
  startingLives: 3,
  warningSafeDistance: 270,
  warningDangerDistance: 155,
  nearMissDistance: 74,
};

export const PARCEL_TUNING = {
  radius: 19,
  pickupRadius: 42,
  baseDuration: 15.5,
  minDuration: 8.2,
  rushDuration: 9.8,
  decoyDuration: 11.5,
  safeCourierMargin: 150,
  edgeMargin: 86,
  minParcelSpacing: 95,
};

export const GATE_TUNING = {
  span: 154,
  thickness: 28,
  deliveryDepth: 46,
  slideSpeed: 98,
  slidePadding: 115,
};

export const SENTINEL_TUNING = {
  radius: 24,
  hitRadius: 34,
  baseSpeed: 138,
  speedPerWave: 14,
  maxSpeed: 285,
  entryWarningSeconds: 1.0,
  dashBoostDuration: 1.35,
  dashBoostFactor: 1.48,
  dashReactRange: 275,
};

export const SCORING_TUNING = {
  baseDelivery: 100,
  stackMultipliers: [1, 2, 3],
  comboWindowSeconds: 5.4,
  comboBonusPerStep: 0.25,
  nearMissBonus: 150,
  perfectWaveBonus: 1000,
  rushClearBonus: 1500,
  expiryPenalty: 50,
  decoyPenalty: 75,
};

export const WAVE_TIMING = {
  clearDuration: 2.35,
  slowMoDuration: 0.65,
  slowMoScale: 0.28,
  bannerDuration: 2.5,
};

export const TWIST_CATALOG = [
  {
    id: 'turbo_sentinels',
    title: 'TWIST: TURBO PATROLS',
    subtitle: 'SENTINELS ACCELERATE ACROSS THE ROOFTOP',
  },
  {
    id: 'dash_hunters',
    title: 'TWIST: DASH REACTIVE SENTINELS',
    subtitle: 'SENTINELS SURGE WHEN YOU DASH NEARBY',
  },
  {
    id: 'short_timers',
    title: 'TWIST: SHORT FUSE PARCELS',
    subtitle: 'PARCEL TIMERS DRAIN FASTER — ROUTE CLEANLY',
  },
  {
    id: 'decoy_parcels',
    title: 'TWIST: GLITCH DECOYS',
    subtitle: 'GREY PARCELS BREAK STACK BONUS — DASH TO DROP',
  },
  {
    id: 'gate_swap',
    title: 'TWIST: GATE REWIRE',
    subtitle: 'DELIVERY GATES SWAPPED COLORS FOR THIS WAVE',
  },
];

export const FONTS = {
  display: '"DejaVu Sans", "Liberation Sans", sans-serif',
  mono: '"DejaVu Sans Mono", "Liberation Mono", monospace',
};
