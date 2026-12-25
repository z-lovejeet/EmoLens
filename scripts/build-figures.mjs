#!/usr/bin/env node
/**
 * Sculpts the two EmoLens figures and writes them to public/figures.
 *
 *   node scripts/build-figures.mjs
 *
 * Each figure is a signed distance field: body parts are rounded cones and
 * ellipsoids that melt into their neighbours, the way clay does. The field is
 * meshed, relaxed, given soft shadowing (ambient occlusion) and tagged with a
 * body zone per vertex, so a tap on the model knows exactly where it landed.
 *
 * To change a figure, edit its proportions in FIGURES and run this again.
 * Units are metres. +y is up, +z is the front, +x is the figure's own left.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { MeshoptEncoder } from 'meshoptimizer';

/* ── Proportions ─────────────────────────────────────────────────────────── */

/**
 * Both figures are deliberately plain: a smooth, featureless mannequin with no
 * anatomy beyond what is needed to point at it. The people using this are 10-18.
 */
export const FIGURES = {
  one: {
    ribs: 0.141,
    ribDepth: 0.097,
    waist: 0.12,
    pelvis: 0.121,
    pelvisDepth: 0.092,
    shoulderX: 0.166,
    deltoid: 0.05,
    upperArm: 0.0435,
    forearm: 0.0365,
    wrist: 0.0235,
    hipX: 0.084,
    thigh: 0.0785,
    knee: 0.0485,
    calf: 0.046,
    ankle: 0.0305,
    chest: { y: 1.262, z: 0.034, r: [0.112, 0.074, 0.054] },
    neck: 0.0505,
    jaw: 0.0605,
  },
  two: {
    ribs: 0.13,
    ribDepth: 0.093,
    waist: 0.108,
    pelvis: 0.127,
    pelvisDepth: 0.094,
    shoulderX: 0.149,
    deltoid: 0.045,
    upperArm: 0.039,
    forearm: 0.033,
    wrist: 0.0215,
    hipX: 0.086,
    thigh: 0.081,
    knee: 0.048,
    calf: 0.0445,
    ankle: 0.029,
    chest: { y: 1.24, z: 0.036, r: [0.1, 0.078, 0.056] },
    neck: 0.0455,
    jaw: 0.0575,
  },
};

/** Order matters: the index is what gets stored on each vertex. */
export const ZONES = [
  'head', 'throat', 'chest', 'stomach', 'back', 'hips',
  'shoulder_l', 'shoulder_r', 'upper_arm_l', 'upper_arm_r',
  'elbow_l', 'elbow_r', 'forearm_l', 'forearm_r', 'hand_l', 'hand_r',
  'thigh_l', 'thigh_r', 'hamstring_l', 'hamstring_r',
  'knee_l', 'knee_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r',
];

/* ── Vector helpers ──────────────────────────────────────────────────────── */

const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* ── Distance fields ─────────────────────────────────────────────────────── */

const melt = (a, b, k) => {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const carve = (a, b, k) => -melt(-a, b, k);

function ellipsoid(c, r, axes) {
  const [rx, ry, rz] = r;
  const [u, v, w] = axes ?? [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  return (x, y, z) => {
    const px = x - c[0], py = y - c[1], pz = z - c[2];
    const a = (px * u[0] + py * u[1] + pz * u[2]) / rx;
    const b = (px * v[0] + py * v[1] + pz * v[2]) / ry;
    const d = (px * w[0] + py * w[1] + pz * w[2]) / rz;
    const k0 = Math.sqrt(a * a + b * b + d * d);
    const k1 = Math.sqrt((a * a) / (rx * rx) + (b * b) / (ry * ry) + (d * d) / (rz * rz));
    return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
  };
}

/** Rounded cone from a (radius r1) to b (radius r2). After Inigo Quilez. */
function limb(a, b, r1, r2) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const l2 = bx * bx + by * by + bz * bz;
  const rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const t = px * bx + py * by + pz * bz;
    const s = t - l2;
    const qx = px * l2 - bx * t, qy = py * l2 - by * t, qz = pz * l2 - bz * t;
    const x2 = qx * qx + qy * qy + qz * qz;
    const y2 = t * t * l2, z2 = s * s * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(s) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(t) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
    return (Math.sqrt(x2 * a2 * il2) + t * rr) * il2 - r1;
  };
}

