// Finds the round microscope view in a photo, prepares it for the model and measures its quality.
// findDisc and normalise repeat the steps in crescent/data.py. If one side changes, change the other: a
// model fed differently prepared photos gives wrong answers silently.
// An "image" here is {width, height, data} with RGBA bytes, the same shape as the browser's ImageData.

export const DISC = 900; // width in pixels of the prepared view
const FILL = 128; // value outside the view
const LOOK = 450; // width at which quality is measured

/** Splits n input pixels into `out` bins and lists each bin's [first pixel, weights]. */
function areaBins(n, out) {
  return Array.from({ length: out }, (_, i) => {
    const a = (i * n) / out, b = ((i + 1) * n) / out, first = Math.floor(a), w = [];
    for (let p = first; p < Math.min(n, Math.ceil(b - 1e-9)); p++) w.push((Math.min(p + 1, b) - Math.max(p, a)) / (b - a));
    return [first, w];
  });
}

/** Weighted sums along rows then columns. `cols` and `rows` are lists of [first pixel, weights]. */
function resample(img, cols, rows, offset = 0) {
  const { width, data } = img, W = cols.length, H = rows.length;
  const out = new Float32Array(W * H * 3), line = new Float32Array(W * 3), lines = new Map();
  const wide = (y) => {
    line.fill(0);
    for (let x = 0; x < W; x++) {
      const [first, w] = cols[x];
      for (let k = 0, p = (y * width + first) * 4; k < w.length; k++, p += 4)
        for (let c = 0; c < 3; c++) line[x * 3 + c] += w[k] * (data[p + c] - offset);
    }
    return line.slice();
  };
  for (let y = 0; y < H; y++) {
    const [first, w] = rows[y];
    for (const key of lines.keys()) if (key < first) lines.delete(key);
    for (let k = 0; k < w.length; k++) {
      if (!lines.has(first + k)) lines.set(first + k, wide(first + k));
      const src = lines.get(first + k);
      for (let i = 0, o = y * W * 3; i < W * 3; i++, o++) out[o] += w[k] * src[i];
    }
  }
  if (offset) for (let i = 0; i < out.length; i++) out[i] += offset;
  return out;
}

const mirror = (i, n) => (i < 0 ? -i : i >= n ? 2 * n - 2 - i : i);

function gaussian(sigma, radius) {
  const w = Array.from({ length: 2 * radius + 1 }, (_, i) => Math.exp(-((i - radius) ** 2) / (2 * sigma * sigma)));
  const sum = w.reduce((a, b) => a + b);
  return w.map((v) => v / sum);
}

function blur(grey, w, h, sigma, radius) {
  const g = gaussian(sigma, radius), mid = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
    for (let k = -radius; k <= radius; k++) mid[y * w + x] += g[k + radius] * grey[y * w + mirror(x + k, w)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
    for (let k = -radius; k <= radius; k++) out[y * w + x] += g[k + radius] * mid[mirror(y + k, h) * w + x];
  return out;
}

/** The brightness that best separates dark from bright pixels (Otsu's method). */
function otsu(grey) {
  const hist = new Array(256).fill(0);
  for (const v of grey) hist[v]++;
  const total = hist.reduce((s, n, v) => s + n * v, 0);
  let n0 = 0, s0 = 0, best = -1, at = 0;
  for (let v = 0; v < 256; v++) {
    n0 += hist[v];
    s0 += v * hist[v];
    const n1 = grey.length - n0;
    if (!n0 || !n1) continue;
    const between = n0 * n1 * (s0 / n0 - (total - s0) / n1) ** 2;
    if (between > best) { best = between; at = v; }
  }
  return at;
}

/** The largest patch of connected bright pixels, as a list of positions. */
function largestPatch(bright, w, h) {
  const seen = new Uint8Array(w * h);
  let best = [];
  for (let start = 0; start < bright.length; start++) {
    if (!bright[start] || seen[start]) continue;
    const patch = [start];
    seen[start] = 1;
    for (let i = 0; i < patch.length; i++) {
      const x = patch[i] % w, y = (patch[i] - x) / w;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, n = ny * w + nx;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || !bright[n] || seen[n]) continue;
        seen[n] = 1;
        patch.push(n);
      }
    }
    if (patch.length > best.length) best = patch;
  }
  return best;
}

/** Smallest circle around the points (Welzl's method, written as loops). */
function enclosingCircle(points) {
  const two = (a, b) => ({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, r: Math.hypot(a[0] - b[0], a[1] - b[1]) / 2 });
  const three = (a, b, c) => {
    const bx = b[0] - a[0], by = b[1] - a[1], cx = c[0] - a[0], cy = c[1] - a[1], d = 2 * (bx * cy - by * cx);
    if (Math.abs(d) < 1e-9) return [two(a, b), two(a, c), two(b, c)].sort((p, q) => q.r - p.r)[0];
    const b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
    const x = (cy * b2 - by * c2) / d, y = (bx * c2 - cx * b2) / d;
    return { x: a[0] + x, y: a[1] + y, r: Math.hypot(x, y) };
  };
  const inside = (c, p) => Math.hypot(p[0] - c.x, p[1] - c.y) <= c.r + 1e-6;
  let c = { x: points[0][0], y: points[0][1], r: 0 };
  points.forEach((p, i) => {
    if (inside(c, p)) return;
    c = { x: p[0], y: p[1], r: 0 };
    for (let j = 0; j < i; j++) {
      if (inside(c, points[j])) continue;
      c = two(p, points[j]);
      for (let k = 0; k < j; k++) if (!inside(c, points[k])) c = three(p, points[j], points[k]);
    }
  });
  return c;
}

