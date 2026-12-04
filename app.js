'use strict';
/* Tiny Home Planner — all units are millimetres.
   Origin (0,0) is the outside top-left corner. +x runs along the 7 m view side, +y towards the forest.
   Items are stored by their centre (x, y), width w, depth d and rotation rot (degrees, clockwise).
   An item's "front" is its local +y side (where you stand to use it). */

const STORE = 'tinyhome-planner-v1';
const $ = (s) => document.querySelector(s);
const svg = $('#plan');
const root = $('#root');

/* ---------------------------------------------------------------- catalogue */
const CATS = [
  ['bath', 'Bathroom'], ['kitchen', 'Kitchen'], ['living', 'Living'], ['sleep', 'Sleeping'],
  ['stairs', 'Stairs & loft'], ['utility', 'Utility & structure'], ['open', 'Doors & windows'],
];
const LIB = [];
const fx = (cat, kind, name, w, d, f = 0, s = 0, b = 0, extra = {}) =>
  LIB.push({ type: 'fx', cat, kind, name, w, d, clr: { f, s, b }, ...extra });
const op = (type, kind, name, w) => LIB.push({ type, cat: 'open', kind, name, w });

fx('bath', 'toilet', 'Toilet', 380, 700, 600, 210, 0);
fx('bath', 'toilet', 'Wall-hung toilet', 360, 540, 600, 220, 0, { label: 'Toilet' });
fx('bath', 'composting', 'Composting toilet', 500, 650, 600, 150, 0);
fx('bath', 'shower', 'Shower 800×800', 800, 800, 600, 0, 0, { label: 'Shower' });
fx('bath', 'shower', 'Shower 900×900', 900, 900, 600, 0, 0, { label: 'Shower' });
fx('bath', 'shower', 'Shower 1200×900', 1200, 900, 600, 0, 0, { label: 'Shower' });
fx('bath', 'bath', 'Bath 1500', 1500, 700, 600);
fx('bath', 'vanity', 'Vanity 600', 600, 450, 700, 0, 0, { label: 'Vanity' });
fx('bath', 'vanity', 'Vanity 900', 900, 460, 700, 0, 0, { label: 'Vanity' });
fx('bath', 'basin', 'Small basin', 450, 330, 600, 0, 0, { label: 'Basin' });

fx('kitchen', 'bench', 'Bench 600', 600, 600, 1000, 0, 0, { label: 'Bench' });
fx('kitchen', 'bench', 'Bench run 1800', 1800, 600, 1000, 0, 0, { label: 'Bench' });
fx('kitchen', 'bench', 'Bench run 2400', 2400, 600, 1000, 0, 0, { label: 'Bench' });
fx('kitchen', 'sink', 'Sink unit 800', 800, 600, 1000, 0, 0, { label: 'Sink' });
fx('kitchen', 'cooktop', 'Cooktop + oven 600', 600, 600, 1000, 0, 0, { label: 'Cooktop' });
fx('kitchen', 'fridge', 'Fridge (tall) 600', 600, 680, 900, 0, 0, { label: 'Fridge' });
fx('kitchen', 'fridge', 'Fridge (bar) 500', 500, 550, 700, 0, 0, { label: 'Fridge' });
fx('kitchen', 'pantry', 'Tall pantry 600', 600, 600, 900, 0, 0, { label: 'Pantry' });
fx('kitchen', 'dishwasher', 'Dishwasher 450', 450, 600, 900, 0, 0, { label: 'DW' });
fx('kitchen', 'island', 'Island 1200', 1200, 700, 900, 0, 900, { label: 'Island' });

fx('living', 'sofa', 'Sofa 3-seat', 2000, 900, 450, 0, 0, { label: 'Sofa' });
fx('living', 'sofa', 'Sofa 2-seat', 1500, 850, 450, 0, 0, { label: 'Sofa' });
fx('living', 'armchair', 'Armchair', 800, 850, 450);
fx('living', 'coffee', 'Coffee table', 1000, 500, 0, 0, 0, { label: 'Coffee tbl' });
fx('living', 'table', 'Dining table (4)', 1200, 800, 600, 600, 600, { label: 'Table' });
fx('living', 'roundtable', 'Round table Ø900', 900, 900, 600, 600, 600, { label: 'Table' });
fx('living', 'chair', 'Chair', 450, 500, 0, 0, 0, { soft: true });
fx('living', 'stove', 'Wood stove', 500, 450, 450, 450, 200, { label: 'Stove' });
fx('living', 'unit', 'TV unit', 1500, 400, 0, 0, 0);
fx('living', 'unit', 'Bookshelf', 800, 300, 500, 0, 0);
fx('living', 'desk', 'Desk', 1200, 600, 700);

fx('sleep', 'bed', 'Single bed', 920, 1880, 500, 500, 0, { label: 'Single' });
fx('sleep', 'bed', 'King single bed', 1070, 2030, 500, 500, 0, { label: 'King single' });
fx('sleep', 'bed', 'Double bed', 1380, 1880, 500, 500, 0, { label: 'Double' });
fx('sleep', 'bed', 'Queen bed', 1530, 2030, 500, 500, 0, { label: 'Queen' });
fx('sleep', 'bed', 'King bed', 1830, 2030, 500, 500, 0, { label: 'King' });
fx('sleep', 'wardrobe', 'Wardrobe 1000', 1000, 600, 700, 0, 0, { label: 'Wardrobe' });
fx('sleep', 'unit', 'Drawers', 800, 450, 700);

fx('stairs', 'stair', 'Straight stair 800 wide', 800, 2800, 900, 0, 0, { label: 'Stair' });
fx('stairs', 'stair', 'Alternating-tread stair', 600, 1800, 800, 0, 0, { label: 'Stair' });
fx('stairs', 'ladder', 'Loft ladder', 500, 1100, 600, 0, 0, { label: 'Ladder' });
fx('stairs', 'spiral', 'Spiral stair Ø1400', 1400, 1400, 0, 0, 0, { label: 'Spiral' });
fx('stairs', 'loftfloor', 'Loft floor area', 4000, 2400, 0, 0, 0, { label: 'Loft floor', nc: true, level: 'loft' });

fx('utility', 'washer', 'Washer / dryer', 600, 600, 900, 0, 0, { label: 'Washer' });
fx('utility', 'hws', 'Hot water cylinder', 550, 550, 0, 0, 0, { label: 'HWS' });
fx('utility', 'column', 'Post 100×100', 100, 100, 0, 0, 0, { label: '' });
fx('utility', 'generic', 'Generic box', 600, 600, 0, 0, 0, { label: 'Box' });

op('door', 'swing', 'Door 820', 820);
op('door', 'swing', 'Door 720', 720);
op('door', 'swing', 'Door 620', 620);
op('door', 'cavity', 'Cavity slider 820', 820);
op('door', 'slider', 'Sliding glass door 1800', 1800);
op('door', 'slider', 'Sliding glass door 2400', 2400);
op('win', 'window', 'Window 600', 600);
op('win', 'window', 'Window 1200', 1200);
op('win', 'window', 'Window 1800', 1800);
op('win', 'window', 'Picture window 2400', 2400);

/* ---------------------------------------------------------------- state */
let state, level = 'ground', sel = null, tool = 'select', drag = null, temp = null;
let view = { x: -900, y: -1100, w: 8800, h: 8200 };
let undoStack = [], redoStack = [];
const pointers = new Map();
let pinch = null, spaceDown = false;
const opts = { clear: true, dist: true, labels: true, grid: true, ghost: true };

const uid = () => Math.random().toString(36).slice(2, 9);
const clone = (o) => JSON.parse(JSON.stringify(o));
const S = () => state.settings;
const items = (lv = level) => state.levels[lv];
const getItem = (id) => items().find((i) => i.id === id);
const inner = () => { const { W, D, t } = S(); return { x1: t, y1: t, x2: W - t, y2: D - t }; };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const r0 = (n) => Math.round(n);
const isOpening = (it) => it.type === 'door' || it.type === 'win';