/** Folds a list of [field, softness] parts into one field. */
function meltAll(parts) {
  const fields = parts.map((p) => p[0]);
  const soft = parts.map((p) => p[1]);
  return (x, y, z) => {
    let d = fields[0](x, y, z);
    for (let i = 1; i < fields.length; i++) d = melt(d, fields[i](x, y, z), soft[i]);
    return d;
  };
}

/* ── The sculpture ───────────────────────────────────────────────────────── */

export function sculpt(b) {
  const shoulder = [b.shoulderX, 1.318, -0.016];
  const elbow = [b.shoulderX + 0.056, 1.062, -0.03];
  const wrist = [b.shoulderX + 0.1, 0.84, 0.016];
  const hip = [b.hipX, 0.872, -0.002];
  const knee = [b.hipX + 0.009, 0.492, 0.002];
  const ankle = [b.hipX + 0.014, 0.086, -0.026];

  const torso = meltAll([
    [ellipsoid([0, 1.232, -0.012], [b.ribs, 0.188, b.ribDepth]), 0],
    [ellipsoid([0, 1.06, 0.0], [b.waist, 0.15, 0.081]), 0.08],
    [ellipsoid([0, 0.908, -0.006], [b.pelvis, 0.122, b.pelvisDepth]), 0.1],
    [ellipsoid([0, 1.0, 0.026], [0.084, 0.11, 0.054]), 0.06],
    // One continuous plane front and back: no anatomy, just volume.
    [ellipsoid([0, b.chest.y, b.chest.z], b.chest.r), 0.06],
    [ellipsoid([0, 0.9, -0.046], [0.106, 0.1, 0.062]), 0.07],
  ]);
  const blade = ellipsoid([0.07, 1.27, -0.07], [0.056, 0.08, 0.03]);
  const spine = limb([0, 1.31, -0.152], [0, 1.0, -0.128], 0.02, 0.02);
  const slope = limb([0.006, 1.424, -0.03], [b.shoulderX - 0.012, 1.334, -0.02], 0.03, 0.03);
  const neck = limb([0, 1.375, -0.028], [0, 1.53, -0.004], b.neck + 0.003, b.neck - 0.003);

  // An egg with a chin and two small ears. No face.
  const cranium = ellipsoid([0, 1.609, -0.007], [0.079, 0.0945, 0.0955]);
  const face = ellipsoid([0, 1.548, 0.02], [b.jaw, 0.0835, 0.0675]);
  const chin = ellipsoid([0, 1.4905, 0.05], [0.026, 0.02, 0.0215]);
  const ear = ellipsoid([0.0785, 1.566, -0.006], [0.0065, 0.0215, 0.0135]);

  const deltoid = ellipsoid(add(shoulder, [0.0, -0.022, 0]), [b.deltoid, 0.072, b.deltoid + 0.003]);
  const upperArm = limb(shoulder, elbow, b.upperArm, b.upperArm - 0.008);
  const forearm = limb(elbow, wrist, b.forearm - 0.0015, b.wrist);
  const foreAxis = unit(sub(wrist, elbow));
  const foreMuscle = ellipsoid(
    add(elbow, foreAxis, 0.07),
    [b.forearm, 0.088, b.forearm + 0.002],
    basisFrom(foreAxis),
  );

  // Hand: hangs from the wrist, palm toward the thigh, thumb to the front.
  // The fingers are fused into one soft paddle with shallow grooves.
  const down = unit([0.09, -1, 0.1]);
  const inward = unit(sub([-1, 0, 0], down.map((v) => v * dot([-1, 0, 0], down))));
  const front = unit(cross(down, inward).map((v) => -v));
  const at = (d, f, i) => add(add(add(wrist, down, d), front, f), inward, i);
  const palm = ellipsoid(at(0.052, 0.002, 0.001), [0.0168, 0.058, 0.0395], [inward, down.map((v) => -v), front]);
  const heel = limb(at(-0.01, 0, 0), at(0.042, 0.0, 0), b.wrist - 0.001, 0.0205);
  const fingers = [
    [0.0275, 0.068, 0.0106],
    [0.0095, 0.077, 0.011],
    [-0.009, 0.071, 0.0106],
    [-0.0265, 0.054, 0.0094],
  ].map(([f, len, r]) => meltAll([
    [limb(at(0.076, f, 0), at(0.076 + len * 0.55, f, 0.005), r, r * 0.95), 0],
    [limb(at(0.076 + len * 0.55, f, 0.005), at(0.076 + len, f * 0.97, 0.016), r * 0.95, r * 0.8), 0],
  ]));
  const thumb = meltAll([
    [limb(at(0.02, 0.022, 0.004), at(0.056, 0.044, 0.011), 0.0145, 0.0125), 0],
    [limb(at(0.056, 0.044, 0.011), at(0.094, 0.046, 0.017), 0.0125, 0.0095), 0],
  ]);

  const thigh = limb(hip, knee, b.thigh, b.knee);
  const thighMuscle = ellipsoid([b.hipX + 0.004, 0.72, 0.014], [b.thigh * 0.84, 0.16, b.thigh * 0.82]);
  const hamstring = ellipsoid([b.hipX + 0.002, 0.7, -0.022], [b.thigh * 0.74, 0.15, b.thigh * 0.66]);
  const kneecap = ellipsoid(add(knee, [0, 0.004, 0.012]), [0.037, 0.06, 0.0325]);
  const shin = limb(add(knee, [0, -0.01, -0.004]), ankle, b.knee - 0.004, b.ankle);
  const calf = ellipsoid([b.hipX + 0.011, 0.365, -0.024], [b.calf, 0.125, b.calf]);

  // Foot turned out a little: one clean wedge, flat on the floor.
  const toe = unit([0.13, 0, 1]);
  const side = unit(cross([0, 1, 0], toe));
  const foot = (f, s, y) => add(add([ankle[0], y, ankle[2]], toe, f), side, s);
  const footParts = [
    [ellipsoid(foot(-0.018, 0, 0.034), [0.029, 0.038, 0.037], [side, [0, 1, 0], toe]), 0.03],
    [limb(foot(0.0, 0, 0.052), foot(0.112, 0, 0.022), 0.033, 0.02), 0.04],
    [ellipsoid(foot(0.042, 0, 0.018), [0.031, 0.022, 0.07], [side, [0, 1, 0], toe]), 0.03],
    [ellipsoid(foot(0.108, 0, 0.018), [0.0405, 0.0205, 0.054], [side, [0, 1, 0], toe]), 0.035],
  ];

  const arm = (x, y, z) => {
    let d = melt(deltoid(x, y, z), upperArm(x, y, z), 0.04);
    const f = melt(forearm(x, y, z), foreMuscle(x, y, z), 0.03);
    d = melt(d, f, 0.012);
    let h = melt(heel(x, y, z), palm(x, y, z), 0.024);
    let g = fingers[0](x, y, z);
    for (let i = 1; i < 4; i++) g = melt(g, fingers[i](x, y, z), 0.0075);
    h = melt(h, g, 0.014);
    h = melt(h, thumb(x, y, z), 0.014);
    return melt(d, h, 0.012);
  };

  const leg = (x, y, z) => {
    let d = melt(thigh(x, y, z), thighMuscle(x, y, z), 0.05);
    d = melt(d, hamstring(x, y, z), 0.05);
    const s = melt(shin(x, y, z), calf(x, y, z), 0.05);
    d = melt(d, s, 0.024);
    d = melt(d, kneecap(x, y, z), 0.045);
    for (const [part, k] of footParts) d = melt(d, part(x, y, z), k);
    return d;
  };

  // The head tips forward a little, as if noticing its own body.
  const nod = 0.15, cn = Math.cos(nod), sn = Math.sin(nod);
  const headField = (x, wy, wz) => {
    const ty = wy - 1.5, tz = wz + 0.012;
    const y = 1.5 + ty * cn + tz * sn, z = -0.012 - ty * sn + tz * cn;
    let d = melt(cranium(x, y, z), face(x, y, z), 0.045);
    d = melt(d, chin(x, y, z), 0.045);
    return melt(d, ear(Math.abs(x), y, z), 0.014);
  };

  const field = (x, y, z) => {
    const ax = Math.abs(x);
    let d = torso(x, y, z);
    d = melt(d, melt(blade(x, y, z), blade(-x, y, z), 0.03), 0.05);
    d = melt(d, melt(slope(x, y, z), slope(-x, y, z), 0.03), 0.05);
    d = melt(d, neck(x, y, z), 0.05);
    d = carve(d, spine(x, y, z), 0.05);
    d = melt(d, headField(x, y, z), 0.024);
    d = melt(d, arm(ax, y, z), 0.032);
    d = melt(d, melt(leg(ax, y, z), leg(-ax, y, z), 0.012), 0.055);
    return Math.max(d, -y);
  };

  return { field, joints: { shoulder, elbow, wrist, hip, knee, ankle, down } };
}

