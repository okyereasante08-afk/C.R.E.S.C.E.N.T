'use strict';
const $ = id => document.getElementById(id);
const css = v => { const s = document.createElement('i'); s.style.color = `var(${v})`; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); return c; };
const pct = v => Math.round(v * 100) + '%';
const sig = z => 1 / (1 + Math.exp(-z));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shuffle(l, r) { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; }

/* ---------- lessons ---------- */
const L = [
  ['idea', 'What a model is', 'Move three sliders and make a computer’s decision yourself.', 'violet w4'],
  ['learn', 'How it learns', 'Watch a computer fix its own mistakes, one small step at a time.', 'eosin w4'],
  ['eye', 'Train your own eye', 'Can you spot sickled cells in 24 photos?', 'glass w4'],
  ['boxes', 'Remove boxed images', 'Find the photos with the answer drawn on them.', 'lilac w5'],
  ['twins', 'Find the duplicates', 'Lay two photos over each other and decide.', 'violet w7'],
  ['split', 'Split the photos fairly', 'See how copies leak into the test.', 'glass w4'],
  ['train', 'Train the real model', 'Pick the settings, press Train, and beat your last run.', 'eosin w8'],
  ['test', 'Test it honestly', 'Open the sealed test and study every mistake.', 'lilac w7'],
  ['real', 'The full training run', 'Take your cleaned photos to the project’s own code.', 'violet w5']];

/* ---------- saved state ---------- */
const KEY = 'smear-school-1';
const fresh = () => ({ t: 0, done: {}, quiz: {}, eye: {}, box: {}, boxOK: false, pair: {}, ord: [], pol: 'hold', conf: true, sp: 0, cfg: { lr: 0, ep: 30, wd: 1, bal: true, feat: 'mn' }, toy: [-1, 2, 1], runs: [], last: null, peeks: [], th: 50, cv: null, guess: '', seen: {}, noTour: false });
let S = fresh();
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
let ref = null, cloudReady = false, writing = false, dirty = false, timer = 0;
const say = t => { $('saved').textContent = t; };
function save() {
  S.t = Date.now(); dirty = true;
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { }
  if (ref) say(cloudReady ? 'Saving' : 'Saved on this device');
  clearTimeout(timer); timer = setTimeout(push, 900);
}
async function push() {
  if (!ref || !cloudReady || !dirty || writing) return;
  writing = true; dirty = false;
  const sent = S.t;
  try { await ref.set(JSON.parse(JSON.stringify(S))); setBase(sent); if (!dirty) say('Saved'); }
  catch { dirty = true; say('Saved on this device'); }
  writing = false;
  if (dirty) { clearTimeout(timer); timer = setTimeout(push, 4000); }
}
let base = 0; try { base = +localStorage.getItem(KEY + '-base') || 0; } catch { } // time stamp of the copy last in step with the saved one
const setBase = t => { base = t; try { localStorage.setItem(KEY + '-base', t); } catch { } };
const plain = o => JSON.parse(JSON.stringify(o));
function combine(a, b) { const [old, neu] = a.t < b.t ? [a, b] : [b, a], m = { ...fresh(), ...neu }; for (const k of ['done', 'quiz', 'eye', 'pair', 'box', 'seen']) m[k] = { ...old[k], ...neu[k] }; return m; } // two devices changed at once: keep both sets of answers
async function connect() {
  const db = window.claude?.use ? await window.claude.use('db').catch(() => null) : null;
  if (!db) return say('Saved on this device');
  ref = db.doc('review/main');
  ref.onSnapshot(s => {
    if (s.metadata.fromCache || s.metadata.hasPendingWrites) return;
    const d = s.exists ? s.data() : null; cloudReady = true;
    if (writing) return;
    const mine = S.t > base;
    if (d && d.t !== base && d.t !== S.t) {
      S = mine ? combine(S, plain(d)) : { ...fresh(), ...plain(d) }; memo = null; setBase(d.t);
      if (mine) save(); else { dirty = false; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } say('Saved'); }
      if (D && !busy) { restore(); show(); }
    } else if (mine && (!d || d.t !== S.t)) { dirty = true; push(); }
    else say('Saved');
    tourReady();
  }, () => { cloudReady = false; say('Saved on this device'); });
}

