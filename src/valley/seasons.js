// 专注山谷：这些颜色是线性空间下的颜料，光照和雾仍由时刻决定。
export const SEASONS = ['春', '夏', '秋', '冬'];
export const DEFAULT_SEASON = '夏';

const PAINT = {
  春: {
    id: 1, grass: [0.83, 1, 1.95, -0.13], meadow: [1.14, 1.04, 0.87],
    flowers: [0.98, 0.54, 0.73],
    shade: [0.046, 0.17, 0.1], sun: [0.31, 0.55, 0.16],
    accentShade: [0.48, 0.25, 0.33], accentSun: [0.98, 0.74, 0.79],
    air: 0.54,
  },
  夏: {
    id: 0, grass: [1, 1, 1, 0], meadow: [1, 1, 1],
    flowers: [0.88, 0.76, 0.7],
    shade: [0, 0, 0], sun: [0, 0, 0],
    accentShade: [0, 0, 0], accentSun: [0, 0, 0],
    air: 0.5,
  },
  秋: {
    id: 2, grass: [0.91, 0.85, 0.19, 0.34], meadow: [1.87, 0.69, 0.56],
    flowers: [0.79, 0.59, 0.26],
    shade: [0.24, 0.1, 0.042], sun: [0.74, 0.41, 0.075],
    accentShade: [0.27, 0.059, 0.045], accentSun: [0.73, 0.24, 0.068],
    air: 0.44,
  },
  冬: {
    id: 3, grass: [0.43, 0.58, 0, 0.5], meadow: [1.16, 0.64, 0.54],
    flowers: [0.88, 0.76, 0.7],
    shade: [0.035, 0.105, 0.097], sun: [0.15, 0.28, 0.24],
    accentShade: [0.26, 0.33, 0.39], accentSun: [0.77, 0.84, 0.87],
    air: 0.62,
  },
};

export function normalizeSeason(season) {
  return SEASONS.includes(season) ? season : DEFAULT_SEASON;
}

export function applySeason(field, fluff, season) {
  const paint = PAINT[season];
  const u = field.uniforms;
  u.uPlantSeason.value = paint.id;
  u.uSeasonGrass.value.fromArray(paint.grass);
  u.uSeasonMeadow.value.fromArray(paint.meadow);
  u.uSeasonFlowers.value.fromArray(paint.flowers);
  u.uCrownShade.value.fromArray(paint.shade);
  u.uCrownSun.value.fromArray(paint.sun);
  u.uCrownAccentShade.value.fromArray(paint.accentShade);
  u.uCrownAccentSun.value.fromArray(paint.accentSun);
  if (fluff) fluff.geometry.instanceCount = Math.round(fluff.geometry.getAttribute('aSeed').count * paint.air);
}
