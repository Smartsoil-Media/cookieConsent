/* Tiny Home Planner: construction-style drawing set.
   Builds A3 landscape sheets (floor plans, loft plan, sections) in black linework with
   dimension chains, door/window tags + schedule, section markers and a title block, then
   opens them in a printable page (Print → Save as PDF at 100 % keeps the scale true).
   Uses the planner's globals from app.js (state, items, symbol, openingCore, renderSection…). */

const SHEET = { W: 420, H: 297, M: 10, TB: 30 }; // paper mm; TB = title block height
const SEC_RT = 250, SEC_GZ = -650, SEC_OH = 450;   // roof thickness, ground level, eave overhang (match renderSection)

const DRAW_CSS = `
.sheet { background: #fff; }
.sheet * { vector-effect: non-scaling-stroke; }
.sheet text { font-family: Arial, Helvetica, sans-serif; fill: #000; }
.f { fill: #fff; stroke: #000; stroke-width: .7; }
.ln { fill: none; stroke: #000; stroke-width: .7; }
.thin { stroke-width: .45; }
.dash { stroke-dasharray: 4 3; }
.hit { fill: none; stroke: none; }
.solid { fill: #000; }
.cut { fill: #fff; stroke: none; }
.leaf { stroke: #000; stroke-width: 1.1; }
.glass { fill: #fff; stroke: #000; stroke-width: .6; }
.loft { fill: none; stroke: none; }
.d-floor { fill: #fff; }
.d-wall { fill: #d2d2d2; stroke: #000; stroke-width: 1.7; }
.d-hidden { fill: none; stroke: #000; stroke-width: .7; stroke-dasharray: 9 4; }
.d-edge { fill: none; stroke: #000; stroke-width: 1.1; }
.d-void { stroke: #000; stroke-width: .5; stroke-dasharray: 6 4; }
.d-below .f, .d-below .ln { stroke-dasharray: 4 3; stroke: #555; }
.d-dim line { stroke: #000; stroke-width: .5; }
.d-tick { stroke-width: 1.1 !important; }
.d-cutline { stroke: #000; stroke-width: .8; stroke-dasharray: 14 4 3 4; fill: none; }
.d-mark circle { fill: #fff; stroke: #000; stroke-width: 1; }
.d-mark path { fill: #000; }
.d-tag rect { fill: #fff; stroke: #000; stroke-width: .7; }
.d-grid line { stroke: #000; stroke-width: .5; }
/* sections (renderSection output restyled) */
.sec-cut, .sec-roof, .sec-floor, .sec-slab { fill: #d2d2d2; stroke: #000; stroke-width: 1.4; }
.sec-air { fill: #fff; }
.sec-ground { stroke: #000; stroke-width: 1.6; }
.sec-earth { fill: url(#earth); }
.sec-pier { fill: #fff; stroke: #000; stroke-width: .8; }
.sec-beyond { fill: none; stroke: #000; stroke-width: .45; }
.sec-far, .tree, .trunk, .person, .person-head, .hr-low, .hr-mid, .hr-ok, .hr-line, .hr-text,
.side-label, .title-txt, .scalebar, .sec-roof-txt { display: none; }
.sec-small { font-size: 85px; text-anchor: middle; }
.dist line, .odim line { stroke: #000; stroke-width: .5; }
.dist text, .odim text { font-size: 95px; text-anchor: middle; dominant-baseline: central; }
`;