/* ---------- photos ---------- */
let noPhotos = false; // true in a copy without the photo files: only the lessons that need none run
let D = null, P = null, ID = {}, X = {}, memo = null;
function put(el, i, boxed) {
  const k = boxed ? D[i].eye : D[i].p & 15, rows = boxed ? 3 : 4;
  el.style.backgroundImage = `url(img/${boxed ? 'boxed' : 's' + (D[i].p >> 4)}.webp)`;
  el.style.backgroundSize = `400% ${rows * 100}%`;
  el.style.backgroundPosition = `${k % 4 / 3 * 100}% ${(k >> 2) / (rows - 1) * 100}%`;
  return el;
}
const pic = (i, boxed) => { const e = document.createElement('div'); e.className = 'img'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', 'Blood smear photo ' + D[i].f); return put(e, i, boxed); };
const thumb = (e, i) => { e.style.backgroundImage = 'url(img/thumbs.webp)'; e.style.backgroundPosition = `${i % 24 / 23 * 100}% ${(i / 24 | 0) / 23 * 100}%`; return e; };
const truth = i => D[i].y ? 'Sickled' : 'None seen';
function zoom(i, text) { $('bigPic').replaceChildren(pic(i)); $('bigT').textContent = `${D[i].f}. Label: ${truth(i)}. ${text || ''}`; $('big').showModal(); }
$('bigX').onclick = () => $('big').close();

/* ---------- groups from your decisions ---------- */
const pk = p => p.a + '|' + p.b;
function sets(n, links) { const r = [...Array(n).keys()], f = i => { while (r[i] !== i) i = r[i] = r[r[i]]; return i; }; for (const [a, b] of links) { const x = f(a), y = f(b); if (x !== y) r[Math.max(x, y)] = Math.min(x, y); } return r.map((_, i) => f(i)); }
function clean() { // group and keep flag for every photo
  if (memo) return memo;
  const links = P.filter(p => { const v = S.pair[pk(p)]; return v ? v !== 'd' : p.s !== 'unlikely'; }).map(p => [ID[p.a], ID[p.b]]);
  const g = sets(D.length, links), by = {};
  g.forEach((r, i) => (by[r] ||= []).push(i));
  const keep = D.map((d, i) => S.box[d.f] ? 0 : 1); let clash = 0;
  for (const m of Object.values(by)) {
    if (new Set(m.map(i => D[i].y)).size > 1) { clash += m.length; if (S.conf) m.forEach(i => keep[i] = 0); }
    if (S.pol === 'one') { let one = false; for (const i of m) if (keep[i]) { if (one) keep[i] = 0; one = true; } }
  }
  return memo = { g, by, keep, clash, rows: keep.flatMap((k, i) => k ? [i] : []) };
}
const changed = () => { memo = null; model = null; S.cv = null; save(); };

/* ---------- splitting: whole groups go to one of five parts ----------
   Each group's part depends only on its first photo, so changing one decision does not reshuffle the rest. */
const DEAL = 14; // chosen from 30 deals because its sizes and scores were close to the middle of them
function fifths(rows, gid, seed) { const out = [[], [], [], [], []]; for (const i of rows) out[rng(seed * 7919 + gid(i) * 104729)() * 5 | 0].push(i); return out; }
function dealt(honest, fold = 0, deal = DEAL) {
  const { g, rows } = clean(), gid = honest ? i => g[i] : i => i, f = fifths(rows, gid, deal), test = f[fold];
  const inner = fifths(f.flatMap((x, k) => k === fold ? [] : x), gid, deal * 100 + fold);
  return { train: inner.slice(1).flat(), val: inner[0], test };
}

/* ---------- the model: logistic regression on picture features ---------- */
function auc(rows, p) { const o = rows.map((i, k) => [p[k], D[i].y]).sort((a, b) => a[0] - b[0]); let r = 0, n1 = 0; for (let i = 0; i < o.length;) { let j = i; while (j < o.length && o[j][0] === o[i][0]) j++; for (let k = i; k < j; k++) if (o[k][1]) { r += (i + j + 1) / 2; n1++; } i = j; } const n0 = o.length - n1; return n1 && n0 ? (r - n1 * (n1 + 1) / 2) / (n1 * n0) : NaN; }
class Model {
  constructor(cfg, sp, seed = 1) {
    this.cfg = cfg; this.sp = sp; this.r = rng(seed);
    const F = X[cfg.feat], d = this.d = F.d, n = sp.train.length;
    const mu = new Float64Array(d), sd = new Float64Array(d);
    for (const i of sp.train) for (let j = 0; j < d; j++) mu[j] += F.v[i * d + j] / n;
    for (const i of sp.train) for (let j = 0; j < d; j++) sd[j] += (F.v[i * d + j] - mu[j]) ** 2 / n;
    const root = Math.sqrt(d); this.z = new Float32Array(D.length * d);
    for (let j = 0; j < d; j++) { const s = sd[j] > 1e-9 ? 1 / (Math.sqrt(sd[j]) * root) : 0; for (let i = 0; i < D.length; i++) this.z[i * d + j] = (F.v[i * d + j] - mu[j]) * s; }
    this.w = new Float64Array(d); this.b = 0; this.best = { auc: -1 };
    const pos = sp.train.filter(i => D[i].y).length; this.pw = cfg.bal ? (n - pos) / pos : 1;
  }
  raw(i, w = this.w, b = this.b) { let s = b; const o = i * this.d; for (let j = 0; j < this.d; j++) s += w[j] * this.z[o + j]; return s; }
  loss(rows) { let s = 0; for (const i of rows) { const t = this.raw(i) * (D[i].y ? 1 : -1); s += (D[i].y ? this.pw : 1) * (t > 0 ? Math.log1p(Math.exp(-t)) : -t + Math.log1p(Math.exp(t))); } return s / rows.length; }
  epoch(n) {
    const lr = 10 ** this.cfg.lr, wd = [0, 1e-4, 1e-3, 1e-2, 1e-1][this.cfg.wd], o = shuffle(this.sp.train, this.r), { d, z, w } = this;
    for (let a = 0; a < o.length; a += 16) {
      const B = o.slice(a, a + 16), e = B.map(i => (sig(this.raw(i)) - D[i].y) * (D[i].y ? this.pw : 1) / B.length), sh = Math.max(0, 1 - lr * wd);
      for (let j = 0; j < d; j++) w[j] *= sh;
      B.forEach((i, k) => { const g = lr * e[k], q = i * d; for (let j = 0; j < d; j++) w[j] -= g * z[q + j]; this.b -= g; });
    }
    const va = auc(this.sp.val, this.sp.val.map(i => this.raw(i)));
    if (va > this.best.auc) this.best = { auc: va, n, w: w.slice(), b: this.b };
    return { n, tr: this.loss(this.sp.train), va: this.loss(this.sp.val), auc: va };
  }
  prob(i) { return sig(this.raw(i, this.best.w, this.best.b)); }
}
const tick = () => new Promise(r => setTimeout(r));
async function fit(cfg, sp, on) { const m = new Model(cfg, sp); m.h = []; let t = performance.now(); for (let e = 1; e <= cfg.ep; e++) { m.h.push(m.epoch(e)); if (performance.now() - t > 30) { on?.(m); await tick(); t = performance.now(); } } on?.(m); return m; }

/* ---------- charts ---------- */
const NS = 'http://www.w3.org/2000/svg';
function lines(box, series, o) {
  const W = Math.max(260, box.clientWidth), H = 250, l = 40, r = o.right || 92, t = 12, b = 34, n = o.n;
  const all = series.flatMap(s => s.v).filter(Number.isFinite), top = Math.max(o.min || .8, Math.min(o.cap || 1e9, Math.max(...all, 0))) * 1.08;
  const x = i => l + (n > 1 ? i / (n - 1) : 0) * (W - l - r), y = v => t + (1 - Math.min(v, top) / top) * (H - t - b);
  const step = top > 40 ? 20 : top > 12 ? 5 : top > 6 ? 2 : top > 2.4 ? 1 : top > 1.2 ? .5 : .2; let g = '';
  for (let v = 0; v <= top; v += step) g += `<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--rule)"/><text x="${l - 8}" y="${y(v) + 4}" text-anchor="end">${+v.toFixed(1)}</text>`;
  g += `<text x="${l}" y="${H - 8}">1</text><text x="${W - r}" y="${H - 8}" text-anchor="end">${o.x} ${n}</text>`;
  const ends = series.map(s => s.v.length ? y(s.v.at(-1)) : 0);
  if (ends.length > 1 && Math.abs(ends[0] - ends[1]) < 18) { const m = (ends[0] + ends[1]) / 2, up = ends[0] <= ends[1] ? 0 : 1; ends[up] = m - 9; ends[1 - up] = m + 9; }
  series.forEach((s, k) => { if (!s.v.length) return; const e = s.v.length - 1; g += `<polyline fill="none" stroke="var(${s.c})" stroke-width="2.5" stroke-linejoin="round" points="${s.v.map((v, i) => x(i) + ',' + y(v)).join(' ')}"/><circle cx="${x(e)}" cy="${y(s.v[e])}" r="4.5" fill="var(${s.c})"/><text x="${x(e) + 10}" y="${ends[k] + 4}">${s.n}</text>`; });
  box.innerHTML = `<svg role="img" aria-label="${o.label}">${g}<line class="cur" y1="${t}" y2="${H - b}" stroke="var(--ink)" hidden/></svg><div class="tip" hidden></div>`;
  const tip = box.lastChild, cur = box.querySelector('.cur');
  box.onpointermove = e => { const len = series[0].v.length; if (!len) return; const i = clamp(Math.round((e.clientX - box.getBoundingClientRect().left - l) / (W - l - r) * (n - 1)), 0, len - 1); cur.removeAttribute('hidden'); cur.setAttribute('x1', x(i)); cur.setAttribute('x2', x(i)); tip.hidden = false; tip.textContent = `${o.x} ${i + 1}: ` + series.map(s => `${s.n.toLowerCase()} ${s.v[i].toFixed(2)}`).join(', '); tip.style.left = clamp(x(i) - tip.offsetWidth / 2, 0, W - tip.offsetWidth) + 'px'; };
  box.onpointerleave = () => { tip.hidden = true; cur.setAttribute('hidden', ''); };
}

/* ---------- toy model for lessons 1 and 2 ---------- */
const toy = (() => { const r = rng(8), g = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.283 * r()); return Array.from({ length: 60 }, (_, i) => { const y = i % 2; return [clamp((y ? .95 : -.95) + g() * .62, -2.4, 2.4), clamp((y ? -.35 : .35) + g() * .75, -2.4, 2.4), y]; }); })();
function drawToy(cv, w) {
  const W = cv.clientWidth, H = cv.clientHeight; if (!W) return; const k = Math.min(2, devicePixelRatio || 1); cv.width = W * k; cv.height = H * k; const c = cv.getContext('2d'); c.scale(k, k);
  const a = css('--s1'), b = css('--s0'), ink = css('--ink'), q = 10;
  for (let x = 0; x < W; x += q) for (let y = 0; y < H; y += q) { const p = sig(w[0] * ((x + 5) / W * 5 - 2.5) + w[1] * (2.5 - (y + 5) / H * 5) + w[2]); c.globalAlpha = .1 + Math.abs(p - .5) * .34; c.fillStyle = p > .5 ? a : b; c.fillRect(x, y, q, q); }
  c.globalAlpha = 1; const X = v => (v + 2.5) / 5 * W, Y = v => (2.5 - v) / 5 * H;
  if (Math.abs(w[0]) + Math.abs(w[1]) > .05) { c.strokeStyle = ink; c.lineWidth = 3; c.beginPath(); if (Math.abs(w[1]) > Math.abs(w[0])) { for (const x of [-3, 3]) c.lineTo(X(x), Y(-(w[2] + w[0] * x) / w[1])); } else for (const y of [-3, 3]) c.lineTo(X(-(w[2] + w[1] * y) / w[0]), Y(y)); c.stroke(); }
  for (const [x, y, t] of toy) { c.fillStyle = t ? a : b; c.strokeStyle = css('--bg'); c.lineWidth = 2; c.beginPath(); t ? c.arc(X(x), Y(y), 7, 0, 7) : c.rect(X(x) - 6, Y(y) - 6, 12, 12); c.fill(); c.stroke(); }
  c.fillStyle = ink; c.font = '600 14px Montserrat,sans-serif'; c.textAlign = 'right'; c.fillText('More stretched cells →', W - 12, H - 12); c.save(); c.translate(20, 12); c.rotate(-Math.PI / 2); c.fillText('More crowded →', 0, 0); c.restore();
}
const toyAcc = w => toy.filter(([x, y, t]) => (w[0] * x + w[1] * y + w[2] > 0) == t).length;
function idea() {
  drawToy($('c1'), S.toy); ['w1', 'w2', 'wb'].forEach((k, i) => { $(k).value = S.toy[i]; $(k + 'o').textContent = S.toy[i].toFixed(1); });
  $('toyRule').textContent = `score = (${S.toy[0].toFixed(1)} × stretch) + (${S.toy[1].toFixed(1)} × crowding) + ${S.toy[2].toFixed(1)}`.replaceAll('-', '−');
  const n = toyAcc(S.toy); $('toyAcc').textContent = `${n} of 60`; $('toyMsg').textContent = n >= 56 ? 'Excellent. A few dots sit on the wrong side of any straight line, so do not chase perfection.' : n > 45 ? 'Correct so far. Getting close.' : 'Correct so far. Which measurement separates the colours best? Give that one a big positive weight.';
}
['w1', 'w2', 'wb'].forEach((k, i) => $(k).oninput = e => { S.toy[i] = +e.target.value; save(); idea(); });
let px = [262, 385], src = null;
function pixels() {
  const cv = $('pix'), c = cv.getContext('2d', { willReadFrequently: true }); if (!src) return;
  c.drawImage(src, src.sx, src.sy, 480, 480, 0, 0, 480, 480); const x = clamp(px[0] - 4 | 0, 0, 472), y = clamp(px[1] - 4 | 0, 0, 472), d = c.getImageData(x, y, 8, 8).data;
  $('nums').innerHTML = Array.from({ length: 64 }, (_, i) => { const v = Math.round(.3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2]); return `<span style="background:rgb(${v},${v},${v});color:${v > 125 ? '#111' : '#fff'}">${v}</span>`; }).join('');
  c.strokeStyle = '#ffd23f'; c.lineWidth = 5; c.strokeRect(x - 11, y - 11, 30, 30);
}
$('pix').onpointerdown = e => { const r = e.target.getBoundingClientRect(); px = [(e.clientX - r.left) / r.width * 480, (e.clientY - r.top) / r.height * 480]; pixels(); };
$('pix').onkeydown = e => { const m = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (m) { e.preventDefault(); px = [clamp(px[0] + m[0], 10, 470), clamp(px[1] + m[1], 10, 470)]; pixels(); } };

