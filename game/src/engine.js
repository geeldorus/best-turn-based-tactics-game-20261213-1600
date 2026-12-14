// Battle engine: terrain generation, movement, exact damage maths (the PLAN
// line reads these same numbers), status effects, enemy intents and AI.
import { makeRng } from './rng.js';
import { UNIT_FORMS, COMMANDERS, NAMES_YOU, NAMES_FOE } from './data-units.js';
import { SKILLS } from './data-skills.js';

export const COLS = 11, ROWS = 7;
export const TERRAIN = {
  plain: { name: 'Meadow', cost: 1, cover: 0, note: 'open ground' },
  forest: { name: 'Pines', cost: 2, cover: 3, note: 'cover: -3 damage, -20% to be hit' },
  hill: { name: 'Hill', cost: 2, cover: 0, note: '+1 range, +2 damage from here' },
  water: { name: 'Ford', cost: 3, cover: 0, note: 'slow crossing, no cover' },
  wall: { name: 'Ruined wall', cost: 99, cover: 0, note: 'impassable, blocks shots' },
  shrine: { name: 'Banner shrine', cost: 1, cover: 0, note: 'stand here: +25 unbanked valor/turn' },
};
const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function genTerrain(form) {
  const rng = makeRng(form.seed);
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill('plain'));
  const put = (t, n) => { for (let i = 0; i < n; i++) { const x = rng.int(2, COLS - 3), y = rng.int(0, ROWS - 1); if (grid[y][x] === 'plain') grid[y][x] = t; } };
  const g = form.generator;
  if (g === 'Riverbend' || g === 'Broken Bridge') { const x = rng.int(4, 6); for (let y = 0; y < ROWS; y++) grid[y][x] = 'water'; grid[rng.int(1, 5)][x] = 'plain'; put('forest', 5); }
  else if (g === 'Twin Hills' || g === 'Quarry Steps') { put('hill', 8); put('wall', 3); put('forest', 3); }
  else if (g === 'Forest Wall' || g === 'Thorn Maze') { put('forest', 14); put('wall', 2); }
  else if (g === 'Shrine Ring') { put('forest', 5); put('hill', 4); }
  else if (g === 'Open Charge') { put('hill', 3); put('forest', 3); }
  else { put('forest', 7); put('hill', 4); put('water', 3); }
  grid[1][5] = 'shrine'; grid[5][5] = 'shrine';
  for (let y = 0; y < ROWS; y++) { grid[y][0] = 'plain'; grid[y][1] = grid[y][1] === 'wall' ? 'plain' : grid[y][1]; grid[y][COLS - 1] = 'plain'; grid[y][COLS - 2] = grid[y][COLS - 2] === 'wall' ? 'plain' : grid[y][COLS - 2]; }
  return grid;
}

let uid = 1;
export function makeUnit(formIdx, name, side, x, y, opts = {}) {
  const f = UNIT_FORMS[formIdx];
  const skills = SKILLS.filter((s) => s.role === f.role || s.role === 'support');
  const rng = makeRng(formIdx * 91 + name.length * 7 + x);
  const s1 = skills[rng.int(0, Math.min(11, skills.length - 1))];
  const s2 = skills[rng.int(0, skills.length - 1)];
  return {
    uid: uid++, formIdx, name, side, x, y, hp: opts.hp ?? f.hp, maxHp: f.hp,
    atk: f.atk, def: f.def, move: f.move, range: f.range, weapon: f.weapon,
    color: f.color, role: f.role, className: f.className, rankIdx: f.rankIdx,
    skills: [s1, s2], cooldowns: [0, 0], status: {}, acted: false, moved: false,
    commander: opts.commander || null, intent: null, xp: opts.xp || 0, relic: opts.relic || null,
  };
}

export function startBattle(campaign, form) {
  const rng = makeRng(form.seed * 3 + campaign.ascension * 77);
  const terrain = genTerrain(form);
  const units = [];
  campaign.company.filter((c) => c.alive).slice(0, 8).forEach((c, i) => {
    const u = makeUnit(c.formIdx, c.name, 'you', i % 2, Math.min(ROWS - 1, Math.floor(i / 2) * 2 + (i % 2)), { hp: c.hp, commander: c.commander, xp: c.xp, relic: c.relic });
    u.companyId = c.id; units.push(u);
  });
  const foeCmd = COMMANDERS[6 + (form.id % 6)];
  const nFoes = Math.min(9, form.foes + campaign.pressStreak + campaign.ascension);
  for (let i = 0; i < nFoes; i++) {
    const isCmd = i === 0;
    const classIdx = isCmd ? foeCmd.classIdx : rng.int(0, 31);
    const rank = Math.min(3, Math.floor(form.tier / 2) + (rng.chance(0.3) ? 1 : 0) + (isCmd ? 1 : 0));
    const u = makeUnit(classIdx * 4 + rank, isCmd ? foeCmd.name : NAMES_FOE[(form.id * 3 + i) % NAMES_FOE.length], 'foe',
      COLS - 1 - (i % 2), Math.min(ROWS - 1, Math.floor(i / 2) * 2 + (i % 2)), { commander: isCmd ? foeCmd.name : null });
    units.push(u);
  }
  const battle = {
    form, terrain, units, turn: 1, phase: 'you', selected: null, hover: null,
    log: [`${form.formName} — ${form.objective}. ${form.cond.note}.`],
    valor: 0, shrinesHeld: 0, over: null, replay: [], foeCommander: foeCmd,
  };
  computeIntents(battle);
  return battle;
}