function exportDrawings() {
  const html = drawingSetHTML();
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  const w = window.open(url, '_blank');
  if (!w) download(new Blob([html], { type: 'text/html' }), `${fileSlug()}-drawings.html`);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

const fileSlug = () => (S().project || 'tiny-home').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tiny-home';

/* ---------------------------------------------------------------- shared helpers */
function extWallOf(it) {
  const { W, D, t } = S();
  if (Math.abs(it.y - t / 2) < t) return 'view';
  if (Math.abs(it.y - (D - t / 2)) < t) return 'forest';
  if (Math.abs(it.x - t / 2) < t) return 'left';
  if (Math.abs(it.x - (W - t / 2)) < t) return 'right';
  return 'interior';
}
const WALL_ORDER = { view: 0, right: 1, forest: 2, left: 3, interior: 4 };
const WALL_LABEL = { view: 'View wall', right: 'Right wall', forest: 'Forest wall', left: 'Left wall', interior: 'Internal' };

// Tag every door and window D01…/W01…, going clockwise round the house, ground floor first.
function openingTags() {
  const all = [];
  for (const lv of ['ground', 'loft']) for (const it of items(lv).filter(isOpening)) all.push({ it, lv, wall: extWallOf(it) });
  const along = ({ it, wall }) => (wall === 'view' ? it.x : wall === 'right' ? it.y : wall === 'forest' ? -it.x : wall === 'left' ? -it.y : it.x + it.y);
  all.sort((a, b) => (a.lv === b.lv ? 0 : a.lv === 'ground' ? -1 : 1) || WALL_ORDER[a.wall] - WALL_ORDER[b.wall] || along(a) - along(b));
  let d = 0, w = 0;
  for (const o of all) o.tag = o.it.type === 'door' ? `D${String(++d).padStart(2, '0')}` : `W${String(++w).padStart(2, '0')}`;
  return all;
}

function drawScale() {
  const { W, D } = S(), E = 47; // paper mm needed around a plan for dims + markers
  return W / 50 + 2 * E <= 262 && D / 50 + 2 * E <= 222 ? 50 : 100;
}

/* ---------------------------------------------------------------- plan */
function planDrawing(lv, tags, SC) {
  const { W, D, t, cutX, cutY } = S(), I = inner();
  const P = (mm) => mm * SC; // paper mm -> plan mm
  const list = items(lv);
  let s = `<rect class="d-floor" x="0" y="0" width="${W}" height="${D}"/>`;
  const tr = (it) => `translate(${r0(it.x)} ${r0(it.y)}) rotate(${+(it.rot || 0).toFixed(2)})`;

  if (lv === 'ground') {
    for (const lf of lofts()) {
      s += `<polygon class="d-hidden" points="${pts(bodyPoly(lf))}"/>`;
      const b = aabb(bodyPoly(lf)), fs = P(1.8);
      const lbl = (x, y, rot) => `<text transform="translate(${r0(x)} ${r0(y)}) rotate(${rot})" style="font-size:${fs}px" text-anchor="middle">LINE OF LOFT OVER</text>`;
      if (b.x2 < I.x2 - 10) s += lbl(b.x2 - P(1.6), b.y1 + (b.y2 - b.y1) * 0.25, -90);
      else if (b.x1 > I.x1 + 10) s += lbl(b.x1 + P(1.6), b.y1 + (b.y2 - b.y1) * 0.25, 90);
      else if (b.y2 < I.y2 - 10) s += lbl((b.x1 + b.x2) / 2, b.y2 - P(1), 0);
      else if (b.y1 > I.y1 + 10) s += lbl((b.x1 + b.x2) / 2, b.y1 + P(2.6), 0);
    }
  } else {
    // ladder/stair below, shown dashed
    for (const it of items('ground').filter((i) => ['ladder', 'stair', 'spiral'].includes(i.kind))) {
      s += `<g class="d-below" transform="${tr(it)}">${symbol(it.kind, it.w, it.d, it.cat)}</g>`;
    }
    for (const lf of lofts()) s += `<polygon class="d-edge" points="${pts(bodyPoly(lf))}"/>`;
    // void: the part of the house with no loft floor
    const L = lofts().map((l) => aabb(bodyPoly(l))), step = 100, free = [];
    for (let x = I.x1 + step / 2; x < I.x2; x += step) for (let y = I.y1 + step / 2; y < I.y2; y += step) {
      if (!L.some((b) => x > b.x1 && x < b.x2 && y > b.y1 && y < b.y2)) free.push([x, y]);
    }
    if (free.length) {
      const xs = free.map((p) => p[0]), ys = free.map((p) => p[1]);
      const vb = { x1: Math.min(...xs) - step / 2, x2: Math.max(...xs) + step / 2, y1: Math.min(...ys) - step / 2, y2: Math.max(...ys) + step / 2 };
      const rectish = free.length >= 0.95 * ((vb.x2 - vb.x1) * (vb.y2 - vb.y1)) / (step * step);
      if (rectish) s += `<line class="d-void" x1="${vb.x1}" y1="${vb.y1}" x2="${vb.x2}" y2="${vb.y2}"/><line class="d-void" x1="${vb.x2}" y1="${vb.y1}" x2="${vb.x1}" y2="${vb.y2}"/>`;
      const cx = rectish ? (vb.x1 + vb.x2) / 2 : xs.reduce((a, b) => a + b, 0) / xs.length;
      const cy = rectish ? (vb.y1 + vb.y2) / 2 : ys.reduce((a, b) => a + b, 0) / ys.length;
      s += `<rect x="${r0(cx - P(9))}" y="${r0(cy - P(3.2))}" width="${P(18)}" height="${P(6.4)}" fill="#fff"/>`;
      s += `<text x="${r0(cx)}" y="${r0(cy)}" text-anchor="middle" style="font-size:${P(3)}px;font-weight:700;letter-spacing:${P(0.4)}px">VOID</text>`;
      s += `<text x="${r0(cx)}" y="${r0(cy + P(2.6))}" text-anchor="middle" style="font-size:${P(1.8)}px">OPEN TO BELOW</text>`;
    }
  }

  // fixtures and furniture
  for (const it of list.filter((i) => i.type === 'fx' && i.kind !== 'loftfloor' && i.kind !== 'room')) {
    s += `<g transform="${tr(it)}">${symbol(it.kind, it.w, it.d, it.cat)}</g>`;
    if (it.label && Math.min(it.w, it.d) >= 300 && it.kind !== 'chair') {
      s += `<text x="${r0(it.x)}" y="${r0(it.y + P(0.6))}" text-anchor="middle" style="font-size:${P(1.6)}px">${esc(it.label.toUpperCase())}</text>`;
    }
  }
  // walls, then openings cut into them
  s += `<path class="d-wall" fill-rule="evenodd" d="M0 0H${W}V${D}H0Z M${t} ${t}V${D - t}H${W - t}V${t}Z"/>`;
  for (const wl of list.filter((i) => i.type === 'wall')) s += `<polygon class="d-wall" points="${pts(wallPoly(wl))}"/>`;
  for (const it of list.filter(isOpening)) s += `<g transform="${tr(it)}">${openingCore(it)}</g>`;

  // room names
  for (const it of list.filter((i) => i.kind === 'room' && i.label)) {
    s += `<text x="${r0(it.x)}" y="${r0(it.y + P(1.2))}" text-anchor="middle" style="font-size:${P(3.4)}px;font-weight:700;letter-spacing:${P(0.25)}px">${esc(it.label.toUpperCase())}</text>`;
  }

  // door / window tags just outside their wall
  for (const o of tags.filter((o) => o.lv === lv)) {
    const it = o.it, out = { view: [0, -1], forest: [0, 1], left: [-1, 0], right: [1, 0] }[o.wall];
    let tx, ty;
    if (out) { tx = it.x + out[0] * (t / 2 + P(5)); ty = it.y + out[1] * (t / 2 + P(5)); }
    else { const [fx, fy] = rotV(0, -1, it.rot || 0); tx = it.x + fx * (it.d / 2 + P(4)); ty = it.y + fy * (it.d / 2 + P(4)); }
    s += `<g class="d-tag"><rect x="${r0(tx - P(4.2))}" y="${r0(ty - P(1.9))}" width="${P(8.4)}" height="${P(3.8)}"/>` +
      `<text x="${r0(tx)}" y="${r0(ty + P(0.75))}" text-anchor="middle" style="font-size:${P(2.1)}px">${o.tag}</text></g>`;
  }

  // dimension chains on all four sides: openings · internal walls · overall
  const sideOps = (side) => list.filter((i) => isOpening(i) && extWallOf(i) === side);
  const faces = (vertical) => {
    const out = [];
    for (const wl of list.filter((i) => i.type === 'wall')) {
      const isV = Math.abs(wl.x2 - wl.x1) < 1, isH = Math.abs(wl.y2 - wl.y1) < 1;
      if (vertical && isV) out.push(wl.x1 - wl.t / 2, wl.x1 + wl.t / 2);
      if (!vertical && isH) out.push(wl.y1 - wl.t / 2, wl.y1 + wl.t / 2);
    }
    if (lv === 'loft') for (const lf of lofts()) { const b = aabb(bodyPoly(lf)); out.push(...(vertical ? [b.x1, b.x2] : [b.y1, b.y2])); }
    return out;
  };
  const tiers = (side) => {
    const horiz = side === 'view' || side === 'forest', U = horiz ? W : D;
    const ops = sideOps(side).flatMap((i) => (horiz ? [i.x - i.w / 2, i.x + i.w / 2] : [i.y - i.w / 2, i.y + i.w / 2]));
    const inn = faces(horiz).filter((v) => v > t + 1 && v < U - t - 1);
    const out = [];
    if (ops.length) out.push([0, ...ops, U]);
    out.push([0, t, ...inn, U - t, U]);
    out.push([0, U]);
    return out.map((a) => [...new Set(a.map((v) => r0(v)))].sort((p, q) => p - q));
  };
  const chain = (side, vals, k) => {
    const horiz = side === 'view' || side === 'forest', sign = side === 'view' || side === 'left' ? -1 : 1;
    const base = side === 'view' || side === 'left' ? 0 : horiz ? D : W;
    const L = base + sign * P(13 + k * 8.5), e0 = base + sign * P(9.5), e1 = L + sign * P(1.5), tk = P(1.2);
    const at = (u, v) => (horiz ? [u, v] : [v, u]);
    const line = (a, b, cls = '') => { const [x1, y1] = a, [x2, y2] = b; return `<line${cls ? ` class="${cls}"` : ''} x1="${r0(x1)}" y1="${r0(y1)}" x2="${r0(x2)}" y2="${r0(y2)}"/>`; };
    let g = '<g class="d-dim">' + line(at(vals[0] - P(1.5), L), at(vals[vals.length - 1] + P(1.5), L));
    for (const v of vals) {
      g += line(at(v, e0), at(v, e1));
      g += horiz ? line([v - tk / 2, L + tk / 2], [v + tk / 2, L - tk / 2], 'd-tick') : line([L - tk / 2, v + tk / 2], [L + tk / 2, v - tk / 2], 'd-tick');
    }
    let short = 0;
    for (let i = 0; i < vals.length - 1; i++) {
      const a = vals[i], b = vals[i + 1], len = b - a, mid = (a + b) / 2;
      const lift = len < P(7) ? P(2.4) * (short++ % 2) : 0;
      const off = P(0.9) + lift, fs = P(2);
      g += horiz
        ? `<text x="${r0(mid)}" y="${r0(L - off)}" text-anchor="middle" style="font-size:${fs}px">${r0(len)}</text>`
        : `<text transform="translate(${r0(L - off)} ${r0(mid)}) rotate(-90)" text-anchor="middle" style="font-size:${fs}px">${r0(len)}</text>`;
    }
    return g + '</g>';
  };
  for (const side of ['view', 'forest', 'left', 'right']) tiers(side).forEach((vals, i, arr) => { s += chain(side, vals, i + (3 - arr.length)); });

  // section markers (A looks toward +x, B looks toward the view)
  const R = P(4.2), far = P(13 + 2 * 8.5 + 9);
  const marker = (x, y, letter, dx, dy) => {
    const ax = x + dx * R * 1.55, ay = y + dy * R * 1.55, px = -dy, py = dx;
    return `<g class="d-mark"><path d="M${r0(ax)} ${r0(ay)} L${r0(x + px * R)} ${r0(y + py * R)} L${r0(x - px * R)} ${r0(y - py * R)} Z"/>` +
      `<circle cx="${r0(x)}" cy="${r0(y)}" r="${r0(R)}"/><line x1="${r0(x - R)}" y1="${r0(y)}" x2="${r0(x + R)}" y2="${r0(y)}" style="stroke:#000;stroke-width:.6"/>` +
      `<text x="${r0(x)}" y="${r0(y - P(0.9))}" text-anchor="middle" style="font-size:${P(2.8)}px;font-weight:700">${letter}</text>` +
      `<text x="${r0(x)}" y="${r0(y + P(2.6))}" text-anchor="middle" style="font-size:${P(1.8)}px">A03</text></g>`;
  };
  s += `<line class="d-cutline" x1="${cutX}" y1="${-far + R}" x2="${cutX}" y2="${-P(2)}"/><line class="d-cutline" x1="${cutX}" y1="${D + P(2)}" x2="${cutX}" y2="${D + far - R}"/>`;
  s += marker(cutX, -far, 'A', 1, 0) + marker(cutX, D + far, 'A', 1, 0);
  s += `<line class="d-cutline" x1="${-far + R}" y1="${cutY}" x2="${-P(2)}" y2="${cutY}"/><line class="d-cutline" x1="${W + P(2)}" y1="${cutY}" x2="${W + far - R}" y2="${cutY}"/>`;
  s += marker(-far, cutY, 'B', 0, -1) + marker(W + far, cutY, 'B', 0, -1);
  return s;
}

/* ---------------------------------------------------------------- sheet furniture */
function titleBlock(no, total, title, scaleTxt) {
  const { W: PW, H: PH, M, TB } = SHEET, y0 = PH - M - TB, st = S();
  const date = new Date().toLocaleDateString('en-AU', { day: '2-digit', month: 'short', year: 'numeric' });
  const name = (st.project || 'Tiny Home').toUpperCase();
  const fitText = (txt, max, size) => (txt.length * size * 0.6 > max ? ` textLength="${max}" lengthAdjust="spacingAndGlyphs"` : '');
  const cell = (x, w, label, value, size = 3.4) =>
    `<text x="${x + 2}" y="${y0 + 5}" style="font-size:2px;fill:#555">${label}</text><text x="${x + 2}" y="${y0 + 12}" style="font-size:${size}px;font-weight:700"${fitText(value, w - 4, size)}>${esc(value)}</text>`;
  let s = `<g><rect x="${M}" y="${y0}" width="${PW - 2 * M}" height="${TB}" fill="#fff" stroke="#000" stroke-width=".5"/>`;
  s += `<rect x="${M}" y="${y0}" width="62" height="${TB}" fill="#111"/>`;
  s += `<text x="${M + 31}" y="${y0 + 13}" text-anchor="middle" style="font-size:6px;font-weight:800;fill:#fff;letter-spacing:.4px"${fitText(name, 56, 6)}>${esc(name)}</text>`;
  s += `<text x="${M + 31}" y="${y0 + 21}" text-anchor="middle" style="font-size:2.4px;fill:#fff;letter-spacing:.6px">${S().W / 1000} × ${S().D / 1000} m · SKILLION ROOF</text>`;
  for (const x of [M + 62, M + 170, M + 300, M + 350]) s += `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y0 + TB}" stroke="#000" stroke-width=".4"/>`;
  s += `<line x1="${M + 62}" y1="${y0 + 15}" x2="${PW - M}" y2="${y0 + 15}" stroke="#000" stroke-width=".3"/>`;
  s += cell(M + 62, 108, 'PROJECT', st.project || 'Tiny Home') + `<g transform="translate(0 15)">${cell(M + 62, 108, 'SITE ADDRESS', st.address || '—', 3)}</g>`;
  s += cell(M + 170, 130, 'DRAWING', title, 4.2) + `<g transform="translate(0 15)">${cell(M + 170, 65, 'SCALE', scaleTxt, 3)}${cell(M + 235, 65, 'DATE', date, 3)}</g>`;
  s += cell(M + 300, 50, 'DRAWN BY', st.drawnBy || '—', 3) + `<g transform="translate(0 15)">${cell(M + 300, 50, 'REVISION', 'A — concept', 3)}</g>`;
  s += `<text x="${M + 352}" y="${y0 + 5}" style="font-size:2px;fill:#555">SHEET</text>`;
  s += `<text x="${M + 375}" y="${y0 + 19}" text-anchor="middle" style="font-size:9px;font-weight:800">A0${no}</text>`;
  s += `<text x="${M + 375}" y="${y0 + 26}" text-anchor="middle" style="font-size:2.4px">${no} of ${total}</text>`;
  return s + '</g>';
}

function caption(x, y, title, scaleTxt, SC, extra = '') {
  let s = `<text x="${x}" y="${y}" style="font-size:4px;font-weight:700">${esc(title)}</text>`;
  s += `<line x1="${x}" y1="${y + 1.2}" x2="${x + title.length * 2.55}" y2="${y + 1.2}" stroke="#000" stroke-width=".5"/>`;
  s += `<text x="${x}" y="${y + 5.6}" style="font-size:2.6px">${scaleTxt}${extra ? ' · ' + esc(extra) : ''}</text>`;
  // scale bar: 0–3 m
  const m = 1000 / SC, bx = x + title.length * 2.55 + 8, by = y - 2;
  for (let i = 0; i < 3; i++) s += `<rect x="${bx + i * m}" y="${by}" width="${m}" height="1.4" fill="${i % 2 ? '#fff' : '#000'}" stroke="#000" stroke-width=".3"/>`;
  for (let i = 0; i <= 3; i++) s += `<text x="${bx + i * m}" y="${by + 4.4}" text-anchor="middle" style="font-size:2.2px">${i}${i === 3 ? ' m' : ''}</text>`;
  return s;
}

function northPoint(x, y) {
  const n = S().north;
  if (n === '' || n == null) {
    return `<g transform="translate(${x} ${y})"><path d="M0 -7 L3.2 2 L0 0.4 L-3.2 2 Z" fill="#000"/>` +
      `<text y="6.5" text-anchor="middle" style="font-size:2.6px;font-weight:700;letter-spacing:.4px">VIEW</text></g>`;
  }
  return `<g transform="translate(${x} ${y})"><circle r="7" fill="none" stroke="#000" stroke-width=".4"/>` +
    `<g transform="rotate(${+n})"><path d="M0 -8 L3 3 L0 1 L-3 3 Z" fill="#000"/><text y="-9.5" text-anchor="middle" style="font-size:3.4px;font-weight:800">N</text></g></g>`;
}

function table(x, y, cols, rows, title) {
  const rh = 4.6, total = cols.reduce((a, c) => a + c[1], 0);
  let s = `<text x="${x}" y="${y}" style="font-size:3.2px;font-weight:700">${esc(title)}</text>`;
  y += 2.5;
  s += `<rect x="${x}" y="${y}" width="${total}" height="${rh}" fill="#111"/>`;
  let cx = x;
  for (const [h, w] of cols) { s += `<text x="${cx + 1.2}" y="${y + 3.2}" style="font-size:2.2px;font-weight:700;fill:#fff">${esc(h)}</text>`; cx += w; }
  rows.forEach((r, i) => {
    const ry = y + rh * (i + 1);
    s += `<rect x="${x}" y="${ry}" width="${total}" height="${rh}" fill="${i % 2 ? '#f2f2f2' : '#fff'}" stroke="#000" stroke-width=".2"/>`;
    let c2 = x;
    r.forEach((v, j) => { s += `<text x="${c2 + 1.2}" y="${ry + 3.2}" style="font-size:2.2px${j === 0 ? ';font-weight:700' : ''}">${esc(v)}</text>`; c2 += cols[j][1]; });
  });
  return { svg: s, h: 2.5 + rh * (rows.length + 1) };
}

function notesBlock(x, y, lines, title = 'GENERAL NOTES') {
  let s = `<text x="${x}" y="${y}" style="font-size:3.2px;font-weight:700">${title}</text>`;
  lines.forEach((l, i) => { s += `<text x="${x}" y="${y + 5 + i * 3.6}" style="font-size:2.2px">– ${esc(l)}</text>`; });
  return { svg: s, h: 5 + lines.length * 3.6 };
}

function sheetSVG(inner, no, total, title, scaleTxt) {
  const { W: PW, H: PH, M } = SHEET;
  return `<svg class="sheet" xmlns="http://www.w3.org/2000/svg" width="${PW}mm" height="${PH}mm" viewBox="0 0 ${PW} ${PH}">` +
    `<defs><pattern id="earth" patternUnits="userSpaceOnUse" width="150" height="150" patternTransform="rotate(45)"><rect width="150" height="150" fill="#fff"/><line x1="0" y1="0" x2="0" y2="150" stroke="#000" stroke-width=".5"/></pattern></defs>` +
    `<rect x="0" y="0" width="${PW}" height="${PH}" fill="#fff"/><rect x="${M}" y="${M}" width="${PW - 2 * M}" height="${PH - 2 * M}" fill="none" stroke="#000" stroke-width=".6"/>` +
    inner + titleBlock(no, total, title, scaleTxt) + '</svg>';
}

/* ---------------------------------------------------------------- figures for the schedules */
function areaFigures() {
  const { W, D, t } = S();
  const ground = ((W - 2 * t) * (D - 2 * t)) / 1e6, loft = lofts().reduce((a, l) => a + (l.w * l.d) / 1e6, 0);
  const [a, b] = slopeRange();
  const ext = slopeAxis() === 'x' ? [-SEC_OH, W + SEC_OH] : [-SEC_OH, D + SEC_OH];
  const top = Math.max(ceil1(ext[0]), ceil1(ext[1])) + SEC_RT - SEC_GZ;
  return { ground, loft, total: ground + loft, footprint: (W * D) / 1e6, top, a, b };
}

/* ---------------------------------------------------------------- the set */
function drawingSetHTML() {
  const st = S(), SC = drawScale(), K = 1 / SC, E = 47, { M, TB, W: PW, H: PH } = SHEET;
  const keep = { sel, axis: st.secAxis };
  sel = null; DIM_TICK = 1.2 * SC;
  const tags = openingTags(), hasLoft = lofts().length > 0;
  const total = hasLoft ? 3 : 2, scaleTxt = `1:${SC} @ A3`;
  const figs = areaFigures();
  const sheets = [];
  const planAt = (lv) => {
    const ox = M + 6 + E, oy = M + 6 + E;
    return { ox, oy, svg: `<g transform="translate(${ox} ${oy}) scale(${K})">${planDrawing(lv, tags, SC)}</g>` };
  };
  const panelX = M + 6 + 2 * E + st.W / SC + 8;
  const capY = M + 6 + 2 * E + st.D / SC + 6;

  // A01 ground floor plan + door/window schedule + notes
  {
    const p = planAt('ground');
    let s = p.svg + caption(M + 8, capY, 'GROUND FLOOR PLAN', `1:${SC}`, SC, `internal floor area ${figs.ground.toFixed(1)} m²`);
    s += northPoint(M + 14, M + 18);
    const rows = tags.map((o) => {
      const [sill, head] = openZ(o.it);
      const type = o.it.kind === 'swing' ? 'Hinged door' : o.it.kind === 'cavity' ? 'Cavity slider' : o.it.kind === 'slider' ? 'Sliding glass door' : 'Window';
      return [o.tag, type, String(r0(o.it.w)), String(r0(head - sill)), o.it.type === 'win' ? String(r0(sill)) : '—', String(r0(head)), o.lv === 'loft' ? 'Loft' : 'Ground', WALL_LABEL[o.wall]];
    });
    const tb = table(panelX, M + 14, [['TAG', 10], ['TYPE', 28], ['WIDTH', 12], ['HEIGHT', 13], ['SILL', 10], ['HEAD', 10], ['LEVEL', 13], ['LOCATION', 22]], rows, 'DOOR & WINDOW SCHEDULE');
    s += tb.svg;
    s += `<text x="${panelX}" y="${M + 14 + tb.h + 4}" style="font-size:2px;fill:#444">Sizes are nominal openings (mm). Sill and head are above the floor of the level shown; loft heights are above the loft floor.</text>`;
    const nb = notesBlock(panelX, M + 14 + tb.h + 13, [
      'All dimensions in millimetres. Do not scale from drawings.',
      `Overall size ${st.W} × ${st.D} mm to the outside of the walls; walls drawn ${st.t} mm.`,
      'Verify all dimensions and levels on site before ordering or building.',
      'Fixture sizes are typical; confirm against the chosen products.',
      'Concept drawings for planning. Not for construction: have the design',
      'checked by a registered building designer and engineer as required.',
    ]);
    s += nb.svg;
    const lg = M + 14 + tb.h + 13 + nb.h + 6;
    s += `<text x="${panelX}" y="${lg}" style="font-size:3.2px;font-weight:700">LEGEND</text>`;
    s += `<rect x="${panelX}" y="${lg + 3}" width="8" height="3" fill="#d2d2d2" stroke="#000" stroke-width=".5"/><text x="${panelX + 11}" y="${lg + 5.6}" style="font-size:2.2px">Wall</text>`;
    s += `<line x1="${panelX}" y1="${lg + 10}" x2="${panelX + 8}" y2="${lg + 10}" stroke="#000" stroke-width=".3" stroke-dasharray="1.6 .8"/><text x="${panelX + 11}" y="${lg + 11}" style="font-size:2.2px">Line of loft / structure over</text>`;
    s += `<rect x="${panelX}" y="${lg + 14}" width="8" height="3.2" fill="#fff" stroke="#000" stroke-width=".3"/><text x="${panelX + 4}" y="${lg + 16.4}" text-anchor="middle" style="font-size:1.8px">W01</text><text x="${panelX + 11}" y="${lg + 16.4}" style="font-size:2.2px">Door / window tag (see schedule)</text>`;
    s += `<circle cx="${panelX + 4}" cy="${lg + 22}" r="2.2" fill="#fff" stroke="#000" stroke-width=".3"/><text x="${panelX + 4}" y="${lg + 22.6}" text-anchor="middle" style="font-size:1.8px;font-weight:700">A</text><text x="${panelX + 11}" y="${lg + 23}" style="font-size:2.2px">Section marker (drawn on sheet A03)</text>`;
    sheets.push(sheetSVG(s, 1, total, 'GROUND FLOOR PLAN', scaleTxt));
  }

  // A02 loft plan + areas
  if (hasLoft) {
    const p = planAt('loft');
    let s = p.svg + caption(M + 8, capY, 'LOFT PLAN', `1:${SC}`, SC, `loft floor area ${figs.loft.toFixed(1)} m²`);
    s += northPoint(M + 14, M + 18);
    const pitch = pitchDeg().toFixed(1), hi = { view: 'View wall', forest: 'Forest wall', left: 'Left wall', right: 'Right wall' }[st.roofHigh];
    const tb = table(panelX, M + 14, [['', 62], ['', 34]], [
      ['Ground floor (internal)', `${figs.ground.toFixed(1)} m²`],
      ['Loft floor', `${figs.loft.toFixed(1)} m²`],
      ['Total floor area', `${figs.total.toFixed(1)} m²`],
      ['Footprint (external)', `${figs.footprint.toFixed(1)} m²`],
    ], 'AREAS');
    s += tb.svg.replace(/<rect[^>]*fill="#111"\/>/, '');
    const hb = table(panelX, M + 14 + tb.h + 10, [['', 62], ['', 34]], [
      ['Roof', `Skillion, ${pitch}°`],
      ['High side', hi],
      ['Ceiling at high wall', `${st.hHigh} mm`],
      ['Ceiling at low wall', `${st.hLow} mm`],
      ['Loft floor level', `+${st.loftZ} mm`],
      ['Loft headroom', loftHeadroomText()],
      ['Height above ground (approx.)', `${r0(figs.top)} mm`],
    ], 'HEIGHTS');
    s += hb.svg.replace(/<rect[^>]*fill="#111"\/>/, '');
    const nb = notesBlock(panelX, M + 14 + tb.h + hb.h + 22, [
      'Ceiling heights are floor to underside of the roof lining.',
      `Loft structure assumed ${LOFT_STRUCT} mm deep.`,
      'Height above ground assumes ground 650 mm below floor,',
      `roof ${SEC_RT} mm thick with ${SEC_OH} mm eaves. Check against council limits.`,
      'Balustrade to loft edge as required by the NCC.',
    ], 'NOTES');
    s += nb.svg;
    sheets.push(sheetSVG(s, 2, total, 'LOFT PLAN', scaleTxt));
  }

  // A03 sections
  {
    let s = '', x = M + 8;
    const top = Math.max(ceil1(-SEC_OH), ceil1((slopeAxis() === 'x' ? st.W : st.D) + SEC_OH), st.hHigh) + SEC_RT + 900;
    const bot = SEC_GZ - 700, hgt = (top - bot) / SC;
    const y0 = M + 18;
    for (const [axis, title] of [['b', 'SECTION B–B'], ['a', 'SECTION A–A']]) {
      st.secAxis = axis;
      const g = secGeom(), U = g.U, pad = 1500, wpx = (U + 2 * pad) / SC;
      const id = `clip${axis}`;
      s += `<defs><clipPath id="${id}"><rect x="${-pad}" y="${-top}" width="${U + 2 * pad}" height="${top - bot}"/></clipPath></defs>`;
      let body = renderSection().replace(/class="sec-small" style="font-size:120px;fill:#fff;stroke:none"/, 'class="sec-roof-txt"');
      body += levelMarks(U, g);
      s += `<g transform="translate(${x + pad / SC} ${y0 + top / SC}) scale(${K})"><g clip-path="url(#${id})">${body}</g></g>`;
      const sub = axis === 'b' ? `${r0(st.cutY)} mm from view wall, looking toward the view` : `${r0(st.cutX)} mm from left wall, looking right`;
      s += caption(x, y0 + hgt + 9, title, `1:${SC}`, SC, sub);
      x += wpx + 10;
    }
    st.secAxis = keep.axis;
    const nb = notesBlock(M + 8, y0 + hgt + 26, [
      'Levels: FFL = finished floor level of the ground floor (±0).',
      'Ground line, piers and roof build-up are indicative only.',
      'Furniture shown where the section line passes through it.',
    ], 'NOTES');
    s += nb.svg;
    sheets.push(sheetSVG(s, total, total, 'SECTIONS', scaleTxt));
  }

  sel = keep.sel; DIM_TICK = null;
  const title = `${st.project || 'Tiny Home'} – drawings`;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title>
<style>
@page { size: A3 landscape; margin: 0; }
html, body { margin: 0; background: #7b8190; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
.bar { position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; gap: 12px; align-items: center; padding: 10px 14px; background: #1f2430; color: #e6e8ec; font-size: 13px; }
.bar button { background: #2563eb; color: #fff; border: 0; border-radius: 8px; padding: 8px 14px; font: inherit; font-weight: 600; cursor: pointer; }
svg.sheet { display: block; width: min(96vw, 1400px); height: auto; margin: 18px auto; box-shadow: 0 6px 24px rgba(0,0,0,.35); }
@media print {
  .bar { display: none; }
  html, body { background: #fff; }
  svg.sheet { width: 420mm; height: 297mm; margin: 0; box-shadow: none; page-break-after: always; break-after: page; }
}
${DRAW_CSS}
</style></head><body>
<div class="bar"><button onclick="print()">Print / Save as PDF</button>
<span>Choose <b>A3 landscape</b> and <b>100 % / actual size</b> (not "fit to page") so the drawings measure true to scale.</span></div>
${sheets.join('\n')}
</body></html>`;
}

function loftHeadroomText() {
  const L = lofts();
  if (!L.length) return '—';
  let lo = Infinity, hi = -Infinity;
  for (const l of L) { const [a, b] = headroomRange(l); lo = Math.min(lo, a); hi = Math.max(hi, b); }
  return `${(lo / 1000).toFixed(2)}–${(hi / 1000).toFixed(2)} m`;
}

// level markers (RL) beside a section, on the side away from the overall-height dimension
function levelMarks(U, g) {
  const st = S(), hiLeft = g.ceil(0) >= g.ceil(U), u = hiLeft ? U + 300 : -300, dir = hiLeft ? 1 : -1, SC = drawScale();
  const marks = [[0, 'FFL ±0'], [SEC_GZ, `NGL ${SEC_GZ}`]];
  if (lofts().length) marks.push([st.loftZ, `LOFT FFL +${st.loftZ}`]);
  let s = '';
  for (const [z, txt] of marks) {
    const y = -z, a = 1.6 * SC;
    s += `<path d="M${u} ${y} l${-a / 2} ${-a} h${a} Z" fill="#000"/>`;
    s += `<line x1="${u - dir * 0}" y1="${y}" x2="${u + dir * 9 * SC}" y2="${y}" stroke="#000" stroke-width=".5"/>`;
    s += `<text x="${u + dir * 1.2 * SC}" y="${y - 0.8 * SC}" text-anchor="${dir > 0 ? 'start' : 'end'}" style="font-size:${2 * SC}px">${txt}</text>`;
  }
  return s;
}