let gw, gh, gs = 3, gBusy = false;
const gLossOf = w => toy.reduce((s, [x, y, t]) => { const z = (w[0] * x + w[1] * y + w[2]) * (t ? 1 : -1); return s + (z > 0 ? Math.log1p(Math.exp(-z)) : -z + Math.log1p(Math.exp(z))); }, 0) / 60;
function gReset() { const r = rng(gs++); gw = [-1 - 2 * r(), 4 * r() - 2, 3 * r() - 1.5]; gh = [gLossOf(gw)]; }
function gStep() { const g = [0, 0, 0], lr = 10 ** +$('glr').value; for (const [x, y, t] of toy) { const e = sig(gw[0] * x + gw[1] * y + gw[2]) - t; g[0] += e * x / 60; g[1] += e * y / 60; g[2] += e / 60; } gw = gw.map((w, i) => w - lr * g[i]); gh.push(gLossOf(gw)); }
function learn() {
  if (!gw) gReset(); drawToy($('c2'), gw); $('glro').textContent = (10 ** +$('glr').value).toPrecision(2) * 1;
  lines($('gLoss'), [{ n: 'Loss', c: '--s1', v: gh }], { n: Math.max(20, gh.length), x: 'step', right: 60, label: 'Loss after each training step', cap: 12 });
  const l = gh.at(-1), up = gh.slice(1).filter((v, i) => v > gh[i] + .01).length;
  $('gMsg').textContent = gh.length < 4 ? `Loss is ${l.toFixed(2)}. Press “Run 60 steps”.` : up > 3 ? `Loss is ${l.toFixed(2)} and it went up ${up} times. The steps are too big, so it keeps jumping past the best spot.` : l > .35 ? `Loss is ${l.toFixed(2)} after ${gh.length - 1} steps. It is improving slowly. Bigger steps would get there sooner.` : `Loss is ${l.toFixed(2)}, with ${toyAcc(gw)} of 60 dots correct. This step size works well.`;
}
$('gStep').onclick = () => { gStep(); learn(); };
$('gReset').onclick = () => { gReset(); learn(); };
$('glr').oninput = () => { gs--; gReset(); learn(); };
$('gRun').onclick = async () => { if (gBusy) return; gBusy = true; for (let i = 0; i < 60; i++) { gStep(); if (i % 2 || i === 59) { learn(); await new Promise(r => setTimeout(r, 32)); } } gBusy = false; };

/* ---------- lesson 3 ---------- */
let eyeO = [], eyeShown = null;
function eye() {
  const n = eyeO.filter(i => S.eye[D[i].f] !== undefined).length, right = eyeO.filter(i => S.eye[D[i].f] === D[i].y).length;
  if (eyeShown === null) eyeShown = eyeO.find(i => S.eye[D[i].f] === undefined) ?? -1;
  const i = eyeShown; $('eyeScore').textContent = n ? `${right} of ${n}` : 'No answers yet';
  $('eyeMsg').textContent = n >= 10 ? `That is ${pct(right / n)}. In lesson 8 you can compare it with the model.` : 'Answer at least 10 to get a fair score.';
  const res = $('eyeRes'); res.replaceChildren(); $('eyeBtns').hidden = i < 0 || S.eye[D[i].f] !== undefined;
  if (i < 0) { $('eyeN').textContent = 'All 24 done'; $('eyePic').replaceChildren(pic(eyeO[0])); return; }
  $('eyeN').textContent = `Photo ${eyeO.indexOf(i) + 1} of 24`; const a = S.eye[D[i].f], show = a !== undefined && D[i].y;
  $('eyePic').replaceChildren(pic(i), ...(show ? [pic(i, true)] : []));
  if (a === undefined) return;
  const p = document.createElement('p'), b = document.createElement('button'), r = document.createElement('div'); r.className = 'row'; r.style.marginTop = '12px';
  p.innerHTML = (a === D[i].y ? '<b>Correct.</b> ' : '<b>Not this time.</b> ') + (D[i].y ? 'The label is sickled. The boxes show some of the cells the dataset team marked.' : 'The label is “none seen”. Slightly oval cells are common and do not count.');
  b.className = 'btn'; b.textContent = 'Next photo'; b.onclick = () => { eyeShown = null; eye(); }; r.append(b);
  if (show) { const h = document.createElement('button'); h.className = 'btn line'; h.textContent = 'Hide boxes'; h.onclick = () => { const x = $('eyePic').children[1]; x.hidden = !x.hidden; h.textContent = x.hidden ? 'Show boxes' : 'Hide boxes'; }; r.append(h); }
  res.append(p, r);
}
$('eyeBtns').onclick = e => { const v = e.target.dataset.v; if (v === undefined) return; S.eye[D[eyeShown].f] = +v; save(); eye(); };
$('eyeAgain').onclick = () => { S.eye = {}; eyeShown = null; save(); eye(); };