export const unitAt = (b, x, y) => b.units.find((u) => u.hp > 0 && u.x === x && u.y === y);
export const alive = (b, side) => b.units.filter((u) => u.hp > 0 && u.side === side);

export function moveRange(b, u) {
  const budget = u.move + b.form.cond.move - (u.status.slow ? 2 : 0);
  const seen = new Map([[key(u.x, u.y), 0]]); const q = [[u.x, u.y, 0]];
  while (q.length) {
    const [x, y, c] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const occ = unitAt(b, nx, ny);
      if (occ && occ.side !== u.side) continue;
      const nc = c + TERRAIN[b.terrain[ny][nx]].cost;
      if (nc > budget) continue;
      if (!seen.has(key(nx, ny)) || seen.get(key(nx, ny)) > nc) { seen.set(key(nx, ny), nc); q.push([nx, ny, nc]); }
    }
  }
  for (const k of [...seen.keys()]) { const [x, y] = k.split(',').map(Number); const o = unitAt(b, x, y); if (o && o !== u) seen.delete(k); }
  return seen;
}

export function attackCalc(b, att, def, skill = null) {
  const onHill = b.terrain[att.y][att.x] === 'hill';
  const cover = TERRAIN[b.terrain[def.y][def.x]].cover;
  let dmg = (skill ? skill.power + Math.floor(att.atk / 2) : att.atk) + b.form.cond.dmg + (onHill ? 2 : 0)
    + (att.status.inspired ? 3 : 0) + (att.relic ? att.relic.atk : 0);
  dmg = Math.max(1, dmg - def.def - cover - (def.status.shield ? 4 : 0) - (def.relic ? def.relic.def : 0));
  let hit = 92 - cover * 7 + (skill ? 4 : 0);
  if (att.range >= 3 || (skill && skill.range >= 3)) hit += b.form.cond.hit;
  if (def.status.slow) hit += 10;
  hit = Math.max(35, Math.min(100, hit));
  const counter = def.hp - dmg > 0 && dist(att, def) <= def.range + (b.terrain[def.y][def.x] === 'hill' ? 1 : 0)
    ? Math.max(1, Math.floor((def.atk - att.def) / 2)) : 0;
  return { dmg, hit, cover, counter, kills: dmg >= def.hp, expected: Math.round(dmg * hit) / 100 };
}

// Objective maths for the PLAN line, read from the same state the win check
// uses: shrines held, distance to the next shrine, turns to survive, par.
export function objectiveLine(b) {
  const parLeft = b.form.par - b.turn;
  const par = parLeft >= 0 ? `par ${b.form.par}: ${parLeft} turn${parLeft === 1 ? '' : 's'} left` : `par ${b.form.par}: ${-parLeft} over`;
  const shrineAt = [[5, 1], [5, 5]];
  const held = shrineAt.filter(([x, y]) => { const s = unitAt(b, x, y); return s && s.side === 'you'; }).length;
  const valor = held ? ` · +${25 * held} valor/turn` : '';
  if (b.form.kind === 'Shrinefield') {
    if (held >= 2) return `Shrines held 2/2 — won at turn end${valor} · ${par}`;
    const open = shrineAt.filter(([x, y]) => { const s = unitAt(b, x, y); return !(s && s.side === 'you'); });
    const nearest = Math.min(...alive(b, 'you').flatMap((a) => open.map(([x, y]) => Math.abs(a.x - x) + Math.abs(a.y - y))));
    return `Shrines held ${held}/2 · seize ${2 - held} more, nearest ${nearest} tiles${valor} · ${par}`;
  }
  if (b.form.kind === 'Last Banner') {
    const survive = Math.max(0, 7 - b.turn);
    return `Hold the banner ${survive} more turn${survive === 1 ? '' : 's'} to win${valor} · ${par}`;
  }
  if (b.form.kind === 'Ambush Hollow') {
    const cap = alive(b, 'foe').find((f) => f.commander);
    return cap
      ? `Fell ${cap.name} (${cap.hp}/${cap.maxHp} HP) to win · ${alive(b, 'foe').length} foes stand${valor} · ${par}`
      : `The captain has fallen${valor} · ${par}`;
  }
  return `Rout the company — ${alive(b, 'foe').length} foes left${valor} · ${par}`;
}

