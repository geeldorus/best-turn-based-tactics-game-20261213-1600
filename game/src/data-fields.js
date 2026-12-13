// 48 named battlefields (12 regions x 4 fields) x 3 conditions = 144 forms,
// laid out by 8 seeded terrain generators. Every form is playable.
const REGIONS = [
  ['Sunmeadow', '#bfe38a', '#a8d874', 'meadow'], ['Pinewatch', '#a9d69a', '#8fc47e', 'forest'],
  ['Amber Ford', '#cfe39a', '#b5d67e', 'river'], ['Cinder Vale', '#e8cf9a', '#dcb878', 'ember'],
  ['Mistral Coast', '#b7dfc9', '#97cdb2', 'coast'], ['Thorn Hollow', '#b9d98f', '#9cc873', 'thorn'],
  ['Gilded Steppe', '#e6dd9b', '#d8cb7d', 'steppe'], ['Frostgarden', '#cfe8dd', '#aed6c4', 'frost'],
  ['Lantern Marsh', '#b5ddb0', '#93c98f', 'marsh'], ['High Banner', '#c9e29b', '#abd07c', 'highland'],
  ['Ochre Quarry', '#e3d3a3', '#d3bd83', 'quarry'], ['Starfall Plain', '#c2e0a8', '#a3cd88', 'plain'],
];
const FIELD_KINDS = ['Crossing', 'Shrinefield', 'Ambush Hollow', 'Last Banner'];
export const CONDITIONS = [
  { id: 'dawn', name: 'Dawn', note: '+1 move for all', move: 1, hit: 0, dmg: 0 },
  { id: 'rain', name: 'Rain', note: 'archers -15% hit, fire fizzles', move: 0, hit: -15, dmg: 0 },
  { id: 'ember', name: 'Emberwind', note: '+2 damage, burn spreads', move: 0, hit: 0, dmg: 2 },
];
export const GENERATORS = ['Riverbend', 'Twin Hills', 'Forest Wall', 'Shrine Ring', 'Broken Bridge', 'Thorn Maze', 'Open Charge', 'Quarry Steps'];
export const FIELDS = [];
REGIONS.forEach(([region, light, dark, biome], r) => {
  FIELD_KINDS.forEach((kind, k) => {
    const i = r * 4 + k;
    FIELDS.push({
      id: i, name: `${region} ${kind}`, region, kind, biome, light, dark,
      tier: 1 + Math.floor(i / 8), generator: GENERATORS[i % 8],
      foes: 5 + Math.floor(i / 6), reward: 60 + i * 9, par: 6 + (i % 5),
      objective: ['Rout the company', 'Seize both shrines', 'Fell the captain', 'Hold the banner 6 turns'][k],
    });
  });
});
export const fieldForm = (field, condIdx) => ({
  ...field, cond: CONDITIONS[condIdx % 3],
  formName: `${field.name} · ${CONDITIONS[condIdx % 3].name}`,
  seed: 1000 + field.id * 37 + condIdx * 101,
});
export const FIELD_FORMS = FIELDS.flatMap((f) => CONDITIONS.map((_, c) => fieldForm(f, c)));