function blankState() {
  return { version: 1, settings: { W: 7000, D: 6000, t: 150, grid: 50 }, levels: { ground: [], loft: [] } };
}

/* ---------------------------------------------------------------- geometry */
function rotV(x, y, deg) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [x * c - y * s, x * s + y * c];
}
function localRect(it, x1, y1, x2, y2) {
  return [[x1, y1], [x2, y1], [x2, y2], [x1, y2]].map(([x, y]) => {
    const [a, b] = rotV(x, y, it.rot || 0);
    return [it.x + a, it.y + b];
  });
}
const bodyPoly = (it) => localRect(it, -it.w / 2, -it.d / 2, it.w / 2, it.d / 2);
function wallPoly(wl) {
  const dx = wl.x2 - wl.x1, dy = wl.y2 - wl.y1, L = Math.hypot(dx, dy) || 1;
  const nx = (-dy / L) * wl.t / 2, ny = (dx / L) * wl.t / 2;
  return [[wl.x1 + nx, wl.y1 + ny], [wl.x2 + nx, wl.y2 + ny], [wl.x2 - nx, wl.y2 - ny], [wl.x1 - nx, wl.y1 - ny]];
}
function clearPoly(it) {
  if (it.type === 'door') return it.kind === 'swing' ? localRect(it, -it.w / 2, it.d / 2, it.w / 2, it.d / 2 + it.w) : null;
  if (it.type !== 'fx' || !it.clr) return null;
  const { f = 0, s = 0, b = 0 } = it.clr;
  if (!f && !s && !b) return null;
  return localRect(it, -it.w / 2 - s, -it.d / 2 - b, it.w / 2 + s, it.d / 2 + f);
}
function aabb(poly) {
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  return { x1: Math.min(...xs), y1: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) };
}
function overlap(A, B, tol = 1) { // separating axis test for convex polygons
  for (const P of [A, B]) {
    for (let i = 0; i < P.length; i++) {
      const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % P.length];
      const nx = y1 - y2, ny = x2 - x1, L = Math.hypot(nx, ny) || 1;
      let aMin = Infinity, aMax = -Infinity, bMin = Infinity, bMax = -Infinity;
      for (const [x, y] of A) { const v = (x * nx + y * ny) / L; aMin = Math.min(aMin, v); aMax = Math.max(aMax, v); }
      for (const [x, y] of B) { const v = (x * nx + y * ny) / L; bMin = Math.min(bMin, v); bMax = Math.max(bMax, v); }
      if (aMax - tol <= bMin || bMax - tol <= aMin) return false;
    }
  }
  return true;
}
const outside = (poly, I) => poly.some(([x, y]) => x < I.x1 - 1 || x > I.x2 + 1 || y < I.y1 - 1 || y > I.y2 + 1);
const pts = (poly) => poly.map((p) => p.map(r0).join(',')).join(' ');

/* Obstacles = things you physically bump into on a level. */
function obstacles(lv, exceptId) {
  const out = [];
  for (const it of items(lv)) {
    if (it.id === exceptId) continue;
    if (it.type === 'wall') out.push({ id: it.id, poly: wallPoly(it) });
    else if (it.type === 'fx' && !it.nc && !it.soft) out.push({ id: it.id, poly: bodyPoly(it) });
  }
  return out;
}

function analyse(lv = level) {
  const bad = new Set(), warn = new Set(), I = inner();
  const list = items(lv);
  const obs = obstacles(lv);
  for (const it of list) {
    if (it.type === 'fx' && !it.nc) {
      const P = bodyPoly(it);
      if (outside(P, I)) bad.add(it.id);
      for (const o of obs) {
        if (o.id === it.id) continue;
        if (it.soft && items(lv).find((x) => x.id === o.id)?.type !== 'wall') continue;
        if (overlap(P, o.poly)) { bad.add(it.id); if (!it.soft) bad.add(o.id); }
      }
    }
    const C = clearPoly(it);
    if (C) {
      if (it.type === 'fx' && outside(C, I)) warn.add(it.id);
      for (const o of obs) if (o.id !== it.id && overlap(C, o.poly)) warn.add(it.id);
    }
  }
  return { bad, warn };
}

/* ---------------------------------------------------------------- symbols */
const R = (x, y, w, h, c = 'ln', rx = 0) => `<rect x="${r0(x)}" y="${r0(y)}" width="${r0(w)}" height="${r0(h)}" rx="${r0(rx)}" class="${c}"/>`;
const E = (cx, cy, rx, ry, c = 'ln') => `<ellipse cx="${r0(cx)}" cy="${r0(cy)}" rx="${r0(Math.max(rx, 1))}" ry="${r0(Math.max(ry, 1))}" class="${c}"/>`;
const C = (cx, cy, r, c = 'ln') => `<circle cx="${r0(cx)}" cy="${r0(cy)}" r="${r0(Math.max(r, 1))}" class="${c}"/>`;
const Ln = (x1, y1, x2, y2, c = 'ln') => `<line x1="${r0(x1)}" y1="${r0(y1)}" x2="${r0(x2)}" y2="${r0(y2)}" class="${c}"/>`;

