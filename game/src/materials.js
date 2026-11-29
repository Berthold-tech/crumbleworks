// Material definitions: what every part is made of — mass, grip, bounce, colour
// and how it looks. The physics engine reads mass/friction/restitution; the
// renderer reads the texture keys. Nothing here is downloaded: all art is drawn.
import { PALETTE } from './config.js';

export const MATERIALS = {
  wood: {
    name: 'Pine plank', density: 1.0, friction: 0.55, restitution: 0.08,
    fill: PALETTE.wood, dark: PALETTE.woodDark, light: PALETTE.woodLight,
    texture: 'grain', breakStrain: 0.28,
  },
  steel: {
    name: 'Steel beam', density: 1.6, friction: 0.35, restitution: 0.05,
    fill: PALETTE.steel, dark: PALETTE.steelDark, light: PALETTE.steelLight,
    texture: 'rivet', breakStrain: 0.22,
  },
  concrete: {
    name: 'Concrete block', density: 2.2, friction: 0.7, restitution: 0.02,
    fill: PALETTE.concrete, dark: PALETTE.concreteDark, light: '#c4bcb2',
    texture: 'speckle', breakStrain: 0.08,
  },
  crate: {
    name: 'Supply crate', density: 1.1, friction: 0.6, restitution: 0.1,
    fill: PALETTE.crate, dark: PALETTE.crateDark, light: '#ffe27a',
    texture: 'cross', breakStrain: 0.22,
  },
  cargo: {
    name: 'Cargo Crate', density: 1.3, friction: 0.6, restitution: 0.08,
    fill: PALETTE.cargo, dark: '#a87e00', light: '#ffe27a',
    texture: 'cargo', breakStrain: 0.22,
  },
  wheel: {
    name: 'Wheel', density: 1.4, friction: 0.9, restitution: 0.25,
    fill: PALETTE.wheel, dark: '#171412', light: PALETTE.wheelHub,
    texture: 'hub', breakStrain: 0.3,
  },
  ball: {
    name: 'Iron ball', density: 1.8, friction: 0.3, restitution: 0.45,
    fill: '#5b6b7d', dark: '#333e4c', light: '#9fb2c6',
    texture: 'shine', breakStrain: 0.3,
  },
  sand: {
    name: 'Sand', density: 0.7, friction: 0.8, restitution: 0.0,
    fill: '#e0b96f', dark: '#b98f4a', light: '#f2d492',
    texture: 'dot', breakStrain: 0.3,
  },
  balloon: {
    name: 'Balloon', density: 0.12, friction: 0.2, restitution: 0.3,
    fill: PALETTE.balloon, dark: PALETTE.balloonDark, light: '#ff8aa5',
    texture: 'balloon', breakStrain: 0.3,
  },
  bomb: {
    name: 'Bomb', density: 1.5, friction: 0.4, restitution: 0.2,
    fill: PALETTE.bomb, dark: '#0f0f14', light: '#4a4a58',
    texture: 'bomb', breakStrain: 0.3,
  },
  rope: {
    name: 'Rope', density: 0.25, friction: 0.5, restitution: 0.0,
    fill: PALETTE.rope, dark: '#b8a67e', light: '#fff3d0',
    texture: 'rope', breakStrain: 0.35,
  },
};

/** Look a material up by id; unknown ids fall back to plain wood. */
export function materialOf(id) {
  return MATERIALS[id] ?? MATERIALS.wood;
}

/** The integrity colour for a strain value: green, through amber, to red. */
export function strainColour(strain) {
  if (strain < 0.05) return PALETTE.integrityGood;
  if (strain < 0.11) return PALETTE.integrityWarn;
  return PALETTE.integrityBad;
}

/** Every material id, for the spawn menu and the shot stager. */
export function materialIds() {
  return Object.keys(MATERIALS);
}