function basisFrom(axis) {
  const v = axis.map((n) => -n);
  const u = unit(cross(v, [0, 0, 1]));
  return [u, v, cross(u, v)];
}

/* ── Zones ───────────────────────────────────────────────────────────────── */

const along = (p, a, b) => {
  const ab = sub(b, a);
  return dot(sub(p, a), ab) / dot(ab, ab);
};
const nearSegment = (p, a, b) => {
  const t = clamp(along(p, a, b), 0, 1);
  return Math.hypot(...sub(p, add(a, sub(b, a), t)));
};

export function zoneAt(p, n, j) {
  const [x, y] = p;
  const side = x >= 0 ? 'l' : 'r';
  const q = [Math.abs(x), y, p[2]];
  const rear = n[2] < 0;

  if (y > 1.468) return 'head';
  const handEnd = add(j.wrist, j.down, 0.17);
  const armD = Math.min(
    nearSegment(q, j.shoulder, j.elbow) - 0.045,
    nearSegment(q, j.elbow, j.wrist) - 0.032,
    nearSegment(q, j.wrist, handEnd) - 0.034,
  );
  const inTorso = q[0] < j.shoulder[0] - 0.038 && y > 0.8;
  const besideLeg = y < 0.92 && y > 0.6 && q[0] > j.hip[0] + 0.105;
  if (besideLeg || (armD < 0.03 && !inTorso && (y > 0.95 || armD < 0.02))) {
    const upper = along(q, j.shoulder, j.elbow);
    if (upper < 0.3) return `shoulder_${side}`;
    if (upper < 0.8) return `upper_arm_${side}`;
    const fore = along(q, j.elbow, j.wrist);
    if (fore < 0.2) return `elbow_${side}`;
    if (fore < 0.97) return `forearm_${side}`;
    return `hand_${side}`;
  }
  if (y > 1.385 && q[0] < 0.085) return 'throat';
  if (y > 1.33 && q[0] > j.shoulder[0] - 0.05) return `shoulder_${side}`;
  if (y > 0.83) {
    if (rear) return y > 0.985 ? 'back' : 'hips';
    if (y > 1.135) return 'chest';
    return y > 0.93 ? 'stomach' : 'hips';
  }
  if (y > 0.565) return rear ? `hamstring_${side}` : `thigh_${side}`;
  if (y > 0.43) return rear ? `calf_${side}` : `knee_${side}`;
  if (y > 0.105) return `calf_${side}`;
  return `foot_${side}`;
}

