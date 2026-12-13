// 36 skill bases x 4 rarities = 144 skills; 24 relic bases x 4 = 96 relics.
// Every generated entry has real numbers and is used by units / the shop.
const BASES = [
  ['Volley', 'ranged', 6, 'damage'], ['Cleave', 'melee', 5, 'damage'], ['Firebrand', 'magic', 7, 'burn'],
  ['Frostbite', 'magic', 5, 'slow'], ['Mend', 'heal', 9, 'heal'], ['Bulwark', 'tank', 8, 'shield'],
  ['Rally', 'support', 3, 'inspire'], ['Poison Dart', 'ranged', 4, 'poison'], ['Stun Blow', 'melee', 4, 'stun'],
  ['Piercing Shot', 'ranged', 8, 'damage'], ['Whirlwind', 'melee', 6, 'damage'], ['Meteor', 'magic', 11, 'burn'],
  ['Renewal', 'heal', 13, 'heal'], ['Aegis', 'tank', 12, 'shield'], ['War Chant', 'support', 4, 'inspire'],
  ['Acid Flask', 'magic', 6, 'poison'], ['Hamstring', 'melee', 5, 'slow'], ['Snipe', 'ranged', 10, 'damage'],
  ['Charge', 'cavalry', 8, 'damage'], ['Trample', 'cavalry', 6, 'stun'], ['Thorn Lash', 'magic', 6, 'poison'],
  ['Sunbeam', 'magic', 9, 'damage'], ['Second Wind', 'heal', 7, 'heal'], ['Iron Wall', 'tank', 10, 'shield'],
  ['Banner Wave', 'support', 5, 'inspire'], ['Bomb Toss', 'magic', 9, 'burn'], ['Falcon Dive', 'ranged', 7, 'damage'],
  ['Duelist Flourish', 'melee', 9, 'damage'], ['Grave Chill', 'magic', 7, 'slow'], ['Holy Nova', 'heal', 8, 'damage'],
  ['Shield Bash', 'tank', 6, 'stun'], ['Arrow Rain', 'ranged', 8, 'damage'], ['Ember Nova', 'magic', 10, 'burn'],
  ['Lance Break', 'cavalry', 10, 'damage'], ['Quiet Knife', 'melee', 11, 'damage'], ['Ledger Seal', 'support', 6, 'shield'],
];
export const RARITIES = [
  { name: '', mult: 1, color: '#5a6b4f' }, { name: 'Bright ', mult: 1.4, color: '#1d7a8c' },
  { name: 'Gilded ', mult: 1.9, color: '#b8860b' }, { name: 'Legendary ', mult: 2.6, color: '#c2185b' },
];
export const SKILLS = BASES.flatMap(([name, role, power, effect], bi) =>
  RARITIES.map((r, ri) => ({
    id: bi * 4 + ri, base: name, name: r.name + name, role, effect, rarity: ri, color: r.color,
    power: Math.round(power * r.mult), cooldown: 2 + (bi % 3), range: role === 'melee' || role === 'cavalry' || role === 'tank' ? 1 : 3,
  })));
const RELIC_BASES = ['Sun Coin', 'Thorn Charm', 'Iron Acorn', 'Tide Pearl', 'Ember Lens', 'Frost Sigil', 'Banner Thread', 'Quarry Heart', 'Mist Veil', 'Lantern Oil', 'Star Chart', 'Oath Ring', 'Falcon Bell', 'Grove Seed', 'Ash Crown', 'Rune Chisel', 'Wind Boots', 'Stone Skin', 'Ledger Page', 'Dawn Feather', 'Marsh Lantern', 'Steppe Spur', 'Shrine Key', 'Last Banner Cloth'];
export const RELICS = RELIC_BASES.flatMap((name, bi) => RARITIES.map((r, ri) => ({
  id: bi * 4 + ri, name: r.name + name, rarity: ri, color: r.color,
  atk: ri + (bi % 3 === 0 ? 1 : 0), def: ri > 1 ? 1 : 0, hp: ri * 3,
  price: 30 + ri * 45 + bi * 2, note: ['+1 damage', '+damage, +3 HP', '+damage, +1 armour', 'a company treasure'][ri],
})));
export const FEATS = ['First Banner Banked', 'Press On Thrice', 'No One Left Behind', 'Captain Felled', 'Shrinekeeper', 'Rain Victor', 'Ember Victor', 'Dawn Victor', 'Ten Fields Cleared', 'Twenty Fields Cleared', 'Legend Recruited', 'Full Company', 'Flawless Field', 'Last Stand Won', 'Valor 500 Banked', 'Valor 2000 Banked', 'Three Shrines in a Day', 'Medic of the Year', 'Volley Master', 'Wall Breaker', 'Ascension I Cleared', 'Ascension II Cleared', 'Ascension III Cleared', 'Codex Half Read', 'Codex Complete', 'Memorial Keeper', 'Rich Company', 'Poor and Proud', 'Turn-Par Beat', 'Underdog Win', 'All Conditions Won', 'Six Commanders Met', 'Relic Collector', 'Skill Collector', 'The Ledger Balances', 'Sunbanner Eternal']
  .map((name, i) => ({ id: i, name, goal: [1, 3, 1, 1, 2, 1, 1, 1, 10, 20, 1, 8, 1, 1, 500, 2000, 3, 10, 10, 5, 1, 1, 1, 72, 144, 3, 1000, 1, 5, 1, 3, 6, 12, 20, 1, 1][i] }));