function symbol(kind, w, d, cat) {
  const x = -w / 2, y = -d / 2, f = `f c-${cat}`, m = Math.min(w, d);
  switch (kind) {
    case 'toilet': {
      const th = d * 0.27;
      return R(x, y, w, d, 'hit') + R(x, y, w, th, f, 25) + E(0, y + th + (d - th) / 2, w * 0.45, (d - th) / 2, f) + E(0, y + th + (d - th) / 2 + 15, w * 0.29, (d - th) * 0.32);
    }
    case 'composting':
      return R(x, y, w, d, f, 80) + E(0, 40, w * 0.3, d * 0.28) + R(-w * 0.3, y + 30, w * 0.6, d * 0.15, 'ln thin', 20);
    case 'shower':
      return R(x, y, w, d, f) + R(x + 40, y + 40, w - 80, d - 80) + Ln(x + 40, y + 40, -w / 2 + w - 40, d / 2 - 40, 'ln thin') + Ln(w / 2 - 40, y + 40, x + 40, d / 2 - 40, 'ln thin') + C(0, 0, 45);
    case 'bath':
      return R(x, y, w, d, f, 30) + R(x + 60, y + 60, w - 120, d - 120, 'ln', Math.min(220, d / 3)) + C(x + 180, 0, 35);
    case 'vanity':
      return R(x, y, w, d, f) + E(0, 30, w * 0.32, d * 0.3) + C(0, y + 55, 18);
    case 'basin':
      return E(0, 0, w / 2, d / 2, f) + E(0, 20, w * 0.33, d * 0.3) + C(0, y + 45, 15);
    case 'bench':
      return R(x, y, w, d, f) + Ln(x, d / 2 - 40, w / 2, d / 2 - 40, 'ln thin dash');
    case 'sink':
      return R(x, y, w, d, f) + R(x + w * 0.18, y + 90, w * 0.64, d - 180, 'ln', 50) + C(0, 0, 30) + C(0, y + 45, 15);
    case 'cooktop': {
      const rx = w * 0.22, ry = d * 0.22, r = m * 0.14;
      return R(x, y, w, d, f) + C(-rx, -ry, r) + C(rx, -ry, r * 0.8) + C(-rx, ry, r * 0.8) + C(rx, ry, r);
    }
    case 'fridge':
    case 'pantry':
      return R(x, y, w, d, f) + Ln(x, y, w / 2, d / 2, 'ln thin') + Ln(w / 2, y, x, d / 2, 'ln thin') + Ln(x, d / 2 - 50, w / 2, d / 2 - 50);
    case 'dishwasher':
    case 'washer':
      return R(x, y, w, d, f) + (kind === 'washer' ? C(0, 20, m * 0.32) : R(x + 50, y + 50, w - 100, d - 100, 'ln thin'));
    case 'sofa':
    case 'armchair': {
      const arm = Math.min(200, w * 0.15), back = d * 0.25;
      let s = R(x, y, w, d, 'hit') + R(x, y, w, back, f, 40) + R(x, y, arm, d, f, 40) + R(w / 2 - arm, y, arm, d, f, 40) + R(x + arm, y + back, w - 2 * arm, d - back, f, 20);
      const n = kind === 'sofa' ? Math.max(2, Math.round((w - 2 * arm) / 650)) : 1;
      for (let i = 1; i < n; i++) { const cx = x + arm + ((w - 2 * arm) * i) / n; s += Ln(cx, y + back, cx, d / 2, 'ln thin'); }
      return s;
    }
    case 'coffee':
    case 'island':
    case 'table':
    case 'desk':
      return R(x, y, w, d, f, 30);
    case 'roundtable':
      return E(0, 0, w / 2, d / 2, f);
    case 'chair':
      return R(x, y, w, d, 'hit') + R(x + 20, y + d * 0.2, w - 40, d * 0.8, f, 40) + R(x, y, w, d * 0.2, f, 25);
    case 'stove':
      return R(x, y, w, d, f, 25) + C(0, 20, m * 0.3) + C(0, y + 70, 45, 'ln thin');
    case 'unit':
      return R(x, y, w, d, f) + Ln(x, d / 2 - 40, w / 2, d / 2 - 40, 'ln thin');
    case 'bed': {
      let s = R(x, y, w, d, f, 30);
      const pw = w > 1150 ? (w - 180) / 2 : w - 120;
      if (w > 1150) s += R(x + 60, y + 60, pw, 260, 'ln', 60) + R(x + 120 + pw, y + 60, pw, 260, 'ln', 60);
      else s += R(x + 60, y + 60, pw, 260, 'ln', 60);
      return s + Ln(x, y + d * 0.38, w / 2, y + d * 0.38 + 120, 'ln thin');
    }
    case 'wardrobe': {
      let s = R(x, y, w, d, f) + Ln(x + 40, 0, w / 2 - 40, 0, 'ln thin');
      for (let hx = x + 120; hx < w / 2 - 60; hx += 140) s += Ln(hx - 40, -d * 0.3, hx + 40, d * 0.3, 'ln thin');
      return s;
    }
    case 'stair': {
      let s = R(x, y, w, d, f);
      const n = Math.max(2, Math.round(d / 230));
      for (let i = 1; i < n; i++) s += Ln(x, y + (d * i) / n, w / 2, y + (d * i) / n, 'ln thin');
      const ah = Math.min(150, w * 0.25);
      return s + Ln(0, d / 2 - 80, 0, y + 80) + `<path d="M${r0(-ah)} ${r0(y + 80 + ah)} L0 ${r0(y + 80)} L${r0(ah)} ${r0(y + 80 + ah)}" class="ln"/>`;
    }
    case 'ladder': {
      let s = R(x, y, w, d, 'hit') + Ln(x + 50, y, x + 50, d / 2) + Ln(w / 2 - 50, y, w / 2 - 50, d / 2);
      for (let ry = y + 120; ry < d / 2; ry += 250) s += Ln(x + 50, ry, w / 2 - 50, ry);
      return s;
    }
    case 'spiral': {
      let s = E(0, 0, w / 2, d / 2, f) + C(0, 0, 80);
      for (let i = 0; i < 12; i++) { const a = (i / 13) * 2 * Math.PI - Math.PI / 2; s += Ln(Math.cos(a) * 80, Math.sin(a) * 80, (Math.cos(a) * w) / 2, (Math.sin(a) * d) / 2, 'ln thin'); }
      return s;
    }
    case 'hws':
      return R(x, y, w, d, 'hit') + E(0, 0, w / 2, d / 2, f) + E(0, 0, w * 0.3, d * 0.3);
    case 'column':
      return R(x, y, w, d, 'f solid');
    case 'loftfloor':
      return R(x, y, w, d, 'loft');
    default:
      return R(x, y, w, d, f) + Ln(x, y, w / 2, d / 2, 'ln thin') + Ln(w / 2, y, x, d / 2, 'ln thin');
  }
}

function openingSym(it) {
  const { w, d } = it, x = -w / 2, y = -d / 2;
  let s = R(x, y - 2, w, d + 4, 'cut') + Ln(x, y, x, d / 2, 'ln') + Ln(w / 2, y, w / 2, d / 2, 'ln');
  if (it.type === 'win') {
    return s + Ln(x, y, w / 2, y, 'ln thin') + Ln(x, d / 2, w / 2, d / 2, 'ln thin') + Ln(x, -d * 0.12, w / 2, -d * 0.12, 'glass') + Ln(x, d * 0.12, w / 2, d * 0.12, 'glass');
  }
  if (it.kind === 'swing') {
    const hx = it.flip ? w / 2 : -w / 2;
    return s + Ln(hx, d / 2, hx, d / 2 + w, 'leaf') +
      `<path d="M${r0(hx)} ${r0(d / 2 + w)} A${r0(w)} ${r0(w)} 0 0 ${it.flip ? 1 : 0} ${r0(-hx)} ${r0(d / 2)}" class="ln thin"/>`;
  }
  if (it.kind === 'cavity') {
    const px = it.flip ? -w / 2 - w : w / 2;
    return s + R(px, -d / 4, w, d / 2, 'ln thin dash') + R(x + 10, -18, w - 20, 36, 'f c-utility');
  }
  // sliding glass door
  return s + R(x + 20, -d * 0.3, w / 2 + 20, 30, 'glass') + R(-40, d * 0.3 - 30, w / 2 + 20, 30, 'glass') + Ln(x, 0, w / 2, 0, 'ln thin dash');
}

/* ---------------------------------------------------------------- rendering */
function itemSVG(it, flags = {}) {
  const tr = `translate(${r0(it.x)} ${r0(it.y)}) rotate(${+(it.rot || 0).toFixed(2)})`;
  const cls = ['item', flags.bad ? 'bad' : '', it.id === sel ? 'sel' : ''].join(' ');
  const idAttr = flags.ghost ? '' : ` data-id="${it.id}"`;
  if (it.type === 'wall') {
    return `<polygon${idAttr} points="${pts(wallPoly(it))}" class="wall-int${it.id === sel ? ' sel' : ''}"/>`;
  }
  if (it.type === 'dim') return dimSVG(it.x1, it.y1, it.x2, it.y2, 'dim', idAttr);
  if (isOpening(it)) return `<g${idAttr} class="${cls}" transform="${tr}">${openingSym(it)}</g>`;
  let g = `<g${idAttr} class="${cls}" transform="${tr}">${symbol(it.kind, it.w, it.d, it.cat)}</g>`;
  if (opts.labels && it.label && !flags.ghost) {
    const fs = Math.max(70, Math.min(130, Math.min(it.w, it.d) * 0.2));
    let txt = it.label;
    if (it.kind === 'loftfloor') txt += ` · ${((it.w * it.d) / 1e6).toFixed(1)} m²`;
    g += `<text class="label" x="${r0(it.x)}" y="${r0(it.y)}" style="font-size:${r0(fs)}px">${esc(txt)}</text>`;
  }
  return g;
}

function dimSVG(x1, y1, x2, y2, cls, extra = '', label) {
  const L = Math.hypot(x2 - x1, y2 - y1);
  if (L < 1) return '';
  const tk = pxToMm(5), nx = (-(y2 - y1) / L) * tk, ny = ((x2 - x1) / L) * tk;
  let ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  if (ang > 90 || ang <= -90) ang += 180;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  return `<g class="${cls}"${extra}>` +
    `<line x1="${r0(x1)}" y1="${r0(y1)}" x2="${r0(x2)}" y2="${r0(y2)}" style="stroke-width:${cls === 'dim' ? 1.2 : 1}"/>` +
    `<line x1="${r0(x1 - nx)}" y1="${r0(y1 - ny)}" x2="${r0(x1 + nx)}" y2="${r0(y1 + ny)}"/>` +
    `<line x1="${r0(x2 - nx)}" y1="${r0(y2 - ny)}" x2="${r0(x2 + nx)}" y2="${r0(y2 + ny)}"/>` +
    (extra ? `<line x1="${r0(x1)}" y1="${r0(y1)}" x2="${r0(x2)}" y2="${r0(y2)}" style="stroke:transparent;stroke-width:12px"/>` : '') +
    `<text transform="translate(${r0(mx + nx * 2.2)} ${r0(my + ny * 2.2)}) rotate(${ang.toFixed(1)})">${label ?? r0(L)}</text></g>`;
}