// The PLAN line: exact consequence of the current choice + one alternative.
export function planLine(b, u, target) {
  if (!u) return `PLAN: pick a banner — every order shows its exact price first. | ${objectiveLine(b)}`;
  const foes = alive(b, 'foe');
  const inRange = foes.filter((f) => dist(u, f) <= u.range + (b.terrain[u.y][u.x] === 'hill' ? 1 : 0));
  const t = target && target.side === 'foe' ? target : inRange.sort((a, c) => a.hp - c.hp)[0];
  if (t) {
    const c = attackCalc(b, u, t);
    const skill = u.skills.find((s, i) => u.cooldowns[i] === 0 && dist(u, t) <= s.range && s.effect !== 'heal');
    const sc = skill ? attackCalc(b, u, t, skill) : null;
    const alt = sc && sc.dmg !== c.dmg
      ? `Alt: ${skill.name} = ${sc.dmg}${sc.kills ? ` → ${t.name} FALLS` : ''} (${sc.hit}% hit)`
      : `Alt: Guard here, take ${Math.max(0, c.counter - 4)} counter, +4 armour`;
    return `PLAN: ${u.name} ${u.weapon} = ${c.dmg} → ${t.name} ${c.kills ? 'FALLS' : `at ${t.hp - c.dmg} HP`} · ${c.hit}%${c.cover ? ` (pines -${c.cover})` : ''} · counter ${c.counter} | ${alt} · ${objectiveLine(b)}`;
  }
  const nearest = foes.sort((a, c) => dist(u, a) - dist(u, c))[0];
  if (!nearest) return `PLAN: the field is yours — bank the banners. | ${objectiveLine(b)}`;
  const need = Math.max(0, dist(u, nearest) - u.range);
  return `PLAN: ${u.name} must close ${need} tiles to strike ${nearest.name} (${nearest.hp} HP) | Alt: Guard on a shrine, +25 unbanked valor, take 0 · ${objectiveLine(b)}`;
}

export function computeIntents(b) {
  for (const f of alive(b, 'foe')) {
    const targets = alive(b, 'you').sort((a, c) => dist(f, a) - dist(f, c));
    const t = targets[0];
    if (!t) { f.intent = '—'; continue; }
    if (f.role === 'heal') {
      const hurt = alive(b, 'foe').filter((x) => x.hp < x.maxHp).sort((a, c) => a.hp - c.hp)[0];
      f.intent = hurt ? `✚ heal ${hurt.name} +${f.skills[0].power}` : `⚔ → ${t.name} ${attackCalc(b, f, t).dmg}`;
    } else if (dist(f, t) <= f.range + f.move) f.intent = `${f.range >= 3 ? '🏹' : '⚔'} → ${t.name} ${attackCalc(b, f, t).dmg}`;
    else f.intent = `➤ advance ${f.move}`;
    if (f.status.stun) f.intent = '💫 stunned';
    if (f.status.burn) f.intent += ' · 🔥' + f.status.burn;
    if (f.status.poison) f.intent += ' · ☠' + f.status.poison;
  }
  for (const u of alive(b, 'you')) {
    u.intent = u.acted ? '✓ done' : u.status.burn ? '🔥' + u.status.burn : u.status.shield ? '🛡 shielded' : '● ready';
  }
}

function applyHit(b, att, def, skill, rng, events) {
  const c = attackCalc(b, att, def, skill);
  if (!rng.chance(c.hit / 100)) { events.push(`${att.name} misses ${def.name} (${c.hit}% — ${c.cover ? 'the pines ate it' : 'wide'})`); return c; }
  def.hp -= c.dmg;
  events.push(`${att.name} hits ${def.name} for ${c.dmg}${skill ? ' (' + skill.name + ')' : ''}`);
  if (skill) {
    if (skill.effect === 'burn') def.status.burn = 4;
    if (skill.effect === 'poison') def.status.poison = 3;
    if (skill.effect === 'slow') def.status.slow = 1;
    if (skill.effect === 'stun' && rng.chance(0.7)) def.status.stun = 1;
  }
  if (def.hp <= 0) { events.push(`${def.name} FALLS${def.side === 'you' ? ' — permadeath: the ledger closes' : ''}`); if (att.side === 'you') b.valor += 20; }
  else if (c.counter > 0 && !skill) { att.hp -= c.counter; events.push(`${def.name} counters for ${c.counter}`); }
  return c;
}

