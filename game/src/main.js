// Sunbanner Ledger — boot, input, screens, shot scenes.
// Twist: loot is UNBANKED valor. Bank it safe, or press on at ×1.5 and risk
// the whole company — fallen banners die forever.
import { makeRng } from './rng.js';
import { FIELDS, fieldForm } from './data-fields.js';
import { UNIT_FORMS, NAMES_YOU } from './data-units.js';
import { RELICS } from './data-skills.js';
import { startBattle, doAttack, endPlayerTurn, moveRange, unitAt, dist, computeIntents, attackCalc, alive, COLS, ROWS } from './engine.js';
import { newCampaign, newMember, save, load, settleBattle, feat } from './state.js';
import { draw, buttons, BOARD, W, H } from './render.js';
import { beep } from './audio-synth.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
let campaign = load() || newCampaign();
let battle = null;
let battleRng = makeRng(42);
const ui = { page: 0, pendingSkill: -1, planTarget: null, offers: [], relicOffers: [] };

function makeOffers() {
  const rng = makeRng(campaign.day * 131 + campaign.battles * 17 + 7);
  ui.offers = Array.from({ length: 8 }, (_, i) => ({ formIdx: rng.int(0, 31) * 4 + rng.int(0, 3), name: NAMES_YOU[rng.int(0, NAMES_YOU.length - 1)] + (i > 5 ? ' the Younger' : '') }));
  ui.relicOffers = Array.from({ length: 6 }, () => RELICS[rng.int(0, RELICS.length - 1)]);
}
makeOffers();

function render() { draw(ctx, campaign, battle, ui); }
function persist() { save(campaign); render(); }

function beginField(fieldId) {
  const form = fieldForm(FIELDS[fieldId], campaign.condIdx);
  battle = startBattle(campaign, form);
  battleRng = makeRng(form.seed + campaign.day * 999);
  campaign.screen = 'battle'; campaign.battles++;
  ui.pendingSkill = -1; ui.planTarget = null;
  beep('horn', campaign.muted); persist();
}
function finishBattle() {
  if (!battle || !battle.over) return;
  const fallen = settleBattle(campaign, battle);
  if (battle.over === 'win') {
    const loot = Math.round((battle.form.reward + battle.valor) * (1 + campaign.pressStreak * 0.5));
    campaign.unbanked += loot; campaign.wins++; campaign.fieldsCleared = Object.keys(campaign.cleared).length + (campaign.cleared[battle.form.id] ? 0 : 1);
    campaign.cleared[battle.form.id] = true; campaign.fieldsCleared = Object.keys(campaign.cleared).length;
    campaign.gold += 30 + battle.form.tier * 10;
    feat(campaign, 3); if (fallen.length === 0) feat(campaign, 2);
    beep('bank', campaign.muted);
  } else {
    campaign.unbanked = 0; campaign.pressStreak = 0; beep('lose', campaign.muted);
  }
  campaign.day++; battle = null; campaign.screen = 'campaign'; makeOffers(); persist();
}
function withdraw() {
  if (!battle || battle.over) return;
  settleBattle(campaign, battle);
  campaign.unbanked += Math.floor(battle.valor / 2);
  battle = null; campaign.screen = 'campaign'; campaign.day++; makeOffers(); persist();
}