/* ── Meshing ─────────────────────────────────────────────────────────────── */

const BOX = { min: [-0.36, -0.014, -0.17], max: [0.36, 1.73, 0.18] };

/** Grid lines that sit closer together where a figure has small forms. */
function gridLines(min, max, spacing) {
  const lines = [min];
  while (lines.at(-1) < max) lines.push(lines.at(-1) + spacing(lines.at(-1)));
  return Float64Array.from(lines);
}
const LINES = [
  gridLines(BOX.min[0], BOX.max[0], (x) => (Math.abs(x) > 0.19 ? 0.006 : 0.0092)),
  gridLines(BOX.min[1], BOX.max[1], (y) => {
    if (y < 0.12 || y > 1.44) return 0.007;
    return y > 0.64 && y < 0.86 ? 0.0066 : 0.0098;
  }),
  gridLines(BOX.min[2], BOX.max[2], () => 0.0066),
];

function sampleLines(field) {
  const [xs, ys, zs] = LINES;
  const values = new Float32Array(xs.length * ys.length * zs.length);
  let o = 0;
  for (const z of zs) for (const y of ys) for (const x of xs) values[o++] = field(x, y, z);
  return { n: [xs.length, ys.length, zs.length], values };
}

/** Evenly sampled copy of the field, for fast lookups while baking light. */
function sampleEven(field, step) {
  const n = [0, 1, 2].map((i) => Math.ceil((BOX.max[i] - BOX.min[i]) / step) + 1);
  const values = new Float32Array(n[0] * n[1] * n[2]);
  let o = 0;
  for (let k = 0; k < n[2]; k++) {
    const z = BOX.min[2] + k * step;
    for (let j = 0; j < n[1]; j++) {
      const y = BOX.min[1] + j * step;
      for (let i = 0; i < n[0]; i++) values[o++] = field(BOX.min[0] + i * step, y, z);
    }
  }
  const at = (x, y, z) => {
    const fx = clamp((x - BOX.min[0]) / step, 0, n[0] - 1.001);
    const fy = clamp((y - BOX.min[1]) / step, 0, n[1] - 1.001);
    const fz = clamp((z - BOX.min[2]) / step, 0, n[2] - 1.001);
    const i = fx | 0, j = fy | 0, k = fz | 0;
    const a = fx - i, b = fy - j, c = fz - k;
    const s = k * n[1] * n[0] + j * n[0] + i;
    const dy = n[0], dz = n[0] * n[1];
    const l = (p, q, t) => p + (q - p) * t;
    return l(
      l(l(values[s], values[s + 1], a), l(values[s + dy], values[s + dy + 1], a), b),
      l(l(values[s + dz], values[s + dz + 1], a), l(values[s + dz + dy], values[s + dz + dy + 1], a), b),
      c,
    );
  };
  return { at };
}