function pxToMm(px) { const m = svg.getScreenCTM(); return m ? px / m.a : px * 10; }

function backdrop() {
  const { W, D, t, grid } = S();
  let s = '';
  // view side sky band and forest along the back
  s += `<rect x="-700" y="-750" width="${W + 1400}" height="650" fill="url(#viewGrad)"/>`;
  s += `<text class="side-label view-label" x="${W / 2}" y="-560">▲ VIEW</text>`;
  for (let x = -400; x <= W + 400; x += 420) {
    const jitter = ((x * 7919) % 160) - 80;
    s += `<circle class="tree" cx="${x}" cy="${D + 380 + jitter / 2}" r="${170 + (Math.abs(jitter) % 60)}"/>`;
  }
  s += `<text class="side-label forest-label" x="${W / 2}" y="${D + 820}">▼ FOREST</text>`;
  // floor + grid
  s += `<rect class="floor" x="0" y="0" width="${W}" height="${D}"/>`;
  if (opts.grid) {
    const I = inner(), step = 100;
    for (let x = Math.ceil(I.x1 / step) * step; x <= I.x2; x += step) s += `<line class="${x % 1000 ? 'grid-minor' : 'grid-major'}" x1="${x}" y1="${I.y1}" x2="${x}" y2="${I.y2}"/>`;
    for (let y = Math.ceil(I.y1 / step) * step; y <= I.y2; y += step) s += `<line class="${y % 1000 ? 'grid-minor' : 'grid-major'}" x1="${I.x1}" y1="${y}" x2="${I.x2}" y2="${y}"/>`;
  }
  return s;
}

function shell() {
  const { W, D, t } = S();
  return `<path class="extwall" fill-rule="evenodd" d="M0 0H${W}V${D}H0Z M${t} ${t}V${D - t}H${W - t}V${t}Z"/>`;
}

function overallDims() {
  const { W, D, t } = S();
  const o = pxToMm(0) + 260;
  return dimSVG(0, -o, W, -o, 'odim', '', `${W} (inside ${W - 2 * t})`) +
    dimSVG(-o, D, -o, 0, 'odim', '', `${D} (inside ${D - 2 * t})`);
}

function scaleBar() {
  const { W, D } = S(), y = D + 1150;
  let s = '<g class="scalebar">';
  for (let i = 0; i < 3; i++) s += `<rect x="${i * 1000}" y="${y}" width="1000" height="70" fill="${i % 2 ? '#fff' : '#374151'}"/>`;
  for (let i = 0; i <= 3; i++) s += `<text x="${i * 1000}" y="${y + 200}">${i} m</text>`;
  s += `</g><text class="title-txt" x="${W}" y="${y + 120}" text-anchor="end">${level === 'loft' ? 'Loft' : 'Ground floor'} · ${W / 1000} × ${D / 1000} m</text>`;
  return s;
}

function distanceDims(it) {
  if (!it || it.type !== 'fx' || it.nc) return '';
  const bb = aabb(bodyPoly(it)), I = inner();
  const obs = obstacles(level, it.id).map((o) => aabb(o.poly));
  const cx = (bb.x1 + bb.x2) / 2, cy = (bb.y1 + bb.y2) / 2;
  const ovY = (o) => o.y1 < bb.y2 - 1 && o.y2 > bb.y1 + 1, ovX = (o) => o.x1 < bb.x2 - 1 && o.x2 > bb.x1 + 1;
  let L = I.x1, Rr = I.x2, T = I.y1, B = I.y2;
  for (const o of obs) {
    if (ovY(o) && o.x2 <= bb.x1 + 1) L = Math.max(L, o.x2);
    if (ovY(o) && o.x1 >= bb.x2 - 1) Rr = Math.min(Rr, o.x1);
    if (ovX(o) && o.y2 <= bb.y1 + 1) T = Math.max(T, o.y2);
    if (ovX(o) && o.y1 >= bb.y2 - 1) B = Math.min(B, o.y1);
  }
  let s = '';
  if (bb.x1 - L > 2) s += dimSVG(L, cy, bb.x1, cy, 'dist');
  if (Rr - bb.x2 > 2) s += dimSVG(bb.x2, cy, Rr, cy, 'dist');
  if (bb.y1 - T > 2) s += dimSVG(cx, T, cx, bb.y1, 'dist');
  if (B - bb.y2 > 2) s += dimSVG(cx, bb.y2, cx, B, 'dist');
  return s;
}

function selectionOverlay(it) {
  if (!it) return '';
  const hs = pxToMm(6);
  if (it.type === 'wall') {
    return `<circle class="handle" data-handle="p1" cx="${r0(it.x1)}" cy="${r0(it.y1)}" r="${r0(hs)}"/><circle class="handle" data-handle="p2" cx="${r0(it.x2)}" cy="${r0(it.y2)}" r="${r0(hs)}"/>` +
      dimSVG(it.x1, it.y1, it.x2, it.y2, 'dist');
  }
  if (it.type === 'dim') {
    return `<circle class="handle" data-handle="p1" cx="${r0(it.x1)}" cy="${r0(it.y1)}" r="${r0(hs)}"/><circle class="handle" data-handle="p2" cx="${r0(it.x2)}" cy="${r0(it.y2)}" r="${r0(hs)}"/>`;
  }
  const tr = `translate(${r0(it.x)} ${r0(it.y)}) rotate(${+(it.rot || 0).toFixed(2)})`;
  const pad = pxToMm(4);
  let s = `<g transform="${tr}"><rect class="sel-box" x="${r0(-it.w / 2 - pad)}" y="${r0(-it.d / 2 - pad)}" width="${r0(it.w + 2 * pad)}" height="${r0(it.d + 2 * pad)}"/>`;
  if (isOpening(it)) {
    s += `<rect class="handle" data-handle="width" x="${r0(it.w / 2 - hs)}" y="${r0(-hs)}" width="${r0(hs * 2)}" height="${r0(hs * 2)}"/>`;
  } else {
    const ry = -it.d / 2 - pxToMm(28);
    s += `<line x1="0" y1="${r0(-it.d / 2)}" x2="0" y2="${r0(ry)}" class="ln" style="stroke:#2563eb"/>`;
    s += `<circle class="handle rot" data-handle="rotate" cx="0" cy="${r0(ry)}" r="${r0(hs)}"/>`;
    s += `<rect class="handle" data-handle="resize" x="${r0(it.w / 2 - hs)}" y="${r0(it.d / 2 - hs)}" width="${r0(hs * 2)}" height="${r0(hs * 2)}"/>`;
  }
  return s + '</g>';
}