const actions = {
  field: (id) => beginField(id),
  page: (p) => { ui.page = p; render(); },
  cond: (i) => { campaign.condIdx = i; persist(); },
  bank: () => {
    if (campaign.unbanked <= 0) return;
    campaign.banked += campaign.unbanked; campaign.unbanked = 0; campaign.pressStreak = 0;
    campaign.company.forEach((m) => { if (m.alive) m.hp = Math.min(UNIT_FORMS[m.formIdx].hp, m.hp + Math.ceil(UNIT_FORMS[m.formIdx].hp * 0.3)); });
    feat(campaign, 0); beep('bank', campaign.muted); persist();
  },
  press: () => { campaign.pressStreak++; feat(campaign, 1); beep('horn', campaign.muted); persist(); },
  recruit: () => { campaign.screen = 'recruit'; makeOffers(); render(); },
  codex: () => { campaign.screen = 'codex'; campaign.company.forEach((m) => { const f = UNIT_FORMS[m.formIdx]; campaign.codexSeen[f.className] = true; }); render(); },
  campaign: () => { campaign.screen = battle ? 'battle' : 'campaign'; render(); },
  ascension: () => { campaign.ascension = (campaign.ascension + 1) % 4; persist(); },
  mute: () => { campaign.muted = !campaign.muted; persist(); },
  hire: (i) => {
    const o = ui.offers[i], f = UNIT_FORMS[o.formIdx];
    if (campaign.gold < f.cost || campaign.company.filter((m) => m.alive).length >= 8) return;
    campaign.gold -= f.cost;
    const dead = campaign.company.findIndex((m) => !m.alive);
    const member = newMember(o.formIdx, o.name);
    if (dead >= 0) campaign.company[dead] = member; else campaign.company.push(member);
    beep('heal', campaign.muted); persist();
  },
  buyRelic: (i) => {
    const r = ui.relicOffers[i];
    if (campaign.gold < r.price) return;
    campaign.gold -= r.price;
    const cap = campaign.company.find((m) => m.alive && m.commander) || campaign.company.find((m) => m.alive);
    if (cap) cap.relic = r;
    beep('bank', campaign.muted); persist();
  },
  healAll: () => {
    if (campaign.gold < 60) return;
    campaign.gold -= 60;
    campaign.company.forEach((m) => { if (m.alive) m.hp = UNIT_FORMS[m.formIdx].hp; });
    beep('heal', campaign.muted); persist();
  },
  selectUnit: (uid) => {
    const u = battle?.units.find((x) => x.uid === uid);
    if (u && u.hp > 0 && !u.acted) { battle.selected = u; ui.pendingSkill = -1; beep('select', campaign.muted); render(); }
  },
  skill: (i) => { ui.pendingSkill = ui.pendingSkill === i ? -1 : i; render(); },
  guard: () => {
    const u = battle?.selected; if (!u || u.acted) return;
    u.status.shield = 1; u.acted = true; u.moved = true;
    battle.log.push(`${u.name} guards (+4 armour until next turn)`);
    computeIntents(battle); beep('select', campaign.muted); render();
  },
  endTurn: () => { if (battle && !battle.over) { endPlayerTurn(battle, battleRng); ui.pendingSkill = -1; beep('move', campaign.muted); render(); } },
  withdraw: () => withdraw(),
  finishBattle: () => finishBattle(),
};

function boardClick(x, y) {
  if (!battle || battle.over) return;
  const gx = Math.floor((x - BOARD.x) / BOARD.tile), gy = Math.floor((y - BOARD.y) / BOARD.tile);
  if (gx < 0 || gy < 0 || gx >= COLS || gy >= ROWS) return;
  const target = unitAt(battle, gx, gy);
  const sel = battle.selected;
  if (sel && ui.pendingSkill >= 0 && target && !sel.acted) {
    const skill = sel.skills[ui.pendingSkill];
    const wantSide = skill.effect === 'heal' || skill.effect === 'shield' || skill.effect === 'inspire' ? 'you' : 'foe';
    if (target.side === wantSide && dist(sel, target) <= skill.range) {
      doAttack(battle, sel, target, ui.pendingSkill, battleRng);
      campaign.codexSeen[skill.id] = true; ui.pendingSkill = -1; beep('hit', campaign.muted); render(); return;
    }
  }
  if (target && target.side === 'you' && !target.acted) { battle.selected = target; ui.pendingSkill = -1; beep('select', campaign.muted); render(); return; }
  if (!sel || sel.acted) return;
  if (target && target.side === 'foe' && dist(sel, target) <= sel.range + (battle.terrain[sel.y][sel.x] === 'hill' ? 1 : 0)) {
    ui.planTarget = target;
    doAttack(battle, sel, target, -1, battleRng);
    beep(target.hp <= 0 ? 'kill' : 'hit', campaign.muted); render(); return;
  }
  if (!sel.moved && moveRange(battle, sel).has(gx + ',' + gy)) {
    sel.x = gx; sel.y = gy; sel.moved = true;
    battle.log.push(`${sel.name} moves to ${battle.terrain[gy][gx]}`);
    computeIntents(battle); beep('move', campaign.muted); render();
  }
}

canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { actions[b.action]?.(b.payload); return; }
  }
  boardClick(x, y);
});
canvas.addEventListener('mousemove', (e) => {
  if (!battle) return;
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  const gx = Math.floor((x - BOARD.x) / BOARD.tile), gy = Math.floor((y - BOARD.y) / BOARD.tile);
  const h = gx >= 0 && gy >= 0 && gx < COLS && gy < ROWS ? { x: gx, y: gy } : null;
  if (JSON.stringify(h) !== JSON.stringify(battle.hover)) { battle.hover = h; render(); }
});
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'e') actions.endTurn();
  else if (k === 'g') actions.guard();
  else if (k === 'm') actions.mute();
  else if (k === '1' || k === '2') actions.skill(Number(k) - 1);
  else if (k === 'b' && campaign.screen === 'campaign') actions.bank();
  else if (k === 'escape') actions.campaign();
});

// ---- Shot scenes: real game states, staged late-game for the cover ----
function stageCover() {
  campaign = newCampaign();
  campaign.fieldsCleared = 31; campaign.banked = 1240; campaign.unbanked = 180;
  campaign.pressStreak = 2; campaign.day = 14; campaign.gold = 340; campaign.wins = 19; campaign.battles = 23;
  for (let i = 0; i < 31; i++) campaign.cleared[i] = true;
  campaign.condIdx = 2;
  beginField(37);
  const you = battle.units.filter((u) => u.side === 'you');
  const foes = battle.units.filter((u) => u.side === 'foe');
  const place = (u, x, y, hp) => { u.x = x; u.y = y; if (hp) u.hp = hp; };
  place(you[0], 4, 4, 21); place(you[1], 3, 2, 17); place(you[2], 2, 4, 19);
  place(you[3], 5, 3, 26); place(you[4], 2, 6, 22); place(you[5], 5, 5, 14);
  you[6].hp = 0; you[7].hp = 0;
  place(foes[0], 6, 2, 9); place(foes[1], 8, 3, 24); place(foes[2], 8, 0, 15);
  place(foes[3], 9, 5, 12); place(foes[4], 7, 6, 20);
  battle.terrain[2][3] = 'hill'; battle.terrain[2][6] = 'forest'; battle.terrain[4][4] = 'plain'; battle.terrain[3][5] = 'plain';
  foes.slice(5).forEach((f) => { f.hp = 0; });
  foes[1].status.burn = 4; you[5].status.shield = 1;
  battle.turn = 9; battle.valor = 145;
  battle.log = ['Fenn holds the shrine: +25 unbanked valor', 'Mira Sunbanner wounds Madame Cinder — the ledger trembles'];
  battle.selected = you[1]; ui.planTarget = foes[0];
  // price the cover PLAN honestly: captain HP set so the volley is lethal
  foes[0].hp = attackCalc(battle, you[1], foes[0]).dmg;
  computeIntents(battle);
}
const shot = params.get('shot');
if (shot === 'cover') stageCover();
else if (shot === 'campaign') {
  campaign = newCampaign(); campaign.unbanked = 240; campaign.banked = 860; campaign.pressStreak = 2;
  campaign.day = 9; campaign.gold = 310; campaign.wins = 11; campaign.battles = 13;
  for (let i = 0; i < 17; i++) campaign.cleared[i] = true;
  campaign.fieldsCleared = 17; ui.page = 1; campaign.screen = 'campaign';
} else if (shot === 'recruit') { campaign = newCampaign(); campaign.gold = 420; campaign.screen = 'recruit'; makeOffers(); }
else if (shot === 'codex') { campaign = newCampaign(); campaign.screen = 'codex'; campaign.feats = { 0: 1, 2: 1, 5: 1 }; }

render();
window.__shotReady = true;
window.__tactics = {
  get campaign() { return campaign; }, get battle() { return battle; },
  actions, beginField, boardClick, alive: () => battle && { you: alive(battle, 'you').length, foe: alive(battle, 'foe').length, over: battle.over, turn: battle.turn },
};