/** Naive surface nets: one vertex per surface cell, one quad per crossing edge. */
function surfaceNets({ n, values }) {
  const [nx, ny, nz] = n;
  const cell = new Int32Array(nx * ny * nz).fill(-1);
  const positions = [];
  const indices = [];
  const id = (i, j, k) => k * ny * nx + j * nx + i;
  const corner = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = corner.map(([a, b, c]) => values[id(i + a, j + b, k + c)]);
    const inside = v.filter((d) => d < 0).length;
    if (inside === 0 || inside === 8) continue;
    let sx = 0, sy = 0, sz = 0, count = 0;
    for (const [a, b] of edges) {
      if ((v[a] < 0) === (v[b] < 0)) continue;
      const t = v[a] / (v[a] - v[b]);
      sx += corner[a][0] + (corner[b][0] - corner[a][0]) * t;
      sy += corner[a][1] + (corner[b][1] - corner[a][1]) * t;
      sz += corner[a][2] + (corner[b][2] - corner[a][2]) * t;
      count++;
    }
    cell[id(i, j, k)] = positions.length / 3;
    const on = (lines, index, t) => lines[index] + (lines[index + 1] - lines[index]) * t;
    positions.push(on(LINES[0], i, sx / count), on(LINES[1], j, sy / count), on(LINES[2], k, sz / count));
  }
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) indices.push(a, c, b, a, d, c);
    else indices.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const here = values[id(i, j, k)] < 0;
    if (here !== values[id(i + 1, j, k)] < 0) {
      quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], !here);
    }
    if (here !== values[id(i, j + 1, k)] < 0) {
      quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)], !here);
    }
    if (here !== values[id(i, j, k + 1)] < 0) {
      quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], !here);
    }
  }
  return { positions: Float32Array.from(positions), indices: Uint32Array.from(indices) };
}