/* ---------- lesson 4 ---------- */
let boxO = [];
function boxes() {
  $('boxCards').replaceChildren(...boxO.map(i => { const b = document.createElement('button'), on = !!S.box[D[i].f]; b.className = 'card'; b.setAttribute('aria-pressed', on); b.append(pic(i), on ? 'Boxed: leave it out' : 'Clean: keep it'); b.onclick = () => { if (on) delete S.box[D[i].f]; else S.box[D[i].f] = 1; S.boxOK = false; changed(); const k = boxO.indexOf(i); boxes(); $('boxCards').children[k].focus(); }; return b; }));
  const miss = boxO.filter(i => D[i].box && !S.box[D[i].f]).length, extra = boxO.filter(i => !D[i].box && S.box[D[i].f]).length;
  $('boxRes').textContent = !S.boxOK ? '' : !miss && !extra ? 'You and the program agree: two photos have boxes, and both are now left out. They were hiding in the folder that was meant to be box-free.' : `The program disagrees with you on ${miss + extra} photo${miss + extra > 1 ? 's' : ''}. ${miss ? `It thinks ${miss} photo${miss > 1 ? 's' : ''} you kept ${miss > 1 ? 'have' : 'has'} boxes. Look near the edges for straight black lines. ` : ''}${extra ? `It found no box on ${extra} you marked. ` : ''}Your choice stands either way.`;
}
$('boxDone').onclick = () => { S.boxOK = true; save(); boxes(); };

/* ---------- lesson 5 ---------- */
let order = [], must = 0, cur = null;
function pairState() { const f = sets(D.length, P.filter(p => S.pair[pk(p)] === 's').map(p => [ID[p.a], ID[p.b]])); return p => S.pair[pk(p)] || (f[ID[p.a]] === f[ID[p.b]] ? 'i' : ''); }
function twins() {
  const st = pairState(), left = order.slice(0, must).filter(p => !st(p)).length; cur = order.find(p => !st(p)) || null;
  $('twLeft').textContent = left; $('twBar').style.width = pct(1 - left / must);
  const mine = Object.keys(S.pair).length; $('twLeftT').textContent = left ? `of ${must} doubtful pairs. You have judged ${mine}. Pairs that follow from your answers are skipped.` : `doubtful pairs left. The program is confident about the rest, so you can stop here or keep checking its work. You have judged ${mine}.`;
  $('twPair').replaceChildren(); $('twLay').replaceChildren(); ['twS', 'twD', 'twU'].forEach(k => $(k).disabled = !cur); $('twZ').disabled = !S.ord.length;
  if (cur) {
    const a = ID[cur.a], b = ID[cur.b], clash = D[a].y !== D[b].y;
    $('twH').textContent = clash ? 'Same place, but filed under opposite labels?' : cur.s === 'same' ? 'Is the program right that these match?' : 'Same place on the slide?';
    for (const i of [a, b]) { const f = document.createElement('figure'), c = document.createElement('figcaption'), im = pic(i); im.onclick = () => zoom(i); c.textContent = `${D[i].f}, label: ${truth(i).toLowerCase()}`; f.append(im, c); $('twPair').append(f); }
    const A = pic(a), B = pic(b), m = cur.m; B.style.transform = `translate(${m[4] * 100}%,${m[5] * 100}%) matrix(${m.slice(0, 4)},0,0)`; $('twLay').append(A, B); fade();
  } else $('twH').textContent = 'Every pair is judged';
  document.querySelectorAll('[data-pol]').forEach(b => b.setAttribute('aria-checked', b.dataset.pol === S.pol)); $('conf').checked = S.conf;
  const c = clean(), n = Object.values(c.by).filter(m => m.length > 1).length;
  $('twSum').textContent = `Right now: ${n} groups of duplicates, ${c.clash} photos in groups with opposite labels, and ${c.rows.length} of 569 photos kept.`;
}
const fade = () => { const b = $('twLay').children[1]; if (b) b.style.opacity = $('twF').value / 100; };
$('twF').oninput = fade;
const judge = v => { if (!cur) return; S.pair[pk(cur)] = v; S.ord.push(pk(cur)); changed(); twins(); };
$('twS').onclick = () => judge('s'); $('twD').onclick = () => judge('d'); $('twU').onclick = () => judge('u');
$('twZ').onclick = () => { delete S.pair[S.ord.pop()]; changed(); twins(); };
document.querySelectorAll('[data-pol]').forEach(b => b.onclick = () => { S.pol = b.dataset.pol; changed(); twins(); });
$('conf').onchange = e => { S.conf = e.target.checked; changed(); twins(); };

/* ---------- lesson 6 ---------- */
function split() {
  const sp = dealt(S.sp === 1), { g } = clean(), seen = {}; sp.train.forEach(i => seen[g[i]] ??= i);
  const lk = sp.test.filter(i => seen[g[i]] !== undefined);
  document.querySelectorAll('[data-sp]').forEach(b => b.setAttribute('aria-checked', +b.dataset.sp === S.sp));
  $('leakN').textContent = `${lk.length} of ${sp.test.length}`; $('leakT').textContent = lk.length ? 'test photos have a duplicate in training. The model has already seen those answers.' : 'No test photo has a known duplicate in training.';
  $('leakPair').replaceChildren(); $('leakP').textContent = lk.length ? 'Left: a test photo. Right: its duplicate in training. Tap any ringed photo below to see its pair.' : 'Nothing to show. Switch to “Shuffle every photo” to see leaks.';
  const pair = i => $('leakPair').replaceChildren(pic(i), pic(seen[g[i]])); if (lk.length) pair(lk[0]);
  const isL = new Set(lk); $('zones').replaceChildren(...[['Training', sp.train, 'teaches the weights'], ['Validation', sp.val, 'helps you choose settings'], ['Test', sp.test, 'sealed until lesson 8']].map(([n, rows, t]) => {
    const z = document.createElement('div'), p = document.createElement('p'), h = document.createElement('div'); z.className = 'zone'; h.className = 'th'; p.textContent = `${n}: ${rows.length} photos, ${rows.filter(i => D[i].y).length} sickled (${t})`;
    h.append(...rows.map(i => { const b = thumb(document.createElement('button'), i), l = n === 'Test' && isL.has(i); b.setAttribute('aria-label', D[i].f + (l ? ', has a duplicate in training' : '')); if (l) b.className = 'lk'; b.onclick = () => { if (l) { pair(i); $('leakBox').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } else zoom(i); }; return b; })); z.append(p, h); return z;
  }));
}
document.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { S.sp = +b.dataset.sp; save(); split(); });

/* ---------- lesson 7 ---------- */
let model = null, busy = false;
const WD = ['off', '0.0001', '0.001', '0.01', '0.1'], lrT = v => String(+(10 ** v).toPrecision(2));
const cfgT = c => `learning rate ${lrT(c.lr)}, ${c.ep} epochs, weight decay ${WD[c.wd]}, ${c.bal ? 'balanced' : 'not balanced'}, ${c.feat === 'mn' ? 'picture features' : 'colours only'}`;
function lossChart(m) { lines($('trLoss'), [{ n: 'Training', c: '--s1', v: m ? m.h.map(h => h.tr) : [] }, { n: 'Validation', c: '--s0', v: m ? m.h.map(h => h.va) : [] }], { n: m ? m.cfg.ep : S.cfg.ep, x: 'epoch', label: 'Training and validation loss per epoch', cap: 12 }); }
function train() {
  const c = S.cfg; for (const k of ['lr', 'ep', 'wd']) $(k).value = c[k]; $('lro').textContent = lrT(c.lr); $('epo').textContent = c.ep; $('wdo').textContent = WD[c.wd]; $('bal').checked = c.bal; $('feat').value = c.feat;
  lossChart(model); if (model) { $('trAuc').textContent = pct(model.best.auc); if (!busy) $('trMsg').textContent = verdict(model); } else { $('trAuc').textContent = '–'; const sp = dealt(true); $('trMsg').textContent = `Ready: ${sp.train.length} training photos and ${sp.val.length} validation photos, with duplicates kept together. Press Train.`; }
  $('runs').innerHTML = S.runs.length ? '<table><thead><tr><th>Run</th><th>Validation AUC</th><th>Rate</th><th>Epochs</th><th>Decay</th><th>Balanced</th><th>Sees</th></tr></thead><tbody>' + S.runs.map((r, i) => { const top = r.auc === Math.max(...S.runs.map(q => q.auc)); return `<tr><td>${i + 1}</td><td>${top ? `<b>${(r.auc * 100).toFixed(1)}% best</b>` : (r.auc * 100).toFixed(1) + '%'}</td><td>${lrT(+r.lr)}</td><td>${+r.ep}</td><td>${WD[r.wd]}</td><td>${r.bal ? 'yes' : 'no'}</td><td>${r.feat === 'mn' ? 'features' : 'colours'}</td></tr>`; }).reverse().join('') + '</tbody></table>' : '<p>No runs yet.</p>';
}
function verdict(m) {
  const h = m.h, e = h.at(-1), low = Math.min(...h.map(q => q.va)), tail = h.slice(-10), jump = Math.max(...tail.map(q => q.tr)) > 2 * Math.min(...tail.map(q => q.tr)) + .3;
  return `Kept the weights from epoch ${m.best.n}, the best on validation. ` + (jump ? 'The loss is jumping about: the learning rate is too high.' : e.va > low * 1.25 && e.tr < e.va * .6 ? 'Validation loss has turned upwards while training loss falls. That is overfitting.' : h[0].tr - e.tr < .06 ? 'The loss has barely moved: it needs a higher learning rate or more epochs.' : 'Both losses came down, which is what healthy training looks like.');
}
async function run(log) {
  if (busy) return; busy = true; $('trGo').disabled = true; model = null; const cfg = { ...S.cfg };
  const m = await fit(cfg, dealt(true), q => { if (location.hash === '#train') { lossChart(q); $('trMsg').textContent = `Epoch ${q.h.length} of ${cfg.ep}`; $('trAuc').textContent = pct(q.h.at(-1).auc); } });
  model = m; busy = false; $('trGo').disabled = false; S.last = cfg; if (log) { S.runs.push({ ...cfg, auc: +m.best.auc.toFixed(4) }); S.runs = S.runs.slice(-12); save(); } return m;
}
for (const k of ['lr', 'ep', 'wd']) $(k).oninput = e => { S.cfg[k] = +e.target.value; $(k + 'o').textContent = k === 'lr' ? lrT(S.cfg.lr) : k === 'wd' ? WD[S.cfg.wd] : S.cfg.ep; save(); };
$('bal').onchange = e => { S.cfg.bal = e.target.checked; save(); }; $('feat').onchange = e => { S.cfg.feat = e.target.value; save(); };
$('trGo').onclick = async () => { await run(true); if (location.hash === '#train') train(); };

