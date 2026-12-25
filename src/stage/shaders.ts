/** Texels per ring layer in the data texture. Keep in step with Stage.writeLayers. */
export const LAYER_TEXELS = 8;
export const MAX_LAYERS = 48;

const COMMON = /* glsl */ `
  uniform highp sampler2D uLayers;
  uniform int uLayerCount;
  uniform float uTime;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z
    );
  }
  vec4 layer(int i, int k) { return texelFetch(uLayers, ivec2(k, i), 0); }

  /* A soft thump: quick rise, slower fall. Never a flash. */
  float thump(float t) {
    float p = fract(t);
    return smoothstep(0.0, 0.16, p) * (1.0 - smoothstep(0.16, 0.8, p));
  }
`;

/** Shared by the figure and its shadow, so the shadow breathes too. */
const POSE = /* glsl */ `
  uniform float uBreath;
  vec3 breathe(vec3 p, vec3 n) {
    float torso = 1.0 - smoothstep(0.13, 0.2, abs(p.x));
    float ribs = exp(-pow((p.y - 1.22) / 0.13, 2.0)) * torso;
    float belly = exp(-pow((p.y - 1.03) / 0.1, 2.0)) * torso;
    float lift = smoothstep(1.05, 1.36, p.y);
    p += n * uBreath * (ribs * 0.0085 + belly * 0.0045);
    p.y += uBreath * lift * 0.0045;
    return p;
  }
`;

