// Every tuning number and colour of Upfall Isle in one place: the shape of the hanging island,
// the block kinds, the walker's body and the sky around it. Tiles are the unit of length and
// seconds the unit of time.

/** The fixed simulation step; the loop runs the world in these slices. */
export const STEP = 1 / 60;
/** The drawing surface; the canvas is letterboxed into the window by CSS. */
export const VIEW = { width: 1280, height: 720 };
/** One tile on screen, in pixels. */
export const TILE = 24;

/**
 * The world in tiles. The island hangs from the upper sky: rows 0-5 are open air, the slab's
 * crown starts at row 6, and its rolling underside sits around row 16, leaving the whole lower
 * sky (down to the bottom) for hanging builds and the floating shards the sky-gems sit in.
 */
export const WORLD = {
  width: 104,
  height: 64,
  islandLeft: 2,
  islandRight: 101,
  crown: 6,
  surfaceBase: 16,
  surfaceMin: 13,
  surfaceMax: 20,
};

/** The goal: bring home every sky-gem. Three sleep in the island, three in shards below. */
export const GEMS = 6;
/** How many of the gems are buried in the island itself. */
export const ISLAND_GEMS = 3;
/** Every this many seconds a loose block with open sky above it drifts up one tile: the twist. */
export const DRIFT_EVERY = 0.16;

export const AIR = 0;
export const SKYROOT = 1;
export const MOSSLOAM = 2;
export const LOAM = 3;
export const SLATE = 4;
export const DRIFTTUFF = 5;
export const SKYGEM = 6;

/**
 * Each block kind: its name, its two-tone colour, whether it stops the walker, whether it drifts
 * upward when nothing holds it down, whether it can be mined, and what it leaves in the pack.
 */
export const BLOCKS = [
  { name: 'Air', base: null, fleck: null, solid: false, loose: false, mine: false, drop: AIR },
  { name: 'Skyroot', base: '#241d38', fleck: '#372c52', solid: true, loose: false, mine: false, drop: AIR },
  { name: 'Mossloam', base: '#3c7a61', fleck: '#5aa583', solid: true, loose: false, mine: true, drop: LOAM },
  { name: 'Loam', base: '#6b4b3b', fleck: '#8a6552', solid: true, loose: false, mine: true, drop: LOAM },
  { name: 'Slate', base: '#455873', fleck: '#5f7896', solid: true, loose: false, mine: true, drop: SLATE },
  { name: 'Drifttuff', base: '#c3ab74', fleck: '#e2d19b', solid: true, loose: true, mine: true, drop: DRIFTTUFF },
  { name: 'Skygem', base: '#ff6fd8', fleck: '#ffe2f7', solid: true, loose: false, mine: true, drop: SKYGEM },
];

/** The pack the walker carries to build with, in hotbar order (keys 1 to 3). */
export const HOTBAR = [LOAM, SLATE, DRIFTTUFF];

export const PLAYER = {
  width: 0.8,
  height: 1.8,
  speed: 6.4,
  kick: 17.5, // the downward push-off from a ceiling; gravity then lifts the walker back
  gravity: 27,
  maxRise: 24,
  reach: 4.6,
};

/** Colours of everything that is not a block. */
export const PALETTE = {
  skyTop: '#050b18',
  skyMid: '#0b2136',
  skyLow: '#123449',
  skyGlow: '#2a6b74',
  star: '#d9f2ff',
  moon: '#f2e7c4',
  moonShade: '#cdbf9a',
  ring: '#9fb7c9',
  islandRim: '#1a2a3a',
  walkerCloak: '#7fe3c4',
  walkerCloakDark: '#3f9d85',
  walkerSkin: '#f2c9a1',
  walkerScarf: '#ff9366',
  walkerGoggles: '#12212e',
  walkerLamp: '#ffe9a8',
  aim: '#f7fffe',
  aimBad: '#ff7a72',
  ink: '#eaf7ff',
  dim: '#93aec0',
  panel: 'rgba(6, 16, 27, 0.72)',
  panelEdge: 'rgba(140, 219, 220, 0.35)',
  gemGlow: '#ff7fdc',
  drift: '#e6d6a4',
};

export const BEST_KEY = 'upfall-isle-best';
export const DEFAULT_SEED = 7;