/* ---------- lesson 8 ---------- */
const sigOf = c => JSON.stringify([c.lr, c.ep, c.wd, c.bal, c.feat, clean().rows.length]);
function counts(m, th) { const r = { tp: 0, fn: 0, tn: 0, fp: 0 }; for (const i of m.sp.test) { const h = m.prob(i) >= th; r[D[i].y ? (h ? 'tp' : 'fn') : (h ? 'fp' : 'tn')]++; } return r; }
async function test() {
  const open = S.last && S.peeks.includes(sigOf(S.last)); $('th').value = S.th; $('tho').textContent = S.th + '%';
  $('tCfg').textContent = S.last ? `Your latest model: ${cfgT(S.last)}.` : 'Train a model in lesson 7 first. The test needs something to test.';
  $('tOpen').hidden = !S.last || open; $('tPeek').textContent = S.peeks.length ? `You have opened the test ${S.peeks.length} time${S.peeks.length > 1 ? 's' : ''}. ${S.peeks.length > 2 ? 'Each look makes the score a little less trustworthy.' : ''}` : 'Not opened yet.';
  if (open && !model && !busy) { const c = S.cfg; S.cfg = { ...S.last }; await run(false); S.cfg = c; if (location.hash !== '#test') return; }
  const m = open ? model : null, c = m ? counts(m, S.th / 100) : null, v = k => c ? c[k] : '–';
  $('cm').innerHTML = `<div><b>${v('tp')}</b>Sickled, caught</div><div class="bad"><b>${v('fn')}</b>Sickled, missed</div><div class="bad"><b>${v('fp')}</b>Normal, false alarm</div><div><b>${v('tn')}</b>Normal, cleared</div>`;
  $('sens').textContent = c ? pct(c.tp / (c.tp + c.fn)) : '–'; $('spec').textContent = c ? pct(c.tn / (c.tn + c.fp)) : '–';
  const ey = eyeO.filter(i => S.eye[D[i].f] !== undefined), er = ey.filter(i => S.eye[D[i].f] === D[i].y).length;
  $('vs').textContent = (ey.length ? pct(er / ey.length) : '?') + ' v ' + (c ? pct((c.tp + c.tn) / m.sp.test.length) : '?');
  $('vsT').textContent = `Photos judged correctly: you on ${ey.length} in lesson 3, the model on its ${m ? m.sp.test.length : ''} test photos. The photos differ, so this is a rough comparison.`;
  $('errs').replaceChildren(); if (m) {
    const w = m.sp.test.map(i => [i, m.prob(i)]).filter(([i, p]) => (p >= S.th / 100) != D[i].y).sort((a, b) => D[b[0]].y - D[a[0]].y || Math.abs(b[1] - .5) - Math.abs(a[1] - .5));
    $('errT').textContent = w.length ? `${w.length} mistake${w.length > 1 ? 's' : ''} at this threshold, misses first. Look for blur, odd colours or crowded cells. Does the label itself look right?` : 'No mistakes at this threshold. Be suspicious of a perfect score.';
    $('errs').append(...w.map(([i, p]) => { const b = document.createElement('button'); b.className = 'card'; b.append(pic(i), `Label: ${truth(i).toLowerCase()}. Model: ${pct(p)} sickled`); b.onclick = () => zoom(i, `The model was ${pct(p)} sure it is sickled.`); return b; }));
  } else $('errT').textContent = 'Open the test to see them. Numbers never tell you why a model fails, but the photos often do.';
  cvChart();
}
$('tOpen').onclick = async () => { S.peeks.push(sigOf(S.last)); save(); await test(); };
$('th').oninput = e => { S.th = +e.target.value; save(); test(); };
function cvChart() {
  const box = $('cv'), W = Math.max(260, box.clientWidth), names = [['honest', 'Duplicates together'], ['leaky', 'Shuffled, with leaks'], ['colour', 'Colours only']], x = v => 14 + (v - .4) / .6 * (W - 28); let g = '';
  for (const v of [.4, .5, .6, .7, .8, .9, 1]) g += `<line x1="${x(v)}" x2="${x(v)}" y1="20" y2="218" stroke="var(--rule)"/><text x="${x(v)}" y="240" text-anchor="middle">${pct(v)}</text>`;
  names.forEach(([k, n], j) => { const y = 66 + j * 66, v = S.cv?.[k]; const mean = v ? v.reduce((a, b) => a + b) / v.length : 0; g += `<text x="14" y="${y - 22}">${n}${v ? `: average ${(mean * 100).toFixed(1)}%` : ''}</text>`; if (v) g += v.map((q, f) => `<circle cx="${x(Math.max(.4, q))}" cy="${y}" r="7" fill="var(${j === 0 ? '--s1' : '--s0'})" stroke="var(--white)" stroke-width="2"><title>Exam ${f + 1}: ${(q * 100).toFixed(1)}%</title></circle>`).join('') + `<line x1="${x(mean)}" x2="${x(mean)}" y1="${y - 13}" y2="${y + 13}" stroke="var(--ink)" stroke-width="3"/>`; });
  box.innerHTML = `<svg role="img" aria-label="Test AUC of five folds under three conditions">${g}</svg>`;
  if (!busy) $('cvMsg').textContent = S.cv ? 'Each dot is the test AUC of one exam and the line is the average. ' + ((q => q(S.cv.leaky) - q(S.cv.honest) > .01)(v => v.reduce((a, b) => a + b) / 5) ? 'The shuffled row scores higher, and that extra is credit earned by memory.' : 'The first two rows are close, so leaks barely flattered this small model. A model that fine-tunes millions of weights can memorise far more.') + ' The third row shows how much the colours alone reveal.' : 'Before you run it, guess: which row will score highest?';
}
$('cvGo').onclick = async () => {
  if (busy) return; busy = true; $('cvGo').disabled = true; const out = {}, base = { ...(S.last || S.cfg), feat: 'mn' }; let n = 0;
  for (const [k, h, f] of [['honest', true, 'mn'], ['leaky', false, 'mn'], ['colour', true, 'col']]) { out[k] = []; for (let q = 0; q < 5; q++) { $('cvMsg').textContent = `Training ${++n} of 15`; await tick(); const sp = dealt(h, q), m = await fit({ ...base, feat: f }, sp); out[k].push(+auc(sp.test, sp.test.map(i => m.prob(i))).toFixed(4)); } }
  S.cv = out; busy = false; $('cvGo').disabled = false; save(); cvChart();
};

