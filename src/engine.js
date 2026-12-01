// The particle renderer of the show: one pool of points of light forms every scene in turn.
// Each scene gives every point a home and a second place; the graphics card moves the points between them,
// lets them drift as dust, and flies them from one scene to the next. Scenes stand one behind the other,
// 180 m apart along -z, so the camera really travels forward. A wet dark floor mirrors the points, dark
// solids hide what lies behind them, camera blur turns near and far points into soft discs, and on high
// detail a glow pass and a film finish (fine grain, vignette, a slight colour fringe at the very edge) are laid over the picture.
(function () {
  var S = window.SHOW;
  var SPACING = 180;            // metres from one scene to the next, along -z
  var BINS = 100;               // the points are sorted into this many columns, left to right
  var FLY_FROM = 0.8;           // a flight starts at u 0.80 of one scene ...
  var FLY_SPAN = 0.32;          // ... and ends at u 0.12 of the next
  var MAX_REACH = 120;          // nothing lies further than this from a scene's origin
  var TRAIL = 22;               // points in the row's trail
  var MANNERS = { stream: 0, swirl: 1, burst: 2, fall: 3, fold: 4 };
  var KEEP = 2;                 // scenes kept ready on each side of the one on stage
  var FREE_AFTER = 4000;        // milliseconds a scene stays out of reach before it is freed

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smooth(v) { v = clamp01(v); return v * v * (3 - 2 * v); }

  // a repeatable random source, so that every load draws the same picture
  function makeRand(seed) {
    var s = seed | 0;
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h | 0;
  }

  // ---------------------------------------------------------------- shader code
  var SKY_GLSL = [
    'uniform vec3 uZen; uniform vec3 uMid; uniform vec3 uHor;',
    'vec3 skyCol(vec3 d) {',
    '  float y = d.y;',
    '  vec3 c = mix(uHor, uMid, smoothstep(-0.02, 0.2, y));',
    '  c = mix(c, uZen, smoothstep(0.16, 0.7, y));',
    '  c += uHor * 0.85 * exp(-abs(y) * 20.0);',
    '  return c;',
    '}'
  ].join('\n');
  var VIG_GLSL = [
    'uniform float uVig; uniform vec2 uScreen;',
    'float vignette() {',
    '  vec2 q = gl_FragCoord.xy / uScreen - 0.5;',
    '  return 1.0 - uVig * 0.62 * smoothstep(0.3, 0.85, length(q * vec2(1.0, 0.92)));',
    '}'
  ].join('\n');
  var NOISE_GLSL = [
    'float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hh(i), hh(i + vec2(1.0, 0.0)), f.x), mix(hh(i + vec2(0.0, 1.0)), hh(i + vec2(1.0, 1.0)), f.x), f.y); }'
  ].join('\n');

  var POINT_VS = [
    'uniform float uTime; uniform float uFlight; uniform float uManner; uniform float uOpen;',
    'uniform float uFocus; uniform float uBlurK; uniform float uCap; uniform float uBase; uniform float uKeep;',
    'uniform float uRes; uniform float uGain; uniform float uMirror; uniform float uAspect; uniform float uBinSize;',
    'uniform vec2 uScreen; uniform vec2 uFog;',
    'uniform vec3 uOffA; uniform vec3 uOffB; uniform vec3 uCool; uniform vec3 uPointer; uniform vec3 uRow; uniform vec3 uAxis;',
    'uniform float uCamF; uniform vec3 uFlyA; uniform vec3 uFlyB; uniform float uLie; uniform vec4 uLieBox; uniform float uLieZ;',
    'uniform vec4 uGA[8]; uniform vec4 uGB[8]; uniform mat4 uMA[8]; uniform mat4 uMB[8];',
    'attribute vec3 aAlt; attribute vec4 aInfo; attribute vec3 bPos; attribute vec3 bAlt; attribute vec4 bInfo;',
    'varying vec3 vColor; varying float vBlur;',
    'const vec3 AMBER = vec3(0.89, 0.40, 0.045);',
    'const float PI = 3.14159265;',
    'float uh(uint x) { x ^= x >> 16u; x *= 0x7feb352du; x ^= x >> 15u; x *= 0x846ca68bu; x ^= x >> 16u; return float(x) * (1.0 / 4294967296.0); }',
    // how far a point is hidden on its way (1 hidden), set by the lying sheet only
    'float lieHide = 0.0;',
    'vec3 bez(vec3 a, vec3 b, vec3 c, vec3 d, float t) { float s = 1.0 - t; return s * s * s * a + 3.0 * s * s * t * b + 3.0 * s * t * t * c + t * t * t * d; }',
    // quick start, slow arrival: the light runs ahead of the camera and settles calmly
    'float lead(float t) { return (1.0 - pow(1.0 - t, 2.2)) * smoothstep(0.0, 0.14, t); }',
    // colour of a kind: 0 cool white, 1 dim, 2 amber, 3 white-hot
    'vec3 kindCol(float k, float tone) {',
    '  vec3 ice = uCool * vec3(0.5, 0.74, 1.12);',
    '  if (k < 0.5) return mix(ice, uCool, tone);',
    '  if (k < 1.5) return ice * 0.34;',
    '  if (k < 2.5) return AMBER * 1.6;',
    '  return mix(uCool, vec3(1.0), 0.6) * 2.4;',
    '}',
    // where a point is inside one scene (world metres), its colour there, how formed it is and its crossing glow
    'vec3 inScene(vec3 home, vec3 alt, vec4 info, vec3 off, int side, vec3 rnd, vec3 flow, float h4, float tone,',
    '             out vec3 col, out float formed, out float glow, out float w) {',
    '  int g = int(info.y + 0.5);',
    '  vec4 G = side == 0 ? uGA[g] : uGB[g];',
    '  mat4 M = side == 0 ? uMA[g] : uMB[g];',
    '  float soft = max(G.y, 0.002);',
    '  float st = (info.w / 255.0) * (1.0 - soft);',
    '  float c = clamp((G.x - st) / soft, 0.0, 1.0);',
    '  vec3 d = home - alt;',
    '  float ch = c * c * (3.0 - 2.0 * c);',
    // going down a point falls (slow start, fast end); going up it rises and settles
    '  float cv = d.y < 0.0 ? c * c : 1.0 - (1.0 - c) * (1.0 - c);',
    '  vec3 p = vec3(alt.x + d.x * ch, alt.y + d.y * cv, alt.z + d.z * ch);',
    '  p.y += sin(c * PI) * min(0.1 * length(d.xz), 2.5);',
    '  p = (M * vec4(p, 1.0)).xyz;',
    '  formed = clamp(G.z, 0.0, 1.0);',
    '  float spread = pow(1.0 - formed, 1.6);',
    '  p += spread * (rnd * 6.0 * (0.35 + 0.65 * h4) + flow * 2.2);',
    '  float kh = mod(info.x, 4.0);',
    '  float ka = floor(info.x / 4.0 + 0.01);',
    '  w = info.z / 80.0;',
    '  float t2 = clamp(tone * 0.55 + (w - 0.4) * 0.7, 0.0, 1.0);',
    '  col = mix(kindCol(ka, t2), kindCol(kh, t2), smoothstep(0.0, 0.4, c));',
    '  col *= mix(0.3, 1.0, formed * formed);',
    '  glow = sin(c * PI);',
    '  return p + off;',
    '}',
    'vec3 sheetAt(float sx, float sy, float z, float ph) {',
    '  return vec3(cameraPosition.x + sx * 84.0, 2.0 + sy * 24.0 + 1.2 * sin(sx * 7.0 + ph), z - 30.0 * sx * sx);',
    '}',
    // the standing sheet p (leaning back, sy 0 at its foot, 1 at its top) tipped back about its foot by k (0 standing,
    // 1 lying on the street): it turns from its lean towards flat and grows from 27 m to 64 m deep, so lying it is
    // a wide plan of rows and columns on the street; the far edge stays about 4 m raised so the plan faces the eye
    'vec3 lieSheet(vec3 p, float sy, float k) {',
    '  float wave = p.y - 2.0 - sy * 24.0;',
    '  float footY = mix(2.0 + wave, 0.3 + 0.08 * wave, k), footZ = p.z + sy * 12.0;',
    '  float a = mix(0.4636, 1.5, k);',
    '  float len = sy * mix(26.83, 64.0, k);',
    '  return vec3(p.x, footY + len * cos(a), footZ - len * sin(a));',
    '}',
    // The flight from a place in scene A to a place in scene B. f runs 0..1 at the pace of the camera, so the
    // light stays around and just ahead of the viewer; t comes back as this point's own progress.
    // uAxis is where the camera flies (x, y): lanes, columns and sheets are laid around it.
    'vec3 fly(vec3 pa, vec3 pb, float f, float cx, float cy, float h1, float h2, float h3, vec3 rnd, out float t, out float boost) {',
    '  int m = int(uManner + 0.5);',
    '  vec3 la = pa - uOffA;',
    '  float zA = uOffA.z, zB = uOffB.z;',
    '  vec3 p;',
    '  boost = 0.0;',
    '  if (m == 1) {',
    // swirl: the light winds into a turning column that stands on the street ahead of the camera and travels
    // forward down the avenue, faster than the camera at first, then the camera catches up and it opens into
    // the next scene
    '    float dl = 0.1 * h1 + 0.05 * cy;',
    '    t = clamp((f - dl) / 0.85, 0.0, 1.0);',
    '    float wIn = smoothstep(0.0, 0.28, t), wOut = smoothstep(0.74, 1.0, t);',
    '    float hgt = h2;',
    '    float R = 2.2 + 6.0 * hgt * hgt + 0.5 * h3;',
    '    float ang = h1 * 6.2832 + hgt * 5.5 - uCamF * 16.0;',
    '    float cz = mix(cameraPosition.z - 24.0, zB + 30.0, smoothstep(0.2, 0.85, t));',
    '    vec3 colP = vec3(uAxis.x + cos(ang) * R, 0.4 + 27.0 * hgt, cz + sin(ang) * R);',
    '    p = mix(mix(pa, colP, wIn), pb, wOut);',
    '    p.y += sin(PI * wIn) * 2.0 * (1.0 - wOut);',
    '    boost = t > 0.0 ? 0.8 * wIn * (1.0 - wOut) : 0.0;',
    '  } else if (m == 2) {',
    // burst: the shape is drawn into a point ahead of the camera and thrown out along straight rays in a short
    // flash; the rays fall back into one lane of light along the camera's way, which runs forward into the next
    // scene
    '    float ray = floor(cx * 24.0) * 7.0 + floor(cy * 7.0);',
    '    float rh1 = uh(uint(ray) * 13u + 3u), rh2 = uh(uint(ray) * 29u + 5u);',
    '    float az = rh1 * 6.2832, el = (rh2 - 0.4) * 1.5;',
    '    vec3 dir = normalize(vec3(cos(az) * cos(el) * 1.4, sin(el) * 0.8 + 0.12, sin(az) * cos(el) * 0.5 - 0.35));',
    '    t = clamp((f - 0.04 * h1) / 0.95, 0.0, 1.0);',
    '    vec3 C = vec3(uAxis.x, uAxis.y + 3.0, min(zA - 5.0, cameraPosition.z - 40.0));',
    '    float Rm = (22.0 + 22.0 * rh2) * (0.75 + 0.35 * h2);',
    '    vec3 q = C + dir * Rm;',
    // the lane: a thin line on the street under the camera's way, from behind the camera far ahead
    '    float lam = mix(-0.25, 1.45, h2);',
    '    vec3 Lw = uFlyB - uFlyA;',
    '    vec3 lp = uFlyA + Lw * lam; lp.y = 0.25 + 0.1 * h3;',
    '    lp += rnd * vec3(0.14, 0.0, 0.5);',
    '    if (t < 0.2) {',
    // first the whole shape shrinks towards the flash point as one piece (so the first frames still show the
    // shape, only smaller), then the light is thrown out along the rays and what is left of the shape goes
    '      float s = t / 0.2;',
    '      float k = smoothstep(0.0, 0.35, s) * 0.8;',
    '      float sr = clamp((s - 0.28) / 0.72, 0.0, 1.0); float so = 1.0 - (1.0 - sr) * (1.0 - sr) * (1.0 - sr);',
    '      p = C + (pa - C) * (1.0 - k) * (1.0 - so) + dir * Rm * so;',
    // the shrunken shape crowds its points, so each one is dimmer there and the flash is not a white blot
    '      boost = 1.6 * sin(PI * min(1.0, sr * 1.3)) - 1.6 * (k / 0.8) * (1.0 - sr);',
    '    } else if (t < 0.48) {',
    '      float s = (t - 0.2) / 0.28; s = s * s * (3.0 - 2.0 * s);',
    '      p = mix(q, lp, s);',
    // the points crowd into one line there, so each one is dimmer
    '      boost = mix(0.6, -1.1, s);',
    '    } else {',
    '      float s = (t - 0.48) / 0.52;',
    '      vec3 run = lp + Lw * 0.7 * s;',
    '      float o = smoothstep(0.45, 1.0, s);',
    '      p = mix(run, pb, o);',
    '      p.y += sin(PI * o) * 3.0;',
    '      boost = -1.1 * (1.0 - o);',
    '    }',
    // the part of the lane right under the eye stays faint, so it does not flare at the bottom of the frame
    '    if (t > 0.2) boost -= 0.8 * (1.0 - smoothstep(14.0, 40.0, distance(p, cameraPosition)));',
    '  } else if (m == 3) {',
    // fall: the shape crumbles from the top, runs along the floor in streams beside the camera's way and
    // climbs into the next scene
    // the lanes lie under the camera's way (uFlyA and uFlyB are two points on it) and the light runs fast
    // at first, so bright streaks reach from under the eye far ahead to the next scene
    '    float dl = 0.18 * h1 + 0.14 * clamp(1.0 - la.y / 18.0, 0.0, 1.0);',
    '    t = clamp((f - dl) / 0.6, 0.0, 1.0);',
    '    float lane = floor(cx * 10.0);',
    '    float jit = (h2 - 0.5) * 0.9;',
    '    vec3 land = vec3(pa.x + rnd.x * 2.0, 0.1 + 0.12 * h3, pa.z + rnd.z * 2.0);',
    '    float zEnd = zB + 18.0 + 26.0 * h3;',
    '    float lzA = uFlyA.z, lzB = uFlyB.z;',
    '    float lk = abs(lzB - lzA) > 1.0 ? (uFlyB.x - uFlyA.x) / (lzB - lzA) : 0.0;',
    '    float lx0 = (lane - 4.5) * 4.6 + jit;',
    '    if (t < 0.18) {',
    '      float s = t / 0.18;',
    '      p = vec3(mix(pa.x, land.x, s), mix(pa.y, land.y, s * s), mix(pa.z, land.z, s));',
    '      boost = 0.6 * s;',
    '    } else if (t < 0.78) {',
    '      float s = (t - 0.18) / 0.6; float se = mix(s, s * s * (3.0 - 2.0 * s), 0.4);',
    '      float z = mix(land.z, zEnd, se);',
    '      float cxz = uFlyA.x + lk * clamp(z - lzA, -200.0, 200.0);',
    '      float lx = cxz + lx0 + 1.5 * sin(z * 0.05 + lane * 1.7);',
    '      p = vec3(mix(land.x, lx, smoothstep(0.0, 0.25, s)), land.y, z);',
    '      boost = mix(0.6, 1.4, smoothstep(0.0, 0.2, s)) - 0.9 * smoothstep(0.5, 1.0, s);',
    '    } else {',
    '      float s = (t - 0.78) / 0.22; s = s * s * (3.0 - 2.0 * s);',
    '      float cxe = uFlyA.x + lk * clamp(zEnd - lzA, -200.0, 200.0);',
    '      vec3 st = vec3(cxe + lx0 + 1.5 * sin(zEnd * 0.05 + lane * 1.7), land.y, zEnd);',
    '      p = bez(st, st + vec3(0.0, 0.0, -12.0), pb + vec3(0.0, -0.5 * pb.y, 8.0 + 10.0 * h2), pb, s);',
    '      boost = 0.5 * (1.0 - s);',
    '    }',
    '  } else if (m == 4 && uLie > 0.0) {',
    // fold with foldLie: each point keeps its own place in the leaving scene's upright picture (its home's x and
    // y inside the picture's box, scaled to the sheet), so what the scene showed stays readable while the sheet
    // tips back and lies on the street; points outside the picture fade out while the sheet stands and lies,
    // and fly to their homes in the last part like the others
    '    float dl = 0.05 * cx + 0.02 * h1;',
    '    t = clamp((f - dl) / 0.9, 0.0, 1.0);',
    '    float lx = (position.x - uLieBox.x) / max(uLieBox.y - uLieBox.x, 0.1);',
    '    float ly = (position.y - uLieBox.z) / max(uLieBox.w - uLieBox.z, 0.1);',
    '    float on = step(abs(position.z - uLieZ), 2.5) * step(-0.03, lx) * step(lx, 1.03) * step(-0.03, ly) * step(ly, 1.03);',
    '    float sx = clamp(lx, 0.0, 1.0) - 0.5, sy = clamp(ly, 0.0, 1.0);',
    '    float z0 = min(zA - 10.0, cameraPosition.z - 30.0), z1 = zB + 34.0;',
    '    if (t < 0.17) {',
    '      float s = clamp((f - 0.04 - 0.06 * h1 - 0.01 * cx) / 0.025, 0.0, 1.0); s = s * s * (3.0 - 2.0 * s);',
    '      vec3 sp = sheetAt(sx, sy, z0, 0.0); sp.z -= sy * 12.0;',
    '      p = mix(pa, sp, s);',
    '      boost = 0.5 * s;',
    '      lieHide = (1.0 - on) * s;',
    '    } else if (t < 0.74) {',
    // the sheet tips back while it sweeps and lies flat on the street before the sweep ends; its foot comes
    // closer to the camera meanwhile (from 30 m to 16 m ahead) and then rides ahead of it, so the plan fills the
    // lower part of the picture instead of shrinking to a thin line near the horizon
    '      float s = (t - 0.17) / 0.57; float se = s * s * (3.0 - 2.0 * s);',
    '      float lk = smoothstep(0.05, 0.8, s);',
    '      vec3 q = sheetAt(sx, sy, mix(mix(z0, z1, se), cameraPosition.z - 16.0, lk), se * 6.0); q.z -= sy * 12.0;',
    '      p = lieSheet(q, sy, lk);',
    '      boost = 0.5;',
    '      lieHide = 1.0 - on;',
    '    } else {',
    // each point first slides over the street to the foot of its home, then rises to it, so the next scene
    // grows up out of the plan
    '      float s0 = (t - 0.74) / 0.26, s = s0 * s0 * (3.0 - 2.0 * s0);',
    '      vec3 lp = sheetAt(sx, sy, cameraPosition.z - 16.0, 6.0); lp.z -= sy * 12.0;',
    '      lp = lieSheet(lp, sy, 1.0);',
    '      float sh = smoothstep(0.0, 0.5, s0), sv = smoothstep(0.25, 1.0, s0);',
    '      p = vec3(mix(lp.x, pb.x, sh), mix(lp.y, pb.y, sv), mix(lp.z, pb.z, sh));',
    '      boost = 0.5 * (1.0 - s);',
    '      lieHide = (1.0 - on) * (1.0 - smoothstep(0.0, 0.6, s0));',
    '    }',
    '  } else if (m == 4) {',
    // fold: the shape flattens quickly into one sheet of cells, a lattice of rows and columns leaning back a
    // little, which sweeps forward down the avenue ahead of the camera and unfolds into the next scene
    '    float dl = 0.05 * cx + 0.02 * h1;',
    '    t = clamp((f - dl) / 0.9, 0.0, 1.0);',
    '    float sx = cx - 0.5;',
    '    float sy = cy;',
    '    if (h3 < 0.5) sy = (floor(cy * 12.0) + 0.5) / 12.0;',
    '    else sx = (floor(cx * 20.0) + 0.5) / 20.0 - 0.5 + (h2 - 0.5) * 0.004;',
    '    float z0 = min(zA - 10.0, cameraPosition.z - 30.0), z1 = zB + 34.0;',
    '    if (t < 0.17) {',
    // the flattening runs on the flight's own clock as a dissolve: each point leaves the shape at its own
    // moment between f 0.04 and 0.11 and needs only a short while to reach its place in the sheet, so at any
    // moment nearly every point is either still in the shape or already in the sheet, never a half-formed
    // cloud; by f 0.135 (about u 0.86) the picture is one sheet, which then waits until its sweep starts
    '      float s = clamp((f - 0.04 - 0.06 * h1 - 0.01 * cx) / 0.025, 0.0, 1.0); s = s * s * (3.0 - 2.0 * s);',
    '      vec3 sp = sheetAt(sx, sy, z0, 0.0); sp.z -= sy * 12.0;',
    '      p = mix(pa, sp, s);',
    '      boost = 0.5 * s;',
    '    } else if (t < 0.74) {',
    '      float s = (t - 0.17) / 0.57; float se = s * s * (3.0 - 2.0 * s);',
    '      p = sheetAt(sx, sy, mix(z0, z1, se), se * 6.0);',
    '      p.z -= sy * 12.0;',
    '      boost = 0.5;',
    '    } else {',
    '      float s = (t - 0.74) / 0.26; s = s * s * (3.0 - 2.0 * s);',
    '      vec3 sp = sheetAt(sx, sy, z1, 6.0); sp.z -= sy * 12.0;',
    '      p = mix(sp, pb, s);',
    '      boost = 0.5 * (1.0 - s);',
    '    }',
    '  } else {',
    // stream: long, thin, parallel lanes at eye height in two banks, left and right of the camera's way (uFlyA
    // and uFlyB are two points on it), 3.5 to 16 m out; the light runs along them from behind the camera far
    // ahead, so the camera rides between them like down a road at night
    // the start times are spread wide, so at any moment the points of a lane lie along its whole length
    '    float dl = 0.06 * clamp(0.55 - la.z / 110.0, 0.0, 1.0) + 0.3 * h1;',
    '    t = clamp((f - dl) / 0.56, 0.0, 1.0);',
    '    float e = mix(t, t * t * (3.0 - 2.0 * t), 0.4);',
    '    float r = floor(cx * 14.0);',
    '    float rh = uh(uint(r) * 31u + 7u), rh2 = uh(uint(r) * 17u + 11u);',
    '    vec3 L = uFlyB - uFlyA;',
    '    vec3 sd = normalize(vec3(-L.z, 0.0, L.x) + vec3(0.0001, 0.0, 0.0));',
    '    float bank = r < 7.0 ? -1.0 : 1.0;',
    '    float lat = bank * (3.5 + mod(r, 7.0) * 2.1 + (rh - 0.5) * 0.6);',
    '    float hy = (rh2 - 0.5) * 3.4;',
    '    vec3 tw = vec3(0.0, (h3 - 0.5) * 0.07, 0.0);',
    '    vec3 c1 = uFlyA + sd * lat; c1.y = max(0.6, uFlyA.y + hy);',
    '    vec3 c2 = uFlyB + sd * lat; c2.y = max(0.6, uFlyB.y + hy);',
    // each point slips into its lane, runs along it and slips out into its place in the next scene
    '    vec3 lp = mix(c1, c2, mix(-0.6, 1.6, e)) + tw;',
    '    float into = smoothstep(0.0, 0.2, e), away = smoothstep(0.8, 1.0, e);',
    '    p = mix(mix(pa, lp, into), pb, away);',
    '    boost = 0.25 * sin(PI * t) * into * (1.0 - away);',
    '  }',
    '  return p;',
    '}',
    'void main() {',
    '  uint id = uint(gl_VertexID);',
    '  float fid = float(gl_VertexID);',
    '  float h1 = uh(id * 4u + 1u), h2 = uh(id * 4u + 2u), h3 = uh(id * 4u + 3u), h4 = uh(id * 4u + 4u);',
    '  vec3 rnd = vec3(h1, h2, h3) * 2.0 - 1.0;',
    '  vec3 home = position;',
    '  vec3 flow = vec3(sin(home.y * 0.23 + home.z * 0.11 + uTime * 0.31 + h1 * 6.283),',
    '                   sin(home.z * 0.19 + home.x * 0.07 + uTime * 0.27 + h2 * 9.1),',
    '                   sin(home.x * 0.17 + home.y * 0.13 + uTime * 0.35 + h3 * 4.7));',
    '  vec3 col; float formed; float glow; float w; float moving = 0.0;',
    '  vec3 p = inScene(position, aAlt, aInfo, uOffA, 0, rnd, flow, h4, h2, col, formed, glow, w);',
    '  float boost = 0.0;',
    '  if (uFlight > 0.0) {',
    '    vec3 colB; float formedB; float glowB; float wB;',
    '    vec3 pb = inScene(bPos, bAlt, bInfo, uOffB, 1, rnd, flow, h4, h2, colB, formedB, glowB, wB);',
    '    float cx = (floor(fid / uBinSize) + 0.5) / 100.0;',
    '    float cy = (mod(fid, uBinSize) + 0.5) / uBinSize;',
    '    float t;',
    '    p = fly(p, pb, uCamF, cx, cy, h1, h2, h3, rnd, t, boost);',
    '    float m = smoothstep(0.2, 0.8, t);',
    // a lying sheet keeps the colours of the picture it carries until its points leave it
    '    if (uLie > 0.0) m = smoothstep(0.74, 0.98, t);',
    '    moving = smoothstep(0.0, 0.04, t) * (1.0 - smoothstep(0.96, 1.0, t));',
    '    col = mix(col, colB, m); formed = mix(formed, formedB, t); glow = mix(glow, glowB, t); w = mix(w, wB, m);',
    // on the way only the row is amber: amber points turn cool while they fly and warm again as they land
    // (from the very start of the flight, also for points that have not set off yet, so the first frames
    // are no shower of amber; a point turns warm again only once it has landed)
    '    float am = clamp(((col.r - col.b) / max(col.r, 0.001) - 0.3) / 0.6, 0.0, 1.0);',
    '    float onWay = smoothstep(0.0, 0.025, uFlight) * (1.0 - smoothstep(0.82, 0.98, t));',
    '    vec3 iceC = uCool * vec3(0.5, 0.74, 1.12);',
    '    vec3 LW = vec3(0.3, 0.59, 0.11);',
    '    col = mix(col, iceC * (dot(col, LW) / max(dot(iceC, LW), 0.001)), am * onWay);',
    '  }',
    // the opening: the first picture gathers out of dust, outwards from the row
    '  if (uOpen < 1.0) {',
    '    float od = 0.36 * clamp(distance(p, uRow) / 80.0, 0.0, 1.0) + 0.12 * h3;',
    '    float o = smoothstep(od, od + 0.42, uOpen);',
    '    float lo = 1.0 - o;',
    '    p += lo * lo * (rnd * 6.0 * (0.4 + 0.6 * h4) + flow * 2.4 + vec3(0.0, 2.0 * h2, 0.0));',
    '    col *= mix(0.4, 1.0, o);',
    '  }',
    // a faint drift even when formed, smaller close to the eye so near edges stay crisp
    '  p += flow * 0.03 * clamp(distance(cameraPosition, p) / 30.0, 0.04, 1.0);',
    '  p.y = max(p.y, 0.03);',
    // a slow band of light sweeps over formed shapes
    '  float sweep = 0.5 + 0.5 * sin(dot(p, vec3(0.05, 0.035, 0.03)) * 4.0 - uTime * 0.55);',
    '  float lit = (1.0 + 0.45 * pow(sweep, 12.0) * formed) * max(0.05, 1.0 + 0.9 * glow + 0.5 * boost);',
    // the mirror image under the wet floor
    '  float under = 0.0;',
    '  if (uMirror > 0.5) {',
    '    under = p.y;',
    '    p.y = -p.y;',
    '    p.xz += vec2(sin(p.z * 0.55 + uTime * 0.6), sin(p.x * 0.5 + uTime * 0.5)) * 0.018 * under;',
    '  }',
    '  vec4 mv = viewMatrix * vec4(p, 1.0);',
    '  float d = max(0.05, -mv.z);',
    '  gl_Position = projectionMatrix * mv;',
    '  float pxPerM = projectionMatrix[1][1] * uScreen.y / (2.0 * d);',
    // camera blur: the further from the focus distance, the larger and dimmer the disc
    '  float base = uBase * clamp(pow(26.0 / d, 0.4), 0.72, 2.6) * (0.8 + 0.25 * min(w, 1.6));',
    '  float coc = uBlurK * abs(uFocus / d - 1.0) * uRes;',
    '  if (uMirror > 0.5) coc = coc * 1.3 + 3.0 * uRes;',
    // while flying, discs stay small, so the frame never fills with confetti; the cap takes hold at once
    // (within the first 1.5 % of the flight), before the light sets off
    '  float flyW = uFlight > 0.0 ? smoothstep(0.0, 0.015, uFlight) * (1.0 - smoothstep(0.88, 1.0, uFlight)) : 0.0;',
    // the cap is tightest in the first quarter of the flight, where the shapes come apart close to the eye
    '  float sz = min(max(base, coc), mix(uCap, min(uCap, (10.0 + 6.0 * smoothstep(0.0, 0.25, uFlight) - 7.0 * sin(PI * uFlight)) * uRes), flyW));',
    '  vBlur = clamp((sz - base) / (uKeep * 1.4), 0.0, 1.0);',
    // fewer, larger discs where the blur is strong, so the fill cost stays flat; they fade, never pop
    '  float keep = clamp((uKeep * uKeep) / (sz * sz), 0.015, 1.0);',
    '  float fade = clamp((keep - h4) / (0.35 * keep), 0.0, 1.0);',
    '  float energy = pow((base * base) / (sz * sz) / keep, 0.8);',
    '  float inten = w * lit * energy * fade * mix(1.0, 0.7, vBlur);',
    '  inten *= 1.0 - 0.8 * smoothstep(uFog.x, uFog.y, d);',
    '  inten *= 1.0 - lieHide;',
    // while flying, points right in front of the eye fade, so the camera passes through the light cleanly
    // points on their way that come within 12 m of the eye fade out; points still in place keep the view
    '  inten *= mix(1.0, smoothstep(12.0, 22.0, d), flyW * moving);',
    '  if (uMirror > 0.5) inten *= 0.5 * (1.0 - smoothstep(0.0, 22.0, under));',
    // the pointer pushes points aside a little and makes them glow, like a hand through dust
    '  if (uPointer.z > 0.0 && gl_Position.w > 0.0) {',
    '    vec2 ndc = gl_Position.xy / gl_Position.w;',
    '    vec2 dl = (ndc - uPointer.xy) * vec2(uAspect, 1.0);',
    '    float r2 = dot(dl, dl);',
    '    float near = exp(-r2 / 0.03) * uPointer.z;',
    '    ndc += dl / max(sqrt(r2), 0.0001) / vec2(uAspect, 1.0) * near * 0.05;',
    '    gl_Position.xy = ndc * gl_Position.w;',
    '    inten *= 1.0 + 1.6 * near;',
    '  }',
    '  vColor = col * inten * uGain;',
    '  gl_PointSize = sz;',
    // a blurred disc is not cut by a solid closer than its own blur radius
    '  if (vBlur > 0.0) {',
    '    vec4 c2 = projectionMatrix * vec4(mv.xy, mv.z + min(0.5 * sz / pxPerM * 1.5, d * 0.5), 1.0);',
    '    gl_Position.z = c2.z / c2.w * gl_Position.w;',
    '  }',
    '  if (fade <= 0.0 || inten < 0.0015) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; }',
    '}'
  ].join('\n');

  var POINT_FS = [
    'uniform float uMirror;',
    VIG_GLSL,
    'varying vec3 vColor; varying float vBlur;',
    'void main() {',
    '  vec2 c = gl_PointCoord * 2.0 - 1.0;',
    '  if (uMirror > 0.5) c.x *= 1.8;',               // reflections on wet stone are drawn out downwards
    '  float r2 = dot(c, c);',
    '  if (r2 > 1.0) discard;',
    '  float r = sqrt(r2);',
    '  float sharp = exp(-r2 * 4.2);',
    '  float disc = (1.0 - smoothstep(0.74, 1.0, r)) * (0.72 + 0.4 * smoothstep(0.45, 0.93, r));',
    '  float a = mix(sharp, disc, vBlur);',
    '  gl_FragColor = vec4(vColor * a * vignette(), 1.0);',
    '  #include <tonemapping_fragment>',
    '  #include <colorspace_fragment>',
    '}'
  ].join('\n');

  // the row: a halo, a bright core and a short trail, never blurred
  var ROW_VS = [
    'uniform float uRes; uniform float uMirror; uniform vec2 uScreen;',
    'attribute vec3 aSize; attribute float aAlpha; attribute float aKind;',
    'varying float vA; varying float vK;',
    'void main() {',
    '  vec3 p = position;',
    '  if (uMirror > 0.5) p.y = -p.y;',
    '  vec4 mv = viewMatrix * vec4(p, 1.0);',
    '  float d = max(0.1, -mv.z);',
    '  gl_Position = projectionMatrix * mv;',
    '  float pxPerM = projectionMatrix[1][1] * uScreen.y / (2.0 * d);',
    '  gl_PointSize = clamp(aSize.x * pxPerM, aSize.y * uRes, aSize.z * uRes);',
    '  vA = aAlpha * (uMirror > 0.5 ? 0.5 * (1.0 - smoothstep(0.0, 24.0, position.y)) : 1.0);',
    '  vK = aKind;',
    '  if (mv.z > -0.1 || vA < 0.001) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; }',
    '}'
  ].join('\n');
  var ROW_FS = [
    'uniform float uMirror;',
    VIG_GLSL,
    'varying float vA; varying float vK;',
    'void main() {',
    '  vec2 c = gl_PointCoord * 2.0 - 1.0;',
    '  if (uMirror > 0.5) c.x *= 1.8;',
    '  float r2 = dot(c, c);',
    '  if (r2 > 1.0) discard;',
    '  vec3 amber = vec3(0.89, 0.40, 0.045);',
    '  vec3 col;',
    '  if (vK < 0.5) col = amber * (exp(-r2 * 4.0) * 0.2 + exp(-r2 * 16.0) * 0.38) * (1.0 - smoothstep(0.7, 1.0, sqrt(r2)));',
    '  else if (vK < 1.5) col = mix(amber * 2.4, vec3(2.8, 2.25, 1.6), exp(-r2 * 2.5)) * (1.0 - smoothstep(0.78, 1.0, sqrt(r2)));',
    '  else col = amber * 2.0 * exp(-r2 * 5.0);',
    '  gl_FragColor = vec4(col * vA * vignette(), 1.0);',
    '  #include <tonemapping_fragment>',
    '  #include <colorspace_fragment>',
    '}'
  ].join('\n');

  // the towers of the city: one box per tower, its size taken from the instance matrix
  var TOWER_VS = [
    'attribute vec4 aT;',
    'uniform float uMirror;',
    // the tower's own numbers are passed flat (not blended between corners): blending can change them in the
    // last digits from pixel to pixel, and the window hash turns that into speckle inside a pane
    'varying vec3 vW; varying vec3 vN; varying vec2 vF; varying vec2 vSize; flat varying vec4 vT; flat varying vec3 vC;',
    'void main() {',
    '  vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));',
    '  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);',
    '  vN = normal; vT = aT; vC = instanceMatrix[3].xyz;',
    // each face's own size in metres, and the point's place on it
    '  vSize = abs(normal.y) > 0.5 ? s.xz : (abs(normal.x) > 0.5 ? s.zy : s.xy);',
    '  vF = uv * vSize;',
    '  if (uMirror > 0.5) { w.y = -w.y; vN.y = -vN.y; }',
    '  vW = w.xyz;',
    '  gl_Position = projectionMatrix * viewMatrix * w;',
    '}'
  ].join('\n');
  var TOWER_FS = [
    SKY_GLSL, VIG_GLSL,
    'uniform vec3 uCool; uniform vec3 uNeon; uniform vec3 uCore; uniform vec3 uFocusScr;',
    'uniform float uTime; uniform float uCity; uniform float uLive; uniform float uOpen; uniform float uFocus; uniform float uBlurK;',
    'uniform float uMirror;',
    'varying vec3 vW; varying vec3 vN; varying vec2 vF; varying vec2 vSize; flat varying vec4 vT; flat varying vec3 vC;',
    'float h1(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }',
    'float h2(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }',
    // a soft-edged band from a to b, as wide as the pixel footprint w allows
    'float band(float x, float a, float b, float w) { return smoothstep(a - w, a + w, x) * (1.0 - smoothstep(b - w, b + w, x)); }',
    'void main() {',
    '  vec3 toP = vW - cameraPosition; float d = length(toP); vec3 V = toP / d;',
    '  if (uMirror > 0.5 && length(toP.xz) > 440.0) discard;',
    '  vec3 n = normalize(vN);',
    '  float seed = vT.x;',
    '  vec2 f = vF, sz = vSize;',
    '  vec2 fw = fwidth(f);',
    '  float px = max(max(fw.x, fw.y), 0.0005);',              // metres per pixel on this face
    '  float ndv = max(dot(-V, n), 0.0);',
    '  float fres = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);',
    // dark glass with a faint sky sliding over it
    '  vec3 base = uCore * 0.22;',
    '#ifndef CITY_LOW',
    '  base += skyCol(reflect(V, n)) * (0.01 + 0.05 * fres);',
    '#endif',
    '  vec3 lightC = vec3(0.0);',
    '  float edge = min(min(f.x, sz.x - f.x), min(f.y, sz.y - f.y));',
    '  float rim = 1.0 - smoothstep(px * 0.7, px * 2.2 + 0.05, edge);',
    '  if (abs(n.y) < 0.5) {',
    // Windows: clean flat panes in a regular grid, one floor high and a few metres wide. About one in ten is
    // lit, at one of two levels; the rest are dark glass. A pane switches now and then, slowly, on its own clock.
    '    float FH = 3.6, PW = 3.0;',
    '    float fl = floor(f.y / FH), fy = fract(f.y / FH);',
    '    float pn = floor(f.x / PW), fx = fract(f.x / PW);',
    '    float hp = h2(vec2(seed * 31.7 + pn * 1.37, fl * 7.13 + seed));',
    '    float ph = hp * 40.0 + uTime * 0.01;',
    '    float c0 = floor(ph);',
    '    float lv = mix(h2(vec2(hp * 91.0, c0)), h2(vec2(hp * 91.0, c0 + 1.0)), smoothstep(0.85, 1.0, fract(ph)));',
    '    float lit = 0.35 * step(0.9, lv) + 0.65 * step(0.972, lv);',
    // the pane as a rectangle with a clean edge; where a pane is smaller than a few pixels the face shows the
    // panes' average instead, so far towers never sparkle
    '    float pane = band(fx, 0.12, 0.88, min(0.5, px / PW)) * band(fy, 0.2, 0.82, min(0.5, px / FH));',
    '    float avgLit = 0.1 * 0.35 + 0.028 * 0.65;',
    '    float far = smoothstep(PW / 9.0, PW / 3.5, px);',
    '    float coc = uBlurK * abs(uFocus / d - 1.0);',
    '    far = max(far, smoothstep(3.0, 10.0, coc));',
    '    float w = mix(pane * lit, 0.47 * avgLit, far);',
    '    vec3 win = uCool * w * 0.55;',
    '#ifndef CITY_LOW',
    // a neon sign on the side that faces the route: a simple tube outline with two bars inside. It is drawn
    // only where the sign is at least about 8 pixels wide on the screen and sharp; smaller or blurred it fades
    // out into the plain windows, so a far sign never shows as a filled bar
    '    float signVis = smoothstep(6.0, 10.0, 2.6 / px) * (1.0 - far);',
    '    if (vT.w > 0.86 && n.x * vC.x < 0.0 && signVis > 0.0) {',
    '      float sw = 2.6, sh = 9.0 + 6.0 * h1(seed * 2.3);',
    '      float sx0 = sz.x * (0.25 + 0.5 * h1(seed * 5.7)), sy0 = sz.y - sh - 4.0 - 10.0 * h1(seed * 3.9);',
    '      vec2 q = vec2(f.x - sx0, f.y - sy0);',
    '      if (q.x > 0.0 && q.x < sw && q.y > 0.0 && q.y < sh) {',
    '        float e2 = min(min(q.x, sw - q.x), min(q.y, sh - q.y));',
    '        float tube = 1.0 - smoothstep(0.12, 0.12 + px * 1.5, e2);',
    '        float bars = band(q.x, 0.7, sw - 0.7, px) * (band(q.y, sh * 0.3, sh * 0.36, px) + band(q.y, sh * 0.62, sh * 0.68, px));',
    '        win = mix(win, uNeon * (tube * 0.9 + bars * 0.5), signVis);',
    '      }',
    '    }',
    '#endif',
    // a thin cool line along every floor slab, faint
    '    float slab = 1.0 - smoothstep(0.0, px * 1.5 + 0.04, abs(fy - 0.08) * FH);',
    '    lightC = win + uCool * slab * 0.012 * (1.0 - far);',
    '  } else if (n.y > 0.5) {',
    // roofs: dark
    '    lightC = vec3(0.0);',
    '  }',
    // the outline of the tower, like the edge of a stack of screens
    '  lightC += uCool * rim * 0.06;',
    '  float k = uCity * (1.0 + 0.35 * uLive) * mix(0.25, 1.0, uOpen);',
    // darkest where the camera's focus is on the screen, so the towers never compete with a subject
    '  float fd = length((gl_FragCoord.xy - uFocusScr.xy) / uScreen.y);',
    '  k *= mix(0.1, 1.0, smoothstep(uFocusScr.z * 0.5, uFocusScr.z * 1.5, fd));',
    // in the wet floor only the lit windows near a tower's foot show, faintly, added onto the floor's own sheen
    '  if (uMirror > 0.5) {',
    '    float fogM = clamp(1.0 - exp(-pow(d / 600.0, 1.8)), 0.0, 1.0);',
    '    gl_FragColor = vec4(lightC * k * (1.0 - fogM) * 0.3 * exp(-abs(vW.y) / 15.0) * vignette(), 1.0);',
    '    #include <tonemapping_fragment>',
    '    #include <colorspace_fragment>',
    '    return;',
    '  }',
    '  vec3 col = base + lightC * k;',
    // the haze of the horizon swallows the far towers; it lies low and thins out with height
    '  float fog = 1.0 - exp(-pow(d / 600.0, 1.8));',
    '  fog = max(fog, smoothstep(250.0, 1000.0, d) * 0.7) * mix(1.0, 0.75, smoothstep(40.0, 160.0, abs(vW.y)));',
    '  fog = clamp(fog, 0.0, 1.0);',
    // the haze is darker than the horizon glow where it is thin, so near towers stay dark shapes
    '  col = mix(col, skyCol(normalize(vec3(V.x, V.y * 0.3, V.z))) * mix(0.45, 1.0, fog * fog), fog);',
    '  gl_FragColor = vec4(col * vignette(), 1.0);',
    '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>',
    '}'
  ].join('\n');

  // rain: each streak has two ends; the box of streaks wraps around the camera
  var RAIN_VS = [
    'attribute vec4 aR;',
    'uniform float uTime;',
    'varying float vA;',
    'void main() {',
    '  vec3 box = vec3(44.0, 30.0, 44.0);',
    '  vec3 vel = vec3(1.2, -1.0, 0.5) * (17.0 + 7.0 * aR.w);',
    '  vec3 rel = mod(aR.xyz * box + vel * uTime - cameraPosition + box * 0.5, box) - box * 0.5;',
    '  vec3 P = cameraPosition + rel + normalize(vel) * position.y * (0.7 + 0.9 * aR.w);',
    '  float dist = length(rel);',
    '  vA = smoothstep(box.x * 0.5, box.x * 0.15, dist) * smoothstep(1.2, 4.0, dist) * step(0.0, P.y) * (1.0 - position.y * 0.7);',
    '  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);',
    '}'
  ].join('\n');
  var RAIN_FS = [
    VIG_GLSL,
    'uniform vec3 uCool; uniform float uCity;',
    'varying float vA;',
    'void main() {',
    '  gl_FragColor = vec4(uCool * 0.07 * (0.5 + 0.5 * uCity) * vA * vignette(), 1.0);',
    '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>',
    '}'
  ].join('\n');

  S.engine = {
    needs: ['EffectComposer', 'RenderPass', 'ShaderPass', 'UnrealBloomPass', 'OutputPass'],

    create: function (ctx) {
      var THREE = ctx.THREE, AD = ctx.addons;
      var high = ctx.quality === 'high';
      var reduced = !!ctx.reducedMotion;
      var N = high ? 300000 : 80000;
      var BIN = N / BINS;
      var width = ctx.width, height = ctx.height;
      var dprWanted = ctx.dpr, dprCap = 99, dprFloor = high ? 1 : 0.75;
      var dpr = dprWanted;
      var defs = (ctx.scenes && ctx.scenes.length) ? ctx.scenes : [{ id: 'empty', order: 0, stub: true }];
      var NS = defs.length;
      var disposed = false;

      var renderer = new THREE.WebGLRenderer({ canvas: ctx.canvas, antialias: !high, powerPreference: 'high-performance' });
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.toneMappingExposure = 1.0;
      renderer.localClippingEnabled = true;          // solids sink into the floor when their scene leaves
      renderer.info.autoReset = false;               // counted over the whole frame, every pass included

      var world = new THREE.Scene();
      var camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 1500);

      // ---------------------------------------------------------------- moods
      var DEFAULT_MOOD = { top: '#03070b', bottom: '#081218', horizon: '#133440', cool: '#d6e8ff', neon: '#b04cff' };
      function colourOf(v, fallback) {
        var c = new THREE.Color(fallback);
        if (typeof v === 'string' || typeof v === 'number') { try { c.set(v); } catch (e) { c.set(fallback); } }
        return c;
      }
      // never pure black
      function lift(c) { if (Math.max(c.r, c.g, c.b) < 0.0015) { c.r += 0.0005; c.g += 0.0009; c.b += 0.0014; } return c; }
      function parseMood(m) {
        m = m || {};
        var o = {
          top: lift(colourOf(m.top, DEFAULT_MOOD.top)), bottom: lift(colourOf(m.bottom, DEFAULT_MOOD.bottom)),
          hor: lift(colourOf(m.horizon, DEFAULT_MOOD.horizon)), cool: colourOf(m.cool, DEFAULT_MOOD.cool),
          neon: colourOf(m.neon, DEFAULT_MOOD.neon)
        };
        // amber is the only warm light: the cool tint must stay cool, and the neon stays in the magenta to
        // violet family (blue at least as strong as green, never a warm orange or yellow)
        if (o.cool.r > o.cool.b) { var t = o.cool.r; o.cool.r = o.cool.b; o.cool.b = t; }
        if (o.neon.g > o.neon.b || o.neon.g > o.neon.r) o.neon.set(DEFAULT_MOOD.neon);
        return o;
      }

      // ---------------------------------------------------------------- shared uniforms
      var U = {
        uTime: { value: 0 }, uFlight: { value: 0 }, uManner: { value: 0 }, uOpen: { value: reduced ? 1 : 0 },
        uFocus: { value: 40 }, uBlurK: { value: 12 }, uCap: { value: 48 }, uBase: { value: 2.3 }, uKeep: { value: 6.2 },
        uRes: { value: 1 }, uGain: { value: 1 }, uAspect: { value: width / height }, uBinSize: { value: BIN },
        uScreen: { value: new THREE.Vector2(1, 1) }, uFog: { value: new THREE.Vector2(80, 270) },
        uOffA: { value: new THREE.Vector3() }, uOffB: { value: new THREE.Vector3() },
        uCool: { value: new THREE.Color(1, 1, 1) }, uPointer: { value: new THREE.Vector3() }, uRow: { value: new THREE.Vector3() },
        uAxis: { value: new THREE.Vector3(0, 7, 0) }, uCamF: { value: 0 }, uLie: { value: 0 },
        uLieBox: { value: new THREE.Vector4(-1, 1, 0, 1) }, uLieZ: { value: 0 },
        uFlyA: { value: new THREE.Vector3(0, 8, 40) }, uFlyB: { value: new THREE.Vector3(0, 5, -180) },
        uGA: { value: null }, uGB: { value: null }, uMA: { value: null }, uMB: { value: null },
        uVig: { value: high ? 0 : 1 },
        uZen: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() },
        uFloor: { value: new THREE.Color() }, uCore: { value: new THREE.Color() }, uRim: { value: new THREE.Color() },
        uNeon: { value: new THREE.Color() }, uCity: { value: 0.6 }, uLive: { value: 0 },
        uFocusScr: { value: new THREE.Vector3(0, 0, 0) }
      };

      // ---------------------------------------------------------------- the pool of points
      var pointGeo = new THREE.BufferGeometry();
      var mirrorGeo = new THREE.BufferGeometry();
      // the mirror draws an even share of the points (they are sorted, so every k-th point is an even sample)
      var mirrorShare = high ? 0.4 : 0.3;
      var mirrorCount = Math.floor(N * mirrorShare);
      var mirrorIndex = new Uint32Array(mirrorCount);
      for (var mi = 0; mi < mirrorCount; mi++) mirrorIndex[mi] = Math.min(N - 1, Math.floor(mi / mirrorShare));
      mirrorGeo.setIndex(new THREE.BufferAttribute(mirrorIndex, 1));
      // fixed bounds: the buffers are released once uploaded and the points move on the graphics card anyway
      pointGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
      mirrorGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);

      function pointMaterial(mirror) {
        var u = {};
        for (var k in U) u[k] = U[k];
        u.uMirror = { value: mirror ? 1 : 0 };
        return new THREE.ShaderMaterial({
          uniforms: u, vertexShader: POINT_VS, fragmentShader: POINT_FS,
          transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending
        });
      }
      var points = new THREE.Points(pointGeo, pointMaterial(false));
      points.frustumCulled = false; points.renderOrder = 3;
      var mirrorPoints = new THREE.Points(mirrorGeo, pointMaterial(true));
      mirrorPoints.frustumCulled = false; mirrorPoints.renderOrder = 1;
      world.add(points, mirrorPoints);

      // ---------------------------------------------------------------- sky
      var sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.ShaderMaterial({
        uniforms: { uZen: U.uZen, uMid: U.uMid, uHor: U.uHor, uVig: U.uVig, uScreen: U.uScreen },
        side: THREE.BackSide, depthWrite: false, depthTest: false,
        vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: [SKY_GLSL, VIG_GLSL, 'varying vec3 vDir;',
          'void main() { gl_FragColor = vec4(skyCol(normalize(vDir)) * vignette(), 1.0);',
          '#include <tonemapping_fragment>', '#include <colorspace_fragment>', '}'].join('\n')
      }));
      sky.renderOrder = -10; sky.frustumCulled = false;
      world.add(sky);

      // ---------------------------------------------------------------- the floor: dark wet stone over the mirror image
      var floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2).translate(0, -0.03, 0), new THREE.ShaderMaterial({
        uniforms: { uZen: U.uZen, uMid: U.uMid, uHor: U.uHor, uFloor: U.uFloor, uVig: U.uVig, uScreen: U.uScreen },
        transparent: true, depthWrite: false,
        vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: [SKY_GLSL, VIG_GLSL, NOISE_GLSL, 'uniform vec3 uFloor; varying vec3 vW;',
          'void main() {',
          '  vec3 toP = vW - cameraPosition; float dist = length(toP); vec3 v = toP / dist;',
          '  float graz = 1.0 - abs(v.y);',
          '  float n = vnoise(vW.xz * 0.05) * 0.55 + vnoise(vW.xz * 0.21) * 0.3 + vnoise(vW.xz * 0.9) * 0.15;',
          '  float wet = smoothstep(0.38, 0.62, n);',
          '  float refl = clamp(0.22 + 0.5 * pow(graz, 4.0) + 0.38 * wet, 0.15, 0.88);',
          '  vec3 c = uFloor * (0.6 + 0.8 * n) + uHor * 0.35 * pow(graz, 10.0);',
          '  float fog = smoothstep(140.0, 420.0, dist);',
          '  c = mix(c, skyCol(normalize(vec3(v.x, min(v.y, -0.001), v.z))), fog);',
          '  float alpha = mix(1.0 - refl, 1.0, fog);',
          '  gl_FragColor = vec4(c * vignette(), alpha);',
          '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>',
          '}'].join('\n')
      }));
      floor.renderOrder = 2; floor.frustumCulled = false;
      world.add(floor);

      // ---------------------------------------------------------------- the city: dark towers along the whole route
      // Rows of towers stand on both sides of the route, at least 115 m from its centre line and up to about 260 m
      // out: open beside each scene (a square), dense between two scenes (the avenue), with cross streets as
      // gaps. One box per tower, all in one instanced draw (and one more for their mirror image in the wet floor).
      // Their faces are dark glass with a regular grid of window panes, about one in ten lit at one of two levels,
      // slowly changing; a few towers carry a neon sign. They take the mood's cool tint and its neon colour, sink
      // into the horizon haze with distance, show only their panes' average where a pane would be smaller than a
      // few pixels or the camera blur is strong, and are darkest where the camera's focus is.
      var city = null, cityMirror = null, rain = null;
      (function buildCity() {
        var rand = makeRand(0x5c17a);
        var zFront = 300, zBack = -(NS - 1) * SPACING - 300;
        // cross streets: the same for both sides, so they cross the avenue
        var streets = [];
        for (var zs = zFront; zs > zBack; zs -= 70 + rand() * 50) streets.push(zs);
        streets.push(zBack);
        var list = [];
        var rows = high ? 3 : 2;
        for (var side = -1; side <= 1; side += 2) {
          for (var row = 0; row < rows; row++) {
            for (var si = 0; si + 1 < streets.length; si++) {
              var za = streets[si] - 7, zb = streets[si + 1] + 7;
              var z = za;
              while (z - zb > 10) {
                var len = Math.min(z - zb, 14 + rand() * 24);
                if (z - len - zb < 10) len = z - zb;
                var zc = z - len / 2;
                z -= len;
                // the nearest scene: beside it the near row gives way to an open square
                var ks = Math.min(NS - 1, Math.max(0, Math.round(-zc / SPACING)));
                var dz = Math.abs(zc + ks * SPACING);
                var square = dz < 85 && zc < 60 && zc > -(NS - 1) * SPACING - 60;
                if (square && row === 0) continue;
                if (!high && rand() < 0.15) continue;
                var inner = [116, 158, 204][row] + rand() * 10 + (square && row === 1 ? 8 : 0);
                var w = row === 0 ? 16 + rand() * 18 : 20 + rand() * 22;
                w = Math.min(w, 260 - inner);
                var h = row === 0 ? 28 + rand() * 36 : row === 1 ? 48 + rand() * 62 : 78 + rand() * 82;
                if (square) h *= 0.8;
                var gap = 1.5 + rand() * 2.5;
                list.push(side * (inner + w / 2), zc, w, Math.max(6, len - gap), h, rand(), row, side);
              }
            }
          }
        }
        var nT = list.length / 8;
        var geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
        var info = new Float32Array(nT * 4);
        var cityMat = function (mirror) {
          return new THREE.ShaderMaterial({
            uniforms: {
              uZen: U.uZen, uMid: U.uMid, uHor: U.uHor, uCool: U.uCool, uNeon: U.uNeon, uCore: U.uCore,
              uTime: U.uTime, uCity: U.uCity, uLive: U.uLive, uOpen: U.uOpen, uFocus: U.uFocus, uBlurK: U.uBlurK,
              uFocusScr: U.uFocusScr, uVig: U.uVig, uScreen: U.uScreen, uMirror: { value: mirror ? 1 : 0 }
            },
            defines: high ? {} : { CITY_LOW: 1 },
            vertexShader: TOWER_VS, fragmentShader: TOWER_FS,
            side: mirror ? THREE.BackSide : THREE.FrontSide,
            transparent: !!mirror, depthWrite: !mirror, blending: mirror ? THREE.AdditiveBlending : THREE.NormalBlending
          });
        };
        city = new THREE.InstancedMesh(geo, cityMat(false), nT);
        var m4 = new THREE.Matrix4();
        for (var t = 0; t < nT; t++) {
          var o = t * 8;
          m4.makeScale(list[o + 2], list[o + 4], list[o + 3]);
          m4.setPosition(list[o], 0, list[o + 1]);
          city.setMatrixAt(t, m4);
          info[t * 4] = list[o + 5] * 997.0 % 1 * 100;
          info[t * 4 + 1] = list[o + 6];
          info[t * 4 + 2] = list[o + 7];
          info[t * 4 + 3] = list[o + 5];
        }
        geo.setAttribute('aT', new THREE.InstancedBufferAttribute(info, 4));
        city.frustumCulled = false;
        city.renderOrder = 0;
        world.add(city);
        // the mirror image is only worth its cost on high detail
        if (high) {
          cityMirror = new THREE.InstancedMesh(geo, cityMat(true), nT);
          cityMirror.instanceMatrix = city.instanceMatrix;
          cityMirror.frustumCulled = false;
          cityMirror.renderOrder = 0.4;
          world.add(cityMirror);
        }
        city.userData.count = nT;
      })();

      // light rain: thin streaks in a box that travels with the camera; high detail only, never with reduced motion
      if (high && !reduced) (function () {
        var RN = 1800, rr = makeRand(0x7a1d);
        var rp = new Float32Array(RN * 2 * 3), ra = new Float32Array(RN * 2 * 4);
        for (var i = 0; i < RN; i++) {
          var x = rr(), y = rr(), z = rr(), sp = rr();
          for (var e = 0; e < 2; e++) {
            var v = i * 2 + e;
            rp[v * 3 + 1] = e;
            ra[v * 4] = x; ra[v * 4 + 1] = y; ra[v * 4 + 2] = z; ra[v * 4 + 3] = sp;
          }
        }
        var g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(rp, 3));
        g.setAttribute('aR', new THREE.BufferAttribute(ra, 4));
        g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
        rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({
          uniforms: { uTime: U.uTime, uCool: U.uCool, uCity: U.uCity, uVig: U.uVig, uScreen: U.uScreen },
          vertexShader: RAIN_VS, fragmentShader: RAIN_FS,
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
        }));
        rain.frustumCulled = false; rain.renderOrder = 9;
        world.add(rain);
      })();

      // ---------------------------------------------------------------- lane lines for the flights
      // During a flight the floor of the avenue carries lines of cool light that run from where the camera
      // starts and close in on the next scene, with dashes like lane markings and a few lights travelling
      // along them like traffic. One flat quad laid over the street, drawn only while flying.
      var laneP = new THREE.Vector3(), laneL = new THREE.Vector3();
      var lanes = (function () {
        var g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.5);
        var m = new THREE.ShaderMaterial({
          uniforms: {
            uS: { value: new THREE.Vector3() }, uT: { value: new THREE.Vector3() }, uAmt: { value: 0 },
            uF: { value: 0 }, uCool: U.uCool, uVig: U.uVig, uScreen: U.uScreen
          },
          vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
          fragmentShader: [
            VIG_GLSL,
            'uniform vec3 uS; uniform vec3 uT; uniform float uAmt; uniform float uF; uniform vec3 uCool;',
            'varying vec3 vW;',
            'void main() {',
            '  float L = uS.z - uT.z;',
            '  float s = clamp((uS.z - vW.z) / L, 0.0, 1.0);',
            // the lanes close in on the next scene: 7 m apart where the flight starts, about 1.2 m at the end
            '  float hw = mix(1.0, 0.17, s);',
            '  float cx = mix(uS.x, uT.x, s);',
            '  float q = (vW.x - cx) / (7.0 * hw);',
            '  float li = floor(q + 0.5);',
            '  if (abs(li) > 4.0) discard;',
            '  float dq = abs(q - li) * 7.0 * hw;',                 // metres from the line
            '  float aw = fwidth(vW.x) * 1.2 + 0.001;',
            '  float wid = 0.09 + 0.05 * (1.0 - s);',
            '  float line = 1.0 - smoothstep(wid, wid + aw, dq);',
            // the middle lane is left free, so nothing runs straight under the eye
            '  if (li == 0.0) line *= 0.25;',
            '  float dash = smoothstep(0.0, 0.08, fract(vW.z / 9.0)) * (1.0 - smoothstep(0.58, 0.66, fract(vW.z / 9.0)));',
            '  float dz = fwidth(vW.z) / 9.0;',
            '  dash = mix(dash, 0.6, smoothstep(0.08, 0.3, dz));',
            // lights running along the lanes, ahead of the camera
            '  float run = fract(uF * 1.4 + li * 0.137 + 0.31);',
            '  float pz = mix(uS.z, uT.z, run);',
            '  float pulse = exp(-pow((vW.z - pz) / 6.0, 2.0)) * 2.2;',
            '  float ends = smoothstep(0.0, 0.05, s) * (1.0 - smoothstep(0.82, 1.0, s));',
            '  float a = line * (0.22 * dash + pulse) * ends * uAmt;',
            '  gl_FragColor = vec4(uCool * a * vignette(), 1.0);',
            '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>',
            '}'].join('\n'),
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
        });
        var mesh = new THREE.Mesh(g, m);
        mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.visible = false;
        world.add(mesh);
        return mesh;
      })();

      // the lights groups of the scenes, mirrored under the floor
      var mirrorRoot = new THREE.Group();
      world.add(mirrorRoot);
      var MIRROR_Y = new THREE.Matrix4().makeScale(1, -1, 1);

      // ---------------------------------------------------------------- dark cores for scene solids
      // Far out of focus a core gives way in a fine dither, so blurred discs are not cut by it; it sinks into
      // the floor as its scene leaves the stage, and melts into the sky with distance.
      var CORE_FS = [SKY_GLSL, VIG_GLSL,
        'uniform vec3 uCore; uniform vec3 uRim; uniform float uFocus; uniform float uBlurK; uniform float uPresence; uniform float uCut;',
        'varying vec3 vW; varying vec3 vN;',
        'void main() {',
        '  vec3 toP = vW - cameraPosition; float dist = length(toP); vec3 v = toP / dist;',
        '  vec3 n = normalize(vN); if (dot(n, v) > 0.0) n = -n;',
        '  float rim = pow(1.0 - abs(dot(n, v)), 3.0);',
        '  vec3 c = uCore * (0.75 + 0.6 * max(n.y, 0.0)) + uRim * rim * 0.5;',
        '  float coc = uBlurK * abs(uFocus / dist - 1.0);',
        '  float melt = smoothstep(6.0, 26.0, coc);',
        '  vec2 fc = floor(gl_FragCoord.xy);',
        '  float dith = fract(sin(dot(fc, vec2(12.9898, 78.233))) * 43758.5453);',
        '  if (melt > 0.15 + 0.8 * dith) discard;',
        // a leaving or arriving solid sinks into the floor: everything above a level line is cut away, and it
        // turns fully dark while it goes (the mirror image is cut the same way below the floor)
        '  if (abs(vW.y) > uCut) discard;',
        '  c = mix(c, uCore * 0.6, melt);',
        '  c *= mix(0.45, 1.0, uPresence);',
        '  c = mix(c, skyCol(normalize(vec3(v.x, max(v.y, 0.0), v.z))), smoothstep(80.0, 330.0, dist));',
        '  gl_FragColor = vec4(c * vignette(), 1.0);',
        '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>',
        '}'].join('\n');
      var CORE_VS = 'varying vec3 vW; varying vec3 vN; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }';
      function makeCore() {
        return new THREE.ShaderMaterial({
          uniforms: { uZen: U.uZen, uMid: U.uMid, uHor: U.uHor, uCore: U.uCore, uRim: U.uRim, uFocus: U.uFocus, uBlurK: U.uBlurK,
            uVig: U.uVig, uScreen: U.uScreen, uPresence: { value: 1 }, uCut: { value: 1e5 } },
          vertexShader: CORE_VS, fragmentShader: CORE_FS, side: THREE.DoubleSide
        });
      }

      // ---------------------------------------------------------------- the row: halo, core, trail and their reflection
      var RN = 2 + TRAIL;
      var rowPos = new Float32Array(RN * 3), rowSize = new Float32Array(RN * 3), rowAlpha = new Float32Array(RN), rowKind = new Float32Array(RN);
      rowSize[0] = 1.3; rowSize[1] = 22; rowSize[2] = 40; rowKind[0] = 0;
      rowSize[3] = 0; rowSize[4] = 9; rowSize[5] = 9; rowKind[1] = 1;
      for (var ti = 0; ti < TRAIL; ti++) {
        var tf = 1 - ti / TRAIL;
        rowSize[(2 + ti) * 3] = 0.26 * tf + 0.06; rowSize[(2 + ti) * 3 + 1] = 2.5 + 3 * tf; rowSize[(2 + ti) * 3 + 2] = 5 + 9 * tf;
        rowKind[2 + ti] = 2;
      }
      var rowGeo = new THREE.BufferGeometry();
      rowGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
      var rowPosAttr = new THREE.BufferAttribute(rowPos, 3), rowAlphaAttr = new THREE.BufferAttribute(rowAlpha, 1);
      rowPosAttr.setUsage(THREE.DynamicDrawUsage); rowAlphaAttr.setUsage(THREE.DynamicDrawUsage);
      rowGeo.setAttribute('position', rowPosAttr);
      rowGeo.setAttribute('aSize', new THREE.BufferAttribute(rowSize, 3));
      rowGeo.setAttribute('aAlpha', rowAlphaAttr);
      rowGeo.setAttribute('aKind', new THREE.BufferAttribute(rowKind, 1));
      function rowMaterial(mirror) {
        return new THREE.ShaderMaterial({
          uniforms: { uRes: U.uRes, uScreen: U.uScreen, uVig: U.uVig, uMirror: { value: mirror ? 1 : 0 } },
          vertexShader: ROW_VS, fragmentShader: ROW_FS, transparent: true, depthWrite: false, depthTest: mirror,
          blending: THREE.AdditiveBlending
        });
      }
      var rowPoints = new THREE.Points(rowGeo, rowMaterial(false));
      rowPoints.frustumCulled = false; rowPoints.renderOrder = 8;
      var rowMirror = new THREE.Points(rowGeo, rowMaterial(true));
      rowMirror.frustumCulled = false; rowMirror.renderOrder = 1.6;
      world.add(rowPoints, rowMirror);

      // ---------------------------------------------------------------- glow and film finish
      var composer = null, bloom = null, finish = null;
      var floatOK = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
      if (!high && floatOK) {
        // Low detail: the light still adds up in a float buffer and is tone mapped once at the end, so colours
        // match high detail. This is the only full-screen pass on low detail.
        composer = new AD.EffectComposer(renderer, new THREE.WebGLRenderTarget(width * dpr, height * dpr, { type: THREE.HalfFloatType }));
        composer.setPixelRatio(dpr);
        composer.setSize(width, height);
        composer.addPass(new AD.RenderPass(world, camera));
        composer.addPass(new AD.OutputPass());
      }
      if (high) {
        composer = new AD.EffectComposer(renderer, new THREE.WebGLRenderTarget(width * dpr, height * dpr, { type: THREE.HalfFloatType, samples: 4 }));
        composer.setPixelRatio(dpr);
        composer.setSize(width, height);
        composer.addPass(new AD.RenderPass(world, camera));
        bloom = new AD.UnrealBloomPass(new THREE.Vector2(width, height), 0.55, 0.55, 0.7);
        composer.addPass(bloom);
        finish = new AD.ShaderPass({
          uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAspect: { value: width / height } },
          vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: [
            'uniform sampler2D tDiffuse; uniform float uTime; uniform float uAspect; varying vec2 vUv;',
            'float h12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }',
            'void main() {',
            '  vec2 d = vUv - 0.5;',
            '  vec2 da = d * vec2(uAspect, 1.0);',
            '  float r2 = dot(da, da);',
            '  float rim = smoothstep(0.9, 1.0, max(abs(d.x), abs(d.y)) * 2.0);',
            '  vec2 off = d * r2 * 0.0007 * rim;',             // a faint colour fringe, only in the outer edge of the frame
            '  vec3 c = vec3(texture2D(tDiffuse, vUv - off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + off).b);',
            '  float vig = smoothstep(1.05, 0.25, length(d * vec2(1.0, 0.95)) * 1.6);',
            '  c *= mix(0.4, 1.0, vig);',
            '  float n = h12(gl_FragCoord.xy + floor(uTime * 24.0) * vec2(37.0, 17.0)) - 0.5;',
            '  c += n * (0.0035 + 0.012 * c);',                    // a fine film grain
            '  gl_FragColor = vec4(max(c, 0.0), 1.0);',
            '}'
          ].join('\n')
        });
        composer.addPass(finish);
        composer.addPass(new AD.OutputPass());
      }

      function setSizes() {
        var k = height * dpr / 900;
        U.uRes.value = k;
        U.uBase.value = (high ? 2.3 : 3.1) * k;
        U.uCap.value = (high ? 48 : 24) * k;
        U.uKeep.value = (high ? 6.2 : 5.5) * k;
        U.uGain.value = high ? 1.0 : 1.3;
        U.uScreen.value.set(width * dpr, height * dpr);
        U.uAspect.value = width / height;
        if (finish) finish.uniforms.uAspect.value = width / height;
      }
      setSizes();

      // ---------------------------------------------------------------- scene records
      var DEFAULT_RESTS = [
        { u: 0.3, pos: [0, 9, 46], look: [0, 5, 0], tall: [0, 5, 0], fov: 44, blur: 10 },
        { u: 0.66, pos: [7, 7, 36], look: [0, 5, -2], tall: [0, 5, -2], fov: 44, blur: 10 }
      ];
      var recs = [];
      function makeRec(k, def) {
        var r = {
          k: k, def: def, built: false, stub: true, offZ: -SPACING * k,
          attrs: null, rests: null, rowFn: null, anchors: null, updateFn: null, disposeFn: null, failed: false,
          root: new THREE.Group(), solids: null, solidWrap: null, lights: null, pairs: [],
          gMat: new Float32Array(128), gVal: new Float32Array(32),
          focus: new THREE.Vector3(), focusSet: false, presence: 0, uNow: 0,
          leave: MANNERS[def.leave] !== undefined ? MANNERS[def.leave] : 0,
          // with leave 'fold': 1 lays the leaving sheet down flat on the street (0, the default, keeps it standing)
          lie: typeof def.foldLie === 'number' && def.foldLie === def.foldLie ? clamp01(def.foldLie) : 0,
          touch: typeof def.touch === 'number' ? clamp01(def.touch) : 1,
          mood: parseMood(def.mood), core: null, api: null,
          city: typeof def.city === 'number' && def.city === def.city ? clamp01(def.city) : 0.6,
          outSince: 0, prepared: false
        };
        for (var g = 0; g < 8; g++) {
          for (var j = 0; j < 16; j++) r.gMat[g * 16 + j] = (j % 5 === 0) ? 1 : 0;
          r.gVal[g * 4] = 1; r.gVal[g * 4 + 1] = 0.15; r.gVal[g * 4 + 2] = 1; r.gVal[g * 4 + 3] = 0;
        }
        r.root.position.z = r.offZ;
        r.root.visible = false;
        world.add(r.root);
        r.api = {
          presence: 0, quality: ctx.quality, reducedMotion: reduced,
          setGroup: function (i, m) {
            i = i | 0; if (i < 0 || i > 7 || !m) return;
            var e = m.elements || m;
            for (var j = 0; j < 16; j++) r.gMat[i * 16 + j] = e[j];
          },
          setBlend: function (i, v, soft) {
            i = i | 0; if (i < 0 || i > 7) return;
            r.gVal[i * 4] = clamp01(+v || 0);
            r.gVal[i * 4 + 1] = soft === undefined ? 0.15 : Math.min(1, Math.max(0.002, +soft || 0.002));
          },
          setFormed: function (i, v) { i = i | 0; if (i < 0 || i > 7) return; r.gVal[i * 4 + 2] = clamp01(+v || 0); },
          setFocus: function (x, y, z) { r.focus.set(x, y, z + r.offZ); r.focusSet = true; }
        };
        return r;
      }
      for (var k0 = 0; k0 < NS; k0++) recs.push(makeRec(k0, defs[k0]));

      // ---------------------------------------------------------------- building a scene
      // Scratch arrays that every build fills; the result is sorted and packed into the scene's own buffers.
      var bPos = new Float32Array(N * 3), bAlt = new Float32Array(N * 3);
      var bKind = new Uint8Array(N), bKindAlt = new Uint8Array(N), bDelay = new Float32Array(N);
      var bGroup = new Uint8Array(N), bSize = new Float32Array(N);
      var sortKeys = new Float64Array(N);
      var colOf = new Uint16Array(N), byCol = new Uint32Array(N), colCount = new Uint32Array(16385);
      function copyAlt() { bAlt.set(bPos); bKindAlt.set(bKind); }

      // Every point starts as thin dust over a wide field; a scene overwrites the points it uses.
      function fillDust(rand) {
        for (var i = 0; i < N; i++) {
          var a = rand() * Math.PI * 2, rr = 112 * Math.sqrt(rand()), y;
          if (rand() < 0.3) y = 0.05 + rand() * 0.25;
          else y = 0.4 + Math.pow(rand(), 2.2) * 30;
          bPos[i * 3] = Math.cos(a) * rr; bPos[i * 3 + 1] = y; bPos[i * 3 + 2] = Math.sin(a) * rr * 0.8 - 12;
          bAlt[i * 3] = NaN;
          bKind[i] = rand() < 0.06 ? 0 : 1; bKindAlt[i] = 255;
          bDelay[i] = 0; bGroup[i] = 0; bSize[i] = 0.45 + rand() * 0.7;
        }
      }

      function clampReach(arr, i3) {
        var x = arr[i3], y = arr[i3 + 1], z = arr[i3 + 2];
        if (!(x === x)) x = 0; if (!(y === y)) y = 0; if (!(z === z)) z = 0;
        if (y < 0) y = 0;
        var d2 = x * x + y * y + z * z;
        if (d2 > MAX_REACH * MAX_REACH) { var s = MAX_REACH / Math.sqrt(d2); x *= s; y *= s; z *= s; }
        arr[i3] = x; arr[i3 + 1] = y; arr[i3 + 2] = z;
      }

      // Points are sorted into columns from left to right and, inside a column, from low and near to high
      // and far. Point i of one scene and point i of the next then lie in the same part of the picture,
      // so a flight is a stream with a direction, not a cloud of crossing paths.
      function finishPoints(r) {
        var i, j;
        for (i = 0; i < N; i++) {
          var i3 = i * 3;
          if (!(bAlt[i3] === bAlt[i3])) { bAlt[i3] = bPos[i3]; bAlt[i3 + 1] = bPos[i3 + 1]; bAlt[i3 + 2] = bPos[i3 + 2]; }
          clampReach(bPos, i3); clampReach(bAlt, i3);
          if (bKind[i] > 3) bKind[i] = 1;
          if (bKindAlt[i] > 3) bKindAlt[i] = bKind[i];
          if (bGroup[i] > 7) bGroup[i] = 7;
        }
        var X = 524288;
        // left to right: a counting sort by column (16384 columns), which keeps points of one column in their
        // own order, so the result is the same as sorting by column and then by index, only much quicker
        colCount.fill(0);
        for (i = 0; i < N; i++) {
          var kx = Math.floor((bPos[i * 3] + 130) * 60);
          kx = kx < 0 ? 0 : kx > 16383 ? 16383 : kx;
          colOf[i] = kx; colCount[kx + 1]++;
        }
        for (j = 1; j <= 16384; j++) colCount[j] += colCount[j - 1];
        for (i = 0; i < N; i++) byCol[colCount[colOf[i]]++] = i;
        for (var b = 0; b < BINS; b++) {
          var s0 = b * BIN, s1 = s0 + BIN;
          for (j = s0; j < s1; j++) {
            i = byCol[j];
            var v = bPos[i * 3 + 1] - 0.6 * bPos[i * 3 + 2];
            var kv = Math.floor((v + 140) * 50);
            kv = kv < 0 ? 0 : kv > 16383 ? 16383 : kv;
            sortKeys[j] = kv * X + i;
          }
          sortKeys.subarray(s0, s1).sort();
        }
        var P = new Float32Array(N * 3), A = new Float32Array(N * 3), I = new Uint8Array(N * 4);
        for (j = 0; j < N; j++) {
          i = sortKeys[j] % X;
          var a3 = i * 3, o3 = j * 3, o4 = j * 4;
          P[o3] = bPos[a3]; P[o3 + 1] = bPos[a3 + 1]; P[o3 + 2] = bPos[a3 + 2];
          A[o3] = bAlt[a3]; A[o3 + 1] = bAlt[a3 + 1]; A[o3 + 2] = bAlt[a3 + 2];
          I[o4] = bKind[i] + 4 * bKindAlt[i];
          I[o4 + 1] = bGroup[i];
          var sz = bSize[i]; sz = sz === sz ? sz : 1;
          I[o4 + 2] = Math.max(0, Math.min(255, Math.round(sz * 80)));
          var dl = bDelay[i]; dl = dl === dl ? dl : 0;
          I[o4 + 3] = Math.max(0, Math.min(255, Math.round(dl * 255)));
        }
        // the page keeps no copy once the graphics card has the buffers
        function release() { this.array = null; }
        r.bytes = P.byteLength + A.byteLength + I.byteLength;
        r.attrs = {
          pos: new THREE.BufferAttribute(P, 3).onUpload(release),
          alt: new THREE.BufferAttribute(A, 3).onUpload(release),
          info: new THREE.BufferAttribute(I, 4).onUpload(release)
        };
      }

      function cleanRests(k, cam) {
        var list = [];
        if (Array.isArray(cam)) {
          for (var i = 0; i < cam.length && list.length < 6; i++) {
            var c = cam[i];
            if (!c || !c.pos || !c.look) continue;
            var u = +c.u; if (!(u >= 0)) continue;
            var lo = k === 0 ? 0 : 0.12, hi = k === NS - 1 ? 1 : 0.8;
            u = Math.min(hi, Math.max(lo, u));
            var tall = c.tall || c.look;
            list.push({ u: u, pos: [+c.pos[0], +c.pos[1], +c.pos[2]], look: [+c.look[0], +c.look[1], +c.look[2]],
              tall: [+tall[0], +tall[1], +tall[2]], fov: +c.fov || 44, blur: c.blur === undefined ? 12 : Math.max(0, +c.blur) });
          }
        }
        list.sort(function (a, b) { return a.u - b.u; });
        for (var j = list.length - 1; j > 0; j--) if (list[j].u - list[j - 1].u < 0.01) list.splice(j, 1);
        return list.length ? list : DEFAULT_RESTS;
      }

      function stubScene() {
        return {
          camera: DEFAULT_RESTS,
          row: function (u, time, out) { out[0] = 0; out[1] = 5 + 0.3 * Math.sin(time * 0.7); out[2] = 0; },
          update: function (u, time, api) { api.setFormed(0, 0.35); }
        };
      }

      function adopt(r, out) {
        r.rests = cleanRests(r.k, out.camera);
        r.rowFn = typeof out.row === 'function' ? out.row : null;
        r.anchors = out.anchors && typeof out.anchors === 'object' ? out.anchors : null;
        r.updateFn = typeof out.update === 'function' ? out.update : null;
        r.disposeFn = typeof out.dispose === 'function' ? out.dispose : null;
        if (out.solids && out.solids.isObject3D) {
          // the solids hang in a group of the engine's own, which is switched off while they are fully dissolved
          r.solids = out.solids; r.solidWrap = new THREE.Group(); r.solidWrap.add(out.solids); r.root.add(r.solidWrap);
          // their height, for sinking them into the floor; other materials than the dark core are cut by two
          // level planes, which keep only what lies between minus and plus the cut height
          var sb = new THREE.Box3().setFromObject(out.solids);
          r.solidLo = isFinite(sb.min.y) ? Math.max(0, sb.min.y) : 0;
          r.solidHi = isFinite(sb.max.y) ? Math.max(r.solidLo + 0.5, sb.max.y) : 20;
          r.clip = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e5), new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e5)];
          out.solids.traverse(function (o) {
            if (!o.material) return;
            var mats = Array.isArray(o.material) ? o.material : [o.material];
            for (var m = 0; m < mats.length; m++) if (mats[m] && mats[m] !== r.core && !mats[m].clippingPlanes) mats[m].clippingPlanes = r.clip;
          });
          // on high detail the solids are mirrored too (a few per scene), so the reflection hides what they hide
          var mirrored = 0;
          if (high) out.solids.traverse(function (o) {
            if (!o.isMesh || mirrored >= 6) return;
            mirrored++;
            var twin = new THREE.Mesh(o.geometry, o.material);
            twin.matrixAutoUpdate = false; twin.matrixWorldAutoUpdate = false;
            twin.renderOrder = 0.5; twin.frustumCulled = false; twin.visible = false;
            mirrorRoot.add(twin);
            r.pairs.push(o, twin);
          });
        }
        if (out.lights && out.lights.isObject3D) {
          r.lights = out.lights; r.root.add(out.lights);
          out.lights.traverse(function (o) {
            if (!(o.isMesh || o.isLine || o.isPoints)) return;
            var mats = Array.isArray(o.material) ? o.material : [o.material];
            for (var m = 0; m < mats.length; m++) if (mats[m]) { mats[m].transparent = true; mats[m].depthWrite = false; }
            if (o.renderOrder === 0) o.renderOrder = 4;
            var twin = o.clone(false);
            twin.matrixAutoUpdate = false; twin.matrixWorldAutoUpdate = false;
            twin.renderOrder = 1.5; twin.frustumCulled = false; twin.visible = false;
            mirrorRoot.add(twin);
            r.pairs.push(o, twin);
          });
        }
      }

      // The box of a scene's upright picture, for a sheet that lies down (foldLie): the points whose home stands
      // in the plane the last camera rest looks at (within 2 m), above the floor and not dim; their x and y from
      // the 1st to the 99th hundredth, so a few stray points do not widen it. [x0, x1, y0, y1, plane z], or null.
      function pictureBox(r) {
        var rs = r.rests || DEFAULT_RESTS, lz = rs[rs.length - 1].look[2];
        var HB = 960, hx = new Uint32Array(HB), hy = new Uint32Array(HB), n = 0;
        for (var i = 0; i < N; i++) {
          var x = bPos[i * 3], y = bPos[i * 3 + 1], z = bPos[i * 3 + 2];
          if (Math.abs(z - lz) > 2 || y < 0.5 || bKind[i] === 1) continue;
          hx[Math.max(0, Math.min(HB - 1, Math.floor((x + 120) * 4)))]++;
          hy[Math.max(0, Math.min(HB - 1, Math.floor((y + 120) * 4)))]++;
          n++;
        }
        if (n < 200) return null;
        function at(h, q) { var want = n * q, c = 0; for (var b = 0; b < HB; b++) { c += h[b]; if (c >= want) return b / 4 - 120; } return 120; }
        var box = [at(hx, 0.01), at(hx, 0.99) + 0.25, at(hy, 0.01), at(hy, 0.99) + 0.25, lz];
        if (box[1] - box[0] < 1 || box[3] - box[2] < 1) return null;
        return box;
      }

      function buildScene(k) {
        var r = recs[k];
        if (!r || r.built) return;
        r.built = true;
        var def = r.def;
        var seed = hashStr(String(def.id || ('scene' + k)));
        fillDust(makeRand(seed ^ 0x5bd1e995));
        var out = null;
        if (!def.stub && typeof def.build === 'function') {
          r.core = makeCore();
          var bctx = {
            count: N, pos: bPos, alt: bAlt, kind: bKind, kindAlt: bKindAlt, delay: bDelay, group: bGroup, size: bSize,
            rand: makeRand(seed), copyAlt: copyAlt, THREE: THREE, addons: AD, quality: ctx.quality,
            aspect: width / height, reducedMotion: reduced, core: r.core
          };
          try { out = def.build(bctx); }
          catch (err) {
            console.error('The scene "' + def.id + '" could not be built and stands in as dust.', err);
            out = null;
            fillDust(makeRand(seed ^ 0x5bd1e995));
          }
        }
        if (!out || typeof out !== 'object') { out = stubScene(); r.stub = true; } else r.stub = false;
        finishPoints(r);
        adopt(r, out);
        r.lieBox = r.lie > 0 && !r.stub ? pictureBox(r) : null;
      }

      // A quick first look at a scene that is not built yet: it is built once with very few points, only to learn
      // its camera rests, and everything it made is thrown away. So the camera curve and the page's list of
      // rests are right from the start, for every scene.
      var PROBE_N = 1500;
      var qPos = new Float32Array(PROBE_N * 3), qAlt = new Float32Array(PROBE_N * 3);
      var qKind = new Uint8Array(PROBE_N), qKindAlt = new Uint8Array(PROBE_N), qDelay = new Float32Array(PROBE_N);
      var qGroup = new Uint8Array(PROBE_N), qSize = new Float32Array(PROBE_N);
      function probeRests(r) {
        if (r.rests) return;
        var def = r.def, out = null, core = null;
        if (!def.stub && typeof def.build === 'function') {
          core = makeCore();
          try {
            out = def.build({
              count: PROBE_N, pos: qPos, alt: qAlt, kind: qKind, kindAlt: qKindAlt, delay: qDelay, group: qGroup, size: qSize,
              rand: makeRand(hashStr(String(def.id || ('scene' + r.k)))),
              copyAlt: function () { qAlt.set(qPos); qKindAlt.set(qKind); },
              THREE: THREE, addons: AD, quality: ctx.quality, aspect: width / height, reducedMotion: reduced, core: core
            });
          } catch (err) { out = null; }
        }
        r.rests = cleanRests(r.k, out && out.camera);
        if (out && typeof out === 'object') {
          if (typeof out.dispose === 'function') { try { out.dispose(); } catch (e) { /* thrown away anyway */ } }
          var geos = [], mats = [], texs = [];
          [out.solids, out.lights].forEach(function (g) {
            if (!g || !g.isObject3D) return;
            g.traverse(function (o) {
              if (o.geometry && geos.indexOf(o.geometry) < 0) geos.push(o.geometry);
              var ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
              for (var m = 0; m < ms.length; m++) if (ms[m] && mats.indexOf(ms[m]) < 0) mats.push(ms[m]);
            });
          });
          for (var i = 0; i < mats.length; i++) texturesOf(mats[i], texs);
          for (i = 0; i < geos.length; i++) geos[i].dispose();
          for (i = 0; i < mats.length; i++) mats[i].dispose();
          for (i = 0; i < texs.length; i++) texs[i].dispose();
        }
        if (core) core.dispose();
      }

      // Uploading a new scene's buffers in idle time, so that the first frame that needs them does not wait.
      var upGeo = new THREE.BufferGeometry();
      upGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
      var upPoints = new THREE.Points(upGeo, new THREE.ShaderMaterial({
        vertexShader: 'attribute vec3 aAlt; attribute vec4 aInfo; void main() { gl_Position = vec4(2.0 + aAlt.x * 0.0 + aInfo.x * 0.0 + position.x * 0.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; }',
        fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }'
      }));
      upPoints.frustumCulled = false;
      var upScene = new THREE.Scene();
      upScene.add(upPoints);
      var upTarget = new THREE.WebGLRenderTarget(1, 1);
      // a built scene's textures are uploaded and its materials compiled before it first comes on stage
      function texturesOf(m, seen) {
        var key, v;
        for (key in m) { v = m[key]; if (v && v.isTexture && seen.indexOf(v) < 0) seen.push(v); }
        if (m.uniforms) {
          for (key in m.uniforms) {
            v = m.uniforms[key] && m.uniforms[key].value;
            if (v && v.isTexture && seen.indexOf(v) < 0) seen.push(v);
            else if (Array.isArray(v)) for (var i = 0; i < v.length; i++) if (v[i] && v[i].isTexture && seen.indexOf(v[i]) < 0) seen.push(v[i]);
          }
        }
      }
      // Every texture of the scene is uploaded, and every solid and light is drawn once into a tiny hidden target,
      // shown and not left out for being off screen: so their shapes are uploaded and their materials compiled
      // exactly as the real frame needs them (clipping included), and the scene's first frame on stage does not
      // wait. With a budget (milliseconds) the work stops once the budget is spent and goes on at the next call;
      // without one it is done in one go. Afterwards each object gets back its own visibility.
      var WARM_LAYER = 31, WARM_BATCH = 6;
      function prepare(r, budget) {
        if (!r || r.prepared || !r.built) return;
        var t0 = performance.now(), lim = budget || 1e9, i;
        if (!r.warmList) {
          var seen = [], list = [];
          r.root.traverse(function (o) {
            if (o.isMesh || o.isPoints || o.isLine || o.isSprite) list.push(o);
            if (!o.material) return;
            var mats = Array.isArray(o.material) ? o.material : [o.material];
            for (var m = 0; m < mats.length; m++) if (mats[m]) texturesOf(mats[m], seen);
          });
          r.warmTex = seen; r.warmList = list; r.warmTexAt = 0; r.warmAt = 0;
        }
        while (r.warmTexAt < r.warmTex.length && performance.now() - t0 < lim) {
          var tx = r.warmTex[r.warmTexAt++];
          try { if (tx.image || tx.isRenderTargetTexture) renderer.initTexture(tx); }
          catch (err) { /* a texture that is not ready yet is uploaded when first drawn */ }
        }
        if (r.warmAt < r.warmList.length && performance.now() - t0 < lim) {
          // only the objects of the current batch carry the camera's layer for this, so a batch is drawn alone
          var objs = [], flags = [];
          r.root.traverse(function (o) { objs.push(o); flags.push(o.visible, o.frustumCulled); o.visible = true; o.frustumCulled = false; });
          var camMask = camera.layers.mask, prev = renderer.getRenderTarget();
          camera.layers.set(WARM_LAYER);
          renderer.setRenderTarget(upTarget);
          while (r.warmAt < r.warmList.length && performance.now() - t0 < lim) {
            var a0 = r.warmAt, a1 = Math.min(r.warmList.length, a0 + WARM_BATCH), masks = [];
            for (i = a0; i < a1; i++) { masks.push(r.warmList[i].layers.mask); r.warmList[i].layers.enable(WARM_LAYER); }
            try { renderer.render(r.root, camera); } catch (err) { /* whatever is not ready yet is done when first drawn */ }
            for (i = a0; i < a1; i++) r.warmList[i].layers.mask = masks[i - a0];
            r.warmAt = a1;
          }
          renderer.setRenderTarget(prev);
          camera.layers.mask = camMask;
          for (var j = 0; j < objs.length; j++) { objs[j].visible = flags[j * 2]; objs[j].frustumCulled = flags[j * 2 + 1]; }
        }
        if (r.warmTexAt >= r.warmTex.length && r.warmAt >= r.warmList.length) {
          r.prepared = true; r.warmTex = null; r.warmList = null;
        }
      }
      // Freeing a scene that is far from the camera: its point buffers on the graphics card, its solids, lights
      // and textures. Its camera rests are kept, so the camera curve does not change; it is built again in idle
      // time once the camera comes near.
      var freeGeo = new THREE.BufferGeometry();
      freeGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
      var freeScene = new THREE.Scene();
      var freePts = new THREE.Points(freeGeo, upPoints.material);
      freePts.frustumCulled = false;
      freeScene.add(freePts);
      function freeRec(r) {
        if (!r.built || r === recs[curA] || r === recs[curB]) return;
        if (r.disposeFn) { try { r.disposeFn(); } catch (e) { /* the scene is going away anyway */ } }
        for (var q = 0; q < r.pairs.length; q += 2) mirrorRoot.remove(r.pairs[q + 1]);
        r.pairs.length = 0;
        var geos = [], mats = [], texs = [];
        r.root.traverse(function (o) {
          if (o.geometry && geos.indexOf(o.geometry) < 0) geos.push(o.geometry);
          if (o.material) {
            var ms = Array.isArray(o.material) ? o.material : [o.material];
            for (var m = 0; m < ms.length; m++) if (ms[m] && mats.indexOf(ms[m]) < 0) mats.push(ms[m]);
          }
        });
        if (r.core && mats.indexOf(r.core) < 0) mats.push(r.core);
        for (var i = 0; i < mats.length; i++) texturesOf(mats[i], texs);
        for (i = 0; i < geos.length; i++) geos[i].dispose();
        for (i = 0; i < mats.length; i++) mats[i].dispose();
        for (i = 0; i < texs.length; i++) texs[i].dispose();
        while (r.root.children.length) r.root.remove(r.root.children[0]);
        if (r.attrs) {
          if (r.attrs.pos.array === null) {
            // uploaded: drawing them once more in a tiny target registers them, then the geometry lets them go
            freeGeo.setAttribute('position', r.attrs.pos); freeGeo.setAttribute('aAlt', r.attrs.alt); freeGeo.setAttribute('aInfo', r.attrs.info);
            freeGeo.setDrawRange(0, 1);
            var prev = renderer.getRenderTarget();
            renderer.setRenderTarget(upTarget);
            renderer.render(freeScene, camera);
            renderer.setRenderTarget(prev);
            freeGeo.dispose();
            freeGeo.deleteAttribute('position'); freeGeo.deleteAttribute('aAlt'); freeGeo.deleteAttribute('aInfo');
          }
        }
        r.attrs = null; r.built = false; r.prepared = false; r.stub = true; r.warmList = null; r.warmTex = null;
        r.solids = null; r.solidWrap = null; r.lights = null; r.core = null; r.clip = null;
        r.rowFn = null; r.anchors = null; r.updateFn = null; r.disposeFn = null;
        r.root.visible = false;
        r.bytes = 0;
      }
      // a scene the visitor has left behind, out of reach for a few seconds, is freed; scenes ahead stay ready
      function freeFar() {
        var now = performance.now(), k0 = keepFrom();
        for (var k = 0; k < NS; k++) {
          var r = recs[k];
          if (!r.built || k >= k0) { r.outSince = 0; continue; }
          if (!r.outSince) { r.outSince = now; continue; }
          if (now - r.outSince > FREE_AFTER) { freeRec(r); r.outSince = 0; }
        }
      }
      function warm(r) {
        prepare(r);
        upload(r);
      }
      // the scene's point buffers go to the graphics card (drawn once into the tiny target)
      function upload(r) {
        if (!r || !r.attrs || !r.attrs.pos.array) return;
        upGeo.setAttribute('position', r.attrs.pos); upGeo.setAttribute('aAlt', r.attrs.alt); upGeo.setAttribute('aInfo', r.attrs.info);
        upGeo.setDrawRange(0, 1);
        var prev = renderer.getRenderTarget();
        renderer.setRenderTarget(upTarget);
        renderer.render(upScene, camera);
        renderer.setRenderTarget(prev);
      }

      // ---------------------------------------------------------------- the camera curve through every scene
      var KMAX = NS * 7 + 2;
      // per scene: where the flight out of it starts (the hold) and the first rest's look target (the subject)
      var HOLD_U = 0.86, HOLD_DZ = 5;
      var holdPos = new Float64Array(NS * 3), holdLook = new Float64Array(NS * 3), subj = new Float64Array(NS * 3), firstU = new Float64Array(NS);
      var K = [];
      for (var kk = 0; kk < KMAX; kk++) {
        K.push({ p: 0, pos: new Float64Array(3), look: new Float64Array(3), mp: new Float64Array(3), ml: new Float64Array(3),
          sp: 0, sl: 0, fov: 44, blur: 12, hold: false });
      }
      var nKeys = 0;
      function tallFactor() { return clamp01((1.3 - width / height) / 0.6); }
      function rebuildKeys() {
        var tf = tallFactor(), i, a;
        nKeys = 0;
        for (var k = 0; k < NS; k++) {
          var r = recs[k], rests = r.rests || DEFAULT_RESTS;
          for (i = 0; i < rests.length && nKeys < KMAX; i++) {
            var R = rests[i], key = K[nKeys++];
            key.p = k + R.u;
            for (a = 0; a < 3; a++) {
              key.pos[a] = R.pos[a];
              key.look[a] = R.look[a] + (R.tall[a] - R.look[a]) * tf;
            }
            key.pos[2] += r.offZ; key.look[2] += r.offZ;
            key.fov = R.fov; key.blur = R.blur; key.hold = false;
            if (i === 0) {
              firstU[k] = R.u;
              subj[k * 3] = key.look[0]; subj[k * 3 + 1] = key.look[1]; subj[k * 3 + 2] = key.look[2];
            }
          }
          // the flight out starts with a hold: the look stays on the scene while the camera eases along -z,
          // so the visitor watches the scene come apart
          if (k < NS - 1 && nKeys < KMAX && nKeys > 0) {
            var L = K[nKeys - 1], H = K[nKeys++];
            H.p = k + HOLD_U;
            for (a = 0; a < 3; a++) { H.pos[a] = L.pos[a]; H.look[a] = L.look[a]; }
            // never closer than two thirds of the way to the look target, so a close view does not pass it
            H.pos[2] -= Math.min(HOLD_DZ, 0.35 * Math.max(0, L.pos[2] - L.look[2]));
            H.fov = L.fov; H.blur = L.blur; H.hold = true;
            holdPos[k * 3] = H.pos[0]; holdPos[k * 3 + 1] = H.pos[1]; holdPos[k * 3 + 2] = H.pos[2];
            holdLook[k * 3] = H.look[0]; holdLook[k * 3 + 1] = H.look[1]; holdLook[k * 3 + 2] = H.look[2];
          }
        }
        // parameters by distance along the path, so that short and long stretches both stay smooth
        K[0].sp = 0; K[0].sl = 0;
        for (i = 1; i < nKeys; i++) {
          var dp = 0, dl = 0;
          for (a = 0; a < 3; a++) {
            dp += (K[i].pos[a] - K[i - 1].pos[a]) * (K[i].pos[a] - K[i - 1].pos[a]);
            dl += (K[i].look[a] - K[i - 1].look[a]) * (K[i].look[a] - K[i - 1].look[a]);
          }
          K[i].sp = K[i - 1].sp + Math.max(0.5, Math.sqrt(dp));
          K[i].sl = K[i - 1].sl + Math.max(0.5, Math.sqrt(dl));
        }
        for (i = 0; i < nKeys; i++) {
          var i0 = Math.max(0, i - 1), i1 = Math.min(nKeys - 1, i + 1);
          for (a = 0; a < 3; a++) {
            K[i].mp[a] = i1 > i0 ? (K[i1].pos[a] - K[i0].pos[a]) / (K[i1].sp - K[i0].sp) : 0;
            K[i].ml[a] = i1 > i0 ? (K[i1].look[a] - K[i0].look[a]) / (K[i1].sl - K[i0].sl) : 0;
          }
        }
        // the look does not move between a last rest and its hold, and the camera goes straight from one to the other
        for (i = 0; i < nKeys; i++) {
          if (!K[i].hold) continue;
          for (a = 0; a < 3; a++) { K[i].ml[a] = 0; if (i > 0) { K[i - 1].ml[a] = 0; K[i - 1].mp[a] = 0; } }
        }
      }
      var camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
      var cam = { fov: 44, blur: 12 };
      // Hermite pieces between keys, eased so that the camera comes to rest at every key.
      function evalCam(p) {
        if (nKeys === 0) { camPos.set(0, 8, 40); camLook.set(0, 4, 0); cam.fov = 44; cam.blur = 12; return; }
        var i = 0;
        while (i < nKeys - 2 && p >= K[i + 1].p) i++;
        var k1 = K[i], k2 = K[Math.min(nKeys - 1, i + 1)];
        var e = (k2 === k1 || p <= k1.p) ? 0 : p >= k2.p ? 1 : smooth((p - k1.p) / (k2.p - k1.p));
        var e2 = e * e, e3 = e2 * e;
        var h00 = 2 * e3 - 3 * e2 + 1, h10 = e3 - 2 * e2 + e, h01 = -2 * e3 + 3 * e2, h11 = e3 - e2;
        var Dp = k2.sp - k1.sp, Dl = k2.sl - k1.sl;
        camPos.set(
          h00 * k1.pos[0] + h10 * Dp * k1.mp[0] + h01 * k2.pos[0] + h11 * Dp * k2.mp[0],
          h00 * k1.pos[1] + h10 * Dp * k1.mp[1] + h01 * k2.pos[1] + h11 * Dp * k2.mp[1],
          h00 * k1.pos[2] + h10 * Dp * k1.mp[2] + h01 * k2.pos[2] + h11 * Dp * k2.mp[2]);
        camLook.set(
          h00 * k1.look[0] + h10 * Dl * k1.ml[0] + h01 * k2.look[0] + h11 * Dl * k2.ml[0],
          h00 * k1.look[1] + h10 * Dl * k1.ml[1] + h01 * k2.look[1] + h11 * Dl * k2.ml[1],
          h00 * k1.look[2] + h10 * Dl * k1.ml[2] + h01 * k2.look[2] + h11 * Dl * k2.ml[2]);
        cam.fov = k1.fov + (k2.fov - k1.fov) * e;
        cam.blur = k1.blur + (k2.blur - k1.blur) * e;
      }

      // ---------------------------------------------------------------- where the show stands at a position
      // The pair of scenes drawn at p: a (the one being left or on stage) and b (the one flown to), and the flight 0..1.
      var pair = { a: 0, b: 0, f: 0 };
      function pairAt(p) {
        var k = Math.min(NS - 1, Math.max(0, Math.floor(p))), u = p - k;
        if (u < FLY_FROM + FLY_SPAN - 1 && k > 0) { pair.a = k - 1; pair.b = k; }
        else if (u >= FLY_FROM && k < NS - 1) { pair.a = k; pair.b = k + 1; }
        else { pair.a = k; pair.b = k; pair.f = 0; return pair; }
        pair.f = clamp01((p - (pair.a + FLY_FROM)) / FLY_SPAN);
        return pair;
      }
      // How present a scene's solids, lights and labels are: gone by u 0.84 when it is left (after its last rest),
      // and back no earlier than u 0.06 when it is reached, so nothing of either scene hangs in the flight.
      function presenceOf(k, p) {
        var pin = k === 0 ? 1 : smooth((p - (k + 0.06)) / 0.06);
        var pout = k === NS - 1 ? 1 : 1 - smooth((p - (k + 0.795)) / 0.045);
        return pin * pout;
      }

      // where the row is at position p (world), written into out
      var rTmpA = new Float64Array(3), rTmpB = new Float64Array(3), rScratch = new Float64Array(3);
      function sceneRow(k, u, time, out) {
        var r = recs[k];
        out[0] = 0; out[1] = 5; out[2] = 0;
        if (r.rowFn && !r.failed) {
          try { r.rowFn(u, time, rScratch); out[0] = +rScratch[0] || 0; out[1] = +rScratch[1] || 0; out[2] = +rScratch[2] || 0; }
          catch (err) { fault(r, err); }
        }
        out[2] += r.offZ;
      }
      function rowAt(p, time, out) {
        pairAt(p);
        var a = pair.a, b = pair.b, f = pair.f;
        sceneRow(a, clamp01(p - a), time, rTmpA);
        if (a === b || f <= 0) { out[0] = rTmpA[0]; out[1] = rTmpA[1]; out[2] = rTmpA[2]; return; }
        sceneRow(b, clamp01(p - b), time, rTmpB);
        // the row flies ahead of the other points: it leaves at once and arrives early
        var e = smooth(f / 0.62), s = 1 - e;
        var w0 = s * s * s, w1 = 3 * s * s * e, w2 = 3 * s * e * e, w3 = e * e * e;
        out[0] = w0 * rTmpA[0] + w1 * rTmpA[0] + w2 * rTmpB[0] + w3 * rTmpB[0];
        out[1] = w0 * rTmpA[1] + w1 * (rTmpA[1] + 5) + w2 * (rTmpB[1] + 7) + w3 * rTmpB[1];
        out[2] = w0 * rTmpA[2] + w1 * (rTmpA[2] - 35) + w2 * (rTmpB[2] + 45) + w3 * rTmpB[2];
      }

      function fault(r, err) {
        if (r.failed) return;
        r.failed = true;
        console.error('The scene "' + r.def.id + '" failed while drawing; it stands still from now on.', err);
      }

      // ---------------------------------------------------------------- lazy building in idle time
      // A scene gets ready in three steps, each in an idle moment of its own, so no single pause is long:
      // build its points and objects, compile its materials, upload its point buffers. Soon after the first
      // picture stands (once the opening has gathered), every scene ahead of the visitor is made ready this
      // way, one step at a time, while the visitor still reads the first screen; so a steady scroll later finds
      // them all ready. Scenes the visitor has left behind are freed after a few seconds out of reach.
      var lastP = 0, lastTime = 0, lastMove = 0, idleId = 0, idleTimer = 0;
      var firstAt = 0, openTimer = 0;   // when the first frame was drawn (performance.now), 0 before
      var OPEN_WAIT = reduced ? 400 : 2700;   // milliseconds after the first frame before the scenes ahead are made ready
      var ric = window.requestIdleCallback ? function (fn) { return window.requestIdleCallback(fn, { timeout: 1500 }); } : function (fn) { return setTimeout(fn, 150); };
      var cic = window.cancelIdleCallback ? function (id) { window.cancelIdleCallback(id); } : function (id) { clearTimeout(id); };
      // the scenes kept ready: the one on stage and two on each side
      function keepFrom() { return Math.max(0, Math.min(NS - 1, Math.floor(lastP + 0.2)) - KEEP); }
      function keepTo() { return Math.min(NS - 1, Math.min(NS - 1, Math.floor(lastP + 0.2)) + KEEP); }
      function needsWork(r) { return !r.built || !r.prepared || !!(r.attrs && r.attrs.pos.array); }
      // the next scene to work on: first one in reach (nearest to the camera's way ahead), then, once the
      // opening is over, the nearest one further ahead
      function nextWork() {
        var best = -1, bd = 1e9, k0 = keepFrom(), k1 = keepTo(), k;
        // while the first picture gathers nothing is worked on, unless the visitor has started to scroll; then
        // only a scene close to the visitor
        var opened = firstAt > 0 && performance.now() - firstAt >= OPEN_WAIT;
        if (!opened && !lastMove) return -1;
        for (k = k0; k <= k1; k++) {
          if (!needsWork(recs[k])) continue;
          var d = Math.abs(k - (lastP + 0.6));
          if (!opened && Math.abs(k - lastP) > 1.7) continue;
          if (d < bd) { bd = d; best = k; }
        }
        if (best >= 0 || !opened) return best;
        for (k = k1 + 1; k < NS; k++) if (needsWork(recs[k])) return k;
        return -1;
      }
      function scheduleIdle() {
        if (disposed || idleId || idleTimer || nextWork() < 0) return;
        idleId = ric(onIdle);
      }
      function onIdle(deadline) {
        idleId = 0;
        if (disposed) return;
        freeFar();
        var k = nextWork();
        if (k < 0) return;
        // while the visitor scrolls, only what is soon needed is made ready; the rest waits for a calm moment
        var moving = performance.now() - lastMove < 400;
        if (moving && Math.abs(k - lastP) > 1.7 && !(deadline && deadline.didTimeout)) {
          idleTimer = setTimeout(function () { idleTimer = 0; scheduleIdle(); }, 300);
          return;
        }
        var r = recs[k];
        if (!r.built) { buildScene(k); rebuildKeys(); }
        else if (!r.prepared) prepare(r, 30);
        else upload(r);
        scheduleIdle();
      }

      // ---------------------------------------------------------------- staying smooth
      var lastNow = 0, winStart = 0, winSum = 0, winCount = 0;
      function guard() {
        var now = performance.now();
        if (lastNow) {
          var dt = now - lastNow;
          if (dt < 250) { winSum += dt; winCount++; }
          if (now - winStart >= 2000) {
            if (winCount >= 20 && winSum / winCount > 28 && dpr > dprFloor + 0.01) {
              dprCap = Math.max(dprFloor, dpr * 0.8);
              applySize();
            }
            winStart = now; winSum = 0; winCount = 0;
          }
        } else winStart = now;
        lastNow = now;
      }
      function applySize() {
        dpr = Math.max(Math.min(dprWanted, dprCap), Math.min(dprWanted, dprFloor));
        renderer.setPixelRatio(dpr);
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        if (composer) { composer.setPixelRatio(dpr); composer.setSize(width, height); }
        setSizes();
      }

      // ---------------------------------------------------------------- start: the first two scenes, then the rest in idle time
      buildScene(0);
      if (NS > 1) buildScene(1);
      for (var kp = 2; kp < NS; kp++) probeRests(recs[kp]);
      rebuildKeys();
      // their point buffers are uploaded now; their solids and lights are drawn by the first frame or made
      // ready in idle time
      upload(recs[0]);
      if (NS > 1) upload(recs[1]);
      scheduleIdle();
      // now and then: free what is out of reach and build what is coming
      var houseTimer = setInterval(function () { if (!disposed) { freeFar(); scheduleIdle(); } }, 1000);

      var openStart = -1;
      var curA = -1, curB = -1;
      var pointerSeen = false;
      var tmpCol = new THREE.Color();
      var head = new Float64Array(3), trailP = new Float64Array(3);
      var focusA = new THREE.Vector3(), focusB = new THREE.Vector3(), focusMid = new THREE.Vector3();

      function ensureAround(a, b) {
        var changed = false;
        for (var k = Math.max(0, a - 1); k <= Math.min(NS - 1, b + 1); k++) {
          if (!recs[k].built) { buildScene(k); changed = true; }
        }
        if (changed) rebuildKeys();
      }

      function shownInTree(o, root) {
        while (o && o !== root) { if (!o.visible) return false; o = o.parent; }
        return true;
      }

      function updateScene(r, p, time) {
        r.uNow = clamp01(p - r.k);
        r.api.presence = r.presence;
        if (r.updateFn && !r.failed) {
          try { r.updateFn(r.uNow, time, r.api); } catch (err) { fault(r, err); }
        }
      }

      function moodTo(ma, mb, m) {
        U.uZen.value.lerpColors(ma.top, mb.top, m);
        U.uMid.value.lerpColors(ma.bottom, mb.bottom, m);
        U.uHor.value.lerpColors(ma.hor, mb.hor, m);
        U.uCool.value.lerpColors(ma.cool, mb.cool, m);
        U.uNeon.value.lerpColors(ma.neon, mb.neon, m);
        U.uFloor.value.copy(U.uMid.value).multiplyScalar(0.32);
        tmpCol.copy(U.uZen.value).lerp(U.uMid.value, 0.5);
        U.uCore.value.copy(tmpCol).multiplyScalar(0.6);
        U.uRim.value.copy(U.uHor.value).multiplyScalar(0.9);
      }

      // The look during a flight: after the hold it turns along the camera's own way (along the ribbons of a
      // stream); towards the arrival it turns to the next scene's subject, biased so that the forming subject
      // lands in the right part of a wide view (in the upper part of an upright one); from u 0.10 it eases into
      // the first rest.
      var saveP = new THREE.Vector3(), saveL = new THREE.Vector3(), aheadV = new THREE.Vector3();
      function flightLook(p, fov, aspect) {
        var k = Math.min(NS - 1, Math.floor(p)), u = p - k, n = -1, wIn = 0, bias = 0;
        if (k < NS - 1 && u >= HOLD_U) {
          n = k + 1;
          wIn = smooth((u - HOLD_U) / 0.07);
          bias = smooth((u - 0.94) / 0.08);
        } else if (k > 0 && u < Math.max(firstU[k], 0.13)) {
          n = k;
          var end = Math.max(firstU[k], 0.13);
          wIn = 1 - smooth((u - 0.10) / (end - 0.10));
          bias = u >= 0.02 ? 1 : smooth((u + 0.06) / 0.08);
        }
        if (n < 0 || wIn <= 0) return;
        // after a last rest that looks steeply down (more than about 30 degrees), the view turns up over the
        // whole flight instead of within a few hundredths, and is not let look further down than about 17 degrees,
        // so the horizon is back in the frame early and the next scene is never seen as if from the ceiling
        var hk = n - 1;
        var hdx = holdLook[hk * 3] - holdPos[hk * 3], hdy = holdLook[hk * 3 + 1] - holdPos[hk * 3 + 1], hdz = holdLook[hk * 3 + 2] - holdPos[hk * 3 + 2];
        var steep = smooth((-hdy / (Math.sqrt(hdx * hdx + hdy * hdy + hdz * hdz) || 1) - 0.5) / 0.3);
        if (n === k + 1 && steep > 0) wIn = smooth((u - HOLD_U) / (0.07 + 0.07 * steep));
        // where the camera is heading: a point near the end of its way, so a bend in the curve does not swing
        // the view away
        saveP.copy(camPos); saveL.copy(camLook);
        var sf = cam.fov, sb = cam.blur;
        var pEnd = n + Math.max(firstU[n], 0.13);
        var wayP = (n - 1) + HOLD_U + (pEnd - (n - 1) - HOLD_U) * 0.85;
        if (wayP < p + 0.03) wayP = Math.min(NS, p + 0.05);
        evalCam(wayP); aheadV.copy(camPos);
        camPos.copy(saveP); camLook.copy(saveL); cam.fov = sf; cam.blur = sb;
        var fx = aheadV.x - camPos.x, fy = aheadV.y - camPos.y, fz = aheadV.z - camPos.z;
        var fl = Math.sqrt(fx * fx + fy * fy + fz * fz);
        // the subject, turned so that it sits off centre
        var sx = subj[n * 3] - camPos.x, sy = subj[n * 3 + 1] - camPos.y, sz = subj[n * 3 + 2] - camPos.z;
        var hl = Math.sqrt(sx * sx + sz * sz) || 1;
        var yaw = Math.atan2(sx, -sz), el = Math.atan2(sy, hl);
        var tf = tallFactor(), tv = Math.tan(fov * Math.PI / 360);
        // wide: the subject at 72 % of the width; upright: at 30 % from the top
        yaw -= (1 - tf) * Math.atan(0.45 * tv * aspect);
        el -= tf * Math.atan(0.4 * tv);
        var tx = Math.sin(yaw) * Math.cos(el), ty = Math.sin(el), tz = -Math.cos(yaw) * Math.cos(el);
        if (fl > 2) {
          // along the way, looking slightly down so the ribbons and the floor stay in view
          fx /= fl; fy = fy / fl - 0.12; fz /= fl;
          fl = Math.sqrt(fx * fx + fy * fy + fz * fz);
          tx = fx / fl + (tx - fx / fl) * bias; ty = fy / fl + (ty - fy / fl) * bias; tz = fz / fl + (tz - fz / fl) * bias;
        }
        if (steep > 0) {
          var tn = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
          tx /= tn; ty /= tn; tz /= tn;
          if (ty < -0.3) {
            var ny = ty + (-0.3 - ty) * steep, hs = Math.sqrt((1 - ny * ny) / Math.max(1e-6, 1 - ty * ty));
            tx *= hs; tz *= hs; ty = ny;
          }
        }
        var lx = camLook.x - camPos.x, ly = camLook.y - camPos.y, lz = camLook.z - camPos.z;
        if (n === k + 1) {
          // leaving: start from the direction of the hold, so the view does not swing when the camera passes
          // the old look target
          lx = holdLook[k * 3] - holdPos[k * 3]; ly = holdLook[k * 3 + 1] - holdPos[k * 3 + 1]; lz = holdLook[k * 3 + 2] - holdPos[k * 3 + 2];
        }
        var ll = Math.sqrt(lx * lx + ly * ly + lz * lz) || 1;
        var tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
        lx = lx / ll + (tx / tl - lx / ll) * wIn; ly = ly / ll + (ty / tl - ly / ll) * wIn; lz = lz / ll + (tz / tl - lz / ll) * wIn;
        ll = Math.sqrt(lx * lx + ly * ly + lz * lz) || 1;
        camLook.set(camPos.x + lx / ll * 40, camPos.y + ly / ll * 40, camPos.z + lz / ll * 40);
      }

      var infoOut = { calls: 0, triangles: 0 };
      var projV = new THREE.Vector3();

      return {
        resize: function (w, h, pr) {
          width = Math.max(1, w); height = Math.max(1, h); dprWanted = pr;
          applySize();
          rebuildKeys();
        },

        frame: function (time, p, pointer) {
          if (disposed) return;
          renderer.info.reset();
          guard();
          p = Math.min(NS, Math.max(0, +p || 0));
          if (Math.abs(p - lastP) > 0.0005) lastMove = performance.now();
          lastP = p; lastTime = time;

          pairAt(p);
          var a = pair.a, b = pair.b, f = pair.f;
          // after a far jump: build what is missing first, then draw
          ensureAround(a, b);
          pairAt(p);
          a = pair.a; b = pair.b; f = pair.f;
          var ra = recs[a], rb = recs[b];

          // the flight follows the camera's own progress between the two scenes, and is laid around its way
          var camF = 0;
          if (a !== b) {
            evalCam(a + FLY_FROM); var z0 = camPos.z;
            evalCam(a + FLY_FROM + FLY_SPAN); var z1 = camPos.z;
            evalCam(a + FLY_FROM + FLY_SPAN * 0.5); U.uAxis.value.set(camPos.x, camPos.y, 0);
            evalCam(p);
            camF = Math.abs(z0 - z1) > 1 ? clamp01((z0 - camPos.z) / (z0 - z1)) : f;
            // the scene starts to come apart during the hold, and the light always arrives when the flight ends
            camF = Math.max(camF, 0.75 * f);
            // the stream's ribbons run along the camera's own way: two points on it, a third and two thirds in
            var pEnd = b + Math.max(firstU[b], 0.13);
            evalCam(a + HOLD_U + (pEnd - a - HOLD_U) * 0.3); U.uFlyA.value.copy(camPos);
            evalCam(a + HOLD_U + (pEnd - a - HOLD_U) * 0.68); U.uFlyB.value.copy(camPos);
          }
          U.uCamF.value = camF;

          // the camera
          evalCam(p);
          if (pointer && !reduced) {
            if (pointer.x !== 0 || pointer.y !== 0) pointerSeen = true;
            var dx = camLook.x - camPos.x, dz = camLook.z - camPos.z;
            var len = Math.sqrt(dx * dx + dz * dz) || 1;
            camPos.x += (dz / len) * pointer.x * 1.4;
            camPos.z += (-dx / len) * pointer.x * 1.4;
            camPos.y += pointer.y * 0.7;
          }
          var fov = cam.fov, aspect = width / height;
          if (aspect < 1.6) {
            // an upright view keeps half of the sideways view that a wide one would have, up to 78 degrees
            var grow = 1 + (1.6 / aspect - 1) * 0.5;
            fov = Math.min(78, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * grow) * 180 / Math.PI);
          }
          flightLook(p, fov, aspect);
          camera.position.copy(camPos);
          camera.fov = fov;
          camera.aspect = aspect;
          camera.updateProjectionMatrix();
          camera.lookAt(camLook);
          camera.updateMatrixWorld();
          sky.position.copy(camera.position);
          floor.position.x = camera.position.x; floor.position.z = camera.position.z;

          // the scenes on stage
          for (var s = 0; s < NS; s++) {
            var r = recs[s];
            r.presence = (s === a || s === b) ? presenceOf(s, p) : 0;
            r.root.visible = r.built && r.presence > 0.001;
            // solids give way early when their scene is left and come last when it is reached, so the camera
            // never flies into a dark wall
            var cp = r.presence * (a === b ? 1
              : s === a ? 1 - smooth(clamp01((camF - 0.04) / 0.22)) : smooth(clamp01((camF - 0.68) / 0.27)));
            if (r.core) r.core.uniforms.uPresence.value = cp;
            if (r.solidWrap) {
              r.solidWrap.visible = cp > 0.01;
              var cut = cp > 0.999 ? 1e5 : r.solidLo - 0.2 + (r.solidHi - r.solidLo + 0.4) * smooth(cp);
              if (r.core) r.core.uniforms.uCut.value = cut;
              r.clip[0].constant = cut; r.clip[1].constant = cut;
            }
            r.focusSet = false;
          }
          updateScene(ra, p, time);
          if (rb !== ra) updateScene(rb, p, time);

          // the points: which scenes, how far the flight is, how the light leaves
          if (curA !== a || curB !== b) {
            pointGeo.setAttribute('position', ra.attrs.pos); pointGeo.setAttribute('aAlt', ra.attrs.alt); pointGeo.setAttribute('aInfo', ra.attrs.info);
            pointGeo.setAttribute('bPos', rb.attrs.pos); pointGeo.setAttribute('bAlt', rb.attrs.alt); pointGeo.setAttribute('bInfo', rb.attrs.info);
            mirrorGeo.setAttribute('position', ra.attrs.pos); mirrorGeo.setAttribute('aAlt', ra.attrs.alt); mirrorGeo.setAttribute('aInfo', ra.attrs.info);
            mirrorGeo.setAttribute('bPos', rb.attrs.pos); mirrorGeo.setAttribute('bAlt', rb.attrs.alt); mirrorGeo.setAttribute('bInfo', rb.attrs.info);
            curA = a; curB = b;
          }
          U.uMA.value = ra.gMat; U.uGA.value = ra.gVal;
          U.uMB.value = rb.gMat; U.uGB.value = rb.gVal;
          U.uOffA.value.set(0, 0, ra.offZ); U.uOffB.value.set(0, 0, rb.offZ);
          U.uFlight.value = a === b ? 0 : f;
          U.uManner.value = ra.leave;
          U.uLie.value = ra.leave === MANNERS.fold && ra.lieBox ? ra.lie : 0;
          if (U.uLie.value > 0) { U.uLieBox.value.set(ra.lieBox[0], ra.lieBox[1], ra.lieBox[2], ra.lieBox[3]); U.uLieZ.value = ra.lieBox[4]; }
          U.uTime.value = time;

          // the opening: the first picture gathers out of dust
          if (openStart < 0) openStart = time;
          U.uOpen.value = reduced ? 1 : clamp01((time - openStart) / 2.5);

          // focus and blur
          var fm = a === b ? 0 : smooth((f - 0.25) / 0.5);
          if (ra.focusSet) focusA.copy(ra.focus); else focusA.copy(camLook);
          if (rb.focusSet) focusB.copy(rb.focus); else focusB.copy(camLook);
          var dA = camera.position.distanceTo(focusA), dB = camera.position.distanceTo(focusB);
          U.uFocus.value = Math.max(0.5, dA + (dB - dA) * fm);
          U.uBlurK.value = cam.blur * (1 - 0.88 * Math.sin(Math.PI * (a === b ? 0 : f)));

          // mood
          moodTo(ra.mood, rb.mood, fm);

          // the city: how present it is (blended like the mood), alive during a flight, and where on the screen
          // the camera's focus lies, so the towers can keep dark there
          U.uCity.value = ra.city + (rb.city - ra.city) * fm;
          // on the ride down the avenue the towers are always there on both sides, and the lanes light up
          var ride = a === b ? 0 : smooth((p - (a + FLY_FROM)) / 0.02) * (1 - smooth((p - (a + 1.1)) / 0.02));
          U.uCity.value = Math.max(U.uCity.value, 0.8 * ride);
          lanes.visible = ride > 0.001;
          if (lanes.visible) {
            var lm = lanes.material.uniforms;
            laneP.copy(camPos); laneL.copy(camLook); var laneFov = cam.fov, laneBlur = cam.blur;
            evalCam(a + FLY_FROM); lm.uS.value.set(camPos.x, 0, camPos.z + 6);
            lm.uT.value.set(0, 0, rb.offZ + 12);
            lm.uAmt.value = ride * (reduced ? 0.7 : 1);
            lm.uF.value = camF;
            var lx0 = Math.min(lm.uS.value.x, 0) - 40, lx1 = Math.max(lm.uS.value.x, 0) + 40;
            lanes.position.set((lx0 + lx1) / 2, 0.03, lm.uS.value.z);
            lanes.scale.set(lx1 - lx0, 1, lm.uS.value.z - lm.uT.value.z);
            camPos.copy(laneP); camLook.copy(laneL); cam.fov = laneFov; cam.blur = laneBlur;
          }
          U.uLive.value = a === b ? 0 : Math.sin(Math.PI * f);
          focusMid.copy(focusA).lerp(focusB, fm).project(camera);
          if (focusMid.z < 1 && Math.abs(focusMid.x) < 1.6 && Math.abs(focusMid.y) < 1.6) {
            U.uFocusScr.value.set((focusMid.x * 0.5 + 0.5) * width * dpr, (focusMid.y * 0.5 + 0.5) * height * dpr, 0.5 * (1 - 0.6 * (a === b ? 0 : Math.sin(Math.PI * f))));
          } else U.uFocusScr.value.set(0, 0, 0);

          // pointer
          var touch = ra.touch + (rb.touch - ra.touch) * fm;
          if (pointer && pointerSeen && !reduced && touch > 0) U.uPointer.value.set(pointer.x, pointer.y, touch);
          else U.uPointer.value.set(0, 0, 0);

          // the row: head, halo and a trail through where it was a moment ago
          rowAt(p, time, head);
          U.uRow.value.set(head[0], head[1], head[2]);
          rowPos[0] = head[0]; rowPos[1] = head[1]; rowPos[2] = head[2];
          rowPos[3] = head[0]; rowPos[4] = head[1]; rowPos[5] = head[2];
          rowAlpha[0] = 1; rowAlpha[1] = 1;
          for (var j = 0; j < TRAIL; j++) {
            var pj = Math.max(0, p - (j + 1) * 0.0016), tj = time - (j + 1) * 0.03;
            rowAt(pj, tj, trailP);
            var o = (2 + j) * 3;
            rowPos[o] = trailP[0]; rowPos[o + 1] = trailP[1]; rowPos[o + 2] = trailP[2];
            var ddx = trailP[0] - head[0], ddy = trailP[1] - head[1], ddz = trailP[2] - head[2];
            var gap = Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz);
            rowAlpha[2 + j] = 0.75 * (1 - j / TRAIL) * clamp01((gap - 0.15) / 0.6);
          }
          pairAt(p);
          rowPosAttr.needsUpdate = true; rowAlphaAttr.needsUpdate = true;

          // the lights of the scenes on stage, mirrored under the floor
          for (s = 0; s < NS; s++) {
            var rr = recs[s];
            if (!rr.pairs.length) continue;
            var on = rr.root.visible;
            if (on) rr.root.updateMatrixWorld(true);
            for (var q = 0; q < rr.pairs.length; q += 2) {
              var orig = rr.pairs[q], twin = rr.pairs[q + 1];
              twin.visible = on && shownInTree(orig, rr.root);
              if (twin.visible) twin.matrixWorld.multiplyMatrices(MIRROR_Y, orig.matrixWorld);
            }
          }

          if (finish) finish.uniforms.uTime.value = time;
          if (composer) composer.render();
          else renderer.render(world, camera);
          if (!firstAt) {
            // the scenes are made ready once the first picture has gathered
            firstAt = performance.now();
            openTimer = setTimeout(function () { openTimer = 0; scheduleIdle(); }, OPEN_WAIT + 20);
          }
        },

        // the u values (0 to 1) of a scene's camera rests, in order, as the camera curve uses them
        rests: function (k) {
          k = k | 0;
          if (k < 0 || k >= NS) return [];
          var r = recs[k];
          if (!r.rests) probeRests(r);
          return (r.rests || DEFAULT_RESTS).map(function (c) { return c.u; });
        },

        info: function () {
          var r = renderer.info.render;
          infoOut.calls = r.calls;
          infoOut.triangles = r.triangles + r.points;
          return infoOut;
        },

        project: function (sceneIndex, x, y, z, out) {
          var r = recs[sceneIndex];
          return projectWorld(x, y, z + (r ? r.offZ : -SPACING * sceneIndex), out, r);
        },

        anchor: function (sceneIndex, name, out) {
          var r = recs[sceneIndex];
          var a = r && r.built && r.anchors ? r.anchors[name] : null;
          if (!a) { out.x = 0; out.y = 0; out.visible = false; return out; }
          if (typeof a === 'function') {
            try { a(r.uNow, lastTime, rScratch); } catch (err) { fault(r, err); out.visible = false; return out; }
            return projectWorld(+rScratch[0] || 0, +rScratch[1] || 0, (+rScratch[2] || 0) + r.offZ, out, r);
          }
          return projectWorld(+a[0] || 0, +a[1] || 0, (+a[2] || 0) + r.offZ, out, r);
        },

        dispose: function () {
          if (disposed) return;
          disposed = true;
          if (idleId) cic(idleId);
          if (idleTimer) clearTimeout(idleTimer);
          if (openTimer) clearTimeout(openTimer);
          clearInterval(houseTimer);
          for (var k = 0; k < recs.length; k++) {
            var r = recs[k];
            if (r.disposeFn) { try { r.disposeFn(); } catch (e) { /* the scene is going away anyway */ } }
          }
          world.traverse(function (o) {
            if (o.geometry) o.geometry.dispose();
            if (o.material) { if (Array.isArray(o.material)) o.material.forEach(function (m) { m.dispose(); }); else o.material.dispose(); }
          });
          upGeo.dispose(); upTarget.dispose(); freeGeo.dispose();
          if (bloom) bloom.dispose();
          if (finish) finish.dispose();
          if (composer) composer.dispose();
          renderer.dispose();
          renderer.forceContextLoss();
        }
      };

      function projectWorld(x, y, z, out, r) {
        projV.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
        var front = projV.z < -camera.near;
        projV.applyMatrix4(camera.projectionMatrix);
        out.x = (projV.x * 0.5 + 0.5) * width;
        out.y = (0.5 - projV.y * 0.5) * height;
        out.visible = front && !!r && r.presence > 0.02;
        return out;
      }
    }
  };
})();