export const FIGURE_VERT = /* glsl */ `
  attribute vec4 color;
  uniform mat4 uTurn;
  varying vec3 vRest;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying float vLight;
  ${COMMON}
  ${POSE}

  void main() {
    vec3 p = breathe(position, normal);

    // Sensations move the skin a few millimetres.
    for (int i = 0; i < uLayerCount; i++) {
      vec4 l7 = layer(i, 7);
      if (l7.z == 0.0) continue;
      vec4 l0 = layer(i, 0), l2 = layer(i, 2), l5 = layer(i, 5);
      float reach = l0.w * (l2.y + 0.6);
      float d = distance(position, l0.xyz) / max(reach, 1e-4);
      if (d > 1.0) continue;
      float swell = l5.y > 0.0 ? thump(uTime * l5.x) : 0.72 + 0.28 * sin(uTime * 1.3);
      p += normal * l7.z * 0.001 * swell * l2.w * pow(1.0 - d * d, 2.0);
    }

    vRest = position;
    vLight = color.r;
    vec4 world = uTurn * vec4(p, 1.0);
    vWorld = world.xyz;
    vNormalW = normalize(mat3(uTurn) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const FIGURE_FRAG = /* glsl */ `
  uniform vec3 uPigment;
  uniform vec3 uVelvet;
  uniform vec3 uKey;
  uniform vec3 uKeyDir;
  uniform vec3 uSky;
  uniform float uAmbient;
  uniform float uSolid;      // height the solid body has filled to, metres
  uniform float uLines;      // height the contour slices have drawn to
  uniform vec2 uScan;        // centre and half-height of the reading band
  uniform vec3 uSliceFront;
  uniform vec3 uSliceBack;
  varying vec3 vRest;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying float vLight;
  ${COMMON}

  /* Paints one ring layer over ink, and records how deep it is pressed in. */
  void paint(int i, inout vec3 ink, inout float cover, inout float relief) {
    vec4 l0 = layer(i, 0);
    vec4 l2 = layer(i, 2);
    vec3 v = vRest - l0.xyz;
    float limit = l0.w * (l2.y + 1.6) * 1.7;
    if (dot(v, v) > limit * limit) return;

    vec4 l1 = layer(i, 1), l3 = layer(i, 3), l4 = layer(i, 4);
    vec4 l5 = layer(i, 5), l6 = layer(i, 6), l7 = layer(i, 7);
    float seed = l1.w;
    vec3 n = l1.xyz;
    vec3 tx = normalize(abs(n.y) > 0.9 ? cross(n, vec3(0, 0, 1)) : cross(vec3(0, 1, 0), n));
    vec3 ty = cross(n, tx);
    vec3 q = vec3(dot(v, tx), dot(v, ty), dot(v, n)) / l0.w;

    q.xy += l7.x * vec2(sin(uTime * 23.0 + seed), cos(uTime * 19.0 + seed * 1.7));
    q.x *= 1.0 - l6.w * 0.36;
    q.y *= 1.0 + l6.w * 0.42;
    q.y += l6.z * length(q);
    float r = length(q);
    float turn = atan(q.y, q.x) / 6.2831853;

    r += (noise(vRest * l4.y + seed + uTime * l4.z) * 2.0 - 1.0) * l4.x * smoothstep(0.0, 1.4, r);
    r /= 1.0 + thump(uTime * l5.x) * l5.y;
    r /= max(l2.w, 0.001);
    float aa = max(fwidth(r), 1e-4);
    float u = r - l4.w * uTime;
    if (l6.y > 0.0) u += l6.y * turn - l6.x * uTime * 0.16;

    float travelling = step(0.001, abs(l4.w)) + step(0.5, l6.y);
    float edge = mix(aa, 0.34, min(travelling, 1.0));
    float soft = max(aa, l7.y * 0.42);
    float inside = smoothstep(l2.x - 0.02, l2.x + edge, r) * (1.0 - smoothstep(l2.y - edge, l2.y + 0.02 + soft * 0.6, r));

    float across = abs(fract(u) - 0.5);
    float line = 1.0 - smoothstep(l2.z * 0.5 - soft, l2.z * 0.5 + soft, across);
    line = mix(line, l2.z, smoothstep(0.45, 1.1, aa)); // too small to resolve: average it

    if (l5.z > 0.5) {
      float a = fract((turn + 0.5) * l5.z + l6.x * uTime);
      float da = l5.z * aa / max(6.2831853 * r, 0.05);
      line *= 1.0 - smoothstep(l5.w * 0.5 - da, l5.w * 0.5 + da, abs(a - 0.5));
    }
    float dot0 = l2.x < 0.5 ? 1.0 - smoothstep(0.17 - aa, 0.17 + aa, r) : 0.0;
    float a = max(max(line, l3.w * (1.0 - r / max(l2.y, 0.5) * 0.45)) * inside, dot0);
    a *= smoothstep(0.0, 0.25, l2.w);

    ink = mix(ink, l3.rgb, a);
    cover = max(cover, a);
    relief += max(line * inside, dot0) * l2.w;
  }

  void main() {
    /* Contour slices: how the figure draws itself in, and how it is read. */
    float slice = vRest.y / 0.0175 + (noise(vRest * 9.0) - 0.5) * 0.9;
    float sa = fwidth(slice);
    float onSlice = 1.0 - smoothstep(0.13 - sa * 0.5, 0.13 + sa * 0.8, abs(fract(slice) - 0.5));
    float band = 1.0 - smoothstep(uScan.y * 0.72, uScan.y, abs(vRest.y - uScan.x));
    bool solid = vRest.y < uSolid && hash(floor(gl_FragCoord.xyz * vec3(1, 1, 0))) >= band;
    if (!solid && (vRest.y > uLines || onSlice < 0.5)) discard;

    vec3 N = normalize(vNormalW);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(cameraPosition - vWorld);

    vec3 ink = vec3(0.0);
    float cover = 0.0, relief = 0.0;
    for (int i = 0; i < uLayerCount; i++) paint(i, ink, cover, relief);

    /* Rings are pressed into the surface, so their edges catch the light. */
    vec3 px = dFdx(vWorld), py = dFdy(vWorld);
    vec2 slope = vec2(dFdx(relief), dFdy(relief));
    vec3 r1 = cross(py, N), r2 = cross(N, px);
    float det = dot(px, r1);
    vec3 grad = sign(det) * (slope.x * r1 + slope.y * r2);
    N = normalize(abs(det) * N + grad * 0.0011);

    float open = pow(vLight, 1.35);
    float key = max((dot(N, uKeyDir) + 0.1) / 1.1, 0.0);
    key = key * (0.55 + 0.45 * key);
    float sky = 0.5 + 0.5 * N.y;
    float rim = pow(1.0 - max(dot(N, V), 0.0), 2.6);

    /* Dry pigment: tiny grain, and velvet that lifts at the edges. */
    vec3 g = vRest * 760.0;
    float fine = 1.0 - smoothstep(0.35, 1.1, max(fwidth(g.x), max(fwidth(g.y), fwidth(g.z))));
    float grain = 1.0 + (noise(g) - 0.5) * 0.2 * fine;

    vec3 light = uSky * uAmbient * (0.22 + 0.78 * sky) * open + uKey * key * (0.25 + 0.75 * open);
    vec3 body = uPigment * light * grain + uVelvet * rim * open * (0.35 + 0.65 * sky);
    vec3 lit = ink * (0.72 + 0.34 * key) * (0.7 + 0.3 * open);
    vec3 col = mix(body, lit, cover);
    if (!solid) col = gl_FrontFacing ? uSliceFront : uSliceBack;

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

/** Silhouette from the light's point of view: coverage in r, depth in g. */
export const SHADOW_VERT = /* glsl */ `
  uniform mat4 uTurn;
  uniform mat4 uLightMatrix;
  varying float vDepth;
  ${POSE}
  void main() {
    vec4 clip = uLightMatrix * (uTurn * vec4(breathe(position, normal), 1.0));
    vDepth = clip.z * 0.5 + 0.5;
    gl_Position = clip;
  }
`;
export const SHADOW_FRAG = /* glsl */ `
  varying float vDepth;
  void main() { gl_FragColor = vec4(1.0, vDepth, 0.0, 1.0); }
`;

/** Wall and floor are invisible except for the shadow and the floor's contours. */
export const ROOM_VERT = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
export const ROOM_FRAG = /* glsl */ `
  uniform sampler2D uShadow;
  uniform mat4 uLightMatrix;
  uniform vec3 uShadowColor;
  uniform float uShadowStrength;
  uniform vec3 uLineColor;
  uniform float uLineStrength;
  uniform float uFloor;
  uniform float uTime;
  uniform float uRipple;
  varying vec3 vWorld;

  float hash2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float noise2(vec2 x) {
    vec2 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
  }

  void main() {
    vec4 l = uLightMatrix * vec4(vWorld, 1.0);
    vec2 uv = l.xy * 0.5 + 0.5;
    float here = l.z * 0.5 + 0.5;

    /* The further the wall is behind the body, the softer the edge. */
    vec2 near = textureLod(uShadow, uv, 5.0).rg;
    float gap = near.r > 0.01 ? max(here - near.g / near.r, 0.0) : 0.3;
    float blur = clamp(gap * 0.12, 0.0015, 0.06);
    float lod = log2(max(blur * 512.0 * 0.55, 1.0));
    float shade = 0.0;
    bool lit = uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0 || textureLod(uShadow, uv, 6.0).r < 0.001;
    if (!lit) {
      float spin = hash2(gl_FragCoord.xy) * 6.2831853;
      for (int i = 0; i < 12; i++) {
        float r = sqrt((float(i) + 0.5) / 12.0) * blur;
        float a = float(i) * 2.399963 + spin;
        shade += textureLod(uShadow, uv + r * vec2(cos(a), sin(a)), lod).r;
      }
      // Trim the faintest fringe so the skipped area has no visible edge.
      shade = max(shade / 12.0 - 0.025, 0.0) / 0.975;
    }
    float a = shade * uShadowStrength;
    vec3 col = uShadowColor;

    if (uFloor > 0.5) {
      float d = length(vWorld.xz * vec2(1.0, 1.18));
      a = max(a, uShadowStrength * 0.85 * (1.0 - smoothstep(0.02, 0.3, d)) * 0.55);
      float ring = d / 0.105 + (noise2(vWorld.xz * 2.6) - 0.5) * 2.2 - uTime * uRipple;
      float w = fwidth(ring);
      float line = 1.0 - smoothstep(0.03, 0.03 + w * 1.4, abs(fract(ring) - 0.5));
      float reach = smoothstep(0.24, 0.42, d) * (1.0 - smoothstep(0.6, 1.7, d)) * smoothstep(-0.72, -0.34, vWorld.z);
      float la = line * reach * uLineStrength * (1.0 - smoothstep(0.3, 0.8, w));
      col = mix(col, uLineColor, la / max(la + a, 1e-4));
      a = a + la * (1.0 - a);
    }
    // The page behind the canvas is the wall, so blend in display space.
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * a, a);
  }
`;