/* ---------- lesson 9 ---------- */
const CODE = [
  ['model = mobilenet_v2(weights=IMAGENET1K_V1)\nmodel.classifier[1] = nn.Linear(model.last_channel, 1)', 'Transfer learning. Start from a trained network and give it a new last layer with one output.'],
  ['folds(df, k=5)', 'Five exams. Each duplicate group stays on one side, as in lesson 6.'],
  ['x = augment(to_tensor(images[rows], size))', 'Augmentation. Each photo is randomly flipped, turned and recoloured, so the model cannot rely on colour or direction. This one is new.'],
  ['loss = loss_fn(model(x)[:, 0], y)', 'How wrong the model is on this batch, with the two classes balanced.'],
  ['loss.backward()\nopt.step()', 'Gradient descent from lesson 2: find the downhill direction for every weight, then take a step.'],
  ['auc = roc_auc_score(y[val], predict(model, images, val, size))', 'Check the validation photos after each epoch and keep the best weights.'],
  ['p = predict(model, images, test, a.size)', 'Open the sealed test, once, at the end.']];
$('code').innerHTML = CODE.map(([c, t]) => `<div class="cl"><code>${c}</code><p>${t}</p></div>`).join('');
function csv() { const { g, by, keep } = clean(), ids = {}; let n = 0; return 'file,label,original,suggested_group,group_size,suspected_box,label_conflict,keep\n' + D.map((d, i) => { const m = by[g[i]], id = ids[g[i]] ??= n++; return [`images/${d.f}.jpg`, d.y, d.o, id, m.length, S.box[d.f] ? 1 : 0, new Set(m.map(k => D[k].y)).size > 1 ? 1 : 0, keep[i]].join(); }).join('\n') + '\n'; }
function real() {
  const st = pairState(), left = order.slice(0, must).filter(p => !st(p)).length, k = clean().rows.length; $('rKeep').textContent = `${k} of 569`;
  $('rSum').textContent = `photos kept. You judged ${Object.keys(S.pair).length} pairs. ` + (left ? `${left} doubtful pairs still use the program’s guess.` : 'No doubtful pairs are left.') + (S.boxOK ? '' : ' The boxed images in lesson 4 are not checked yet.');
  $('guess').value = S.guess;
}
$('guess').onchange = e => { S.guess = e.target.value; save(); };
$('rCopy').onclick = async () => { try { await navigator.clipboard.writeText(csv()); $('rMsg').textContent = 'Copied.'; } catch { $('rMsg').textContent = 'This browser blocked copying. Your decisions are still saved.'; } };
if (!window.claude) { $('rSave').hidden = false; $('rSave').onclick = () => { const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([csv()], { type: 'text/csv' })); l.download = 'reviewed_images.csv'; l.click(); URL.revokeObjectURL(l.href); }; }
// On claude.ai the page is given a store that follows you between devices, and its own download prompt
window.claude?.use?.('downloads').then(d => { if (!d) return; $('rSave').hidden = false; $('rSave').onclick = async () => { try { await d.save({ filename: 'reviewed_images.csv', data: csv() }); $('rMsg').textContent = 'Downloaded.'; } catch { $('rMsg').textContent = 'The download did not happen. Your decisions are still saved.'; } }; }).catch(() => { });

/* ---------- quiz, home, navigation ---------- */
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
function example(list) { // p = paragraph, u = bullet, o = inner bullet, n = numbered step
  const out = []; let box = null, kind = '';
  for (const [k, t] of list) { if (k === 'p') { out.push(el('p', t)); box = null; } else { if (!box || kind !== k) out.push(box = el(k === 'n' ? 'ol' : 'ul', '', k === 'o' ? 'inner' : '')); box.append(el('li', t)); } kind = k; }
  return out;
}
function teach(id) { // the teaching tiles from lessons.js, placed before the activity
  const d = LESSONS[id], main = $(id), tile = (cls, head) => { const t = el('section', '', 't teach ' + cls); t.append(el('h2', head)); return t; };
  main.querySelector('h1').after(...d.intro.map(t => el('p', t, 'lead')));
  const goal = tile('glass w5', 'Your goal'), plan = el('details'), steps = el('ol'); plan.open = innerWidth > 900; steps.append(...d.plan.map(t => el('li', t)));
  plan.append(el('summary', `Lesson plan, about ${d.min} minutes`), steps); goal.append(el('p', d.goal, 'goal'), plan);
  const words = tile('violet w7 words', 'New words'), chips = el('div', '', 'chips'), deck = el('div', '', 'deck'), next = el('button', 'Next word', 'btn oil');
  const pick = n => { [...chips.children].forEach((c, i) => c.setAttribute('aria-pressed', i === n)); [...deck.children].forEach((c, i) => c.classList.toggle('on', i === n)); next.disabled = n === d.words.length - 1; next.onclick = () => pick(n + 1); };
  d.words.forEach(([w, meaning, place], i) => { const c = el('button', w), k = el('div'); c.onclick = () => pick(i); k.append(el('h3', w), el('p', meaning), ...(place ? [el('p', place, 'place')] : [])); chips.append(c); deck.append(k); });
  const row = el('p', '', 'row'); row.append(next); deck.setAttribute('aria-live', 'polite'); words.append(el('p', 'Read these first. Tap a word to see what it means.'), chips, row, deck, ...(d.note ? [el('p', d.note)] : [])); pick(0);
  const ex = tile('white w7 ex', 'Worked example'); ex.append(...example(d.example));
  const todo = tile('lilac w5 todo', 'What to do'), list = el('ol');
  d.todo.forEach(s => { const li = el('li'), more = el('details'); li.append(el('b', s.h), el('p', s.do)); if (s.steps) { const u = el('ul'); u.append(...s.steps.map(t => el('li', t))); li.append(u); } more.append(el('summary', 'What you should notice'), el('p', s.notice), el('p', s.meaning)); li.append(more); list.append(li); });
  todo.append(list);
  main.querySelector('.bento').prepend(goal, words, ex, todo);
  const recap = tile('glass w12', 'In short'); recap.append(el('p', d.recap)); main.querySelector('.quiz').after(recap);
}
for (const [id] of L) teach(id);
$('gloss').append(...L.map(([id, name], i) => { const g = el('details'), dl = el('dl'); g.append(el('summary', `${i + 1}. ${name}`), dl); for (const [w, m] of LESSONS[id].words) { const x = el('div'); x.append(el('dt', w), el('dd', m)); dl.append(x); } return g; }));
function quiz(id) { // answers are saved as quiz["idea_0"] and so on. A lesson finished under the old single question stays finished.
  const box = document.querySelector(`[data-q=${id}]`), qs = LESSONS[id].qs, n = L.findIndex(l => l[0] === id), nx = L[n + 1], key = i => id + '_' + i, right = i => qs[i].o[S.quiz[key(i)]]?.[1];
  box.replaceChildren(el('h2', 'Check yourself'), ...qs.map(({ q, o }, i) => {
    const wrap = el('div', '', 'q'), opts = el('div', '', 'opts'), a = S.quiz[key(i)];
    opts.append(...o.map(([t, ok], j) => { const b = el('button', t, a === j ? (ok ? 'ok' : 'no') : ''); b.onclick = () => { S.quiz[key(i)] = j; if (qs.every((_, m) => right(m))) S.done[id] = 1; save(); quiz(id); navs(id); box.querySelectorAll('.q')[i].querySelectorAll('button')[j].focus({ preventScroll: true }); }; return b; }));
    wrap.append(el('h3', `${i + 1}. ${q}`), opts);
    if (o[a]) { const p = el('p'); p.setAttribute('role', 'status'); p.append(el('b', o[a][1] ? 'Right. ' : 'Not quite. '), o[a][2] + (o[a][1] ? '' : ' Have another go.')); wrap.append(p); }
    return wrap;
  }));
  const p = el('p'); if (S.done[id]) { const go = el('a', nx ? 'Next: ' + nx[1] : 'Back to all lessons', 'btn'); go.href = '#' + (nx ? nx[0] : 'home'); p.append(go); } else p.textContent = 'Get all three right to finish the lesson.'; box.append(p);
}
/* The lesson slider: a glass slide with one cell per page and a lens that magnifies the cell under it.
   Drag the lens, tap a cell, or use the arrow keys. Position 0 is the home page.
   The house icon is from Lucide (lucide.dev, ISC licence, copyright Lucide Icons and Contributors). */