const gradient = (field, x, y, z, e = 6e-4) => unit([
  field(x + e, y, z) - field(x - e, y, z),
  field(x, y + e, z) - field(x, y - e, z),
  field(x, y, z + e) - field(x, y, z - e),
]);

/** Evens out the triangles, then snaps every vertex back onto the true surface. */
function relax(mesh, field, rounds) {
  const { positions: p, indices } = mesh;
  const count = p.length / 3;
  for (let r = 0; r < rounds; r++) {
    const sum = new Float32Array(count * 3);
    const deg = new Uint16Array(count);
    for (let t = 0; t < indices.length; t += 3) {
      for (let e = 0; e < 3; e++) {
        const a = indices[t + e], b = indices[t + ((e + 1) % 3)];
        for (let c = 0; c < 3; c++) { sum[a * 3 + c] += p[b * 3 + c]; sum[b * 3 + c] += p[a * 3 + c]; }
        deg[a]++; deg[b]++;
      }
    }
    for (let v = 0; v < count; v++) {
      let q = [0, 1, 2].map((c) => p[v * 3 + c] + (sum[v * 3 + c] / deg[v] - p[v * 3 + c]) * 0.5);
      for (let s = 0; s < 2; s++) q = add(q, gradient(field, ...q), -field(...q));
      p.set(q, v * 3);
    }
  }
}

/** Cosine-weighted directions around +z, spread evenly (golden spiral). */
const HEMISPHERE = Array.from({ length: 72 }, (_, i) => {
  const u = (i + 0.5) / 72, r = Math.sqrt(u), a = i * 2.399963;
  return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)];
});

function openness(grid, p, n, reach) {
  const t = unit(Math.abs(n[1]) < 0.9 ? cross([0, 1, 0], n) : cross([1, 0, 0], n));
  const b = cross(n, t);
  let open = 0;
  for (const h of HEMISPHERE) {
    const d = [0, 1, 2].map((c) => t[c] * h[0] + b[c] * h[1] + n[c] * h[2]);
    let s = 0.012, clear = 1;
    for (let i = 0; i < 18 && s < reach; i++) {
      const q = add(add(p, n, 0.004), d, s);
      const outside = q.some((v, c) => v < BOX.min[c] || v > BOX.max[c]);
      // The floor counts as a surface too.
      const dist = outside ? Math.max(q[1], 0.03) : Math.min(grid.at(...q), q[1] + 0.004);
      if (dist < 0.0025) { clear = s / reach; break; }
      s += Math.max(dist, 0.006);
    }
    open += clear;
  }
  return open / HEMISPHERE.length;
}

export function buildFigure(b, { rounds = 5, log = () => {} } = {}) {
  const { field, joints } = sculpt(b);
  const raw = surfaceNets(sampleLines(field));
  relax(raw, field, rounds);
  const grid = sampleEven(field, 0.008);

  const indices = raw.indices.slice();
  const [remap, unique] = MeshoptEncoder.reorderMesh(indices, true, true);
  const positions = new Float32Array(unique * 3);
  const normals = new Float32Array(unique * 3);
  for (let v = 0; v < remap.length; v++) {
    if (remap[v] === 0xffffffff) continue;
    const p = raw.positions.subarray(v * 3, v * 3 + 3);
    positions.set(p, remap[v] * 3);
    normals.set(gradient(field, p[0], p[1], p[2]), remap[v] * 3);
  }
  log(`${unique} vertices, ${indices.length / 3} triangles`);

  const light = new Float32Array(unique);
  const zones = new Uint8Array(unique);
  for (let v = 0; v < unique; v++) {
    const p = Array.from(positions.subarray(v * 3, v * 3 + 3));
    const n = Array.from(normals.subarray(v * 3, v * 3 + 3));
    light[v] = openness(grid, p, n, 0.42);
    zones[v] = ZONES.indexOf(zoneAt(p, n, joints));
  }
  return { positions, normals, light, zones, indices, field, grid, joints };
}

