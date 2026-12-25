import { BufferAttribute, BufferGeometry, type Vector3 } from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { ZoneId } from '@/lib/store/checkinStore';
import data from './figures.json';

export type FigureId = 'one' | 'two';

export interface Anchor {
  at: number[];
  n: number[];
}

export interface ZoneAnchor {
  front: Anchor;
  rear: Anchor;
  /** Metres its rings may spread before they spill onto a neighbour. */
  reach: number;
}

export const ZONE_ORDER = data.zones as ZoneId[];
const ANCHORS = data.figures as unknown as Record<FigureId, Record<ZoneId, ZoneAnchor>>;

/** Zones that live on the back of the body. */
const REAR: ReadonlySet<string> = new Set(['back', 'hamstring_l', 'hamstring_r']);
export const isRearZone = (zone: ZoneId) => REAR.has(zone);

export function anchorOf(figure: FigureId, zone: ZoneId, rear = isRearZone(zone)): Anchor & { reach: number } {
  const entry = ANCHORS[figure][zone];
  return { ...(rear ? entry.rear : entry.front), reach: entry.reach };
}

/* ── Loading ─────────────────────────────────────────────────────────────── */

const CHUNK = 96; // triangles per bounding box

export interface FigureMesh {
  geometry: BufferGeometry;
  positions: Float32Array;
  normals: Float32Array;
  zones: Uint8Array;
  indices: Uint16Array | Uint32Array;
  boxes: Float32Array;
}

interface PackedView {
  buffer: number;
  byteOffset: number;
  byteLength: number;
  byteStride: number;
  count: number;
  mode: string;
}

const cache = new Map<FigureId, Promise<FigureMesh>>();

export function loadFigure(id: FigureId): Promise<FigureMesh> {
  let pending = cache.get(id);
  if (!pending) {
    pending = read(`/figures/${id}.glb`).catch((error) => {
      cache.delete(id); // let a later attempt try again
      throw error;
    });
    cache.set(id, pending);
  }
  return pending;
}

/** Reads the GLB that scripts/build-figures.mjs writes. */
async function read(url: string): Promise<FigureMesh> {
  const [response] = await Promise.all([fetch(url), MeshoptDecoder.ready]);
  if (!response.ok) throw new Error(`Figure failed to load (${response.status})`);
  const file = await response.arrayBuffer();
  const header = new DataView(file);
  const jsonLength = header.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 20, jsonLength)));
  const body = 28 + jsonLength;

  const unpack = (index: number): ArrayBuffer => {
    const view: PackedView = json.bufferViews[index].extensions.EXT_meshopt_compression;
    const target = new Uint8Array(view.count * view.byteStride);
    MeshoptDecoder.decodeGltfBuffer(
      target, view.count, view.byteStride,
      new Uint8Array(file, body + view.byteOffset, view.byteLength), view.mode,
    );
    return target.buffer;
  };

  const { translation, scale } = json.nodes[0];
  const packedPositions = new Uint16Array(unpack(0));
  const packedNormals = new Int8Array(unpack(1));
  const colors = new Uint8Array(unpack(2));
  const wide = json.accessors[3].componentType === 5125;
  const indices = wide ? new Uint32Array(unpack(3)) : new Uint16Array(unpack(3));

  const count = packedPositions.length / 4;
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const zones = new Uint8Array(count);
  for (let v = 0; v < count; v++) {
    for (let c = 0; c < 3; c++) {
      positions[v * 3 + c] = packedPositions[v * 4 + c] * scale[c] + translation[c];
      normals[v * 3 + c] = packedNormals[v * 4 + c] / 127;
    }
    zones[v] = colors[v * 4 + 1];
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  geometry.setAttribute('color', new BufferAttribute(colors, 4, true));
  geometry.setIndex(new BufferAttribute(indices, 1));
  return { geometry, positions, normals, zones, indices, boxes: boxesOf(positions, indices) };
}

function boxesOf(p: Float32Array, ix: Uint16Array | Uint32Array): Float32Array {
  const chunks = Math.ceil(ix.length / 3 / CHUNK);
  const boxes = new Float32Array(chunks * 6);
  for (let c = 0; c < chunks; c++) {
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    const end = Math.min((c + 1) * CHUNK * 3, ix.length);
    for (let i = c * CHUNK * 3; i < end; i++) {
      for (let a = 0; a < 3; a++) {
        const v = p[ix[i] * 3 + a];
        if (v < b[a]) b[a] = v;
        if (v > b[a + 3]) b[a + 3] = v;
      }
    }
    boxes.set(b, c * 6);
  }
  return boxes;
}

/* ── Touch ───────────────────────────────────────────────────────────────── */

export interface Touch {
  zone: ZoneId;
  at: number[];
  n: number[];
}

/** First point a ray meets on the figure. Ray is in the figure's own space. */
export function touchFigure(mesh: FigureMesh, o: Vector3, d: Vector3): Touch | null {
  const { positions: p, normals, zones, indices: ix, boxes } = mesh;
  let best = Infinity, hit = -1, hu = 0, hv = 0;
  for (let c = 0; c < boxes.length / 6; c++) {
    const k = c * 6;
    let near = 0, far = best;
    for (let a = 0; a < 3 && near <= far; a++) {
      const oa = a === 0 ? o.x : a === 1 ? o.y : o.z;
      const inv = 1 / (a === 0 ? d.x : a === 1 ? d.y : d.z);
      const t0 = (boxes[k + a] - oa) * inv, t1 = (boxes[k + a + 3] - oa) * inv;
      near = Math.max(near, Math.min(t0, t1));
      far = Math.min(far, Math.max(t0, t1));
    }
    if (near > far) continue;
    const end = Math.min((c + 1) * CHUNK * 3, ix.length);
    for (let i = c * CHUNK * 3; i < end; i += 3) {
      const a = ix[i] * 3, b = ix[i + 1] * 3, e = ix[i + 2] * 3;
      const e1x = p[b] - p[a], e1y = p[b + 1] - p[a + 1], e1z = p[b + 2] - p[a + 2];
      const e2x = p[e] - p[a], e2y = p[e + 1] - p[a + 1], e2z = p[e + 2] - p[a + 2];
      const hx = d.y * e2z - d.z * e2y, hy = d.z * e2x - d.x * e2z, hz = d.x * e2y - d.y * e2x;
      const det = e1x * hx + e1y * hy + e1z * hz;
      if (Math.abs(det) < 1e-12) continue;
      const inv = 1 / det;
      const sx = o.x - p[a], sy = o.y - p[a + 1], sz = o.z - p[a + 2];
      const u = (sx * hx + sy * hy + sz * hz) * inv;
      if (u < 0 || u > 1) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
      const v = (d.x * qx + d.y * qy + d.z * qz) * inv;
      if (v < 0 || u + v > 1) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
      if (t > 1e-4 && t < best) { best = t; hit = i; hu = u; hv = v; }
    }
  }
  if (hit < 0) return null;
  const w = 1 - hu - hv;
  const corner = w >= hu && w >= hv ? 0 : hu >= hv ? 1 : 2;
  const n = [0, 1, 2].map((c) => normals[ix[hit] * 3 + c] * w + normals[ix[hit + 1] * 3 + c] * hu + normals[ix[hit + 2] * 3 + c] * hv);
  const l = Math.hypot(n[0], n[1], n[2]) || 1;
  return {
    zone: ZONE_ORDER[zones[ix[hit + corner]]],
    at: [o.x + d.x * best, o.y + d.y * best, o.z + d.z * best],
    n: [n[0] / l, n[1] / l, n[2] / l],
  };
}