function render() {
  svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`);
  svg.className.baseVal = `tool-${tool}${drag?.kind === 'pan' ? ' panning' : ''}`;
  const other = level === 'ground' ? 'loft' : 'ground';
  const { bad, warn } = analyse();
  let s = backdrop();

  // the other level, faded, so you can line things up (e.g. stairs under the loft opening)
  if (opts.ghost) {
    s += `<g class="ghost">${items(other).filter((i) => i.type !== 'dim').map((i) => itemSVG(i, { ghost: true })).join('')}</g>`;
  }
  if (level === 'ground') {
    for (const lf of items('loft').filter((i) => i.kind === 'loftfloor')) {
      s += `<polygon class="loft-ghost" points="${pts(bodyPoly(lf))}" pointer-events="none"/>`;
    }
  }
  const list = items();
  s += list.filter((i) => i.kind === 'loftfloor').map((i) => itemSVG(i, { bad: bad.has(i.id) })).join('');
  if (opts.clear) {
    for (const it of list) {
      const P = clearPoly(it);
      if (P) s += `<polygon class="clr${warn.has(it.id) ? ' warn' : ''}" points="${pts(P)}" pointer-events="none"/>`;
    }
  }
  const order = (i) => (i.kind === 'loftfloor' ? 0 : i.type === 'fx' ? 1 : i.type === 'wall' ? 2 : isOpening(i) ? 3 : 4);
  const body = [...list].sort((a, b) => order(a) - order(b));
  s += body.filter((i) => order(i) === 1).map((i) => itemSVG(i, { bad: bad.has(i.id) })).join('');
  s += shell();
  s += body.filter((i) => order(i) >= 2).map((i) => itemSVG(i, { bad: bad.has(i.id) })).join('');
  if (level === 'ground') {
    for (const lf of items('loft').filter((i) => i.kind === 'loftfloor')) {
      s += `<text class="label" x="${r0(lf.x)}" y="${r0(lf.y - lf.d / 2 + 150)}" style="font-size:95px;fill:#8a6d3b">loft above</text>`;
    }
  }
  s += overallDims() + scaleBar();
  const si = sel && getItem(sel);
  if (opts.dist) s += distanceDims(si);
  s += selectionOverlay(si);
  if (temp?.kind === 'wall') s += `<polygon class="preview" points="${pts(wallPoly(temp))}"/>` + dimSVG(temp.x1, temp.y1, temp.x2, temp.y2, 'dist');
  if (temp?.kind === 'dim') s += dimSVG(temp.x1, temp.y1, temp.x2, temp.y2, 'dim');
  root.innerHTML = s;
  renderStatus(bad, warn);
}

/* ---------------------------------------------------------------- status & properties */
function renderStatus(bad, warn) {
  const { W, D, t } = S();
  const gArea = ((W - 2 * t) * (D - 2 * t)) / 1e6;
  const lArea = items('loft').filter((i) => i.kind === 'loftfloor').reduce((a, i) => a + (i.w * i.d) / 1e6, 0);
  const pieces = [
    `<span>Ground (inside): <b>${gArea.toFixed(1)} m²</b></span>`,
    `<span>Loft floor: <b>${lArea.toFixed(1)} m²</b></span>`,
    `<span>Total: <b>${(gArea + lArea).toFixed(1)} m²</b></span>`,
    bad.size ? `<span class="bad">${bad.size} item${bad.size > 1 ? 's' : ''} clash or poke outside</span>` : '<span class="ok">No clashes</span>',
    warn.size ? `<span class="bad">${warn.size} clearance${warn.size > 1 ? 's' : ''} blocked</span>` : '<span class="ok">Clearances OK</span>',
    `<span id="cursor"></span>`,
  ];
  $('#status').innerHTML = pieces.join('');
  const hints = {
    select: 'Drag objects to move them · round handle rotates · square handle resizes · drag empty space to pan',
    wall: 'Drag to draw an interior wall (snaps square; hold Shift for any angle) · Esc to finish',
    measure: 'Drag between two points to add a dimension · Esc to finish',
  };
  $('#hint').textContent = hints[tool];
  $('#undo').disabled = !undoStack.length;
  $('#redo').disabled = !redoStack.length;
  document.querySelectorAll('#levels button').forEach((b) => b.classList.toggle('on', b.dataset.level === level));
  document.querySelectorAll('#tools button').forEach((b) => b.classList.toggle('on', b.dataset.tool === tool));
}

function num(label, key, val, step = 10) {
  return `<label>${label}<input type="number" data-k="${key}" value="${r0(val)}" step="${step}"></label>`;
}

function renderProps() {
  const it = sel && getItem(sel);
  const body = $('#propBody');
  if (!it) {
    $('#propTitle').textContent = 'Nothing selected';
    body.innerHTML = `<p class="tip">Select something on the plan to edit its exact size, position and clearance.</p>
      <p class="tip"><b>Clearance zones</b> (blue dashes) show the space you need to use a fixture: e.g. 600 mm in front of a toilet, 1 m walkway in front of a kitchen bench, a door's swing. They turn <span style="color:#d97706">orange</span> when something is in the way.</p>
      <p class="tip">Teal <b>distance lines</b> show the gap from the selected object to the nearest wall or object.</p>`;
    return;
  }
  const { bad, warn } = analyse();
  let h = '';
  if (it.type === 'wall') {
    $('#propTitle').textContent = 'Interior wall';
    const L = Math.hypot(it.x2 - it.x1, it.y2 - it.y1);
    h += `<div class="grid2">${num('Length', 'len', L)}${num('Thickness', 't', it.t)}${num('Start X', 'x1', it.x1)}${num('Start Y', 'y1', it.y1)}${num('End X', 'x2', it.x2)}${num('End Y', 'y2', it.y2)}</div>`;
    h += `<p class="tip">Drag the round end handles to stretch the wall. Doors and windows snap onto it.</p>`;
  } else if (it.type === 'dim') {
    $('#propTitle').textContent = `Dimension: ${r0(Math.hypot(it.x2 - it.x1, it.y2 - it.y1))} mm`;
  } else if (isOpening(it)) {
    $('#propTitle').textContent = it.label || 'Opening';
    h += `<label class="full">Label<input type="text" data-k="label" value="${esc(it.label)}"></label>`;
    h += `<div class="grid2">${num('Width', 'w', it.w)}${num('Rotation °', 'rot', it.rot, 90)}${num('Centre X', 'x', it.x)}${num('Centre Y', 'y', it.y)}</div>`;
    h += `<div class="btnrow">${it.type === 'door' ? '<button data-act="flip">Flip hinge</button><button data-act="side">Swing other side</button>' : ''}</div>`;
    h += `<p class="tip">Drag it along a wall: it snaps to external and interior walls.</p>`;
  } else {
    $('#propTitle').textContent = it.label || it.kind;
    h += `<label class="full">Label<input type="text" data-k="label" value="${esc(it.label)}"></label>`;
    h += `<div class="grid2">${num('Width', 'w', it.w)}${num('Depth', 'd', it.d)}${num('Centre X', 'x', it.x)}${num('Centre Y', 'y', it.y)}${num('Rotation °', 'rot', it.rot, 15)}</div>`;
    if (!it.nc) {
      h += `<p class="tip" style="margin:10px 0 4px"><b>Clearance zone</b> (mm)</p><div class="grid2">${num('In front', 'clr.f', it.clr?.f || 0)}${num('Each side', 'clr.s', it.clr?.s || 0)}${num('Behind', 'clr.b', it.clr?.b || 0)}</div>`;
    }
    if (it.kind === 'loftfloor') h += `<p class="tip">Area: <b>${((it.w * it.d) / 1e6).toFixed(2)} m²</b>. Shown as a dashed outline on the ground floor.</p>`;
    if (it.kind === 'stove') h += `<p class="note warn">Stove clearances vary a lot by model and heat shielding. Check the installation manual.</p>`;
  }
  if (it.type !== 'dim') {
    if (bad.has(it.id)) h += `<p class="note bad">This overlaps another object or a wall, or pokes outside the house.</p>`;
    else if (warn.has(it.id)) h += `<p class="note warn">Its clearance zone is blocked, so it may be tight to use.</p>`;
  }
  h += `<div class="btnrow">${it.type === 'fx' || isOpening(it) ? '<button data-act="rot">Rotate 90°</button>' : ''}<button data-act="dup">Duplicate</button><button data-act="del" class="danger">Delete</button></div>`;
  if (it.type === 'fx' || it.type === 'wall') h += `<div class="btnrow"><button data-act="move">Move to ${level === 'ground' ? 'loft' : 'ground'}</button></div>`;
  body.innerHTML = h;
}

$('#propBody').addEventListener('change', (e) => {
  const k = e.target.dataset.k, it = sel && getItem(sel);
  if (!k || !it) return;
  checkpoint();
  const v = e.target.type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value;
  if (k === 'len') {
    const L = Math.hypot(it.x2 - it.x1, it.y2 - it.y1) || 1;
    it.x2 = it.x1 + ((it.x2 - it.x1) / L) * v; it.y2 = it.y1 + ((it.y2 - it.y1) / L) * v;
  } else if (k.startsWith('clr.')) {
    it.clr = it.clr || { f: 0, s: 0, b: 0 }; it.clr[k.slice(4)] = Math.max(0, v);
  } else if (k === 'w' || k === 'd' || k === 't') it[k] = Math.max(10, v);
  else it[k] = v;
  commit();
});
$('#propBody').addEventListener('click', (e) => {
  const act = e.target.dataset.act;
  if (act) doAction(act);
});

function doAction(act) {
  const it = sel && getItem(sel);
  if (!it) return;
  if (act === 'del') { checkpoint(); state.levels[level] = items().filter((i) => i.id !== sel); sel = null; }
  else if (act === 'dup') {
    checkpoint();
    const c = { ...clone(it), id: uid() };
    const off = 300;
    if ('x1' in c) { c.x1 += off; c.x2 += off; c.y1 += off; c.y2 += off; } else { c.x += off; c.y += off; }
    items().push(c); sel = c.id;
  } else if (act === 'rot' || act === 'rotb') { checkpoint(); it.rot = (((it.rot || 0) + (act === 'rot' ? 90 : -90)) % 360 + 360) % 360; }
  else if (act === 'flip') { checkpoint(); it.flip = !it.flip; }
  else if (act === 'side') { checkpoint(); it.rot = ((it.rot || 0) + 180) % 360; }
  else if (act === 'move') {
    checkpoint();
    const other = level === 'ground' ? 'loft' : 'ground';
    state.levels[level] = items().filter((i) => i.id !== sel);
    items(other).push(it); level = other;
  } else return;
  commit();
}

/* ---------------------------------------------------------------- persistence & undo */
function checkpoint() {
  undoStack.push(JSON.stringify(state));
  if (undoStack.length > 150) undoStack.shift();
  redoStack = [];
}
let saveTimer;
function commit() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => localStorage.setItem(STORE, JSON.stringify(state)), 200);
  syncSettings();
  render();
  renderProps();
}
function undo() { if (!undoStack.length) return; redoStack.push(JSON.stringify(state)); state = JSON.parse(undoStack.pop()); if (sel && !getItem(sel)) sel = null; commit(); }
function redo() { if (!redoStack.length) return; undoStack.push(JSON.stringify(state)); state = JSON.parse(redoStack.pop()); if (sel && !getItem(sel)) sel = null; commit(); }

function syncSettings() {
  const { W, D, t, grid } = S();
  $('#sW').value = W; $('#sD').value = D; $('#sT').value = t; $('#sG').value = grid;
}
for (const [id, key] of [['sW', 'W'], ['sD', 'D'], ['sT', 't'], ['sG', 'grid']]) {
  $('#' + id).addEventListener('change', (e) => {
    const v = parseFloat(e.target.value);
    if (!(v > 0)) return syncSettings();
    checkpoint(); S()[key] = v; commit(); if (key !== 'grid') fit();
  });
}

/* ---------------------------------------------------------------- snapping */
const snapG = (v) => { const g = S().grid || 1; return Math.round(v / g) * g; };

function snapFixture(it, free) {
  if (free) return;
  const thr = pxToMm(10);
  const bb = aabb(bodyPoly(it)), I = inner();
  const xs = [I.x1, I.x2], ys = [I.y1, I.y2];
  for (const o of obstacles(level, it.id)) { const b = aabb(o.poly); xs.push(b.x1, b.x2); ys.push(b.y1, b.y2); }
  const pick = (edges, cands) => {
    let best = null;
    for (const e of edges) for (const c of cands) { const d = c - e; if (Math.abs(d) < thr && (best === null || Math.abs(d) < Math.abs(best))) best = d; }
    return best;
  };
  const dx = pick([bb.x1, bb.x2], xs), dy = pick([bb.y1, bb.y2], ys);
  it.x += dx ?? snapG(bb.x1) - bb.x1;
  it.y += dy ?? snapG(bb.y1) - bb.y1;
}

function wallLines() {
  const { W, D, t } = S(), h = t / 2;
  const lines = [
    { x1: h, y1: h, x2: W - h, y2: h, t, n: [0, 1] },
    { x1: W - h, y1: D - h, x2: h, y2: D - h, t, n: [0, -1] },
    { x1: h, y1: D - h, x2: h, y2: h, t, n: [1, 0] },
    { x1: W - h, y1: h, x2: W - h, y2: D - h, t, n: [-1, 0] },
  ];
  for (const wl of items()) if (wl.type === 'wall') {
    const L = Math.hypot(wl.x2 - wl.x1, wl.y2 - wl.y1) || 1;
    lines.push({ ...wl, n: [-(wl.y2 - wl.y1) / L, (wl.x2 - wl.x1) / L] });
  }
  return lines;
}

function snapOpening(it, px, py, free, force = false) {
  let best = null;
  for (const wl of wallLines()) {
    const dx = wl.x2 - wl.x1, dy = wl.y2 - wl.y1, L2 = dx * dx + dy * dy || 1, L = Math.sqrt(L2);
    let u = ((px - wl.x1) * dx + (py - wl.y1) * dy) / L2;
    const half = it.w / 2 / L;
    u = half < 0.5 ? Math.min(1 - half, Math.max(half, u)) : 0.5;
    if (!free) u = (snapG(u * L) / L);
    u = half < 0.5 ? Math.min(1 - half, Math.max(half, u)) : 0.5;
    const qx = wl.x1 + u * dx, qy = wl.y1 + u * dy, dist = Math.hypot(px - qx, py - qy);
    if (!best || dist < best.dist) best = { dist, qx, qy, wl };
  }
  if (best && (force || best.dist < Math.max(500, pxToMm(30)))) {
    const keepOut = isOutward(it, best.wl);
    it.x = best.qx; it.y = best.qy; it.d = best.wl.t;
    const [nx, ny] = best.wl.n;
    let rot = (Math.atan2(-nx, ny) * 180) / Math.PI;
    if (keepOut) rot += 180;
    it.rot = ((Math.round(rot * 100) / 100) % 360 + 360) % 360;
  } else {
    it.x = free ? px : snapG(px); it.y = free ? py : snapG(py);
  }
}
// remember whether a door was set to swing to the "other" side of its wall
function isOutward(it, wl) {
  const [fx, fy] = rotV(0, 1, it.rot || 0);
  return fx * wl.n[0] + fy * wl.n[1] < -0.5;
}

function snapPoint(x, y, free, from, ortho = true) {
  if (from && ortho && !free) {
    if (Math.abs(x - from.x) > Math.abs(y - from.y)) y = from.y; else x = from.x;
  }
  if (free) return { x, y };
  const thr = pxToMm(10);
  // stick to other wall ends and to the inside face of the external walls
  for (const wl of items()) if (wl.type === 'wall') {
    for (const [ex, ey] of [[wl.x1, wl.y1], [wl.x2, wl.y2]]) if (Math.hypot(ex - x, ey - y) < thr) return { x: ex, y: ey };
  }
  return { x: snapG(x), y: snapG(y) };
}

/* ---------------------------------------------------------------- pointer interaction */
function svgPt(e) {
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  const q = p.matrixTransform(svg.getScreenCTM().inverse());
  return { x: q.x, y: q.y };
}

svg.addEventListener('pointerdown', (e) => {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  svg.setPointerCapture(e.pointerId);
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), v: { ...view } };
    drag = null; temp = null; return;
  }
  const p = svgPt(e);
  if (e.button === 1 || spaceDown) { drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, v: { ...view } }; return; }
  if (tool === 'wall' || tool === 'measure') {
    const a = snapPoint(p.x, p.y, e.altKey);
    temp = { kind: tool === 'wall' ? 'wall' : 'dim', x1: a.x, y1: a.y, x2: a.x, y2: a.y, t: 90 };
    drag = { kind: 'draw' };
    return;
  }
  const h = e.target.closest('[data-handle]');
  const t = e.target.closest('[data-id]');
  const it = sel && getItem(sel);
  if (h && it) {
    drag = { kind: h.dataset.handle, before: JSON.stringify(state), moved: false, orig: clone(it) };
    if (drag.kind === 'resize') {
      const [ox, oy] = rotV(-it.w / 2, -it.d / 2, it.rot || 0);
      drag.anchor = { x: it.x + ox, y: it.y + oy };
    }
    return;
  }
  if (t) {
    sel = t.dataset.id;
    const cur = getItem(sel);
    drag = { kind: 'move', start: p, orig: clone(cur), before: JSON.stringify(state), moved: false };
    render(); renderProps();
    return;
  }
  if (sel) { sel = null; renderProps(); }
  drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, v: { ...view } };
  render();
});

svg.addEventListener('pointermove', (e) => {
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const p = svgPt(e);
  const cur = $('#cursor');
  if (cur) cur.textContent = `x ${r0(p.x)} · y ${r0(p.y)} mm`;
  if (pinch && pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y) || 1, k = pinch.d / d;
    const cx = pinch.v.x + pinch.v.w / 2, cy = pinch.v.y + pinch.v.h / 2;
    view = { w: pinch.v.w * k, h: pinch.v.h * k, x: cx - (pinch.v.w * k) / 2, y: cy - (pinch.v.h * k) / 2 };
    render(); return;
  }
  if (!drag) return;
  const free = e.altKey;
  if (drag.kind === 'pan') {
    const k = pxToMm(1);
    view.x = drag.v.x - (e.clientX - drag.sx) * k; view.y = drag.v.y - (e.clientY - drag.sy) * k;
    render(); return;
  }
  if (drag.kind === 'draw') {
    const b = snapPoint(p.x, p.y, free, { x: temp.x1, y: temp.y1 }, !e.shiftKey);
    temp.x2 = b.x; temp.y2 = b.y; render(); return;
  }
  const it = getItem(sel);
  if (!it) return;
  if (!drag.moved) { drag.moved = true; }
  const o = drag.orig;
  switch (drag.kind) {
    case 'move': {
      const dx = p.x - drag.start.x, dy = p.y - drag.start.y;
      if ('x1' in o) {
        const g = free ? { x: dx, y: dy } : { x: snapG(dx), y: snapG(dy) };
        it.x1 = o.x1 + g.x; it.y1 = o.y1 + g.y; it.x2 = o.x2 + g.x; it.y2 = o.y2 + g.y;
      } else if (isOpening(it)) {
        snapOpening(it, o.x + dx, o.y + dy, free);
      } else {
        it.x = o.x + dx; it.y = o.y + dy; snapFixture(it, free);
      }
      break;
    }
    case 'p1': case 'p2': {
      const other = drag.kind === 'p1' ? { x: it.x2, y: it.y2 } : { x: it.x1, y: it.y1 };
      const q = snapPoint(p.x, p.y, free, other, it.type === 'wall' && !e.shiftKey);
      if (drag.kind === 'p1') { it.x1 = q.x; it.y1 = q.y; } else { it.x2 = q.x; it.y2 = q.y; }
      break;
    }
    case 'rotate': {
      let a = (Math.atan2(p.y - it.y, p.x - it.x) * 180) / Math.PI + 90;
      if (!e.shiftKey) a = Math.round(a / 15) * 15;
      it.rot = ((a % 360) + 360) % 360;
      break;
    }
    case 'resize': {
      const [u, v] = rotV(p.x - drag.anchor.x, p.y - drag.anchor.y, -(it.rot || 0));
      const sn = (n) => (free ? n : Math.round(n / 10) * 10);
      it.w = Math.max(50, sn(u)); it.d = Math.max(50, sn(v));
      const [cx, cy] = rotV(it.w / 2, it.d / 2, it.rot || 0);
      it.x = drag.anchor.x + cx; it.y = drag.anchor.y + cy;
      break;
    }
    case 'width': {
      const [u] = rotV(p.x - it.x, p.y - it.y, -(it.rot || 0));
      it.w = Math.max(300, free ? 2 * Math.abs(u) : Math.round((2 * Math.abs(u)) / 10) * 10);
      break;
    }
  }
  render();
});

function endPointer(e) {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinch = null;
  if (!drag) return;
  if (drag.kind === 'draw') {
    const L = Math.hypot(temp.x2 - temp.x1, temp.y2 - temp.y1);
    if (L > 50) {
      checkpoint();
      const { kind, ...g } = temp;
      const nw = kind === 'wall' ? { id: uid(), type: 'wall', ...g } : { id: uid(), type: 'dim', x1: g.x1, y1: g.y1, x2: g.x2, y2: g.y2 };
      items().push(nw);
      sel = nw.id;
    }
    temp = null; drag = null; commit(); return;
  }
  if (drag.moved && drag.before) {
    undoStack.push(drag.before); redoStack = [];
    drag = null; commit(); return;
  }
  drag = null; render();
}
svg.addEventListener('pointerup', endPointer);
svg.addEventListener('pointercancel', endPointer);

svg.addEventListener('wheel', (e) => {
  e.preventDefault();
  const p = svgPt(e), k = Math.exp(e.deltaY * 0.0015);
  const nw = Math.min(40000, Math.max(800, view.w * k)), f = nw / view.w;
  view = { x: p.x - (p.x - view.x) * f, y: p.y - (p.y - view.y) * f, w: view.w * f, h: view.h * f };
  render();
}, { passive: false });

svg.addEventListener('dblclick', (e) => {
  const t = e.target.closest('[data-id]');
  const it = t && getItem(t.dataset.id);
  if (it && it.type === 'door') doAction('flip');
});

function fit() {
  const { W, D } = S();
  view = { x: -900, y: -1100, w: W + 1800, h: D + 2700 };
  render();
}

/* ---------------------------------------------------------------- keyboard */
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea')) return;
  const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (k === ' ') { spaceDown = true; e.preventDefault(); return; }
  if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && k === 'y') { e.preventDefault(); redo(); return; }
  if (mod && k === 'd') { e.preventDefault(); doAction('dup'); return; }
  if (mod) return;
  if (k === 'v') setTool('select');
  else if (k === 'w') setTool('wall');
  else if (k === 'm') setTool('measure');
  else if (k === 'f') fit();
  else if (k === 'escape') { temp = null; drag = null; if (tool !== 'select') setTool('select'); else { sel = null; commit(); } }
  else if (k === 'delete' || k === 'backspace') doAction('del');
  else if (k === 'r') doAction(e.shiftKey ? 'rotb' : 'rot');
  else if (k.startsWith('arrow') && sel) {
    e.preventDefault();
    const it = getItem(sel), st = e.shiftKey ? 10 : S().grid;
    const dx = k === 'arrowleft' ? -st : k === 'arrowright' ? st : 0, dy = k === 'arrowup' ? -st : k === 'arrowdown' ? st : 0;
    checkpoint();
    if ('x1' in it) { it.x1 += dx; it.x2 += dx; it.y1 += dy; it.y2 += dy; } else { it.x += dx; it.y += dy; }
    commit();
  }
});
document.addEventListener('keyup', (e) => { if (e.key === ' ') spaceDown = false; });

function setTool(t) { tool = t; temp = null; render(); }

/* ---------------------------------------------------------------- library panel */
function makeItem(def, x, y) {
  if (def.type === 'door' || def.type === 'win') {
    return { id: uid(), type: def.type, kind: def.kind, label: def.name, x, y, w: def.w, d: S().t, rot: 0, flip: false };
  }
  const it = { id: uid(), type: 'fx', kind: def.kind, cat: def.cat, label: def.label ?? def.name, x, y, w: def.w, d: def.d, rot: 0, clr: { ...def.clr } };
  if (def.nc) it.nc = true;
  if (def.soft) it.soft = true;
  return it;
}

function addFromLib(i, at) {
  const def = LIB[i];
  if (def.level && def.level !== level) level = def.level;
  const I = inner();
  const p = at || { x: view.x + view.w / 2, y: view.y + view.h / 2 };
  p.x = Math.min(I.x2, Math.max(I.x1, p.x)); p.y = Math.min(I.y2, Math.max(I.y1, p.y));
  checkpoint();
  const it = makeItem(def, p.x, p.y);
  if (def.kind === 'loftfloor') { it.w = I.x2 - I.x1; it.x = (I.x1 + I.x2) / 2; it.y = I.y2 - it.d / 2; }
  else if (isOpening(it)) snapOpening(it, p.x, p.y, false, true);
  else snapFixture(it, false);
  items().push(it);
  sel = it.id; setTool('select'); commit();
}

function buildLibrary(filter = '') {
  const f = filter.trim().toLowerCase();
  let h = '';
  for (const [cat, name] of CATS) {
    const rows = LIB.map((d, i) => [d, i]).filter(([d]) => d.cat === cat && (!f || d.name.toLowerCase().includes(f) || name.toLowerCase().includes(f)));
    if (!rows.length) continue;
    h += `<div class="cat"><h4>${name}</h4>`;
    for (const [d, i] of rows) {
      const isOp = d.type !== 'fx';
      const dd = isOp ? 150 : d.d;
      const sym = isOp ? openingSym({ ...d, d: 150, rot: 0 }) : symbol(d.kind, d.w, d.d, d.cat);
      const box = Math.max(d.w, dd, 600) * 1.15;
      h += `<button class="libitem" draggable="true" data-i="${i}">
        <svg viewBox="${-box / 2} ${-box / 2} ${box} ${box}">${sym}</svg>
        <span><span class="nm">${esc(d.name)}</span><span class="sz">${d.w} × ${isOp ? 'wall' : d.d} mm</span></span></button>`;
    }
    h += '</div>';
  }
  $('#libList').innerHTML = h || '<p class="tip">No matches.</p>';
}
$('#libSearch').addEventListener('input', (e) => buildLibrary(e.target.value));
$('#libList').addEventListener('click', (e) => { const b = e.target.closest('.libitem'); if (b) addFromLib(+b.dataset.i); });
$('#libList').addEventListener('dragstart', (e) => { const b = e.target.closest('.libitem'); if (b) e.dataTransfer.setData('text/plain', b.dataset.i); });
svg.addEventListener('dragover', (e) => e.preventDefault());
svg.addEventListener('drop', (e) => {
  e.preventDefault();
  const i = e.dataTransfer.getData('text/plain');
  if (i !== '') addFromLib(+i, svgPt(e));
});

/* ---------------------------------------------------------------- header controls */
document.querySelectorAll('#levels button').forEach((b) => b.addEventListener('click', () => { level = b.dataset.level; sel = null; commit(); }));
document.querySelectorAll('#tools button').forEach((b) => b.addEventListener('click', () => setTool(b.dataset.tool)));
$('#undo').onclick = undo; $('#redo').onclick = redo; $('#fit').onclick = fit;
for (const [id, key] of [['tClear', 'clear'], ['tDist', 'dist'], ['tLabels', 'labels'], ['tGrid', 'grid'], ['tGhost', 'ghost']]) {
  $('#' + id).addEventListener('change', (e) => { opts[key] = e.target.checked; render(); });
}
const closeMenu = () => $('.menu').removeAttribute('open');
$('#mNew').onclick = () => { closeMenu(); if (!confirm('Start a blank plan? (You can undo this.)')) return; checkpoint(); state = blankState(); sel = null; commit(); fit(); };
$('#mExample').onclick = () => { closeMenu(); checkpoint(); state = exampleState(); sel = null; level = 'ground'; commit(); fit(); };
$('#mExport').onclick = () => {
  closeMenu();
  download(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }), 'tiny-home-plan.json');
};
$('#mImport').onclick = () => { closeMenu(); $('#importFile').click(); };
$('#importFile').onchange = async (e) => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!data.levels || !data.settings) throw new Error('not a plan file');
    checkpoint(); state = data; sel = null; commit(); fit();
  } catch (err) { alert('Could not read that file: ' + err.message); }
  e.target.value = '';
};
$('#mPng').onclick = () => { closeMenu(); exportPNG(); };
$('#mPrint').onclick = () => { closeMenu(); window.print(); };
window.addEventListener('beforeprint', () => { const s = sel; sel = null; fit(); sel = s; });

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function exportPNG() {
  const keepSel = sel, keepView = { ...view };
  sel = null; fit();
  const { W, D } = S();
  const scale = 0.25; // px per mm (1 px = 4 mm)
  const vb = { x: -900, y: -1100, w: W + 1800, h: D + 2700 };
  const c = svg.cloneNode(true);
  c.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  c.setAttribute('width', vb.w * scale); c.setAttribute('height', vb.h * scale);
  const xml = new XMLSerializer().serializeToString(c);
  sel = keepSel; view = keepView; render();
  const img = new Image();
  img.onload = () => {
    const cv = document.createElement('canvas');
    cv.width = vb.w * scale * 2; cv.height = vb.h * scale * 2;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
    cv.toBlob((b) => download(b, `tiny-home-${level}.png`));
  };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
}

/* ---------------------------------------------------------------- example layout */
function exampleState() {
  const s = blankState();
  const L = (kind, name) => LIB.find((d) => d.kind === kind && (!name || d.name === name));
  const F = (kind, name, x, y, rot, over = {}) => ({ ...makeItemFor(L(kind, name), x, y), rot, ...over });
  const makeItemFor = (def, x, y) => {
    const prev = state; state = s; const it = makeItem(def, x, y); state = prev; return it;
  };
  s.levels.ground = [
    // bathroom in the back-left corner (forest side)
    { id: uid(), type: 'wall', x1: 2350, y1: 3600, x2: 2350, y2: 5850, t: 90 },
    { id: uid(), type: 'wall', x1: 150, y1: 3645, x2: 2305, y2: 3645, t: 90 },
    F('shower', 'Shower 900×900', 600, 5400, 180),
    F('toilet', 'Toilet', 1500, 5500, 180),
    F('vanity', 'Vanity 600', 2080, 4250, 90),
    { ...F('swing', 'Door 720', 1000, 3645, 0), d: 90, label: 'Door 720' },
    F('window', 'Window 600', 1650, 5925, 180),
    // kitchen along the forest wall
    F('sink', 'Sink unit 800', 2795, 5550, 180),
    { ...F('bench', 'Bench 600', 3695, 5550, 180), w: 1000 },
    F('cooktop', 'Cooktop + oven 600', 4495, 5550, 180),
    F('fridge', 'Fridge (tall) 600', 5095, 5510, 180),
    F('window', 'Window 1200', 3495, 5925, 180),
    // stair up to the loft along the right-hand wall
    F('stair', 'Straight stair 800 wide', 6450, 4450, 180),
    // entry door on the right (6 m) wall
    F('swing', 'Door 820', 6925, 1400, 90, { label: 'Entry door' }),
    // living space facing the view
    F('slider', 'Sliding glass door 2400', 3500, 75, 0),
    F('window', 'Window 1800', 1250, 75, 0),
    F('window', 'Window 1200', 5750, 75, 0),
    F('window', 'Window 1200', 75, 2000, 270),
    F('sofa', 'Sofa 3-seat', 2400, 2600, 180),
    F('coffee', 'Coffee table', 2400, 1450, 0),
    F('stove', 'Wood stove', 575, 1100, 270),
    F('table', 'Dining table (4)', 4900, 1400, 0),
    F('chair', 'Chair', 4600, 800, 0), F('chair', 'Chair', 5200, 800, 0),
    F('chair', 'Chair', 4600, 2000, 180), F('chair', 'Chair', 5200, 2000, 180),
  ];
  s.levels.loft = [
    { ...F('loftfloor', null, 3100, 4650, 0), w: 5900, d: 2400 },
    { id: uid(), type: 'wall', x1: 150, y1: 3475, x2: 6050, y2: 3475, t: 50 },
    { ...F('bed', 'Queen bed', 1165, 4650, 270), clr: { f: 500, s: 300, b: 0 } },
    F('wardrobe', null, 3250, 5550, 180),
    F('unit', 'Drawers', 4500, 5625, 180),
  ];
  return s;
}

/* ---------------------------------------------------------------- boot */
try { state = JSON.parse(localStorage.getItem(STORE)); } catch { state = null; }
if (!state || !state.levels) state = exampleState();
buildLibrary();
syncSettings();
requestAnimationFrame(() => { fit(); renderProps(); });
window.addEventListener('resize', render);