/* ── Anchors: where each zone's rings sit when it is picked from the list ── */

function anchors(figure) {
  const { field, joints: j } = figure;
  const mid = (a, b, t) => add(a, sub(b, a), t);
  const spots = {
    head: [0, 1.6, 0], throat: [0, 1.435, 0], chest: [0, 1.235, 0], stomach: [0, 1.03, 0],
    back: [0, 1.2, 0], hips: [0, 0.9, 0],
    shoulder: add(j.shoulder, [0.012, -0.004, 0]),
    upper_arm: mid(j.shoulder, j.elbow, 0.56),
    elbow: j.elbow,
    forearm: mid(j.elbow, j.wrist, 0.52),
    hand: add(j.wrist, j.down, 0.066),
    thigh: mid(j.hip, j.knee, 0.45),
    hamstring: mid(j.hip, j.knee, 0.5),
    knee: j.knee,
    calf: mid(j.knee, j.ankle, 0.4),
    foot: [j.ankle[0] + 0.01, 0.05, j.ankle[2] + 0.07],
  };
  // How far a zone's rings may spread before they spill onto a neighbour.
  const reach = {
    head: 0.1, throat: 0.052, chest: 0.135, stomach: 0.112, back: 0.15, hips: 0.12,
    shoulder: 0.066, upper_arm: 0.066, elbow: 0.052, forearm: 0.06, hand: 0.06,
    thigh: 0.105, hamstring: 0.105, knee: 0.066, calf: 0.082, foot: 0.066,
  };
  const cast = (x, y, dir) => {
    let z = 0.4 * dir;
    for (let i = 0; i < 160; i++) {
      const d = field(x, y, z);
      if (d < 5e-5) break;
      z -= d * dir * 0.9;
      if (z * dir < -0.4) return null;
    }
    const n = gradient(field, x, y, z);
    return { at: [x, y, z].map(round), n: n.map(round) };
  };
  const out = {};
  for (const zone of ZONES) {
    const key = zone.replace(/_[lr]$/, '');
    const sign = zone.endsWith('_r') ? -1 : 1;
    const [x, y] = spots[key];
    out[zone] = { front: cast(x * sign, y, 1), rear: cast(x * sign, y, -1), reach: reach[key] };
  }
  return out;
}

const round = (v) => Math.round(v * 1e4) / 1e4;

/* ── Writing: a standard GLB with quantised, meshopt-compressed buffers ──── */

