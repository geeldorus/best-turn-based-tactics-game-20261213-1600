// Campaign state: the company, the ledger (banked vs unbanked valor),
// permadeath memorial, achievements, ascension, localStorage save.
import { UNIT_FORMS, COMMANDERS, NAMES_YOU } from './data-units.js';
import { FEATS } from './data-skills.js';

const SAVE_KEY = 'sunbanner-ledger-v1';
let cid = 1;
export const newMember = (formIdx, name, commander = null) => ({
  id: cid++, formIdx, name, commander, hp: UNIT_FORMS[formIdx].hp,
  xp: 0, alive: true, relic: null, kills: 0,
});
export function newCampaign() {
  cid = 1;
  const starters = [31, 1, 4, 0, 2, 3, 12, 5];
  return {
    screen: 'campaign', gold: 220, banked: 0, unbanked: 0, pressStreak: 0,
    fieldsCleared: 0, cleared: {}, condIdx: 0, ascension: 0, day: 1,
    company: starters.map((ci, i) => newMember(ci * 4 + (i < 2 ? 1 : 0), i === 0 ? COMMANDERS[0].name : NAMES_YOU[i], i === 0 ? COMMANDERS[0].name : null)),
    memorial: [], feats: {}, codexSeen: {}, muted: false, battles: 0, wins: 0,
  };
}
export function save(c) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...c, screen: 'campaign' })); } catch {}
}
export function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw);
    cid = 1 + Math.max(0, ...c.company.map((m) => m.id));
    return c;
  } catch { return null; }
}
export const feat = (c, id, by = 1) => { c.feats[id] = Math.min(FEATS[id].goal, (c.feats[id] || 0) + by); };
export const featsDone = (c) => FEATS.filter((f) => (c.feats[f.id] || 0) >= f.goal).length;
// After a battle: fold unit results back into the company (permadeath!).
export function settleBattle(c, battle) {
  const fallen = [];
  for (const u of battle.units.filter((x) => x.side === 'you')) {
    const m = c.company.find((x) => x.id === u.companyId);
    if (!m) continue;
    if (u.hp <= 0) { m.alive = false; m.hp = 0; fallen.push(m.name); c.memorial.push(`${m.name} — ${battle.form.name}, turn ${battle.turn}`); }
    else { m.hp = u.hp; m.xp += 12; if (m.xp >= 36 && m.formIdx % 4 < 3) { m.formIdx++; m.hp = UNIT_FORMS[m.formIdx].hp; m.xp = 0; } }
  }
  return fallen;
}
