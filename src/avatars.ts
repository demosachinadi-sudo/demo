export interface AvatarPreset {
  id: string;
  name: string;
  svgData: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'cyber_cat',
    name: 'Cyber Cat',
    svgData: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="g1" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="%23ff9a9e"/><stop offset="100%" stop-color="%23fecfef"/></radialGradient></defs><circle cx="50" cy="50" r="48" fill="url(%23g1)" stroke="%23ffffff" stroke-width="2"/><text x="50" y="58" font-size="46" text-anchor="middle">🐱</text></svg>`
  },
  {
    id: 'laser_fox',
    name: 'Laser Fox',
    svgData: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="g2" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="%23f6d365"/><stop offset="100%" stop-color="%23fda085"/></radialGradient></defs><circle cx="50" cy="50" r="48" fill="url(%23g2)" stroke="%23ffffff" stroke-width="2"/><text x="50" y="58" font-size="46" text-anchor="middle">🦊</text></svg>`
  },
  {
    id: 'speed_runner',
    name: 'Speed Runner',
    svgData: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="g3" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="%2384fab0"/><stop offset="100%" stop-color="%238fd3f4"/></radialGradient></defs><circle cx="50" cy="50" r="48" fill="url(%23g3)" stroke="%23ffffff" stroke-width="2"/><text x="50" y="58" font-size="46" text-anchor="middle">⚡</text></svg>`
  },
  {
    id: 'cosmic_astro',
    name: 'Cosmic Astro',
    svgData: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="g4" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="%23a1c4fd"/><stop offset="100%" stop-color="%23c2e9fb"/></radialGradient></defs><circle cx="50" cy="50" r="48" fill="url(%23g4)" stroke="%23ffffff" stroke-width="2"/><text x="50" y="58" font-size="46" text-anchor="middle">🧑‍🚀</text></svg>`
  },
  {
    id: 'tap_wizard',
    name: 'Tap Wizard',
    svgData: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="g5" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="%23cfd9df"/><stop offset="100%" stop-color="%23e2ebf0"/></radialGradient></defs><circle cx="50" cy="50" r="48" fill="url(%23g5)" stroke="%23ffffff" stroke-width="2"/><text x="50" y="58" font-size="46" text-anchor="middle">🧙‍♂️</text></svg>`
  },
  {
    id: 'retro_gamer',
    name: 'Retro Gamer',
    svgData: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="g6" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="%23fbc2eb"/><stop offset="100%" stop-color="%23a6c1ee"/></radialGradient></defs><circle cx="50" cy="50" r="48" fill="url(%23g6)" stroke="%23ffffff" stroke-width="2"/><text x="50" y="58" font-size="46" text-anchor="middle">🎮</text></svg>`
  }
];