function toGlb(name, { positions, normals, light, zones, indices }) {
  const count = positions.length / 3;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    min[i % 3] = Math.min(min[i % 3], positions[i]);
    max[i % 3] = Math.max(max[i % 3], positions[i]);
  }
  const extent = Math.max(...max.map((v, i) => v - min[i]));
  const scale = extent / 65535;

  const pos = new Uint16Array(count * 4);
  const nor = new Int8Array(count * 4);
  const col = new Uint8Array(count * 4);
  for (let v = 0; v < count; v++) {
    for (let c = 0; c < 3; c++) {
      pos[v * 4 + c] = Math.round((positions[v * 3 + c] - min[c]) / scale);
      nor[v * 4 + c] = Math.round(normals[v * 3 + c] * 127);
    }
    col[v * 4] = Math.round(light[v] * 255);
    col[v * 4 + 1] = zones[v];
    col[v * 4 + 3] = 255;
  }
  const short = count < 65536;
  const idx = short ? Uint16Array.from(indices) : indices;
  const bytes = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);

  const views = [
    { data: MeshoptEncoder.encodeGltfBuffer(bytes(pos), count, 8, 'ATTRIBUTES'), stride: 8, count, mode: 'ATTRIBUTES', target: 34962 },
    { data: MeshoptEncoder.encodeGltfBuffer(bytes(nor), count, 4, 'ATTRIBUTES'), stride: 4, count, mode: 'ATTRIBUTES', target: 34962 },
    { data: MeshoptEncoder.encodeGltfBuffer(bytes(col), count, 4, 'ATTRIBUTES'), stride: 4, count, mode: 'ATTRIBUTES', target: 34962 },
    { data: MeshoptEncoder.encodeGltfBuffer(bytes(idx), idx.length, idx.BYTES_PER_ELEMENT, 'TRIANGLES'), stride: idx.BYTES_PER_ELEMENT, count: idx.length, mode: 'TRIANGLES', target: 34963 },
  ];
  let packed = 0, plain = 0;
  const bufferViews = views.map((v) => {
    const length = v.stride * v.count;
    const view = {
      buffer: 1, byteOffset: plain, byteLength: length, target: v.target,
      ...(v.mode === 'ATTRIBUTES' ? { byteStride: v.stride } : {}),
      extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: packed, byteLength: v.data.length, byteStride: v.stride, count: v.count, mode: v.mode } },
    };
    packed += Math.ceil(v.data.length / 4) * 4;
    plain += Math.ceil(length / 4) * 4;
    return view;
  });
  const qmax = max.map((v, i) => Math.round((v - min[i]) / scale));
  const json = {
    asset: { version: '2.0', generator: 'EmoLens scripts/build-figures.mjs', copyright: 'Original EmoLens model' },
    extensionsUsed: ['KHR_mesh_quantization', 'EXT_meshopt_compression'],
    extensionsRequired: ['KHR_mesh_quantization', 'EXT_meshopt_compression'],
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name, mesh: 0, translation: min, scale: [scale, scale, scale] }],
    meshes: [{ name, primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3 }] }],
    accessors: [
      { bufferView: 0, componentType: 5123, count, type: 'VEC3', min: [0, 0, 0], max: qmax },
      { bufferView: 1, componentType: 5120, normalized: true, count, type: 'VEC3' },
      { bufferView: 2, componentType: 5121, normalized: true, count, type: 'VEC4' },
      { bufferView: 3, componentType: short ? 5123 : 5125, count: idx.length, type: 'SCALAR' },
    ],
    bufferViews,
    buffers: [{ byteLength: packed }, { byteLength: plain, extensions: { EXT_meshopt_compression: { fallback: true } } }],
  };
  const text = Buffer.from(JSON.stringify(json));
  const head = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]);
  const body = Buffer.alloc(packed);
  bufferViews.forEach((v, i) => body.set(views[i].data, v.extensions.EXT_meshopt_compression.byteOffset));
  const out = Buffer.alloc(12 + 8 + head.length + 8 + body.length);
  out.writeUInt32LE(0x46546c67, 0); out.writeUInt32LE(2, 4); out.writeUInt32LE(out.length, 8);
  out.writeUInt32LE(head.length, 12); out.writeUInt32LE(0x4e4f534a, 16); head.copy(out, 20);
  out.writeUInt32LE(body.length, 20 + head.length); out.writeUInt32LE(0x004e4942, 24 + head.length);
  body.copy(out, 28 + head.length);
  return out;
}

/* ── Run ─────────────────────────────────────────────────────────────────── */

export async function ready() {
  await MeshoptEncoder.ready;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await ready();
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  mkdirSync(join(root, 'public/figures'), { recursive: true });
  const map = {};
  for (const [name, proportions] of Object.entries(FIGURES)) {
    const started = Date.now();
    const figure = buildFigure(proportions, { log: (m) => console.log(`figure ${name}: ${m}`) });
    const glb = toGlb(`figure-${name}`, figure);
    writeFileSync(join(root, `public/figures/${name}.glb`), glb);
    map[name] = anchors(figure);
    console.log(`figure ${name}: ${(glb.length / 1024).toFixed(0)} KB in ${((Date.now() - started) / 1000).toFixed(1)}s`);
  }
  mkdirSync(join(root, 'src/stage'), { recursive: true });
  writeFileSync(join(root, 'src/stage/figures.json'), `${JSON.stringify({ zones: ZONES, figures: map }, null, 1)}\n`);
}