const STOPS = [['home', 'All lessons'], ...L.map(([id, name], i) => [id, `${i + 1}. ${name}`])], calm = matchMedia('(prefers-reduced-motion:reduce)');
let lensAt = 0, lensTo = 0, lensV = 0, lensRun = 0, drag = null;
$('nav').innerHTML = STOPS.map(([id], i) => `<a href="#${id}" draggable="false"><span>${i || '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>'}</span></a>`).join('') + '<i id="lens"></i>';
const stops = [...$('nav').querySelectorAll('a')], nearest = x => clamp(Math.round(x), 0, STOPS.length - 1);
function lensDraw() {
  $('lens').style.left = (lensAt + .5) / STOPS.length * 100 + '%';
  stops.forEach((e, i) => e.firstChild.style.scale = 1 + .5 * Math.exp(-((i - lensAt) ** 2) / .35));
}
function lensGo(to) { // glide to a stop like a light spring
  lensTo = to; if (calm.matches) { lensAt = to; lensV = 0; return lensDraw(); }
  if (lensRun) return;
  const move = () => { lensV = (lensV + (lensTo - lensAt) * .16) * .68; lensAt += lensV; if (Math.abs(lensTo - lensAt) + Math.abs(lensV) < .004) { lensAt = lensTo; lensV = lensRun = 0; } else lensRun = requestAnimationFrame(move); lensDraw(); };
  lensRun = requestAnimationFrame(move);
}
function lensName(i) { // the name tag under the slider, or hidden when i is undefined
  const t = $('navName'); t.hidden = i === undefined; if (t.hidden) return;
  t.textContent = STOPS[i][1]; const n = $('nav').getBoundingClientRect(), x = n.left + (i + .5) / STOPS.length * n.width;
  t.style.left = clamp(x - t.offsetWidth / 2, 8, document.documentElement.clientWidth - t.offsetWidth - 8) + 'px'; t.style.top = n.bottom + 8 + 'px';
}
function navs(v) {
  stops.forEach((e, i) => { const [id, name] = STOPS[i]; e.classList.toggle('done', !!S.done[id]); e.setAttribute('aria-label', name + (S.done[id] ? ', finished' : '')); id === v ? e.setAttribute('aria-current', 'page') : e.removeAttribute('aria-current'); });
  if (!drag) lensGo(STOPS.findIndex(q => q[0] === v));
}
{
  const nav = $('nav'), at = e => { const r = nav.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width * STOPS.length - .5, 0, STOPS.length - 1); };
  let block = false;
  nav.onpointerdown = e => { block = false; if (e.button === 0) drag = { x: e.clientX, on: false }; };
  nav.onpointermove = e => {
    if (drag && !drag.on && Math.abs(e.clientX - drag.x) > 5) { drag.on = true; nav.setPointerCapture(e.pointerId); nav.classList.add('drag'); }
    if (drag?.on) { cancelAnimationFrame(lensRun); lensRun = lensV = 0; lensAt = at(e); lensDraw(); lensName(nearest(lensAt)); }
    else if (e.pointerType === 'mouse') lensName(nearest(at(e)));
  };
  const end = go => { if (!drag) return; const was = drag.on; drag = null; if (!was) return; nav.classList.remove('drag'); lensName(); block = go; const i = nearest(lensAt), now = location.hash.slice(1) || 'home'; if (go && STOPS[i][0] !== now) location.hash = STOPS[i][0]; else lensGo(Math.max(0, STOPS.findIndex(q => q[0] === now))); };
  nav.onpointerup = () => end(true); nav.onpointercancel = () => end(false);
  nav.onpointerleave = () => { if (!drag?.on) { drag = null; lensName(); } };
  nav.onclick = e => { if (block) { e.preventDefault(); block = false; } else lensName(); }; // a drag has already opened its lesson
  nav.onkeydown = e => { const m = { ArrowRight: 1, ArrowLeft: -1 }[e.key], i = stops.indexOf(document.activeElement); if (m && i >= 0) { e.preventDefault(); stops[clamp(i + m, 0, stops.length - 1)].focus(); } };
  nav.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) lensName(stops.indexOf(e.target)); }); nav.addEventListener('focusout', () => lensName());
}
const ART = {
  idea: '<svg viewBox="0 0 300 104" aria-hidden="true"><g fill="#ff9db2"><circle cx="190" cy="30" r="10"/><circle cx="230" cy="62" r="10"/><circle cx="262" cy="24" r="10"/><circle cx="212" cy="92" r="10"/></g><g fill="#a9b6ff"><rect x="40" y="20" width="18" height="18"/><rect x="76" y="58" width="18" height="18"/><rect x="22" y="72" width="18" height="18"/><rect x="112" y="18" width="18" height="18"/></g><path d="M120 104 176 0" stroke="#ffd23f" stroke-width="5"/></svg>',
  learn: '<svg viewBox="0 0 300 104" aria-hidden="true"><path d="M6 4C60 130 130 118 176 74S260 20 294 12" fill="none" stroke="var(--ink)" stroke-width="5"/><g fill="var(--s1)"><circle cx="18" cy="16" r="7" opacity=".35"/><circle cx="42" cy="50" r="8" opacity=".6"/><circle cx="100" cy="84" r="12"/></g></svg>',
  train: '<svg viewBox="0 0 640 104" preserveAspectRatio="none" aria-hidden="true"><path d="M0 6C60 70 160 90 640 98" fill="none" stroke="var(--s1)" stroke-width="5"/><path d="M0 0C60 50 180 66 330 62S560 40 640 24" fill="none" stroke="var(--s0)" stroke-width="5"/></svg>',
  real: '<svg viewBox="0 0 300 104" aria-hidden="true"><g fill="#ffffff30">' + [0, 1, 2, 3, 4, 5].map(i => `<rect x="${i * 42}" y="${i * 7}" width="32" height="${104 - i * 14}" rx="6"/>`).join('') + '</g><rect x="256" y="38" width="32" height="28" rx="6" fill="#ffd23f"/></svg>'};
