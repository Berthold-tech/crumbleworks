// CRUMBLEWORKS configuration: the logical playfield, the fixed step, gravity,
// the sunset-industrial palette, every toolbar tool and the three challenges.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const GRAVITY = 1400;
export const GRID = 20;
export const TOOLBAR_HEIGHT = 64;
export const PLAY_TOP = 56;

// The cliff: left yard ends here, the right platform starts there, the gap is the test.
export const GAP_LEFT = 430;
export const GAP_RIGHT = 850;
export const GROUND_Y = 620;
export const TARGET_ZONE = { x: 990, y: 560, w: 190, h: 60 };
export const STAR_BEAM = { x: 300, y: 110, r: 26 };

export const PALETTE = {
  skyTop: '#2b1d4e', skyMid: '#c65a3c', skyLow: '#f2a65e',
  sun: '#ffd98a', cloud: '#f7c9a8',
  ground: '#5c4a3a', groundTop: '#8a6f52', groundDark: '#3d2f24',
  cliff: '#4a3428', gapGlow: '#ff7a3c',
  wood: '#b07a3f', woodDark: '#7d5426', woodLight: '#d9a05b',
  steel: '#7f8ea3', steelDark: '#4d5a6e', steelLight: '#b9c6d6',
  concrete: '#9a938a', concreteDark: '#6e6860',
  crate: '#f5c518', crateDark: '#b98f0a', cargo: '#ffd21f',
  wheel: '#2e2a26', wheelHub: '#c9c2b8',
  rope: '#e8dcc0', balloon: '#e84a6f', balloonDark: '#a92c4c',
  bomb: '#23232b', bombFuse: '#ffcf3f',
  toolbar: '#241d2e', toolbarEdge: '#4a3a5e', hud: '#fff6e8',
  integrityGood: '#4ade80', integrityWarn: '#facc15', integrityBad: '#ef4444',
  banner: '#ffd21f', dust: '#d8c9a8',
};

export const TOOL_LIST = [
  { id: 'select', label: 'Select', key: '1', hint: 'Drag parts, fling them' },
  { id: 'beam', label: 'Beam', key: '2', hint: 'Drag: steel beam + joints' },
  { id: 'plank', label: 'Plank', key: '3', hint: 'Drag: wooden plank' },
  { id: 'wheel', label: 'Wheel', key: '4', hint: 'Click: drop a wheel' },
  { id: 'rope', label: 'Rope', key: '5', hint: 'Drag: rope line' },
  { id: 'ball', label: 'Ball', key: '6', hint: 'Click: drop a ball' },
  { id: 'crate', label: 'Crate', key: '7', hint: 'Click: drop a crate' },
  { id: 'balloon', label: 'Balloon', key: '8', hint: 'Click: floating balloon' },
  { id: 'bomb', label: 'Bomb', key: '9', hint: 'Click: timed bomb' },
  { id: 'wreck', label: 'Wrecker', key: '0', hint: 'Click: swinging wrecker' },
  { id: 'quake', label: 'Quake', key: 'Q', hint: 'Shake the whole yard' },
  { id: 'eraser', label: 'Eraser', key: 'E', hint: 'Click: remove a part' },
];

export const CHALLENGES = {
  span: {
    id: 'span', name: 'SPAN THE GAP',
    goal: 'Bridge the gap and get the Cargo Crate onto the gold target pad.',
    points: 1240,
  },
  tower: {
    id: 'tower', name: 'TOWER TO THE STAR',
    goal: 'Stack a tower up to the Star Beam, then Break Test it.',
    points: 860,
  },
  free: {
    id: 'free', name: 'FREE YARD',
    goal: 'No rules. Spawn parts, fling them, break things.',
    points: 0,
  },
};

export const BEST_KEY = 'crumbleworks-best';
export const MAX_PARTICLES = 420;
export const MAX_BODIES = 90;
export const SHOT_SEED = 7;