/** Centre and radius of the bright round view, and how much of that circle is really bright (0 to 1). */
export function findDisc(img) {
  const scale = 250 / Math.max(img.width, img.height);
  const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
  const rgb = resample(img, areaBins(img.width, w), areaBins(img.height, h));
  const top = Float32Array.from({ length: w * h }, (_, i) => Math.max(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]));
  const grey = Uint8Array.from(blur(top, w, h, 3, 9), Math.round);
  const cut = otsu(grey), bright = grey.map((v) => (v > cut ? 1 : 0));
  const patch = largestPatch(bright, w, h);
  if (!patch.length) return null; // one flat colour
  const { x, y, r } = enclosingCircle(rowEnds(patch, w));
  return { x: x / scale, y: y / scale, r: r / scale, round: patch.length / (Math.PI * (r + 0.5) ** 2) };
}

/** First and last pixel of the patch on each row: enough to find the circle around it. */
function rowEnds(patch, w) {
  const ends = new Map();
  for (const p of patch) {
    const x = p % w, y = (p - x) / w, e = ends.get(y);
    if (!e) ends.set(y, [x, x]);
    else { e[0] = Math.min(e[0], x); e[1] = Math.max(e[1], x); }
  }
  return [...ends].flatMap(([y, [a, b]]) => [[a, y], [b, y]]);
}

/** For each output pixel, which input pixels it is made of: blur first when shrinking, then interpolate. */
function warpBins(n, centre, s) {
  const sigma = 0.5 / s, radius = s < 1 ? Math.round(sigma * 6 + 1) >> 1 : 0, g = radius ? gaussian(sigma, radius) : [1];
  return Array.from({ length: DISC }, (_, i) => {
    const at = (i - DISC / 2) / s + centre, j = Math.floor(at), f = at - j, sum = new Map();
    for (const [p, share] of [[j, 1 - f], [j + 1, f]]) {
      if (p < 0 || p >= n || !share) continue;
      g.forEach((v, k) => {
        const q = Math.min(n - 1, Math.max(0, mirror(p + k - radius, n)));
        sum.set(q, (sum.get(q) || 0) + share * v);
      });
    }
    if (!sum.size) return [0, []];
    const first = Math.min(...sum.keys()), last = Math.max(...sum.keys());
    return [first, Array.from({ length: last - first + 1 }, (_, k) => sum.get(first + k) || 0)];
  });
}

/** Crops to the round view and resizes it to DISC x DISC. data.py then also re-saves as JPEG and blanks
 * the corners; the model slot will need both. */
export function normalise(img, disc) {
  const s = DISC / (2 * disc.r);
  const rgb = resample(img, warpBins(img.width, disc.x, s), warpBins(img.height, disc.y, s), FILL);
  const data = new Uint8ClampedArray(DISC * DISC * 4);
  for (let i = 0; i < DISC * DISC; i++) {
    for (let c = 0; c < 3; c++) data[i * 4 + c] = rgb[i * 3 + c];
    data[i * 4 + 3] = 255;
  }
  return { width: DISC, height: DISC, data };
}

/** Sharpness, brightness and evenness of a prepared view. */
export function measure(view) {
  const bins = areaBins(view.width, LOOK), rgb = resample(view, bins, bins);
  const grey = Float32Array.from({ length: LOOK * LOOK }, (_, i) => 0.299 * rgb[i * 3] + 0.587 * rgb[i * 3 + 1] + 0.114 * rgb[i * 3 + 2]);
  const c = LOOK / 2, limit = (c * 0.85) ** 2;
  let n = 0, sum = 0, sq = 0, lap = 0, burnt = 0;
  const parts = Array.from({ length: 9 }, () => []);
  for (let y = 1; y < LOOK - 1; y++) for (let x = 1; x < LOOK - 1; x++) {
    const dx = x - c, dy = y - c, d2 = dx * dx + dy * dy;
    if (d2 > limit) continue;
    const i = y * LOOK + x, v = grey[i];
    n++;
    sum += v;
    sq += v * v;
    lap += (4 * v - grey[i - 1] - grey[i + 1] - grey[i - LOOK] - grey[i + LOOK]) ** 2;
    if (v > 250) burnt++;
    parts[d2 < limit / 9 ? 8 : Math.floor(((Math.atan2(dy, dx) / Math.PI + 1) * 4) % 8)].push(v);
  }
  // Cells are darker than the empty glass between them, so the bright end of each part shows its lighting.
  const glass = parts.map((p) => p.sort((a, b) => a - b)[Math.floor(p.length * 0.9)]);
  const mean = sum / n, spread = Math.sqrt(Math.max(0, sq / n - mean * mean));
  return {
    sharp: Math.sqrt(lap / n) / Math.max(spread, 4),
    spread,
    light: mean,
    burnt: burnt / n,
    even: Math.min(...glass) / Math.max(...glass),
  };
}