function home() {
  const n = L.filter(l => S.done[l[0]]).length, nx = L.find(l => !S.done[l[0]]); $('pDone').textContent = `${n} of 9`; $('pBar').style.width = pct(n / 9);
  if (D) { const d = Object.keys(S.pair).length + (S.boxOK ? boxO.length : 0); $('pDec').textContent = d; $('pDecT').textContent = d ? `made so far. ${clean().rows.length} of 569 photos are kept.` : 'made so far. Lessons 4 and 5 are where you clean the photos.'; }
  $('go').textContent = nx ? (n ? 'Continue with ' : 'Start ') + `lesson ${L.indexOf(nx) + 1}` : 'Go to the full run'; $('go').href = '#' + (nx || L[8])[0];
  $('tiles').innerHTML = L.map((l, i) => `<a class="t tile ${l[3]}" href="#${l[0]}">${S.done[l[0]] ? '<span class="st">Done</span>' : ''}<h2>${i + 1}. ${l[1]}</h2><p>${l[2]}</p><div class="art" data-a="${l[0]}">${ART[l[0]] || ''}</div></a>`).join('');
  if (!D) return;
  const at = (k, l) => document.querySelector(`[data-a=${k}]`).append(...l), dp = P.find(p => p.s === 'maybe');
  at('eye', eyeO.slice(0, 3).map(i => pic(i))); at('boxes', [pic(boxO.find(i => D[i].box)), pic(boxO.find(i => !D[i].box))]); at('twins', [pic(ID[dp.a]), pic(ID[dp.b])]);
  at('split', eyeO.slice(4, 7).map(i => pic(i))); at('test', eyeO.slice(8, 12).map(i => pic(i)));
}
$('heroBox').onclick = e => { const b = $('heroB'); b.hidden = !b.hidden; e.target.setAttribute('aria-pressed', !b.hidden); e.target.textContent = b.hidden ? 'Show the sickled cells' : 'Hide the boxes'; };
const V = { home, idea: () => { idea(); pixels(); }, learn, eye, boxes, twins, split, train, test, real };
let was = '';
function show() {
  const h = location.hash.slice(1), v = V[h] ? h : 'home', moved = v !== was; was = v;
  document.querySelectorAll('.view').forEach(m => m.hidden = m.id !== v); navs(v); if (LESSONS[v]) quiz(v); if (noPhotos) return ({ home, idea, learn })[v]?.(), moved && scrollTo(0, 0); if (!D) return;
  V[v](); if (moved) scrollTo(0, 0); if (cloudSeen) tourCheck(v);
}
function restore() { eyeShown = null; model = null; }
addEventListener('hashchange', show);
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; clearTimeout(show.t); show.t = setTimeout(() => { if (D && !busy) ({ idea, learn, train, test })[was]?.(); else if (noPhotos) ({ idea, learn })[was]?.(); }, 150); });
new MutationObserver(() => { if ((D || noPhotos) && !busy) ({ idea, learn })[was]?.(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

/* ---------- two tours: [what to point at, heading, text] ----------
   "home" shows the site and "idea" shows, in lesson 1, how every lesson works. Each opens by itself once.
   The other lessons never open one. The Tutorial button replays lesson 1's tour there, and the site tour elsewhere. */
const TOUR = {
  home: [['.hero', 'Welcome to Smear school', 'You will clean real photos, train a model on them and test it. No coding is needed. This short tour shows you how the site works.'],
    ['#tiles', 'Nine lessons', 'Lessons 1 to 3 explain the ideas. In 4 to 6 you prepare the photos. In 7 to 9 you train and test. Tap any tile to open it, and do them in order the first time.'],
    ['#nav', 'Slide between lessons', 'Drag the round lens along the slide and let go on a number to open that lesson. You can also just tap a number. Finished lessons turn green, and the house brings you back here.'],
    ['#home .glass', 'Your progress', 'A lesson counts as finished when you answer its questions correctly.'],
    ['#pDec', 'Your image decisions', 'Your choices in lessons 4 and 5 decide which photos your model trains on. Everything saves by itself in this browser, so you can stop and come back.'],
    ['#help', 'See this again', 'The Tutorial button replays this tour. In lesson 1 it shows you how a lesson works.']],
  idea: [['#idea .goal', 'Start with the goal', 'All nine lessons are laid out like this one, so learn it once here. The story above and this goal tell you what the lesson is about.'],
    ['#idea .words .row', 'Learn the new words', 'Press “Next word” to go through them one at a time, or tap any word to jump to it. Do this before anything else, because the rest of the lesson uses these words.'],
    ['#idea .ex', 'Follow the worked example', 'This does the sum once, slowly, with real numbers. Read it line by line. You do not have to press anything here.'],
    ['#idea .todo', 'See what to do', 'These are your steps for the activities further down. Come back here if you get lost. Tap “What you should notice” after you have tried a step.'],
    ['#c1', 'Now the activity: read the chart', 'Each dot is a made-up blood smear. Red circles are sickled and blue squares are not. The model calls everything on the pink side sickled.'],
    ['label[for=w1]', 'Try it: move the sliders', 'Drag “Weight for cell stretch” to the right. The score changes, and the line in the chart moves too. Then move the other two. Aim for 56 of 60. You can do it now, with this box open.'],
    ['#pix', 'Try it: tap the photo', 'Tap a cell, then a light gap beside it. The numbers in the next panel change to show how bright that spot is.'],
    ['#idea .quiz', 'Check yourself', 'Answer all three questions to finish the lesson. A wrong answer tells you why and lets you try again. Then a button to the next lesson appears.'],
    ['#nav', 'Move on when you are ready', 'Drag the lens to the next number, or tap it. Every lesson follows the same order: goal, words, example, steps, activity, questions.']]};
let tv = null, ti = 0; // which tour is open, and its step
const tourSeen = { home: 'home', idea: 'lesson1' };
function spot() {
  document.querySelectorAll('.spot').forEach(e => e.classList.remove('spot'));
  $('tour').hidden = !tv; document.body.classList.toggle('touring', !!tv); if (!tv) return;
  const [q, h, p] = TOUR[tv][ti], at = document.querySelector(q), t = at.closest('.t') || at, n = TOUR[tv].length;
  $('tourN').textContent = `Step ${ti + 1} of ${n}`; $('tourH').textContent = h; $('tourP').textContent = p;
  $('tourBack').hidden = !ti; $('tourNext').textContent = ti < n - 1 ? 'Next' : 'Got it';
  t.classList.add('spot'); if (at.closest('#top')) return;
  const aim = t.offsetHeight > innerHeight * .55 && at !== t ? at : t; scrollTo({ top: aim.getBoundingClientRect().top + scrollY - $('top').offsetHeight - 16, behavior: calm.matches ? 'auto' : 'smooth' });
}
function tourStart(v) { tv = v; ti = 0; spot(); }
function tourEnd() { if (!tv) return; S.seen = { ...S.seen, [tourSeen[tv]]: 1 }; tv = null; save(); spot(); }
function tourCheck(v) { if (tv && tv !== v) tourEnd(); if (!tv && TOUR[v] && !S.seen[tourSeen[v]] && !(v === 'home' && S.noTour)) tourStart(v); }
const tourFocus = () => $('tourH').focus({ preventScroll: true });
$('help').onclick = () => { if (TOUR[was]) { tourStart(was); tourFocus(); } else { location.hash = 'home'; addEventListener('hashchange', () => { tourStart('home'); tourFocus(); }, { once: true }); } };
$('tourNext').onclick = () => { if (ti < TOUR[tv].length - 1) { ti++; spot(); tourFocus(); } else tourEnd(); };
$('tourBack').onclick = () => { ti--; spot(); };
$('tourX').onclick = tourEnd;
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('big').open) tourEnd(); });

let cloudSeen = false; // wait for saved answers before deciding whether to start the tutorial
const tourReady = () => { if (!cloudSeen) { cloudSeen = true; tourCheck(was); } };
async function boot() {
  show();
  try {
    const get = async u => { const r = await fetch(u); if (!r.ok) throw Error(u); return r; };
    const pj = get('pairs.json').then(r => r.json()); pj.catch(() => { }); const r = await get('images.json'), rd = r.body.getReader(), parts = []; let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; say(`Loading photos: ${(n / 1e6).toFixed(1)} of 1.0 MB`); }
    const d = JSON.parse(await new Blob(parts).text()); P = await pj;
    d.forEach((q, i) => ID[q.f] = i);
    const mn = { d: 1280, v: new Float32Array(d.length * 1280) }, col = { d: 6, v: new Float32Array(d.length * 6) };
    d.forEach((q, i) => { const s = atob(q.x); for (let j = 0; j < 1280; j++) mn.v[i * 1280 + j] = s.charCodeAt(j) / 255; q.c.forEach((v, j) => col.v[i * 6 + j] = v); delete q.x; });
    X = { mn, col }; D = d;
  } catch { noPhotos = true; document.body.classList.add('nophoto'); $('nophoto').hidden = false; say('Saved on this device'); show(); scrollTo(0, 0); return; }
  const clash = p => D[ID[p.a]].y !== D[ID[p.b]].y, rank = p => clash(p) ? 0 : p.s === 'maybe' ? 1 : p.s === 'unlikely' ? 2 : 3;
  order = P.map((p, i) => [rank(p), i, p]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(q => q[2]); must = P.filter(p => rank(p) < 3).length;
  eyeO = shuffle(D.flatMap((q, i) => q.eye !== undefined ? [i] : []), rng(5));
  const plain = D.flatMap((q, i) => q.box || q.eye !== undefined ? [] : [i]); boxO = shuffle([...D.flatMap((q, i) => q.box ? [i] : []), ...shuffle(plain, rng(21)).slice(0, 10)], rng(3));
  const hero = D.findIndex(q => q.eye === 7); put($('heroA'), hero); put($('heroB'), hero, true);
  const im = new Image(), k = D[eyeO.find(i => D[i].y)].p; im.onload = () => { src = im; im.sx = (k & 3) * 480; im.sy = (k >> 2 & 3) * 480; if (was === 'idea') pixels(); }; im.src = `img/s${k >> 4}.webp`;
  show(); say('Saved on this device'); connect().then(() => setTimeout(tourReady, ref ? 4000 : 0));
}
boot();
