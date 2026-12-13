// Canvas rendering: bright meadow battlefield, LARGE units with in-world
// intent labels, four-side HUD fractions, PLAN line, bottom totals strip.
import { COLS, ROWS, TERRAIN, alive, dist, planLine, moveRange } from './engine.js';
import { FIELDS, CONDITIONS, GENERATORS } from './data-fields.js';
import { UNIT_FORMS, COMMANDERS } from './data-units.js';
import { SKILLS, RELICS, FEATS } from './data-skills.js';
import { featsDone } from './state.js';

export const W = 1280, H = 720;
export const BOARD = { x: 212, y: 64, tile: 72 };
export const buttons = [];
const INK = '#24301e', PAPER = '#fff8e7', ACCENT = '#c2410c', GOLD = '#b8860b', BLUE = '#1d6fb8', RED = '#c62828', GREEN = '#2e7d32';
let ctx;
function rr(x, y, w, h, r, fill, stroke) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
function txt(s, x, y, size = 14, color = INK, align = 'left', bold = true) {
  ctx.fillStyle = color; ctx.font = `${bold ? '700' : '400'} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
function btn(x, y, w, h, label, action, payload, fill = '#fff3d6', color = INK, size = 14) {
  rr(x, y, w, h, 9, fill, '#8a6d3b'); txt(label, x + w / 2, y + h / 2, size, color, 'center');
  buttons.push({ x, y, w, h, action, payload });
}
export const TOTALS = `48 fields · 144 forms · 8 generators · 128 unit forms · 144 skills · 96 relics · 12 commanders · 36 feats`;
function topBar(c, right) {
  rr(0, 0, W, 54, 0, '#fef3c7'); ctx.fillStyle = ACCENT; ctx.fillRect(0, 52, W, 3);
  txt('☀ SUNBANNER LEDGER', 14, 20, 21, ACCENT);
  txt('Bank the banners, or press on and risk the company.', 14, 41, 12.5, '#6b5636');
  txt(right, W - 14, 27, 14, INK, 'right');
}
function totalsStrip(c) {
  rr(0, 676, W, 44, 0, '#24301e');
  txt(TOTALS, W / 2, 691, 15, '#ffe9a8', 'center');
  txt(`Fields cleared ${c.fieldsCleared}/48 · Feats ${featsDone(c)}/36 · Banked ${c.banked} valor · Unbanked ${c.unbanked} · Gold ${c.gold} · Day ${c.day} · Ascension ${c.ascension}/3`, W / 2, 710, 12, '#cfe3b8', 'center');
}
function hpBar(x, y, w, hp, max, color) {
  rr(x, y, w, 7, 3, '#00000033'); rr(x, y, Math.max(0, w * hp / max), 7, 3, hp / max > 0.35 ? color : RED);
}

const WEAPON_GLYPH = { sword: '⚔', bow: '🏹', pike: '🔱', staff: '🪄', cross: '✚', hammer: '🔨', rapier: '🗡', lantern: '🏮', lance: '🚩', flask: '🧪', shield: '🛡', sling: '🎯', bell: '🔔', bomb: '💣', falcon: '🦅', dagger: '🗡', crossbow: '🏹', banner: '🚩', fist: '✊', fans: '🪭' };
function drawUnit(u, px, py, selected) {
  const cx = px + 36, base = py + 62;
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(cx, base + 3, 24, 7, 0, 0, 7); ctx.fill();
  if (selected) { ctx.strokeStyle = '#ff8f00'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(cx, base + 2, 30, 10, 0, 0, 7); ctx.stroke(); }
  // cloak / body (large subject)
  ctx.fillStyle = u.color; ctx.beginPath();
  ctx.moveTo(cx - 20, base); ctx.lineTo(cx - 13, py + 26); ctx.quadraticCurveTo(cx, py + 18, cx + 13, py + 26); ctx.lineTo(cx + 20, base); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffffff55'; ctx.beginPath(); ctx.moveTo(cx - 13, py + 26); ctx.lineTo(cx, base); ctx.lineTo(cx - 20, base); ctx.closePath(); ctx.fill();
  // sash in side colour
  ctx.strokeStyle = u.side === 'you' ? '#1565c0' : '#b71c1c'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(cx - 14, py + 34); ctx.lineTo(cx + 14, py + 52); ctx.stroke();
  // head + helm
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(cx, py + 20, 12, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = u.side === 'you' ? '#f9a825' : '#616161'; ctx.beginPath(); ctx.arc(cx, py + 17, 12.5, Math.PI, 0); ctx.fill();
  ctx.fillRect(cx - 2, py + 2, 4, 8);
  txt(WEAPON_GLYPH[u.weapon] || '⚔', cx + 21, py + 38, 21, INK, 'center');
  if (u.commander) txt('★', cx - 21, py + 16, 17, GOLD, 'center');
  // in-world intent / state label above the unit
  const label = `${u.name} ${u.intent || ''}`;
  ctx.font = '700 11px system-ui, sans-serif';
  const lw = Math.min(132, ctx.measureText(label).width + 12);
  const ly = py - 6 - ((u.x + u.y) % 2) * 13;
  rr(cx - lw / 2, ly - 9, lw, 18, 9, u.side === 'you' ? '#e3f2fd' : '#ffebee', u.side === 'you' ? BLUE : RED);
  txt(label, cx, ly, 11, u.side === 'you' ? '#0d47a1' : '#7f0000', 'center');
  hpBar(px + 8, py + 64, 56, u.hp, u.maxHp, u.side === 'you' ? GREEN : RED);
  txt(`${u.hp}`, px + 68, py + 67, 11, INK, 'right');
}

export function drawBattle(c, b, ui) {
  buttons.length = 0;
  ctx.fillStyle = '#f7ecd2'; ctx.fillRect(0, 0, W, H);
  const you = alive(b, 'you'), foes = alive(b, 'foe');
  const youHp = you.reduce((s, u) => s + u.hp, 0), youMax = b.units.filter((u) => u.side === 'you').reduce((s, u) => s + u.maxHp, 0);
  const foeHp = foes.reduce((s, u) => s + u.hp, 0), foeMax = b.units.filter((u) => u.side === 'foe').reduce((s, u) => s + u.maxHp, 0);
  topBar(c, `Turn ${b.turn}/${b.form.par} par · ${b.form.formName} · Objective: ${b.form.objective}`);
  // LEFT HUD: company fractions
  rr(6, 62, 198, 508, 12, PAPER, '#d9c48f');
  txt(`YOUR COMPANY ${you.length}/${b.units.filter((u) => u.side === 'you').length}`, 16, 80, 13, BLUE);
  txt(`HP ${youHp}/${youMax}`, 16, 98, 12, INK);
  b.units.filter((u) => u.side === 'you').forEach((u, i) => {
    const y = 122 + i * 52;
    rr(12, y - 18, 186, 46, 8, u.hp <= 0 ? '#e0d6c2' : b.selected === u ? '#ffe0b2' : '#fffdf4', u.color);
    txt(`${u.hp <= 0 ? '✝ ' : ''}${u.name}`, 18, y - 6, 12.5, u.hp <= 0 ? '#8d8577' : INK);
    txt(`${u.className}`, 18, y + 10, 11, '#6b5636');
    txt(`${u.hp}/${u.maxHp}`, 192, y - 6, 11, INK, 'right');
    hpBar(140, y + 6, 52, Math.max(0, u.hp), u.maxHp, GREEN);
    buttons.push({ x: 12, y: y - 18, w: 186, h: 46, action: 'selectUnit', payload: u.uid });
  });
  txt(`Unbanked valor ${b.valor + c.unbanked}`, 16, 552, 13, ACCENT);
  // BOARD
  const { x: bx, y: by, tile } = BOARD;
  const sel = b.selected;
  const moves = sel && !sel.moved && !sel.acted ? moveRange(b, sel) : new Map();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const px = bx + x * tile, py = by + y * tile, t = b.terrain[y][x];
    ctx.fillStyle = (x + y) % 2 ? b.form.light : b.form.dark; ctx.fillRect(px, py, tile, tile);
    ctx.strokeStyle = 'rgba(90,110,60,.35)'; ctx.lineWidth = 1; ctx.strokeRect(px, py, tile, tile);
    if (t === 'forest') { txt('🌲', px + 22, py + 30, 34, INK, 'center'); txt('🌲', px + 50, py + 44, 26, INK, 'center'); txt('cover −3', px + 36, py + 66, 10, '#1b5e20', 'center'); }
    if (t === 'hill') { txt('⛰', px + 36, py + 34, 36, INK, 'center'); txt('+1 rng +2 dmg', px + 36, py + 66, 10, '#6d4c00', 'center'); }
    if (t === 'water') { ctx.fillStyle = '#7ec8e3'; ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6); txt('〰 ford 〰', px + 36, py + 36, 13, '#01579b', 'center'); }
    if (t === 'wall') { ctx.fillStyle = '#b8a88f'; ctx.fillRect(px + 6, py + 14, tile - 12, 42); ctx.strokeStyle = '#8a7a5f'; for (let i = 0; i < 3; i++) ctx.strokeRect(px + 6, py + 14 + i * 14, tile - 12, 14); txt('wall', px + 36, py + 66, 10, '#5d4c33', 'center'); }
    if (t === 'shrine') { txt('🚩', px + 36, py + 30, 36, INK, 'center'); txt('SHRINE +25', px + 36, py + 62, 11, ACCENT, 'center'); }
    if (moves.has(x + ',' + y)) { ctx.fillStyle = 'rgba(33,150,243,.28)'; ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6); ctx.fillStyle = BLUE; ctx.beginPath(); ctx.arc(px + 36, py + 36, 6, 0, 7); ctx.fill(); }
    if (b.hover && b.hover.x === x && b.hover.y === y) { ctx.strokeStyle = '#ff8f00'; ctx.lineWidth = 3; ctx.strokeRect(px + 2, py + 2, tile - 4, tile - 4); }
  }
  // attackable markers
  if (sel && !sel.acted) for (const f of foes) if (dist(sel, f) <= sel.range + (b.terrain[sel.y][sel.x] === 'hill' ? 1 : 0)) {
    ctx.strokeStyle = RED; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(bx + f.x * tile + 36, by + f.y * tile + 36, 33, 0, 7); ctx.stroke();
    txt('STRIKE', bx + f.x * tile + 36, by + f.y * tile + 70, 10, RED, 'center');
  }
  [...b.units].filter((u) => u.hp > 0).sort((a, d) => a.y - d.y).forEach((u) => drawUnit(u, bx + u.x * tile, by + u.y * tile, u === sel));
  // RIGHT HUD: enemy + turn order + selected
  rr(1012, 62, 262, 508, 12, PAPER, '#d9c48f');
  txt(`ENEMY ${foes.length}/${b.units.filter((u) => u.side === 'foe').length} · HP ${foeHp}/${foeMax}`, 1024, 80, 13, RED);
  txt(`★ ${b.foeCommander.name}, ${b.foeCommander.title}`, 1024, 100, 12, INK);
  txt(b.foeCommander.trait, 1024, 117, 11, '#6b5636', 'left', false);
  txt('TURN ORDER', 1024, 140, 12, ACCENT);
  [...you.map((u) => [u, BLUE]), ...foes.map((u) => [u, RED])].slice(0, 10).forEach(([u, col], i) => {
    txt(`${i + 1}. ${u.name} ${u.hp}/${u.maxHp}${u.acted ? ' ✓' : ''}`, 1024, 160 + i * 19, 12, col);
  });
  const sy = 362;
  if (sel) {
    txt(`${sel.name} — ${sel.className}`, 1024, sy, 14, BLUE);
    txt(`HP ${sel.hp}/${sel.maxHp} · ATK ${sel.atk} · ARM ${sel.def} · MOVE ${sel.move} · RNG ${sel.range}`, 1024, sy + 20, 12, INK);
    txt(`On ${TERRAIN[b.terrain[sel.y][sel.x]].name}: ${TERRAIN[b.terrain[sel.y][sel.x]].note}`, 1024, sy + 38, 11, '#6b5636', 'left', false);
    sel.skills.forEach((s, i) => btn(1024, sy + 52 + i * 42, 238, 36, `${i + 1} ${s.name} ${s.power} ${s.effect}${sel.cooldowns[i] ? ` (cd ${sel.cooldowns[i]})` : ''}`, 'skill', i, ui.pendingSkill === i ? '#ffd54f' : '#fff3d6', INK, 12.5));
  } else txt('Click a blue-banner unit.\nBlue tiles = move · red ring = strike.\nHover a foe: the PLAN prices it.', 1024, sy + 30, 13, INK, 'left', false);
  btn(1024, 500, 114, 40, '🛡 Guard (G)', 'guard', null);
  btn(1148, 500, 114, 40, '↩ Withdraw', 'withdraw', null, '#ffe0e0');
  // PLAN line (mandatory, engine-computed)
  rr(212, 576, 792, 44, 10, '#24301e', GOLD);
  const hoverUnit = b.hover ? b.units.find((u) => u.hp > 0 && u.x === b.hover.x && u.y === b.hover.y) : null;
  const plan = planLine(b, sel, hoverUnit && hoverUnit.side === 'foe' ? hoverUnit : ui.planTarget);
  let planSize = 14; ctx.font = `700 ${planSize}px system-ui, sans-serif`;
  while (ctx.measureText(plan).width > 772 && planSize > 10) { planSize -= 0.5; ctx.font = `700 ${planSize}px system-ui, sans-serif`; }
  txt(plan, 608, 598, planSize, '#ffe9a8', 'center');
  btn(1012, 576, 262, 44, '▶ END TURN (E)', 'endTurn', null, '#c8e6c9', GREEN, 16);
  // log + action hint
  txt(b.log.slice(-2).join('  ·  ').slice(0, 150), 212, 640, 12, '#5d4c33', 'left', false);
  txt('Click unit → blue tile moves · red-ringed foe strikes · 1/2 skills · G guard · E end turn · M mute', 212, 660, 12, '#8a6d3b', 'left', false);
  btn(1012, 628, 126, 38, '📖 Codex', 'codex', null);
  btn(1148, 628, 126, 38, c.muted ? '🔇 Muted' : '🔊 Sound', 'mute', null);
  if (b.over) {
    rr(340, 250, 600, 190, 18, '#fff8e7ee', ACCENT);
    txt(b.over === 'win' ? '🏆 FIELD WON!' : '✝ THE COMPANY FALLS', 640, 300, 34, b.over === 'win' ? GREEN : RED, 'center');
    txt(b.over === 'win' ? `Loot ${b.form.reward + b.valor} valor is UNBANKED. Bank it, or press on ×1.5?` : 'The fallen are entered in the memorial. Permadeath is real.', 640, 345, 15, INK, 'center');
    btn(470, 375, 340, 46, b.over === 'win' ? 'Continue to the ledger →' : 'Return to camp →', 'finishBattle', null, '#c8e6c9', GREEN, 16);
  }
  totalsStrip(c);
}

export function drawCampaign(c, ui) {
  buttons.length = 0;
  ctx.fillStyle = '#f7ecd2'; ctx.fillRect(0, 0, W, H);
  topBar(c, `Day ${c.day} · Gold ${c.gold} · Banked ${c.banked} · Unbanked ${c.unbanked} · Press streak ×${(1 + c.pressStreak * 0.5).toFixed(1)}`);
  // left company
  rr(6, 62, 250, 508, 12, PAPER, '#d9c48f');
  txt(`COMPANY ${c.company.filter((m) => m.alive).length}/8 alive`, 16, 82, 14, BLUE);
  c.company.slice(0, 8).forEach((m, i) => {
    const f = UNIT_FORMS[m.formIdx], y = 112 + i * 50;
    rr(12, y - 18, 238, 44, 8, m.alive ? '#fffdf4' : '#e0d6c2', f.color);
    txt(`${m.alive ? '' : '✝ '}${m.name}`, 18, y - 5, 13, m.alive ? INK : '#8d8577');
    txt(`${f.name} · HP ${m.hp}/${f.hp}${m.relic ? ' · ' + m.relic.name : ''}`, 18, y + 11, 11, '#6b5636');
  });
  txt(`Memorial: ${c.memorial.length} fallen`, 16, 528, 12, RED);
  txt(c.memorial.slice(-1)[0] || 'No names in the memorial yet.', 16, 548, 11, '#6b5636', 'left', false);
  // centre field cards
  txt('CHOOSE A FIELD — 48 fields × 3 conditions = 144 forms · 8 generators', 272, 80, 15, ACCENT);
  CONDITIONS.forEach((cond, i) => btn(272 + i * 170, 94, 160, 34, `${cond.name}: ${cond.note.split(',')[0]}`, 'cond', i, c.condIdx === i ? '#ffd54f' : '#fff3d6', INK, 12));
  const page = ui.page || 0;
  FIELDS.slice(page * 12, page * 12 + 12).forEach((f, i) => {
    const x = 272 + (i % 3) * 196, y = 140 + Math.floor(i / 3) * 104;
    const cleared = c.cleared[f.id];
    rr(x, y, 186, 94, 10, cleared ? '#e8f5e9' : '#fffdf4', cleared ? GREEN : '#d9c48f');
    ctx.fillStyle = f.light; ctx.fillRect(x + 8, y + 8, 170, 26);
    txt(`${cleared ? '✓ ' : ''}${f.name}`, x + 93, y + 21, f.name.length > 24 ? 10.5 : 12, INK, 'center');
    txt(`Tier ${f.tier} · ${f.foes} foes · ${f.reward} valor`, x + 93, y + 46, 11.5, INK, 'center');
    txt(f.objective, x + 93, y + 63, 11, '#6b5636', 'center', false);
    txt(`${f.generator} gen · par ${f.par}`, x + 93, y + 79, 10.5, '#8a6d3b', 'center', false);
    buttons.push({ x, y, w: 186, h: 94, action: 'field', payload: f.id });
  });
  btn(272, 562, 140, 36, '◀ 1–12', 'page', 0); btn(422, 562, 140, 36, '13–24', 'page', 1);
  btn(572, 562, 140, 36, '25–36', 'page', 2); btn(722, 562, 140, 36, '37–48 ▶', 'page', 3);
  // right ledger: carry-or-bank
  rr(876, 62, 398, 508, 12, '#fff3d6', GOLD);
  txt('THE LEDGER — carry or bank?', 892, 84, 17, ACCENT);
  txt(`Unbanked valor: ${c.unbanked}  (lost if the company falls)`, 892, 112, 14, INK);
  txt(`Banked forever: ${c.banked} · Press streak: ${c.pressStreak}`, 892, 134, 13, INK);
  btn(892, 152, 366, 52, `🏦 BANK ${c.unbanked} valor — safe, heal 30%, streak ends`, 'bank', null, '#c8e6c9', GREEN, 14);
  btn(892, 214, 366, 52, `🔥 PRESS ON — next loot ×${(1.5 + c.pressStreak * 0.5).toFixed(1)}, wounds stay, +1 foe`, 'press', null, '#ffe0b2', ACCENT, 14);
  txt(`PLAN: bank ${c.unbanked} = ${c.unbanked} certain · press on:`, 892, 292, 12.5, INK);
  txt(`next loot ×${(1.5 + c.pressStreak * 0.5).toFixed(1)} if you win, ${c.unbanked} lost if you fall.`, 892, 310, 12.5, INK);
  btn(892, 332, 176, 44, '🧑‍🤝‍🧑 Recruit / heal', 'recruit', null);
  btn(1082, 332, 176, 44, '📖 Codex & feats', 'codex', null);
  btn(892, 386, 176, 44, `⬆ Ascension ${c.ascension}/3`, 'ascension', null);
  btn(1082, 386, 176, 44, c.muted ? '🔇 Muted (M)' : '🔊 Sound (M)', 'mute', null);
  txt('How to play: pick a field → click a unit →', 892, 456, 12.5, INK, 'left', false);
  txt('blue tiles move, red rings strike. Read the', 892, 474, 12.5, INK, 'left', false);
  txt('PLAN line: it prices every order exactly.', 892, 492, 12.5, INK, 'left', false);
  txt('Fallen units die forever. Shrines pay', 892, 518, 12.5, INK, 'left', false);
  txt('+25 unbanked valor a turn. Progress saves.', 892, 536, 12.5, INK, 'left', false);
  txt(`Feats ${featsDone(c)}/36 · Wins ${c.wins}/${c.battles} battles`, 272, 640, 13, INK);
  totalsStrip(c);
}

export function drawRecruit(c, ui) {
  buttons.length = 0;
  ctx.fillStyle = '#f7ecd2'; ctx.fillRect(0, 0, W, H);
  topBar(c, `Gold ${c.gold} · Company ${c.company.filter((m) => m.alive).length}/8 · Banked ${c.banked}`);
  txt('RECRUIT & RELICS — 128 unit forms for hire · 96 relics', 24, 84, 19, ACCENT);
  ui.offers.forEach((o, i) => {
    const f = UNIT_FORMS[o.formIdx], x = 24 + (i % 4) * 312, y = 110 + Math.floor(i / 4) * 150;
    rr(x, y, 296, 136, 12, '#fffdf4', f.color);
    txt(o.name, x + 148, y + 26, 17, INK, 'center');
    txt(f.name, x + 148, y + 50, 13, '#6b5636', 'center');
    txt(`HP ${f.hp} · ATK ${f.atk} · ARM ${f.def} · MOVE ${f.move} · RNG ${f.range}`, x + 148, y + 74, 12.5, INK, 'center');
    btn(x + 58, y + 92, 180, 34, `Hire for ${f.cost} gold`, 'hire', i, c.gold >= f.cost ? '#c8e6c9' : '#e0d6c2', GREEN, 13);
  });
  txt('RELICS (equip to your captain)', 24, 442, 16, ACCENT);
  ui.relicOffers.forEach((r, i) => {
    const x = 24 + i * 208, y = 462;
    rr(x, y, 196, 110, 12, '#fffdf4', r.color);
    txt(r.name, x + 98, y + 24, 13, r.color, 'center');
    txt(r.note, x + 98, y + 46, 11.5, INK, 'center', false);
    btn(x + 28, y + 66, 140, 32, `Buy ${r.price} gold`, 'buyRelic', i, c.gold >= r.price ? '#ffe9a8' : '#e0d6c2', INK, 13);
  });
  btn(24, 596, 300, 44, '✚ Heal company (60 gold)', 'healAll', null, '#e3f2fd', BLUE, 15);
  btn(956, 596, 300, 44, '← Back to the fields', 'campaign', null, '#c8e6c9', GREEN, 15);
  totalsStrip(c);
}

export function drawCodex(c, ui) {
  buttons.length = 0;
  ctx.fillStyle = '#f7ecd2'; ctx.fillRect(0, 0, W, H);
  topBar(c, `Feats ${featsDone(c)}/36 · Codex seen ${Object.keys(c.codexSeen).length}/144 skills`);
  txt('CODEX — 128 unit forms · 144 skills · 96 relics · 12 commanders · 36 feats', 24, 84, 19, ACCENT);
  txt('UNIT FORMS (32 classes × 4 ranks)', 24, 114, 14, BLUE);
  // compact class table: one row per class, ranks as columns of HP/ATK
  for (let ci = 0; ci < 32; ci++) {
    const x = 24 + (ci % 2) * 632, y = 134 + Math.floor(ci / 2) * 19;
    const forms = UNIT_FORMS.slice(ci * 4, ci * 4 + 4);
    txt(`${forms[0].className}`, x, y, 12, INK);
    txt(forms.map((f) => `${f.hp}♥/${f.atk}⚔`).join('  →  '), x + 170, y, 11.5, '#6b5636');
  }
  txt('COMMANDERS', 24, 452, 14, BLUE);
  COMMANDERS.forEach((cmd, i) => {
    const x = 24 + (i % 3) * 420, y = 474 + Math.floor(i / 3) * 32;
    txt(`★ ${cmd.name} — ${cmd.title}`, x, y, 12.5, cmd.side === 'you' ? BLUE : RED);
    txt(cmd.trait, x, y + 15, 11, '#6b5636', 'left', false);
  });
  btn(956, 606, 300, 40, '← Back', 'campaign', null, '#c8e6c9', GREEN, 15);
  txt(`Skills: ${SKILLS.slice(0, 6).map((s) => s.name + ' ' + s.power).join(' · ')} … 144 in all`, 24, 640, 12.5, INK);
  txt(`Feats done: ${FEATS.filter((f) => (c.feats[f.id] || 0) >= f.goal).map((f) => f.name).join(', ') || 'none yet — bank a banner!'}`, 24, 660, 12, '#6b5636', 'left', false);
  totalsStrip(c);
}

export function draw(ctx2, c, b, ui) {
  ctx = ctx2;
  if (c.screen === 'battle' && b) drawBattle(c, b, ui);
  else if (c.screen === 'recruit') drawRecruit(c, ui);
  else if (c.screen === 'codex') drawCodex(c, ui);
  else drawCampaign(c, ui);
}
