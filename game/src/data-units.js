// 32 classes x 4 ranks = 128 unit forms, each with real stats, weapon,
// movement, range and a signature skill family. 12 named commanders.
const CLASSES = [
  // name, hp, atk, def, move, range, weapon, color, role
  ['Banner Knight', 34, 11, 5, 4, 1, 'sword', '#e4572e', 'melee'], ['Sun Archer', 24, 10, 2, 4, 3, 'bow', '#f2a007', 'ranged'],
  ['Pike Warden', 32, 9, 6, 3, 2, 'pike', '#2a9d8f', 'melee'], ['Ember Mage', 22, 13, 1, 3, 3, 'staff', '#d1495b', 'magic'],
  ['Field Medic', 25, 5, 3, 4, 2, 'cross', '#ef476f', 'heal'], ['Thorn Ranger', 26, 10, 3, 5, 3, 'bow', '#588157', 'ranged'],
  ['Quarry Brute', 42, 12, 4, 3, 1, 'hammer', '#8d6e63', 'melee'], ['Mist Duelist', 27, 12, 3, 5, 1, 'rapier', '#4361ee', 'melee'],
  ['Lantern Bearer', 26, 7, 3, 4, 2, 'lantern', '#ffb703', 'support'], ['Frost Warden', 28, 10, 4, 3, 3, 'staff', '#48cae4', 'magic'],
  ['Steppe Rider', 30, 11, 3, 6, 1, 'lance', '#bc6c25', 'cavalry'], ['Marsh Alchemist', 24, 11, 2, 4, 2, 'flask', '#70e000', 'magic'],
  ['Shield Sister', 36, 8, 7, 3, 1, 'shield', '#7209b7', 'tank'], ['Star Slinger', 23, 9, 2, 5, 3, 'sling', '#f72585', 'ranged'],
  ['Oath Chanter', 26, 6, 3, 4, 2, 'bell', '#ffd60a', 'support'], ['Cinder Sapper', 25, 12, 2, 4, 2, 'bomb', '#fb8500', 'magic'],
  ['Grove Druid', 27, 9, 3, 4, 3, 'staff', '#40916c', 'heal'], ['Iron Falconer', 25, 10, 3, 5, 3, 'falcon', '#577590', 'ranged'],
  ['Dawn Paladin', 35, 11, 6, 4, 1, 'sword', '#ffbe0b', 'melee'], ['Night Scout', 24, 11, 2, 6, 2, 'dagger', '#3a0ca3', 'melee'],
  ['Tide Spearman', 30, 10, 4, 4, 2, 'pike', '#0077b6', 'melee'], ['Ash Crossbow', 25, 12, 2, 3, 4, 'crossbow', '#6d6875', 'ranged'],
  ['Banner Herald', 26, 7, 3, 5, 2, 'banner', '#e63946', 'support'], ['Stone Golem', 48, 13, 8, 2, 1, 'fist', '#8a817c', 'tank'],
  ['Wind Dancer', 24, 11, 2, 6, 1, 'fans', '#90e0ef', 'melee'], ['Plague Doctor', 25, 10, 3, 4, 2, 'flask', '#606c38', 'magic'],
  ['Royal Lancer', 33, 12, 5, 6, 2, 'lance', '#9d0208', 'cavalry'], ['Rune Smith', 29, 9, 5, 3, 2, 'hammer', '#5e548e', 'support'],
  ['Thorn Knight', 33, 10, 6, 4, 1, 'sword', '#386641', 'melee'], ['Sky Archer', 23, 11, 2, 5, 4, 'bow', '#4cc9f0', 'ranged'],
  ['Ember Cleric', 27, 8, 4, 4, 2, 'cross', '#ff8500', 'heal'], ['Banner Captain', 36, 12, 6, 4, 2, 'sword', '#d90429', 'melee'],
];
export const RANKS = [
  { name: 'Recruit', hp: 0, atk: 0, def: 0, cost: 40 },
  { name: 'Veteran', hp: 6, atk: 2, def: 1, cost: 90 },
  { name: 'Elite', hp: 13, atk: 4, def: 2, cost: 170 },
  { name: 'Legend', hp: 22, atk: 7, def: 4, cost: 320 },
];
export const UNIT_FORMS = CLASSES.flatMap(([name, hp, atk, def, move, range, weapon, color, role], ci) =>
  RANKS.map((rank, ri) => ({
    id: ci * 4 + ri, classIdx: ci, rankIdx: ri, name: `${rank.name} ${name}`, className: name,
    hp: hp + rank.hp, atk: atk + rank.atk, def: def + rank.def, move, range, weapon, color, role,
    cost: rank.cost + ci * 2,
  })));
export const COMMANDERS = [
  { name: 'Mira Sunbanner', title: 'Captain of the Ledger', classIdx: 31, trait: 'Adjacent allies +2 damage', side: 'you' },
  { name: 'Tomas Reed', title: 'the Unbanked', classIdx: 10, trait: 'Press-on bonus +10%', side: 'you' },
  { name: 'Sister Vale', title: 'Keeper of Shrines', classIdx: 30, trait: 'Shrines heal 6', side: 'you' },
  { name: 'Old Fenwick', title: 'Quarry General', classIdx: 6, trait: 'Walls cost him nothing', side: 'you' },
  { name: 'Ilsa Thorn', title: 'Ranger of the Hollow', classIdx: 5, trait: 'Forest is home: +20% hit', side: 'you' },
  { name: 'Pell the Bell', title: 'Chanter of Dawn', classIdx: 14, trait: 'First strike each turn inspires', side: 'you' },
  { name: 'Captain Vex', title: 'the Toll-Taker', classIdx: 31, trait: 'Steals 15 unbanked valor a turn', side: 'foe' },
  { name: 'Madame Cinder', title: 'Emberwind Witch', classIdx: 3, trait: 'Burns spread to neighbours', side: 'foe' },
  { name: 'Brother Grasp', title: 'the Collector', classIdx: 23, trait: 'Fallen foes rise once at 8 HP', side: 'foe' },
  { name: 'The Pale Falconer', title: 'Eye of the Steppe', classIdx: 17, trait: 'Sees through forest cover', side: 'foe' },
  { name: 'Queen Ashveil', title: 'Last Banner', classIdx: 18, trait: 'Guards never break', side: 'foe' },
  { name: 'Little Ruin', title: 'Sapper of Quarries', classIdx: 15, trait: 'Bombs crack cover', side: 'foe' },
];
export const NAMES_YOU = ['Ada', 'Bram', 'Cleo', 'Dain', 'Esme', 'Fenn', 'Gwen', 'Hollis', 'Ivo', 'Juno', 'Kit', 'Lark', 'Moss', 'Nia', 'Orin', 'Pia', 'Quill', 'Rue', 'Sable', 'Tarn', 'Uma', 'Viggo', 'Wren', 'Yara'];
export const NAMES_FOE = ['Vex', 'Marrow', 'Cinder', 'Grasp', 'Hollow', 'Soot', 'Ruin', 'Thistle', 'Gore', 'Pale', 'Ash', 'Toll', 'Brine', 'Crake', 'Dusk', 'Ember', 'Fang', 'Gloam', 'Hex', 'Iron', 'Jackal', 'Kite', 'Loam', 'Murk'];