export function doAttack(b, att, def, skillIdx = -1, rng) {
  const events = [];
  const skill = skillIdx >= 0 ? att.skills[skillIdx] : null;
  if (skill && skill.effect === 'heal') {
    const amt = Math.min(skill.power, def.maxHp - def.hp); def.hp += amt;
    events.push(`${att.name} mends ${def.name} +${amt} HP`);
  } else if (skill && (skill.effect === 'shield' || skill.effect === 'inspire')) {
    if (skill.effect === 'shield') def.status.shield = 1; else def.status.inspired = 1;
    events.push(`${att.name}: ${skill.name} on ${def.name}`);
  } else applyHit(b, att, def, skill, rng, events);
  if (skill) att.cooldowns[skillIdx] = skill.cooldown;
  att.acted = true; att.moved = true;
  b.log.push(...events); b.replay.push(...events);
  checkOver(b); computeIntents(b);
  return events;
}

export function checkOver(b) {
  if (b.over) return b.over;
  if (alive(b, 'foe').length === 0) b.over = 'win';
  else if (alive(b, 'you').length === 0) b.over = 'lose';
  else if (b.form.kind === 'Shrinefield' && b.shrinesHeld >= 2) b.over = 'win';
  else if (b.form.kind === 'Ambush Hollow' && !alive(b, 'foe').some((f) => f.commander)) b.over = 'win';
  else if (b.form.kind === 'Last Banner' && b.turn > 6) b.over = 'win';
  return b.over;
}

export function enemyTurn(b, rng) {
  const events = [];
  for (const f of alive(b, 'foe')) {
    if (b.over) break;
    if (f.status.stun) { f.status.stun = 0; events.push(`${f.name} is stunned and loses the turn`); continue; }
    const targets = alive(b, 'you');
    if (!targets.length) break;
    if (f.role === 'heal') {
      const hurt = alive(b, 'foe').filter((x) => x.hp < x.maxHp * 0.7 && dist(f, x) <= 3).sort((a, c) => a.hp - c.hp)[0];
      if (hurt) { const amt = Math.min(f.skills[0].power, hurt.maxHp - hurt.hp); hurt.hp += amt; events.push(`${f.name} mends ${hurt.name} +${amt}`); continue; }
    }
    // move toward nearest target (prefer wounded), then strike if in range
    const t = targets.sort((a, c) => (dist(f, a) + a.hp / 20) - (dist(f, c) + c.hp / 20))[0];
    const range = moveRange(b, f);
    let best = [f.x, f.y], bestScore = 1e9;
    for (const k of range.keys()) {
      const [x, y] = k.split(',').map(Number);
      const d = Math.abs(x - t.x) + Math.abs(y - t.y);
      const score = d * 10 - (b.terrain[y][x] === 'forest' ? 4 : 0) - (b.terrain[y][x] === 'hill' ? 3 : 0) + (d <= f.range ? -50 : 0);
      if (score < bestScore) { bestScore = score; best = [x, y]; }
    }
    f.x = best[0]; f.y = best[1];
    const inRange = alive(b, 'you').filter((u) => dist(f, u) <= f.range + (b.terrain[f.y][f.x] === 'hill' ? 1 : 0))
      .sort((a, c) => a.hp - c.hp)[0];
    if (inRange) {
      const skillIdx = f.cooldowns[0] === 0 && rng.chance(0.35) && f.skills[0].effect !== 'heal' && dist(f, inRange) <= f.skills[0].range ? 0 : -1;
      events.push(...doAttack(b, f, inRange, skillIdx, rng));
    } else events.push(`${f.name} advances`);
    f.acted = true;
  }
  b.log.push(...events.filter((e) => !b.log.includes(e)));
  return events;
}

export function endPlayerTurn(b, rng) {
  // shrine valor + status ticks, then the enemy phase
  for (const u of alive(b, 'you')) if (b.terrain[u.y][u.x] === 'shrine') { b.valor += 25; b.log.push(`${u.name} holds the shrine: +25 unbanked valor`); }
  b.shrinesHeld = [[5, 1], [5, 5]].filter(([x, y]) => { const u = unitAt(b, x, y); return u && u.side === 'you'; }).length;
  for (const u of b.units) {
    if (u.hp <= 0) continue;
    if (u.status.burn) { u.hp -= u.status.burn; b.log.push(`${u.name} burns for ${u.status.burn}`); u.status.burn = 0; }
    if (u.status.poison) { u.hp -= u.status.poison; b.log.push(`${u.name} sickens for ${u.status.poison}`); }
  }
  checkOver(b);
  if (!b.over) enemyTurn(b, rng);
  for (const u of b.units) {
    u.acted = false; u.moved = false;
    u.cooldowns = u.cooldowns.map((c) => Math.max(0, c - 1));
    if (u.status.slow) u.status.slow = 0;
    if (u.status.inspired) u.status.inspired = 0;
  }
  b.turn++; b.selected = null;
  checkOver(b); computeIntents(b);
}
