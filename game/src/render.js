// Canvas rendering: bright meadow battlefield, LARGE units with in-world
// intent labels, four-side HUD fractions, PLAN line, bottom totals strip.
import { COLS, ROWS, TERRAIN, alive, dist, planLine, moveRange } from './engine.js';
import { FIELDS, CONDITIONS, GENERATORS } from './data-fields.js';
import { UNIT_FORMS, COMMANDERS } from './data-units.js';
import { SKILLS, RELICS, FEATS } from './data-skills.js';
import { featsDone } from './state.js';

export const W = 1280, H = 720;
export const BOARD = { x: 208, y: 70, tile: 71 };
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

// ---- Unit figures: one silhouette per weapon archetype, so the 32 classes
// read at a glance. Drawn in local coords: origin at the feet, +x = facing,
// roughly 62 tall. Team colour rides on the sash, shield and base ring.
const STEEL = '#d7dee3', STEEL_D = '#546e7a', WOOD = '#8d6e63', SKIN = '#f2c79b';
function poly(pts, fill, stroke) {
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke(); }
}
function circ(x, y, r, fill, stroke) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke(); }
}
function limb(x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.lineCap = 'butt';
}
function shade(hex, f) { // multiply a #rrggbb colour toward black/white
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1))));
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

export function drawFigure(u, cx, baseY, s) {
  const team = u.side === 'you' ? '#1565c0' : '#b71c1c';
  const dir = u.side === 'you' ? 1 : -1;
  const col = u.color, dark = shade(col, 0.68), light = shade(col, 1.35);
  const w = u.weapon;
  ctx.save(); ctx.translate(cx, baseY); ctx.scale(dir * s, s);
  const robe = w === 'staff' || w === 'cross' || w === 'lantern' || w === 'bell' || w === 'banner';
  const bulky = w === 'hammer' || w === 'shield';
  // ---- back gear (behind the body)
  if (w === 'banner' || w === 'lantern' || w === 'bell') {
    limb(-17, 0, -17, -66, 3.4, WOOD);
    if (w === 'banner') { poly([[-17, -66], [3, -61], [-17, -52]], team, 'rgba(0,0,0,.35)'); circ(-11, -59, 3.4, '#ffe082'); }
    if (w === 'lantern') { limb(-17, -66, -8, -66, 3, WOOD); rr(-14, -66, 12, 15, 3, '#fff59d', '#8a6d3b'); circ(-8, -58, 4.6, '#ffb300'); }
    if (w === 'bell') { limb(-17, -66, -7, -66, 3, WOOD); poly([[-13, -66], [-1, -66], [1, -54], [-15, -54]], '#f9a825', '#8a6d3b'); circ(-7, -51, 2.6, '#8a6d3b'); }
  }
  if (w === 'bow' || w === 'crossbow') { // quiver with fletching
    ctx.save(); ctx.translate(-11, -34); ctx.rotate(0.5); rr(-3.4, -8, 6.8, 20, 2, WOOD, 'rgba(0,0,0,.35)'); ctx.restore();
    poly([[-16, -50], [-11, -44], [-19, -43]], '#ef5350'); poly([[-12, -52], [-8, -45], [-15, -44]], '#ffee58');
  }
  if (u.commander) poly([[-9, -40], [-22, -6], [-24, 0], [-8, -2]], shade(team, 0.8)); // commander cape
  // ---- horse + rider
  if (w === 'lance') {
    const horse = u.side === 'you' ? '#a1887f' : '#616161';
    limb(-17, -16, -19, 0, 5, shade(horse, 0.8)); limb(13, -16, 15, 0, 5, shade(horse, 0.8));
    limb(-11, -16, -10, 0, 5, horse); limb(19, -16, 21, 0, 5, horse);
    ctx.fillStyle = horse; ctx.beginPath(); ctx.ellipse(0, -23, 25, 11.5, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.6; ctx.stroke();
    poly([[16, -30], [27, -44], [33, -40], [24, -20]], horse, 'rgba(0,0,0,.35)'); // neck
    poly([[26, -46], [40, -40], [38, -34], [27, -38]], horse, 'rgba(0,0,0,.35)'); // head
    poly([[27, -46], [29, -52], [32, -45]], shade(horse, 0.75)); // ear
    poly([[15, -32], [26, -45], [29, -42], [19, -27]], shade(horse, 0.55)); // mane
    ctx.strokeStyle = shade(horse, 0.55); ctx.lineWidth = 4; ctx.beginPath();
    ctx.moveTo(-24, -28); ctx.quadraticCurveTo(-32, -16, -29, -4); ctx.stroke(); // tail
    rr(-12, -36, 22, 9, 3, team, 'rgba(0,0,0,.35)'); // saddle cloth
    limb(-3, -34, 4, -20, 6.5, dark); // rider leg
    poly([[-11, -56], [3, -56], [6, -34], [-8, -34]], col, 'rgba(0,0,0,.4)'); // rider torso
    limb(-9, -48, 7, -40, 5, team); // sash
    circ(-4, -61, 8, SKIN, 'rgba(0,0,0,.3)');
    ctx.fillStyle = STEEL; ctx.beginPath(); ctx.arc(-4, -63, 8.4, Math.PI, 0); ctx.fill();
    poly([[-4, -71], [-13, -66], [-5, -64]], team); // plume
    limb(-18, -66, 34, -42, 3.6, WOOD); // lance
    poly([[34, -42], [26, -46], [28, -38]], STEEL, STEEL_D);
    poly([[24, -47], [12, -52], [15, -44]], team); // pennant
    if (u.commander) crown(-4, -70, team);
    ctx.restore(); return;
  }
  // ---- golem: blocky stone, glowing eyes
  if (w === 'fist') {
    const stone = '#9e968c', stoneD = '#6f675e';
    rr(-17, -16, 13, 16, 3, stoneD, 'rgba(0,0,0,.4)'); rr(5, -16, 13, 16, 3, stoneD, 'rgba(0,0,0,.4)');
    rr(-21, -46, 42, 34, 7, stone, 'rgba(0,0,0,.45)');
    rr(-30, -48, 12, 30, 5, stoneD, 'rgba(0,0,0,.4)'); rr(18, -48, 12, 30, 5, stoneD, 'rgba(0,0,0,.4)');
    rr(-31, -20, 14, 12, 4, stone, 'rgba(0,0,0,.45)'); rr(17, -20, 14, 12, 4, stone, 'rgba(0,0,0,.45)');
    rr(-11, -62, 22, 17, 4, stone, 'rgba(0,0,0,.45)');
    circ(-5, -54, 2.6, '#ffb300'); circ(5, -54, 2.6, '#ffb300');
    limb(-6, -47, 6, -47, 2.4, 'rgba(0,0,0,.5)');
    limb(-14, -40, -4, -30, 1.8, 'rgba(0,0,0,.35)'); limb(12, -38, 6, -26, 1.8, 'rgba(0,0,0,.35)'); // cracks
    circ(-14, -44, 4.5, '#7cb342'); circ(15, -30, 3.6, '#7cb342'); // moss
    circ(0, -34, 5, team, 'rgba(0,0,0,.4)'); // team core
    if (u.commander) crown(0, -62, team);
    ctx.restore(); return;
  }
  // ---- legs / robe skirt
  if (robe) poly([[-13, -36], [13, -36], [19, 0], [-19, 0]], col, 'rgba(0,0,0,.4)');
  else {
    limb(-7, -16, -9, -2, 7, shade(col, 0.55)); limb(7, -16, 10, -2, 7, shade(col, 0.55));
    rr(-14, -4, 11, 4.5, 2, '#4e342e'); rr(4, -4, 11, 4.5, 2, '#4e342e'); // boots
  }
  // ---- torso
  const tw = bulky ? 19 : w === 'dagger' || w === 'rapier' || w === 'fans' ? 11.5 : 14.5;
  poly([[-tw, -40], [tw, -40], [tw - 3, -12], [-(tw - 3), -12]], col, 'rgba(0,0,0,.4)');
  poly([[-tw, -40], [-2, -40], [-4, -12], [-(tw - 3), -12]], light); // lit side
  limb(-tw + 2, -37, tw - 2, -17, 5.5, team); // team sash
  rr(-tw + 3, -15, (tw - 3) * 2, 4.5, 2, '#5d4037'); // belt
  circ(0, -31, 3.6, '#fff8e1', 'rgba(0,0,0,.3)'); // chest badge
  for (let i = 0; i < (u.rankIdx || 0); i++) poly([[-tw + 4 + i * 6, -22], [-tw + 7 + i * 6, -25], [-tw + 10 + i * 6, -22]], '#ffd54f'); // rank chevrons
  // ---- head + headgear
  circ(0, -48, 9, SKIN, 'rgba(0,0,0,.3)');
  circ(3.4, -48, 1.3, '#263238'); // eye
  if (w === 'staff') { // tall bent wizard hat + beard
    poly([[-5, -40], [6, -40], [1, -30]], '#eceff1');
    poly([[-12, -54], [12, -54], [3, -78], [9, -70], [-2, -60]], dark, 'rgba(0,0,0,.4)');
    rr(-13, -56, 26, 4.5, 2, dark, 'rgba(0,0,0,.4)');
    circ(4, -72, 2.4, '#ffe082');
  } else if (w === 'bow' || w === 'crossbow' || w === 'dagger' || w === 'rapier' || w === 'fans') { // hood
    poly([[-11, -42], [-10, -56], [2, -62], [11, -54], [10, -42], [4, -52], [-5, -52]], dark, 'rgba(0,0,0,.4)');
    if (w === 'dagger' || w === 'rapier') rr(-8, -51, 17, 4.6, 2, '#263238'); // mask band
  } else if (w === 'cross') { // medic cap
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, -52, 9.4, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1.4; ctx.stroke();
    rr(-1.6, -61, 3.2, 8, 1, '#c62828'); rr(-4, -58.6, 8, 3.2, 1, '#c62828');
  } else if (w === 'pike') { // wide-brim helm
    ctx.fillStyle = STEEL; ctx.beginPath(); ctx.arc(0, -52, 9, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -52, 15, 3.6, 0, 0, 7); ctx.fillStyle = STEEL_D; ctx.fill();
  } else if (w === 'hammer') { // horned helm
    ctx.fillStyle = STEEL_D; ctx.beginPath(); ctx.arc(0, -51, 10, Math.PI, 0); ctx.fill();
    poly([[-9, -55], [-19, -63], [-17, -50]], '#efebe9', 'rgba(0,0,0,.35)');
    poly([[9, -55], [19, -63], [17, -50]], '#efebe9', 'rgba(0,0,0,.35)');
    rr(-10, -53, 20, 4, 2, '#37474f');
  } else if (w === 'flask' || w === 'bomb') { // goggles
    circ(-3.5, -49, 3.6, '#b3e5fc', '#37474f'); circ(4, -49, 3.6, '#b3e5fc', '#37474f');
    limb(-9, -50, 9, -50, 2.6, '#5d4037');
    poly([[-8, -56], [0, -63], [9, -56], [6, -53], [-5, -53]], dark); // messy hair tuft
  } else if (w === 'sling' || w === 'falcon') { // headband with tails
    rr(-9.4, -54, 18.8, 5, 2.4, team);
    poly([[-9, -52], [-17, -44], [-12, -42], [-7, -48]], team);
  } else { // knight / tank / support: steel helm, plume for sword
    ctx.fillStyle = STEEL; ctx.beginPath(); ctx.arc(0, -51, 9.6, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = STEEL_D; ctx.lineWidth = 1.5; ctx.stroke();
    rr(-9.6, -53, 19.2, 3.6, 1.8, STEEL_D);
    if (w === 'sword') poly([[0, -60], [-14, -56], [-15, -48], [-2, -54]], team);
    if (w === 'shield') rr(2, -50, 7, 2.6, 1.3, '#263238'); // visor slit
  }
  if (u.commander) crown(0, w === 'staff' ? -66 : -60, team);
  // ---- front gear
  if (w === 'sword') {
    limb(11, -34, 19, -42, 6, dark); // sword arm
    limb(18, -41, 30, -60, 4.4, STEEL); poly([[30, -60], [25, -61], [28, -54]], STEEL, STEEL_D);
    limb(14, -45, 22, -38, 3.4, '#f9a825'); // guard
    rr(2, -42, 17, 31, 6, team, '#37474f'); // shield
    circ(10.5, -31, 5.4, '#ffe082', 'rgba(0,0,0,.3)');
    limb(10.5, -40, 10.5, -14, 3, 'rgba(255,255,255,.75)'); limb(4, -31, 17, -31, 3, 'rgba(255,255,255,.75)');
  } else if (w === 'shield') { // tower shield swallows the body
    rr(-4, -54, 27, 52, 8, team, '#37474f');
    rr(0, -50, 19, 44, 6, shade(team, 1.25));
    circ(9.5, -36, 7, '#ffe082', 'rgba(0,0,0,.3)');
    limb(9.5, -48, 9.5, -10, 3.4, 'rgba(255,255,255,.8)'); limb(1, -36, 18, -36, 3.4, 'rgba(255,255,255,.8)');
    limb(20, -44, 27, -58, 3.6, WOOD); poly([[27, -58], [23, -57], [26, -50]], STEEL, STEEL_D); // spear stub
  } else if (w === 'bow') {
    ctx.strokeStyle = WOOD; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.arc(14, -33, 19, -1.25, 1.25); ctx.stroke();
    limb(20.5, -50.5, 20.5, -15.5, 1.4, '#eceff1'); // string
    limb(2, -33, 27, -33, 2.6, WOOD); poly([[27, -33], [21, -36.5], [21, -29.5]], STEEL, STEEL_D); // arrow
    limb(8, -36, 19, -33, 5.6, dark);
  } else if (w === 'crossbow') {
    limb(6, -34, 30, -34, 5, WOOD);
    ctx.strokeStyle = WOOD; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(24, -34, 13, -1.35, 1.35); ctx.stroke();
    limb(27.5, -46.5, 27.5, -21.5, 1.3, '#eceff1');
    limb(16, -34, 33, -34, 2.4, STEEL);
    limb(8, -30, 18, -33, 5.6, dark);
  } else if (w === 'pike') {
    limb(19, 0, 19, -72, 3.6, WOOD);
    poly([[19, -80], [14.5, -68], [23.5, -68]], STEEL, STEEL_D);
    poly([[19, -70], [33, -65], [19, -59]], team); // pennant
    circ(6, -28, 10.5, team, '#37474f'); circ(6, -28, 4.4, '#ffe082'); // round shield
    limb(11, -36, 18, -44, 5.6, dark);
  } else if (w === 'staff') {
    limb(19, 0, 19, -58, 3.6, WOOD);
    circ(19, -63, 7, light, 'rgba(0,0,0,.35)'); circ(19, -63, 3.6, '#fffde7');
    circ(11, -70, 1.8, '#ffe082'); circ(27, -72, 1.8, '#ffe082'); circ(28, -55, 1.6, '#ffe082');
    limb(10, -34, 18, -42, 5.6, dark);
  } else if (w === 'cross') { // white apron, red cross, satchel
    poly([[-11, -38], [11, -38], [13, -8], [-13, -8]], '#ffffff', 'rgba(0,0,0,.3)');
    rr(-2.6, -35, 5.2, 17, 1.4, '#c62828'); rr(-8.5, -29.5, 17, 5.2, 1.4, '#c62828');
    rr(-21, -24, 12, 13, 3, WOOD, 'rgba(0,0,0,.35)');
    rr(-16.6, -21.5, 3.2, 8, 1, '#ffffff'); rr(-19, -19.1, 8, 3.2, 1, '#ffffff');
    limb(11, -34, 19, -26, 5.6, dark);
  } else if (w === 'hammer') {
    limb(13, -38, 24, -50, 7.5, dark);
    limb(16, -44, 30, -64, 4.2, WOOD);
    ctx.save(); ctx.translate(29, -63); ctx.rotate(-0.72); rr(-13, -7, 26, 14, 3, STEEL_D, '#263238'); rr(-13, -7, 7, 14, 3, STEEL); ctx.restore();
  } else if (w === 'rapier' || w === 'dagger') {
    limb(9, -34, 18, -30, 5.2, dark);
    limb(17, -30, 31, -38, 3.2, STEEL); poly([[31, -38], [25, -39], [28, -33]], STEEL, STEEL_D);
    circ(16.5, -30, 2.8, '#f9a825');
    limb(-9, -34, -16, -24, 5.2, dark);
  } else if (w === 'fans') {
    for (const [fx, fy, a] of [[19, -38, -0.5], [-18, -30, 2.6]]) {
      ctx.save(); ctx.translate(fx, fy); ctx.rotate(a);
      ctx.fillStyle = light; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 13, -0.9, 0.9); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 1.5; ctx.stroke();
      for (let i = -2; i <= 2; i++) limb(0, 0, Math.cos(i * 0.4) * 13, Math.sin(i * 0.4) * 13, 1.2, dark);
      ctx.restore();
    }
    limb(9, -34, 18, -37, 5.2, dark); limb(-9, -34, -17, -30, 5.2, dark);
  } else if (w === 'flask') {
    limb(10, -34, 19, -28, 5.6, dark);
    circ(23, -24, 9.5, 'rgba(178,255,89,.85)', '#33691e');
    circ(20, -20, 2.2, '#f1f8e9'); circ(26, -27, 1.7, '#f1f8e9'); circ(24, -17, 1.4, '#f1f8e9');
    rr(20.4, -37, 5.2, 6, 1.6, '#a1887f', 'rgba(0,0,0,.35)');
    rr(-21, -22, 11, 12, 3, WOOD, 'rgba(0,0,0,.35)'); circ(-15.5, -25, 3, '#80deea', 'rgba(0,0,0,.3)');
  } else if (w === 'bomb') {
    limb(10, -34, 18, -30, 5.6, dark);
    circ(24, -26, 10.5, '#37474f', '#102027'); circ(20.5, -30, 3.2, 'rgba(255,255,255,.55)');
    ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 2.2; ctx.beginPath();
    ctx.moveTo(26, -36); ctx.quadraticCurveTo(31, -43, 27, -47); ctx.stroke();
    circ(27, -48, 3, '#ffb300'); circ(27, -48, 1.5, '#fffde7');
  } else if (w === 'sling') {
    limb(9, -36, 17, -52, 5.6, dark);
    ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(17, -52); ctx.quadraticCurveTo(30, -66, 20, -72); ctx.stroke();
    circ(20, -73, 4.2, '#90a4ae', '#455a64');
    rr(-20, -24, 11, 12, 3, WOOD, 'rgba(0,0,0,.35)');
  } else if (w === 'falcon') {
    limb(9, -34, 20, -38, 5.6, dark);
    ctx.fillStyle = '#78909c'; ctx.beginPath(); ctx.ellipse(23, -46, 6.5, 9.5, 0.25, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.5; ctx.stroke();
    poly([[19, -52], [10, -62], [22, -58]], '#546e7a'); // raised wing
    circ(27, -55, 4.6, '#eceff1', 'rgba(0,0,0,.3)');
    poly([[31, -56], [36, -53.5], [31, -51.5]], '#f9a825'); // beak
    poly([[20, -37], [17, -28], [24, -29]], '#546e7a'); // tail
  } else if (w === 'lantern' || w === 'bell' || w === 'banner') {
    limb(10, -34, 18, -26, 5.6, dark);
    circ(20, -24, 4, '#ffe082', 'rgba(0,0,0,.3)'); // hand bell / charm
  }
  ctx.restore();
}
function crown(x, y, team) { // commander crown; foe crowns grow horns
  if (team === '#b71c1c') {
    poly([[x - 8, y - 2], [x - 17, y - 12], [x - 15, y + 1]], '#4e342e', 'rgba(0,0,0,.4)');
    poly([[x + 8, y - 2], [x + 17, y - 12], [x + 15, y + 1]], '#4e342e', 'rgba(0,0,0,.4)');
  }
  poly([[x - 9, y], [x - 9, y - 8], [x - 4.5, y - 3], [x, y - 10], [x + 4.5, y - 3], [x + 9, y - 8], [x + 9, y]], '#ffd54f', '#8a6d3b');
  circ(x, y - 3.4, 2.2, team);
}

function drawUnit(u, px, py, selected) {
  const tile = BOARD.tile, cx = px + tile / 2, base = py + tile - 12;
  const team = u.side === 'you' ? BLUE : RED;
  // ground shadow + team base ring: side reads before the figure does
  ctx.fillStyle = 'rgba(0,0,0,.20)'; ctx.beginPath(); ctx.ellipse(cx, base + 3, 26, 7.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = u.side === 'you' ? 'rgba(21,101,192,.20)' : 'rgba(183,28,28,.20)';
  ctx.beginPath(); ctx.ellipse(cx, base + 2, 29, 9, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = team; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.ellipse(cx, base + 2, 29, 9, 0, 0, 7); ctx.stroke();
  if (selected) {
    ctx.strokeStyle = '#ff8f00'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.ellipse(cx, base + 2, 34, 11, 0, 0, 7); ctx.stroke();
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const kx = cx + dx * (tile / 2 - 3), ky = py + (dy < 0 ? 3 : tile - 3);
      ctx.beginPath(); ctx.moveTo(kx - dx * 10, ky); ctx.lineTo(kx, ky); ctx.lineTo(kx, ky - dy * 10); ctx.stroke();
    }
  }
  const s = (tile / 72) * (u.commander ? 1.15 : u.weapon === 'fist' ? 1.1 : 1.02);
  drawFigure(u, cx, base, s);
  hpBar(px + 7, py + tile - 9, 44, u.hp, u.maxHp, u.side === 'you' ? GREEN : RED);
  txt(`${u.hp}`, px + tile - 4, py + tile - 5.5, 11, INK, 'right');
}

// In-world labels, laid out as one pass so none is clipped by the board edge
// or overlaps another: short names, clamped x, collision push-apart, and a
// drop into the tile top only when sideways room runs out.
function shortName(u) {
  const parts = u.name.split(' ');
  return parts.length > 1 ? (u.side === 'you' ? parts[0] : parts[parts.length - 1]) : u.name;
}
function shortIntent(u) {
  let s = (u.intent || '').replace(/heal (\S+(?: \S+)?) \+/, (m, n) => `heal ${n.split(' ').pop()} +`);
  if (u.side === 'you') s = s.replace('● ready', '●').replace('✓ done', '✓').replace('🛡 shielded', '🛡');
  return s;
}
function drawLabels(units) {
  const { x: bx, y: by, tile } = BOARD;
  const boardW = tile * COLS;
  ctx.font = '700 11.5px system-ui, sans-serif';
  const labels = units.map((u) => {
    const text = `${u.commander ? '★ ' : ''}${shortName(u)} ${shortIntent(u)}`.trim();
    const w = Math.min(158, ctx.measureText(text).width + 14);
    const cx = Math.max(bx + w / 2 + 2, Math.min(bx + boardW - w / 2 - 2, bx + u.x * tile + tile / 2));
    return { u, text, w, cx, cy: by + u.y * tile - 6, homeY: by + u.y * tile };
  });
  for (let pass = 0; pass < 24; pass++) {
    let moved = false;
    for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) {
      const a = labels[i], b = labels[j];
      const ox = (a.w + b.w) / 2 + 3 - Math.abs(a.cx - b.cx);
      const oy = 19 - Math.abs(a.cy - b.cy);
      if (ox <= 0 || oy <= 0) continue;
      moved = true;
      const [l, r] = a.cx <= b.cx ? [a, b] : [b, a];
      const pushL = Math.min(ox / 2, l.cx - l.w / 2 - bx - 2);
      const pushR = Math.min(ox / 2, bx + boardW - 2 - (r.cx + r.w / 2));
      l.cx -= Math.max(0, pushL); r.cx += Math.max(0, pushR);
      if (ox - Math.max(0, pushL) - Math.max(0, pushR) > 1) { // no sideways room: drop the lower-row label
        const drop = a.homeY >= b.homeY ? a : b;
        if (drop.cy < drop.homeY + 13) drop.cy = Math.min(drop.homeY + 13, drop.cy + oy);
        else { const other = drop === a ? b : a; other.cy = Math.max(by - 7, other.cy - oy); }
      }
    }
    if (!moved) break;
  }
  for (const { u, text, w, cx, cy } of labels) {
    rr(cx - w / 2, cy - 9, w, 18, 9, u.side === 'you' ? '#e3f2fd' : '#ffebee', u.side === 'you' ? BLUE : RED);
    txt(text, cx, cy + 0.5, 11.5, u.side === 'you' ? '#0d47a1' : '#7f0000', 'center');
  }
}

// ---- Battlefield tiles: grass texture, dirt road, pines, mounds, shrine glow
function hash(x, y, n) { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); }
function pine(cx, base, h, tone) {
  ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.ellipse(cx, base, h * 0.34, h * 0.09, 0, 0, 7); ctx.fill();
  rr(cx - 2, base - h * 0.16, 4, h * 0.16, 1.5, '#6d4c41');
  for (let i = 0; i < 3; i++) {
    const wdt = h * (0.52 - i * 0.13), top = base - h * (0.34 + i * 0.3), bot = base - h * (0.1 + i * 0.3);
    poly([[cx - wdt / 2, bot], [cx + wdt / 2, bot], [cx, top]], i === 2 ? shade(tone, 1.25) : tone, 'rgba(27,67,50,.45)');
  }
}
function tileNote(s, px, py, color) {
  ctx.font = '700 9.5px system-ui, sans-serif';
  const w = ctx.measureText(s).width + 10;
  rr(px + 3, py + 3, w, 13, 6, 'rgba(255,248,231,.85)');
  txt(s, px + 3 + w / 2, py + 9.5, 9.5, color, 'center');
}
function drawTile(b, x, y, px, py, t, occupied) {
  const tile = BOARD.tile;
  ctx.fillStyle = (x + y) % 2 ? b.form.light : b.form.dark; ctx.fillRect(px, py, tile, tile);
  // dirt road along the middle row, worn patches elsewhere
  if (y === 3 && t !== 'water') {
    ctx.fillStyle = 'rgba(188,152,96,.4)'; ctx.fillRect(px, py + tile * 0.3, tile, tile * 0.42);
    ctx.fillStyle = 'rgba(141,110,70,.35)';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(px + 8 + hash(x, y, i) * (tile - 16), py + tile * (0.38 + hash(x, y, i + 9) * 0.26), 5, 2.2, 0, 0, 7); ctx.fill(); }
  } else if (t === 'plain' || t === 'forest' || t === 'hill') {
    ctx.fillStyle = 'rgba(188,152,96,.16)';
    ctx.beginPath(); ctx.ellipse(px + 14 + hash(x, y, 3) * (tile - 28), py + 14 + hash(x, y, 4) * (tile - 28), 13, 6, hash(x, y, 5), 0, 7); ctx.fill();
  }
  // grass tufts + occasional flowers on open ground
  if (t !== 'water' && t !== 'wall') {
    ctx.strokeStyle = 'rgba(46,102,40,.55)'; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const gx = px + 7 + hash(x, y, i * 2) * (tile - 14), gy = py + 10 + hash(x, y, i * 2 + 1) * (tile - 16);
      ctx.beginPath();
      ctx.moveTo(gx, gy); ctx.lineTo(gx - 2.6, gy - 6);
      ctx.moveTo(gx + 2, gy); ctx.lineTo(gx + 2.4, gy - 7.5);
      ctx.moveTo(gx + 4, gy); ctx.lineTo(gx + 6.4, gy - 5.4);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    if (hash(x, y, 21) < 0.42) for (let i = 0; i < 3; i++) {
      circ(px + 10 + hash(x, y, 30 + i) * (tile - 20), py + 10 + hash(x, y, 40 + i) * (tile - 20), 2.1, ['#ffffff', '#ffee58', '#f8bbd0'][i % 3]);
    }
  }
  if (t === 'forest') {
    pine(px + 20, py + tile - 14, 46, '#2e7d32');
    pine(px + 50, py + tile - 10, 36, '#388e3c');
    pine(px + 36, py + tile - 24, 30, '#43a047');
    if (!occupied) tileNote('cover −3', px, py, '#1b5e20');
  } else if (t === 'hill') {
    ctx.fillStyle = 'rgba(160,124,64,.4)'; ctx.beginPath(); ctx.ellipse(px + tile / 2, py + tile - 16, 30, 15, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = 'rgba(196,160,92,.55)'; ctx.beginPath(); ctx.ellipse(px + tile / 2 - 4, py + tile - 20, 21, 11, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(109,76,0,.55)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(px + tile / 2, py + tile - 15, 25, 12, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(px + tile / 2 - 3, py + tile - 19, 16, 8, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    limb(px + tile / 2 + 8, py + tile - 28, px + tile / 2 + 8, py + 12, 2.6, WOOD);
    poly([[px + tile / 2 + 8, py + 12], [px + tile / 2 + 22, py + 16], [px + tile / 2 + 8, py + 21]], '#f9a825');
    if (!occupied) tileNote('+1 rng +2 dmg', px, py, '#6d4c00');
  } else if (t === 'water') {
    ctx.fillStyle = '#7ec8e3'; ctx.fillRect(px + 2, py + 2, tile - 4, tile - 4);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(px + 2, py + 2, tile - 4, 9);
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const wx = px + 8 + i * (tile - 16) / 4, wy = py + 18 + r * 17 + (i % 2 ? -3.4 : 3.4);
        i ? ctx.lineTo(wx, wy) : ctx.moveTo(wx, wy);
      }
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    if (!occupied) tileNote('ford · slow', px, py, '#01579b');
  } else if (t === 'wall') {
    ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.ellipse(px + tile / 2, py + tile - 12, 30, 6, 0, 0, 7); ctx.fill();
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) {
      const bx2 = px + 6 + i * 20 + (r % 2 ? 7 : 0), by2 = py + 16 + r * 14;
      if (bx2 + 18 > px + tile - 4) continue;
      rr(bx2, by2, 18, 12, 2, r === 0 ? '#c9b995' : '#b8a88f', '#8a7a5f');
    }
    circ(px + 16, py + 20, 3.4, '#7cb342'); circ(px + tile - 14, py + 44, 2.8, '#7cb342'); // moss
    if (!occupied) tileNote('wall', px, py, '#5d4c33');
  } else if (t === 'shrine') {
    const glow = ctx.createRadialGradient(px + tile / 2, py + 34, 4, px + tile / 2, py + 34, 38);
    glow.addColorStop(0, 'rgba(255,213,79,.75)'); glow.addColorStop(1, 'rgba(255,213,79,0)');
    ctx.fillStyle = glow; ctx.fillRect(px, py, tile, tile);
    ctx.strokeStyle = 'rgba(141,110,70,.8)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(px + tile / 2, py + tile - 15, 27, 9, 0, 0, 7); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2;
      circ(px + tile / 2 + Math.cos(a) * 27, py + tile - 15 + Math.sin(a) * 9, 3.2, '#a1887f', 'rgba(0,0,0,.3)');
    }
    rr(px + 13, py + 26, 7, 30, 2, '#bcaaa4', '#8d6e63'); rr(px + tile - 20, py + 26, 7, 30, 2, '#bcaaa4', '#8d6e63');
    limb(px + tile / 2, py + tile - 14, px + tile / 2, py + 8, 3.4, WOOD);
    poly([[px + tile / 2, py + 8], [px + tile / 2 + 24, py + 14], [px + tile / 2, py + 24]], '#f9a825', 'rgba(0,0,0,.3)');
    circ(px + tile / 2 + 8, py + 15.5, 3.6, '#fff8e1');
    if (!occupied) tileNote('SHRINE +25', px, py, ACCENT);
  }
  ctx.strokeStyle = 'rgba(90,110,60,.3)'; ctx.lineWidth = 1; ctx.strokeRect(px + 0.5, py + 0.5, tile - 1, tile - 1);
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
    if (u.hp > 0) drawFigure(u, 33, y + 25, 0.54);
    txt(`${u.hp <= 0 ? '✝ ' : ''}${u.name}`, 56, y - 6, 12.5, u.hp <= 0 ? '#8d8577' : INK);
    txt(`${u.className}`, 56, y + 10, 11, '#6b5636');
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
    drawTile(b, x, y, px, py, t, b.units.some((u) => u.hp > 0 && u.x === x && u.y === y));
    if (moves.has(x + ',' + y) && !(sel && sel.x === x && sel.y === y)) {
      // translucent wash + border: the range reads, the battlefield stays visible
      ctx.fillStyle = 'rgba(30,136,229,.17)'; ctx.fillRect(px + 2, py + 2, tile - 4, tile - 4);
      ctx.strokeStyle = 'rgba(21,101,192,.8)'; ctx.lineWidth = 2.4; ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.2; ctx.strokeRect(px + 6, py + 6, tile - 12, tile - 12);
    }
    if (b.hover && b.hover.x === x && b.hover.y === y) { ctx.strokeStyle = '#ff8f00'; ctx.lineWidth = 3; ctx.strokeRect(px + 2, py + 2, tile - 4, tile - 4); }
  }
  ctx.strokeStyle = 'rgba(90,110,60,.55)'; ctx.lineWidth = 2.4; ctx.strokeRect(bx, by, tile * COLS, tile * ROWS);
  // attackable markers: red ring + badge, never text over the unit
  if (sel && !sel.acted) for (const f of foes) if (dist(sel, f) <= sel.range + (b.terrain[sel.y][sel.x] === 'hill' ? 1 : 0)) {
    const fx = bx + f.x * tile, fy = by + f.y * tile;
    ctx.strokeStyle = RED; ctx.lineWidth = 3.6; ctx.beginPath();
    ctx.ellipse(fx + tile / 2, fy + tile - 10, 33, 12, 0, 0, 7); ctx.stroke();
    circ(fx + tile - 11, fy + 12, 10, RED, '#ffffff');
    txt('⚔', fx + tile - 11, fy + 12.5, 12, '#ffffff', 'center');
  }
  const living = [...b.units].filter((u) => u.hp > 0).sort((a, d) => a.y - d.y);
  living.forEach((u) => drawUnit(u, bx + u.x * tile, by + u.y * tile, u === sel));
  drawLabels(living);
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
    txt(`HP ${sel.hp}/${sel.maxHp} · ATK ${sel.atk} · ARM ${sel.def} · MV ${sel.move} · RNG ${sel.range}`, 1024, sy + 20, 12, INK);
    txt(`On ${TERRAIN[b.terrain[sel.y][sel.x]].name}: ${TERRAIN[b.terrain[sel.y][sel.x]].note}`, 1024, sy + 38, 11, '#6b5636', 'left', false);
    sel.skills.forEach((s, i) => btn(1024, sy + 52 + i * 42, 238, 36, `${i + 1} ${s.name} ${s.power} ${s.effect}${sel.cooldowns[i] ? ` (cd ${sel.cooldowns[i]})` : ''}`, 'skill', i, ui.pendingSkill === i ? '#ffd54f' : '#fff3d6', INK, 12.5));
  } else txt('Click a blue-banner unit.\nBlue tiles = move · red ring = strike.\nHover a foe: the PLAN prices it.', 1024, sy + 30, 13, INK, 'left', false);
  btn(1024, 500, 114, 40, '🛡 Guard (G)', 'guard', null);
  btn(1148, 500, 114, 40, '↩ Withdraw', 'withdraw', null, '#ffe0e0');
  // PLAN line (mandatory, engine-computed): action on line one, the priced
  // alternative and the objective maths on line two.
  rr(208, 572, 796, 54, 10, '#24301e', GOLD);
  const hoverUnit = b.hover ? b.units.find((u) => u.hp > 0 && u.x === b.hover.x && u.y === b.hover.y) : null;
  const plan = planLine(b, sel, hoverUnit && hoverUnit.side === 'foe' ? hoverUnit : ui.planTarget);
  const [planMain, planAlt] = plan.split(' | ');
  const fit = (s, max) => { let sz = max; ctx.font = `700 ${sz}px system-ui, sans-serif`; while (ctx.measureText(s).width > 776 && sz > 10) { sz -= 0.5; ctx.font = `700 ${sz}px system-ui, sans-serif`; } return sz; };
  txt(planMain, 606, planAlt ? 588 : 599, fit(planMain, 15), '#ffe9a8', 'center');
  if (planAlt) txt(planAlt, 606, 612, fit(planAlt, 13.5), '#cfe3b8', 'center');
  btn(1012, 572, 262, 54, '▶ END TURN (E)', 'endTurn', null, '#c8e6c9', GREEN, 16);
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
    if (m.alive) drawFigure({ ...f, side: 'you', commander: m.commander }, 34, y + 23, 0.52);
    txt(`${m.alive ? '' : '✝ '}${m.name}`, 58, y - 5, 13, m.alive ? INK : '#8d8577');
    txt(`${f.name} · HP ${m.hp}/${f.hp}${m.relic ? ' · ' + m.relic.name : ''}`, 58, y + 11, 11, '#6b5636');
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
    // portrait disc with the same silhouette the unit fights in
    ctx.fillStyle = shade(f.color, 1.55); ctx.beginPath(); ctx.arc(x + 52, y + 58, 42, 0, 7); ctx.fill();
    ctx.strokeStyle = f.color; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.ellipse(x + 52, y + 94, 27, 6.5, 0, 0, 7); ctx.fill();
    drawFigure({ ...f, side: 'you', commander: null }, x + 52, y + 94, f.weapon === 'lance' ? 0.92 : 1.08);
    txt(o.name, x + 196, y + 30, 18, INK, 'center');
    txt(f.name, x + 196, y + 54, 13, '#6b5636', 'center');
    txt(`HP ${f.hp} · ATK ${f.atk} · ARM ${f.def}`, x + 196, y + 76, 12.5, INK, 'center');
    txt(`MOVE ${f.move} · RNG ${f.range} · ${f.weapon}`, x + 196, y + 94, 12.5, INK, 'center');
    btn(x + 108, y + 104, 176, 28, `Hire for ${f.cost} gold`, 'hire', i, c.gold >= f.cost ? '#c8e6c9' : '#e0d6c2', GREEN, 13);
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
    ctx.save();
    ctx.beginPath(); ctx.arc(x + 15, y, 10.5, 0, 7); ctx.clip();
    ctx.fillStyle = shade(forms[0].color, 1.55); ctx.fillRect(x + 4, y - 11, 22, 22);
    drawFigure({ ...forms[3], side: ci % 2 ? 'foe' : 'you', commander: null }, x + 15, y + 10, 0.27);
    ctx.restore();
    ctx.strokeStyle = forms[0].color; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x + 15, y, 10.5, 0, 7); ctx.stroke();
    txt(`${forms[0].className}`, x + 36, y, 12, INK);
    txt(forms.map((f) => `${f.hp}♥/${f.atk}⚔`).join('  →  '), x + 196, y, 11.5, '#6b5636');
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
