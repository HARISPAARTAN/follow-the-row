// Scene 8, "The eye": teaching a machine to see and to learn. Four pictures stand in one square of the city.
//   1  A large square picture made of 48 x 48 pixels stands upright on an easel of light: a small landscape in
//      a few levels of light, a sun, a cloud, a house, a tree on a hill. A small square of it is pulled out
//      towards the viewer and magnified, so that its single pixels are seen as squares.
//   2  Lines of light run along the borders of the five regions; then the regions lift out of the picture, the
//      sun as one island, the house as another, and so on, each to its own distance, each with a bright
//      outline, leaving dark holes behind. The row drops into the house, which turns amber.
//   3  To the side, a face drawn as a diagram on a board, turned a little. A scan line passes over it once; out
//      of the face rises a strip of thirty thin bars, the face as a list of numbers. The row carries the strip
//      to a list of three stored strips tagged A, B and C; under each a bar shows how far it is from the new
//      one, and the shortest, B, lights up with a tick.
//   4  In front, three small demonstrations on low plinths: scattered points drift into three groups with soft
//      borders between them; the row rolls as a ball down a wire-mesh valley and settles at its lowest point;
//      in a row of words drawn as bars one lights up and lines of different strength reach from it to the others.
//
// What each part of the scene does here:
//   pos / kind      the finished state of every picture: the magnified pixels, the lifted islands, the lit
//                   borders, the amber house, the strip of numbers, the distance bars, the grouped points,
//                   the attention lines
//   alt / kindAlt   the state before: the magnified pixels and every outline hidden just behind the picture's
//                   backing, the islands flat in the picture, the strip and the distance bars hidden behind
//                   their boards, the points scattered, the attention lines gathered in the word they start from
//   delay           when each point makes its change: from the middle of the magnifier outwards, around each
//                   island's border, island by island, from where the row lands, bar after bar along the
//                   strip, one distance after the other
//   group           0 the picture, its easel and the magnifier, 1 the lines along the borders, 2 the islands,
//                   3 the row's island, 4 the drawn face and the list, 5 the strip of numbers, 6 the learning
//                   toys, 7 dust
//   setGroup        the row's island lifts as a whole; the islands sink back towards the picture as the view
//                   moves on; the strip travels from the face to the list
//   setFormed       the face and the toys wait as loose dust until their screen comes
//   solids          the picture's backing, the magnifier's backing, the drawing board with its grid, the list
//                   with its tags, the three plinths
//   lights          the pixels' tiles, the scan line, the soft borders between the groups, the trail of the
//                   ball, the glow round the matching entry and its tick
SHOW.scenes.push({
  id: 'eye', order: 8,
  leave: 'fall',
  touch: 1,
  // a deep green-black with a mint-white tint, like an old instrument screen
  mood: { top: '#04120e', bottom: '#020706', horizon: '#0f4034', cool: '#d8fff0', neon: '#a27cff' },

  build: function (ctx) {
    var THREE = ctx.THREE, N = ctx.count, R = ctx.rand;
    var pos = ctx.pos, alt = ctx.alt, kind = ctx.kind, kindAlt = ctx.kindAlt;
    var delay = ctx.delay, group = ctx.group, size = ctx.size;
    var Q = N / 300000, HIGH = ctx.quality === 'high';
    var QL = Math.max(0.5, Math.sqrt(Q));          // lines thin out more gently than the count
    var PI = Math.PI, TAU = 2 * PI;
    var n = 0;

    function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function sm(v) { v = cl(v); return v * v * (3 - 2 * v); }
    function put(hx, hy, hz, ax, ay, az, k, ka, s, g, d) {
      if (n >= N) return;
      var i3 = n * 3;
      pos[i3] = hx; pos[i3 + 1] = hy; pos[i3 + 2] = hz;
      alt[i3] = ax; alt[i3 + 1] = ay; alt[i3 + 2] = az;
      kind[n] = k; kindAlt[n] = ka; size[n] = s; group[n] = g; delay[n] = cl(d);
      n++;
    }
    function putV(h, a, k, ka, s, g, d) { put(h[0], h[1], h[2], a[0], a[1], a[2], k, ka, s, g, d); }
    function applyE(e, x, y, z, out) {
      out[0] = e[0] * x + e[4] * y + e[8] * z + e[12];
      out[1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      out[2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      return out;
    }
    var H3 = [0, 0, 0], A3 = [0, 0, 0], B3 = [0, 0, 0], C3 = [0, 0, 0];

    var G_PIC = 0, G_RUN = 1, G_ISL = 2, G_AMB = 3, G_FACE = 4, G_WEB = 5, G_TOY = 6, G_DUST = 7;

    // ---------------- the story's clock, all from u
    var LO0 = 0.085, LO1 = 0.15, LC0 = 0.20, LC1 = 0.24;    // the magnifier opens, and closes again
    var RU0 = 0.226, RU1 = 0.276;                          // lines run along the borders
    var LI0 = 0.262, LI1 = 0.335, ISOFT = 0.3;             // the islands lift
    var DR0 = 0.30, DR1 = 0.338;                           // the row drops into its island
    var AM0 = 0.334, AM1 = 0.366;                          // its island turns amber
    var SQ0 = 0.385, SQ1 = 0.435;                          // the islands sink back towards the picture
    var FF0 = 0.40, FF1 = 0.47;                            // the face gathers out of dust
    var RW0 = 0.41, RW1 = 0.47;                            // the row leaves the house for the face
    var SC0 = 0.468, SC1 = 0.498;                          // a scan line passes over the face, once
    var ST0 = 0.494, ST1 = 0.52;                           // the strip of numbers rises out of the face
    var RC0 = 0.512, RC1 = 0.524;                          // the row moves to the strip's end
    var TV0 = 0.524, TV1 = 0.548;                          // and carries it to the list
    var DS0 = 0.548, DS1 = 0.58;                           // a distance under each entry, then B lights up
    var MT0 = 0.57, MT1 = 0.58;                            // the glow round B
    var TK0 = 0.572, TK1 = 0.584;                          // and the tick is drawn
    var TF0 = 0.62, TF1 = 0.715;                            // the toys gather out of dust
    var RF0 = 0.64, RF1 = 0.712;                           // the row flies to the valley's rim
    var TY0 = 0.70, TY1 = 0.772;                           // the toys run
    var RL0 = 0.712, RL1 = 0.772;                          // the ball rolls down and settles

    // ================================================================ 1 + 2: the picture and its islands
    // canvas coordinates: a to the right, b up the picture, w out of it towards the viewer (metres)
    var PS = 18, GN = 48, CELL = PS / GN, NP = GN * GN;
    var LEAN = 6 * PI / 180, cL = Math.cos(LEAN), sL = Math.sin(LEAN);
    var O = [-6, 4, -8];                                   // the picture's lower left corner
    function C2W(a, b, w, out) {
      out[0] = O[0] + a;
      out[1] = O[1] + b * cL + w * sL;
      out[2] = O[2] - b * sL + w * cL;
      return out;
    }
    var CW = new THREE.Matrix4().set(1, 0, 0, O[0], 0, cL, sL, O[1], 0, -sL, cL, O[2], 0, 0, 0, 1);
    var CWi = new THREE.Matrix4().copy(CW).invert();
    var CQ = new THREE.Quaternion().setFromRotationMatrix(CW);
    var HIDE = -0.6;                                       // just behind the backing: hidden from the front

    function hsh(x, y) { var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
    function vn(x, y) {
      var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      var a = hsh(ix, iy), b = hsh(ix + 1, iy), c = hsh(ix, iy + 1), d = hsh(ix + 1, iy + 1);
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    }
    function fbm(x, y) { return 0.55 * vn(x, y) + 0.3 * vn(x * 2.03 + 5.2, y * 2.03 + 1.3) + 0.15 * vn(x * 4.1 + 9.1, y * 4.1 + 7.7); }

    // the picture: a small landscape drawn in pixels, in a few levels of light. Its five regions, a sun, a
    // cloud, a house, a tree and the hill it stands on, are the five islands that later lift out of it
    var SUN = 0, CLOUD = 1, HOUSE = 2, TREE = 3, HILL = 4, K = 5, AMB = HOUSE;
    function hillTop(a) { return 0.7 + 4.1 * Math.exp(-Math.pow((a - 4.5) / 4.4, 2)); }
    var CLOUDC = [[3.6, 14.2, 1.25], [5.2, 15.0, 1.6], [6.9, 14.3, 1.3]];
    // the region a point of the picture belongs to (-1 for the sky and the ground) and its brightness there
    function sceneAt(a, b, out) {
      var dx = a - 14.4, dy = b - 14.6, r2 = dx * dx + dy * dy;
      if (r2 < 4.0) { out[0] = SUN; out[1] = r2 < 2.1 ? 1.0 : 0.9; return out; }
      if (b > 13.1) {
        for (var c = 0; c < 3; c++) {
          var ex = a - CLOUDC[c][0], ey = b - CLOUDC[c][1];
          if (ex * ex + ey * ey < CLOUDC[c][2] * CLOUDC[c][2]) { out[0] = CLOUD; out[1] = b < 13.8 ? 0.6 : 0.78; return out; }
        }
      }
      // the house: walls with a door and a window, a roof above them
      if (a > 10.0 && a < 14.6 && b > 1.4 && b < 5.6) {
        var hole = (a > 11.0 && a < 12.1 && b < 3.7) || (a > 13.0 && a < 14.0 && b > 3.3 && b < 4.6);
        out[0] = HOUSE; out[1] = hole ? 0.12 : 0.72; return out;
      }
      if (b >= 5.6 && b < 8.6 && Math.abs(a - 12.3) < 2.9 * (1 - (b - 5.6) / 3.0)) { out[0] = HOUSE; out[1] = 0.5; return out; }
      // the tree: a trunk and a round crown, lighter at its top
      if (a > 4.15 && a < 4.9 && b > hillTop(4.5) - 0.3 && b < 7.2) { out[0] = TREE; out[1] = 0.34; return out; }
      var tx = (a - 4.5) / 2.0, ty = (b - 8.7) / 1.9;
      if (tx * tx + ty * ty < 1) { out[0] = TREE; out[1] = ty > 0.25 ? 0.66 : 0.54; return out; }
      if (b < hillTop(a) && a < 10.6) { out[0] = HILL; out[1] = 0.42; return out; }
      // the sky darkens upwards; the ground on the right is a little lighter
      out[0] = -1; out[1] = b < 1.2 ? 0.24 : 0.2 - 0.13 * b / PS;
      return out;
    }
    var lab = new Int8Array(NP), raw = new Int8Array(NP), bri = new Float32Array(NP), SV = [0, 0];
    var i, j, k, p, q, a, b;
    for (j = 0; j < GN; j++) for (i = 0; i < GN; i++) {
      a = (i + 0.5) * CELL; b = (j + 0.5) * CELL; p = j * GN + i;
      sceneAt(a, b, SV);
      lab[p] = raw[p] = SV[0];
      bri[p] = cl(SV[1] + 0.05 * (hsh(i * 0.37, j * 0.61) - 0.5));
    }
    // islands never touch: a pixel next to another island's pixel goes back to the ground
    var tmp = new Int8Array(NP);
    for (p = 0; p < NP; p++) {
      tmp[p] = lab[p];
      if (lab[p] < 0) continue;
      var pi0 = p % GN, pj0 = (p / GN) | 0;
      for (var oy = -1; oy <= 1; oy++) for (var ox = -1; ox <= 1; ox++) {
        var ni = pi0 + ox, nj = pj0 + oy;
        if (ni < 0 || nj < 0 || ni >= GN || nj >= GN) continue;
        var l2 = lab[nj * GN + ni];
        if (l2 >= 0 && l2 !== lab[p]) tmp[p] = -1;
      }
    }
    // only the largest connected piece of each island stays
    (function () {
      var comp = new Int32Array(NP), queue = new Int32Array(NP), csize = [], clab = [];
      for (p = 0; p < NP; p++) comp[p] = -1;
      for (p = 0; p < NP; p++) {
        if (tmp[p] < 0 || comp[p] >= 0) continue;
        var id = csize.length, head = 0, tail = 0, L = tmp[p];
        queue[tail++] = p; comp[p] = id;
        while (head < tail) {
          var c = queue[head++], ci = c % GN, cj = (c / GN) | 0;
          for (var d = 0; d < 4; d++) {
            var xi = ci + (d === 0 ? 1 : d === 1 ? -1 : 0), xj = cj + (d === 2 ? 1 : d === 3 ? -1 : 0);
            if (xi < 0 || xj < 0 || xi >= GN || xj >= GN) continue;
            var e = xj * GN + xi;
            if (tmp[e] === L && comp[e] < 0) { comp[e] = id; queue[tail++] = e; }
          }
        }
        csize.push(tail); clab.push(L);
      }
      var bestC = [];
      for (k = 0; k < K; k++) bestC.push(-1);
      for (var c2 = 0; c2 < csize.length; c2++) {
        var lk = clab[c2];
        if (bestC[lk] < 0 || csize[c2] > csize[bestC[lk]]) bestC[lk] = c2;
      }
      for (p = 0; p < NP; p++) lab[p] = tmp[p] >= 0 && comp[p] === bestC[tmp[p]] ? tmp[p] : -1;
    })();
    function labAt(ii, jj) { return ii < 0 || jj < 0 || ii >= GN || jj >= GN ? -1 : lab[jj * GN + ii]; }

    // where two regions touched, the pixel between them becomes part of the dark sky, so each region stands alone
    for (p = 0; p < NP; p++) if (lab[p] < 0 && raw[p] >= 0) bri[p] = 0.1;
    // a pixel's value as colour and size: dark pixels dim, the brightest white-hot
    function pk(v) { return v < 0.26 ? 1 : v > 0.86 ? 3 : 0; }
    function psz(v) { return v < 0.26 ? 0.22 + 1.1 * v : v > 0.86 ? 0.42 + 1.4 * (v - 0.86) : 0.3 + 1.05 * (v - 0.26) / 0.6; }

    // each island: its middle, its own distance out of the picture, a drift across and up the picture (metres)
    // and when it lifts; the house goes first, as the row's island; the hill drifts down and to the left
    var ISP = [[15, 0.5, 2.5, 0.3], [9, -1.0, -0.5, 0.5], [17, 0.5, 3.0, 0.0], [7.5, 0, 0.5, 0.7], [11, -1.5, -3.8, 1.0]];
    var ISL = [];
    var E = new THREE.Euler(), M4 = new THREE.Matrix4(), M4b = new THREE.Matrix4(), V3 = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
    for (k = 0; k < K; k++) {
      var sa = 0, sb = 0, cnt = 0, amin = 99, amax = -99, bmin = 99, bmax = -99;
      for (p = 0; p < NP; p++) if (lab[p] === k) {
        a = (p % GN + 0.5) * CELL; b = (((p / GN) | 0) + 0.5) * CELL;
        sa += a; sb += b; cnt++;
        amin = Math.min(amin, a); amax = Math.max(amax, a); bmin = Math.min(bmin, b); bmax = Math.max(bmax, b);
      }
      var ca = sa / Math.max(1, cnt), cb = sb / Math.max(1, cnt);
      var I = {
        ca: ca, cb: cb, n: cnt, r: Math.max(amax - amin, bmax - bmin) / 2 + CELL,
        h: ISP[k][0], da: ISP[k][1], db: ISP[k][2], d: ISP[k][3], q: new THREE.Quaternion(), W: new THREE.Matrix4()
      };
      // turned towards the right, where the camera stands for this picture
      E.set((R() - 0.5) * 0.16, 0.45 + 0.08 * (R() - 0.5), (R() - 0.5) * 0.16, 'YXZ');
      I.q.setFromEuler(E);
      M4.compose(V3.set(ca + I.da, cb + I.db, I.h), I.q, ONE);
      M4.multiply(M4b.makeTranslation(-ca, -cb, 0));
      I.W.copy(CW).multiply(M4).multiply(CWi);
      ISL.push(I);
    }
    var IA = ISL[AMB];

    // the pixels: a square of dots each, the dots kept inside the pixel so the gaps between pixels show
    var D = HIGH ? 5 : 2, FILL = 0.8;
    var islandDots = [];
    for (j = 0; j < GN; j++) for (i = 0; i < GN; i++) {
      p = j * GN + i;
      var v = bri[p], kk = pk(v), ss = psz(v), L3 = lab[p];
      var I2 = L3 >= 0 ? ISL[L3] : null;
      for (var dj = 0; dj < D; dj++) for (var di = 0; di < D; di++) {
        a = (i + 0.5 + ((di + 0.5) / D - 0.5) * FILL) * CELL;
        b = (j + 0.5 + ((dj + 0.5) / D - 0.5) * FILL) * CELL;
        C2W(a, b, 0, A3);
        if (L3 < 0) putV(A3, A3, kk, kk, ss, G_PIC, 0);
        else if (L3 === AMB) {
          // the row's island: it lifts as a whole (its group's matrix); its pixels turn amber from where the
          // row lands
          var ldx = a - IA.ca, ldy = b - IA.cb;
          putV(A3, A3, 2, kk, ss * 0.95, G_AMB, 0.22 + 0.72 * cl(Math.sqrt(ldx * ldx + ldy * ldy) / IA.r));
        } else {
          applyE(I2.W.elements, A3[0], A3[1], A3[2], H3);
          putV(H3, A3, kk, kk, ss, G_ISL, I2.d + 0.03 * R());
        }
      }
    }

    // the borders of every island run along the gaps between pixels; for each border edge, emit(k, a, b)
    function borders(dens, emit) {
      for (var jj = 0; jj < GN; jj++) for (var ii = 0; ii < GN; ii++) {
        var L = lab[jj * GN + ii];
        if (L < 0) continue;
        for (var d = 0; d < 4; d++) {
          var xi = ii + (d === 0 ? 1 : d === 1 ? -1 : 0), xj = jj + (d === 2 ? 1 : d === 3 ? -1 : 0);
          if (labAt(xi, xj) === L) continue;
          var mcount = Math.max(2, Math.round(CELL * dens));
          for (var t = 0; t < mcount; t++) {
            var s = (t + R()) / mcount, ea, eb;
            if (d < 2) { ea = (ii + (d === 0 ? 1 : 0)) * CELL; eb = (jj + s) * CELL; }
            else { ea = (ii + s) * CELL; eb = (jj + (d === 2 ? 1 : 0)) * CELL; }
            emit(L, ea, eb);
          }
        }
      }
    }
    // where on its border a point lies, as a share of the way round from the top, clockwise
    function roundShare(L, ea, eb) {
      var th = Math.atan2(eb - ISL[L].cb, ea - ISL[L].ca);
      var s = (PI / 2 - th) / TAU;
      return s - Math.floor(s);
    }
    var EDGE_D = 120 * QL;
    // lines along the borders, drawn on the picture: they come out from behind it, running round each island
    borders(EDGE_D, function (L, ea, eb) {
      C2W(ea, eb, 0.04, H3); C2W(ea, eb, HIDE, A3);
      putV(H3, A3, 0, 1, 1.1, G_RUN, 0.05 * L / K + 0.88 * roundShare(L, ea, eb));
    });
    // every island's own bright outline and the dim outline of its back, so it reads as a thin slab
    borders(EDGE_D, function (L, ea, eb) {
      var I3 = ISL[L];
      if (L === AMB) {
        var ldx = ea - IA.ca, ldy = eb - IA.cb, dd = 0.22 + 0.72 * cl(Math.sqrt(ldx * ldx + ldy * ldy) / IA.r);
        C2W(ea, eb, 0.05, H3); C2W(ea, eb, HIDE, A3);
        putV(H3, A3, 2, 3, 1.05, G_AMB, dd);
        putV(A3, A3, 1, 1, 0.7, G_AMB, 0);
      } else {
        C2W(ea, eb, 0.05, B3); applyE(I3.W.elements, B3[0], B3[1], B3[2], H3);
        C2W(ea, eb, HIDE, A3);
        putV(H3, A3, 3, 3, 0.95, G_ISL, I3.d + 0.02 * R());
        applyE(I3.W.elements, A3[0], A3[1], A3[2], H3);
        putV(H3, A3, 1, 1, 0.7, G_ISL, I3.d + 0.02 * R());
      }
    });
    // thin threads from each island's edge back to its place in the picture
    (function () {
      var per = Math.round(70 * QL);
      for (var kk2 = 0; kk2 < K; kk2++) {
        var I4 = ISL[kk2], nt = 7;
        for (var t = 0; t < nt; t++) {
          var th = (t + 0.3 + 0.4 * R()) / nt * TAU;
          // walk out from the middle to the island's last pixel in this direction
          var rr = 0, ea = I4.ca, eb = I4.cb;
          for (var st = 0; st < 60; st++) {
            var ta = I4.ca + Math.cos(th) * st * CELL * 0.5, tb = I4.cb + Math.sin(th) * st * CELL * 0.5;
            if (labAt(Math.floor(ta / CELL), Math.floor(tb / CELL)) !== kk2) break;
            ea = ta; eb = tb; rr = st;
          }
          if (rr < 2) continue;
          C2W(ea, eb, 0, B3);
          C2W(ea, eb, HIDE, C3);
          applyE(I4.W.elements, C3[0], C3[1], C3[2], H3);
          for (var mm = 0; mm < per; mm++) {
            var tt = R();
            put(B3[0] + (H3[0] - B3[0]) * tt, B3[1] + (H3[1] - B3[1]) * tt, B3[2] + (H3[2] - B3[2]) * tt,
              C3[0], C3[1], C3[2], 1, 1, 0.45, G_ISL, I4.d + 0.02);
          }
        }
      }
    })();
    // where the row lands: the middle of its island, just in front of it, once lifted
    var LAND_C = [0, 0, 0];
    C2W(IA.ca, IA.cb, 0.35, LAND_C);

    // ---------------- the frame of the picture and the easel of light
    function lineW(ax, ay, az, bx, by, bz, dens, k0, s0, g0) {
      var dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.sqrt(dx * dx + dy * dy + dz * dz);
      var mcount = Math.max(2, Math.round(L * dens));
      for (var t = 0; t < mcount; t++) {
        var s = (t + R()) / mcount;
        put(ax + dx * s, ay + dy * s, az + dz * s, ax + dx * s, ay + dy * s, az + dz * s, k0, k0, s0, g0, 0);
      }
    }
    function lineC(a0, b0, w0, a1, b1, w1, dens, k0, s0) {
      C2W(a0, b0, w0, B3); C2W(a1, b1, w1, C3);
      lineW(B3[0], B3[1], B3[2], C3[0], C3[1], C3[2], dens, k0, s0, G_PIC);
    }
    (function easel() {
      var mg = 0.28, dF = 95 * QL;
      lineC(-mg, -mg, 0.02, PS + mg, -mg, 0.02, dF, 0, 0.85); lineC(-mg, PS + mg, 0.02, PS + mg, PS + mg, 0.02, dF, 0, 0.85);
      lineC(-mg, -mg, 0.02, -mg, PS + mg, 0.02, dF, 0, 0.85); lineC(PS + mg, -mg, 0.02, PS + mg, PS + mg, 0.02, dF, 0, 0.85);
      // the ledge the picture stands on, the clamp at its top, the two front legs and the back leg
      var dE = 70 * QL, wl = -0.75;
      var bFloor = (-O[1] - wl * sL) / cL;
      lineC(-1.6, -0.5, 0.35, PS + 1.6, -0.5, 0.35, dE * 1.3, 0, 1.0);
      lineC(-1.6, -0.75, 0.35, PS + 1.6, -0.75, 0.35, dE * 0.8, 1, 0.8);
      lineC(PS / 2 - 1.8, PS + 0.65, 0.15, PS / 2 + 1.8, PS + 0.65, 0.15, dE, 0, 0.9);
      lineC(-2.4, bFloor, wl, PS / 2 - 1.1, PS + 3.4, wl, dE, 0, 0.8);
      lineC(PS + 2.4, bFloor, wl, PS / 2 + 1.1, PS + 3.4, wl, dE, 0, 0.8);
      C2W(PS / 2, PS + 3.2, wl - 0.1, B3);
      lineW(B3[0], B3[1], B3[2], B3[0], 0, B3[2] - 9, dE * 0.7, 1, 0.75, G_PIC);
      // feet
      C2W(-2.4, bFloor, wl, B3); lineW(B3[0] - 0.7, 0.05, B3[2], B3[0] + 0.7, 0.05, B3[2], dE, 0, 0.7, G_PIC);
      C2W(PS + 2.4, bFloor, wl, B3); lineW(B3[0] - 0.7, 0.05, B3[2], B3[0] + 0.7, 0.05, B3[2], dE, 0, 0.7, G_PIC);
    })();

    // ---------------- the magnifier: five by five pixels of the picture, pulled out and enlarged
    var LP = 5, MP = 1.05, LH = LP * MP / 2;
    var pjC = Math.round(IA.cb / CELL - 0.5), piE = 0;
    for (i = 0; i < GN; i++) if (lab[pjC * GN + i] === AMB) piE = i;
    var pi0L = Math.min(GN - LP, piE - 2), pj0L = Math.max(0, pjC - 2);
    var patchA = (pi0L + LP / 2) * CELL, patchB = (pj0L + LP / 2) * CELL;
    // the magnifier's middle: in front of the picture's right edge, between the roof and the sun
    var LA = PS - LH + 0.6, LB = 7.0, LW = 4.2;
    (function loupe() {
      var DL = HIGH ? 12 : 6, FL = 0.84;
      var dmax = Math.sqrt(2) * (LP - 1) / 2;
      for (var pj = 0; pj < LP; pj++) for (var pi = 0; pi < LP; pi++) {
        var src = (pj0L + pj) * GN + (pi0L + pi), v = bri[src], kk = pk(v), ss = psz(v) * 1.15;
        var cdx = pi - (LP - 1) / 2, cdy = pj - (LP - 1) / 2;
        var dd = 0.05 + 0.5 * Math.sqrt(cdx * cdx + cdy * cdy) / dmax;
        for (var dj = 0; dj < DL; dj++) for (var di = 0; di < DL; di++) {
          var fx = ((di + 0.5) / DL - 0.5), fy = ((dj + 0.5) / DL - 0.5);
          C2W(LA + cdx * MP + fx * MP * FL, LB + cdy * MP + fy * MP * FL, LW, H3);
          C2W((pi0L + pi + 0.5 + fx * FILL) * CELL, (pj0L + pj + 0.5 + fy * FILL) * CELL, HIDE, A3);
          putV(H3, A3, kk, 1, ss, G_PIC, dd + 0.08 * R());
        }
      }
      // the magnifier's frame with its corner marks, the small square it shows on the picture, and the four
      // lines between them
      var dF = 110 * QL, ph = LP * CELL / 2, fh = LH + 0.3;
      function sq(ca, cb, cw, h, hw, k0, s0, d0, wsrc, hsrc) {
        var per = 8 * h, mcount = Math.round(per * dF);
        for (var t = 0; t < mcount; t++) {
          var s = (t + R()) / mcount * 4, side = Math.floor(s), f = s - side, x, y;
          if (side === 0) { x = -1 + 2 * f; y = -1; } else if (side === 1) { x = 1; y = -1 + 2 * f; }
          else if (side === 2) { x = 1 - 2 * f; y = 1; } else { x = -1; y = 1 - 2 * f; }
          C2W(ca + x * h, cb + y * h, cw, H3);
          C2W(patchA + x * ph, patchB + y * ph, HIDE, A3);
          putV(H3, A3, k0, 1, s0, G_PIC, d0);
        }
      }
      sq(LA, LB, LW, fh, 0, 3, 0.95, 0.02);
      sq(patchA, patchB, 0.06, ph + 0.05, 0, 3, 0.8, 0.0);
      // corner marks: short heavier strokes at the frame's corners
      var cm = Math.round(1.2 * dF * 2);
      for (var c = 0; c < 4; c++) {
        var sx = c % 2 ? 1 : -1, sy = c < 2 ? -1 : 1;
        for (var t = 0; t < cm; t++) {
          var f = R() * 1.2, alongX = t % 2 === 0;
          var x = sx * (fh + 0.25) - (alongX ? sx * f : 0), y = sy * (fh + 0.25) - (alongX ? 0 : sy * f);
          C2W(LA + x, LB + y, LW, H3);
          C2W(patchA + sx * ph, patchB + sy * ph, HIDE, A3);
          putV(H3, A3, 3, 1, 1.1, G_PIC, 0.04);
        }
        // the line from the small square's corner to the frame's corner
        var lm = Math.round(9 * 40 * QL);
        for (t = 0; t < lm; t++) {
          var s2 = R();
          C2W(patchA + sx * ph, patchB + sy * ph, 0.06, B3);
          C2W(LA + sx * fh, LB + sy * fh, LW, C3);
          H3[0] = B3[0] + (C3[0] - B3[0]) * s2; H3[1] = B3[1] + (C3[1] - B3[1]) * s2; H3[2] = B3[2] + (C3[2] - B3[2]) * s2;
          C2W(patchA + sx * ph, patchB + sy * ph, HIDE, A3);
          putV(H3, A3, 0, 1, 0.55, G_PIC, 0.02 + 0.4 * s2);
        }
      }
    })();

    // ================================================================ 3: the drawn face and the list
    var FYAW = 0.5, FCX = -30, FCZ = -15, FY0 = 11.5;
    var FXv = [Math.cos(FYAW), 0, -Math.sin(FYAW)], FZv = [Math.sin(FYAW), 0, Math.cos(FYAW)];
    function F2W(x, y, z, out) {
      out[0] = FCX + x * FXv[0] + z * FZv[0];
      out[1] = FY0 + y;
      out[2] = FCZ + x * FXv[2] + z * FZv[2];
      return out;
    }
    var FW = new THREE.Matrix4().makeBasis(V3.set(FXv[0], FXv[1], FXv[2]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(FZv[0], FZv[1], FZv[2]));
    FW.setPosition(FCX, FY0, FCZ);
    var FWi = new THREE.Matrix4().copy(FW).invert();
    var FQ = new THREE.Quaternion().setFromRotationMatrix(FW);
    var FHIDE = -0.85;
    // the drawing stands turned by 15 degrees with its board, its right side further away, and is drawn at
    // four fifths of the size of its own coordinates
    var FTURN = 15 * PI / 180, fcT = Math.cos(FTURN), fsT = Math.sin(FTURN), FSC = 0.8;
    function FD(x, y, z, out) { x *= FSC; y *= FSC; return F2W(x * fcT + z * fsT, y, -x * fsT + z * fcT, out); }
    var FDQ = new THREE.Quaternion().copy(FQ).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), FTURN));

    // a line on the drawing; dashed lines leave gaps
    function lineF(x0, y0, x1, y1, z, dens, k0, s0, dash) {
      var dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy), mcount = Math.max(2, Math.round(L * dens));
      for (var t = 0; t < mcount; t++) {
        var s = (t + R()) / mcount;
        if (dash && (s * L) % dash > dash * 0.55) continue;
        FD(x0 + dx * s, y0 + dy * s, z, H3);
        putV(H3, H3, k0, k0, s0, G_FACE, 0);
      }
    }
    // a curve on the drawing, given as a function of 0..1
    var CP = [0, 0];
    function curveF(fn, len, z, dens, k0, s0) {
      var mcount = Math.max(4, Math.round(len * dens));
      for (var t = 0; t < mcount; t++) {
        fn((t + R()) / mcount, CP);
        FD(CP[0], CP[1], z, H3);
        putV(H3, H3, k0, k0, s0, G_FACE, 0);
      }
    }
    var FA = 4.25, FB = 5.9;
    (function face() {
      var dO = 120 * QL, dM = 120 * QL, dG = 50 * QL;
      // the head: an egg-shaped outline, a little narrower at the chin
      curveF(function (s, o) {
        var t = s * TAU, nar = 1 - 0.12 * Math.max(0, -Math.sin(t));
        o[0] = FA * Math.cos(t) * nar; o[1] = FB * Math.sin(t);
      }, 32, 0, dO, 0, 0.95);
      // ears, as small arcs
      curveF(function (s, o) { var t = -1.3 + 2.6 * s; o[0] = -FA - 0.42 * Math.cos(t); o[1] = 0.6 + 0.95 * Math.sin(t); }, 3.2, 0, dM, 0, 0.8);
      curveF(function (s, o) { var t = -1.3 + 2.6 * s; o[0] = FA + 0.42 * Math.cos(t); o[1] = 0.6 + 0.95 * Math.sin(t); }, 3.2, 0, dM, 0, 0.8);
      // eyes: simple almond outlines with a small circle in each, and brows
      for (var e = -1; e <= 1; e += 2) {
        var ex = 1.6 * e;
        curveF(function (s, o) { var x = -0.8 + 1.6 * s; o[0] = ex + x; o[1] = 1.0 + 0.3 * Math.pow(1 - x * x / 0.64, 0.75); }, 1.9, 0, dM, 0, 0.85);
        curveF(function (s, o) { var x = -0.8 + 1.6 * s; o[0] = ex + x; o[1] = 1.0 - 0.22 * Math.pow(1 - x * x / 0.64, 0.75); }, 1.8, 0, dM, 0, 0.85);
        curveF(function (s, o) { var t = s * TAU; o[0] = ex + 0.19 * Math.cos(t); o[1] = 1.02 + 0.19 * Math.sin(t); }, 1.2, 0, dM, 0, 0.85);
        curveF(function (s, o) { var x = -0.85 + 1.7 * s; o[0] = ex + x; o[1] = 1.85 + 0.18 * (1 - x * x / 0.72) + 0.06 * x * e; }, 1.8, 0, dM * 0.8, 0, 0.75);
      }
      // nose: a line down and a small curve for its base
      lineF(0.05, 0.75, 0.18, -0.95, 0, dM, 0, 0.8);
      curveF(function (s, o) { var x = -0.55 + 1.1 * s; o[0] = x; o[1] = -1.15 - 0.16 * (1 - x * x / 0.3); }, 1.3, 0, dM, 0, 0.8);
      // mouth
      curveF(function (s, o) { var x = -1.3 + 2.6 * s; o[0] = x; o[1] = -2.62 - 0.04 * (1 - x * x / 1.69); }, 2.7, 0, dM, 0, 0.85);
      // neck
      lineF(-1.55, -5.55, -1.7, -7.2, 0, dM * 0.8, 0, 0.75);
      lineF(1.55, -5.55, 1.7, -7.2, 0, dM * 0.8, 0, 0.75);
      // construction lines, dashed and dim, as on a technical drawing
      lineF(0, -7.0, 0, 7.0, 0, dG, 1, 0.75, 0.32);
      lineF(-5.4, 1.0, 5.4, 1.0, 0, dG, 1, 0.75, 0.32);
      lineF(-5.4, -2.62, 5.4, -2.62, 0, dG, 1, 0.75, 0.32);
      // the drawing's frame
      var fx = 5.75, fy = 7.35, dFr = 70 * QL;
      lineF(-fx, -fy, fx, -fy, 0, dFr, 0, 0.7); lineF(-fx, fy, fx, fy, 0, dFr, 0, 0.7);
      lineF(-fx, -fy, -fx, fy, 0, dFr, 0, 0.7); lineF(fx, -fy, fx, fy, 0, dFr, 0, 0.7);
    })();

    // ---- the face as a list of numbers: thirty values, drawn as thin bars of different heights
    var NB = 30, ENC = [], STO = [[], [], []], DIST = [0, 0, 0];
    for (i = 0; i < NB; i++) ENC.push(0.12 + 0.88 * R());
    for (i = 0; i < NB; i++) {
      STO[0].push(0.12 + 0.88 * R());                                       // A: another face
      STO[1].push(cl(ENC[i] + (R() - 0.5) * 0.12));                         // B: the same face, stored earlier
      STO[2].push(i % 3 === 0 ? ENC[i] : 0.12 + 0.88 * R());                // C: another face, a little alike
    }
    for (var si = 0; si < 3; si++) {
      var dsum = 0;
      for (i = 0; i < NB; i++) dsum += (STO[si][i] - ENC[i]) * (STO[si][i] - ENC[i]);
      DIST[si] = Math.sqrt(dsum);
    }
    var DMAX = Math.max(DIST[0], DIST[1], DIST[2]);
    // the strip on the face: in front of it, across its lower half (face coordinates, metres)
    var SB0 = -1.6, SX0 = -4.06, SDX = 0.28, SZ0 = 1.1, SH0 = 0.25, SH1 = 1.5;
    // the list: its three entries with their stored strips, and the place beside B where the new strip is laid
    var SY = [4.2, 0, -4.2], LX0 = 10.85, LDX = 0.12, LSC0 = LDX / SDX, LXC = 12.3, LW2 = 5.4, LH2 = 13.2;
    var PX0 = 5.6, PZ = 0.35, PB = SY[1] - 0.55, DTRACK = 3.0;
    // a point in the world given back in the face's own frame
    function toF(w, out) {
      var dx = w[0] - FCX, dz = w[2] - FCZ;
      out[0] = dx * FXv[0] + dz * FXv[2]; out[1] = w[1] - FY0; out[2] = dx * FZv[0] + dz * FZv[2];
      return out;
    }
    var HF = [0, 0, 0];
    // one bar: a thin column of points with a brighter point at its top; hid, when given, is where it waits
    function barF(x, y0, h, z, dens, k0, ka, s0, d0, hid, grp) {
      var mcount = Math.max(3, Math.round(h * dens));
      for (var t = 0; t < mcount + 3; t++) {
        var top = t >= mcount, f = top ? 1 : (t + R()) / mcount;
        F2W(x + (top ? 0 : (R() - 0.5) * 0.035), y0 + h * f, z, H3);
        if (hid) F2W(hid[0], hid[1], hid[2], A3); else { A3[0] = H3[0]; A3[1] = H3[1]; A3[2] = H3[2]; }
        putV(H3, A3, top ? 3 : k0, top && ka !== 1 ? 3 : ka, top ? s0 * 1.25 : s0, grp, d0);
      }
    }
    (function strip() {
      // each bar rises out of the face behind it, bar after bar from left to right
      var dS = 90 * QL;
      for (var bi = 0; bi < NB; bi++) {
        var x = SX0 + SDX * bi, h = SH0 + SH1 * ENC[bi], d0 = 0.04 + 0.8 * bi / (NB - 1);
        FD(x * 0.7 / FSC, -0.4 / FSC, FHIDE, C3); toF(C3, HF);
        barF(x, SB0, h, SZ0, dS, 0, 1, 0.85, d0, HF, G_WEB);
      }
      // the strip's base line
      var nl = Math.round(SDX * NB * 40 * QL);
      for (var t = 0; t < nl; t++) {
        var f = (t + R()) / nl, x2 = SX0 - 0.15 + (SDX * (NB - 1) + 0.3) * f;
        F2W(x2, SB0 - 0.06, SZ0, H3); FD(x2 * 0.7 / FSC, -0.4 / FSC, FHIDE, A3);
        putV(H3, A3, 0, 1, 0.6, G_WEB, 0.02 + 0.8 * f);
      }
    })();
    (function stored() {
      var dS = 160 * QL;
      for (var e2 = 0; e2 < 3; e2++) {
        var y0 = SY[e2] - 0.55, isB = e2 === 1;
        for (var bi = 0; bi < NB; bi++) {
          var h = (SH0 + SH1 * STO[e2][bi]) * LSC0;
          // B lights up when it is found; A and C stay as they are
          barF(LX0 + LDX * bi, y0, h, 0.1, dS, isB ? 3 : 0, 0, isB ? 0.8 : 0.7, isB ? 0.86 + 0.06 * R() : 0, null, G_FACE);
        }
        // the track of the distance bar, dim, and the bar itself growing out of the list from the left
        var yD = SY[e2] - 1.35, len = 0.25 + (DTRACK - 0.25) * DIST[e2] / DMAX;
        var nt = Math.round(DTRACK * 50 * QL);
        for (var t = 0; t < nt; t++) {
          F2W(LX0 + DTRACK * (t + R()) / nt, yD, 0.08, H3);
          putV(H3, H3, 1, 1, 0.55, G_FACE, 0);
        }
        var d0 = [0.03, 0.3, 0.46][e2], d1 = [0.24, 0.36, 0.64][e2];
        var nd = Math.round(len * 240 * QL);
        for (t = 0; t < nd; t++) {
          var f = (t + R()) / nd, yy = yD + (R() - 0.5) * 0.17;
          F2W(LX0 + len * f, yy, 0.1, H3); F2W(LX0 + len * f, yy, -0.5, A3);
          putV(H3, A3, 0, 1, 0.8, G_FACE, d0 + (d1 - d0) * f);
          if (isB) { F2W(LX0 + len * f, yy, 0.12, H3); putV(H3, A3, 3, 1, 1.0, G_FACE, 0.84 + 0.05 * f); }
        }
      }
    })();

    // ================================================================ 4: the learning toys
    // three plinths in a row, the row turned to face the camera's last rest; toy coordinates: x along the
    // row, y up, z out of it towards the viewer
    var TC = [44, 0, 22], TYAW = 0, PT = 0.7, PW2 = 2.2, PD2 = 1.3, TOX = [-5.5, 0, 5.5];
    var TXv = [Math.cos(TYAW), 0, -Math.sin(TYAW)], TZv = [Math.sin(TYAW), 0, Math.cos(TYAW)];
    function T2W(x, y, z, out) {
      out[0] = TC[0] + x * TXv[0] + z * TZv[0];
      out[1] = y;
      out[2] = TC[2] + x * TXv[2] + z * TZv[2];
      return out;
    }
    var TQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), TYAW);
    // a point of a toy: home and second place both in toy coordinates
    function putT(hx, hy, hz, ax, ay, az, k0, ka, s0, d0) {
      T2W(hx, hy, hz, H3); T2W(ax, ay, az, A3);
      putV(H3, A3, k0, ka, s0, G_TOY, d0);
    }
    function lineT(ax, ay, az, bx, by, bz, dens, k0, ka, s0, d0) {
      var dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.sqrt(dx * dx + dy * dy + dz * dz);
      var mcount = Math.max(2, Math.round(L * dens));
      for (var t = 0; t < mcount; t++) {
        var s = (t + R()) / mcount;
        putT(ax + dx * s, ay + dy * s, az + dz * s, ax + dx * s, ay + dy * s, az + dz * s, k0, ka, s0, d0);
      }
    }
    // the plinths: a bright top edge and dim upright edges
    (function plinths() {
      var dP = 80 * QL;
      for (var c = 0; c < 3; c++) {
        var x0 = TOX[c] - PW2, x1 = TOX[c] + PW2, z0 = -PD2, z1 = PD2;
        lineT(x0, PT, z1, x1, PT, z1, dP, 0, 0, 0.85, 0); lineT(x0, PT, z0, x1, PT, z0, dP, 0, 0, 0.7, 0);
        lineT(x0, PT, z0, x0, PT, z1, dP, 0, 0, 0.75, 0); lineT(x1, PT, z0, x1, PT, z1, dP, 0, 0, 0.75, 0);
        lineT(x0, 0.05, z1, x0, PT, z1, dP * 0.6, 1, 1, 0.7, 0); lineT(x1, 0.05, z1, x1, PT, z1, dP * 0.6, 1, 1, 0.7, 0);
      }
    })();

    // ---- clustering: scattered points drift into three groups
    var KB_TILT = 14 * PI / 180, kbc = Math.cos(KB_TILT), kbs = Math.sin(KB_TILT);
    var KB = [TOX[0], PT + 2.0, -0.2], KBW = 2.05, KBH = 1.3;
    function K2L(s, t, out) { out[0] = KB[0] + s; out[1] = KB[1] + t * kbc; out[2] = KB[2] - t * kbs; return out; }
    var KC = [[-1.1, 0.52], [1.12, 0.6], [0.1, -0.66]];
    (function clusters() {
      var nc = Math.max(320, Math.round(1200 * Q));
      for (var c = 0; c < nc; c++) {
        var s = (R() * 2 - 1) * KBW * 0.96, t = (R() * 2 - 1) * KBH * 0.94;
        var bi = 0, bd = 1e9;
        for (var g = 0; g < 3; g++) { var dx = s - KC[g][0], dy = t - KC[g][1], dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; bi = g; } }
        // each point goes to the group nearest to it: a soft round group, a little elongated
        var r1 = Math.sqrt(-2 * Math.log(1 - R() * 0.97)), th = R() * TAU;
        var hs = KC[bi][0] + Math.cos(th) * r1 * 0.27, ht = KC[bi][1] + Math.sin(th) * r1 * 0.2;
        K2L(hs, ht, B3); K2L(s, t, C3);
        var big = R() < 0.12;
        putT(B3[0], B3[1], B3[2], C3[0], C3[1], C3[2], 0, 0, big ? 1.25 : 0.85, 0.04 + 0.5 * R());
      }
      // the middle of each group: a small cross that lights up once the groups have formed
      var dX = Math.round(36 * QL);
      for (var g2 = 0; g2 < 3; g2++) for (var t2 = 0; t2 < dX; t2++) {
        var f = (R() - 0.5) * 0.4, horiz = t2 % 2 === 0;
        K2L(KC[g2][0] + (horiz ? f : 0), KC[g2][1] + (horiz ? 0 : f), B3);
        putT(B3[0], B3[1], B3[2] + 0.05, B3[0], B3[1], B3[2] + 0.05, 3, 1, 0.95, 0.66);
      }
      // a thin frame round the field
      var dF = 55 * QL, fw = KBW + 0.15, fh = KBH + 0.15;
      var cs = [[-fw, -fh], [fw, -fh], [fw, fh], [-fw, fh]];
      for (var e = 0; e < 4; e++) {
        K2L(cs[e][0], cs[e][1], B3); K2L(cs[(e + 1) % 4][0], cs[(e + 1) % 4][1], C3);
        lineT(B3[0], B3[1], B3[2], C3[0], C3[1], C3[2], dF, 1, 1, 0.65, 0);
      }
    })();

    // ---- gradient descent: a valley of wire mesh, and the path a rolling ball takes down to its lowest point
    var VS = 0.7, VSY = 0.78, VY = PT + 0.3, VHX = 3.0, VHZ = 2.0;
    function vf(x, z) { return 0.11 * (x - 0.45) * (x - 0.45) + 0.24 * (z + 0.15) * (z + 0.15) + 0.17 * Math.sin(1.4 * x + 0.6) * Math.cos(1.1 * z); }
    function V2L(x, z, lift, out) { out[0] = TOX[1] + x * VS; out[1] = VY + vf(x, z) * VSY + lift; out[2] = z * VS; return out; }
    var path = [], plen = [];
    (function descend() {
      var px = -2.7, pz = 1.75, vx = 0, vz = 0, e = 0.001, L = 0;
      path.push(px, pz); plen.push(0);
      for (var s = 0; s < 500; s++) {
        var gx = (vf(px + e, pz) - vf(px - e, pz)) / (2 * e), gz = (vf(px, pz + e) - vf(px, pz - e)) / (2 * e);
        vx = 0.92 * vx - 0.035 * gx; vz = 0.92 * vz - 0.035 * gz;
        px += vx; pz += vz;
        L += Math.sqrt(vx * vx + vz * vz);
        path.push(px, pz); plen.push(L);
        if (s > 80 && Math.abs(vx) + Math.abs(vz) < 0.0005) break;
      }
      for (var i2 = 0; i2 < plen.length; i2++) plen[i2] /= L;
    })();
    var NPATH = plen.length;
    var BALL_LIFT = 0.26;
    function ballAt(s, out) {
      var i3 = 1;
      while (i3 < NPATH - 1 && plen[i3] < s) i3++;
      var s0 = plen[i3 - 1], s1 = plen[i3], f = s1 > s0 ? cl((s - s0) / (s1 - s0)) : 1;
      var x = path[2 * i3 - 2] + (path[2 * i3] - path[2 * i3 - 2]) * f, z = path[2 * i3 - 1] + (path[2 * i3 + 1] - path[2 * i3 - 1]) * f;
      V2L(x, z, BALL_LIFT, out);
      return T2W(out[0], out[1], out[2], out);
    }
    (function valley() {
      var dV = 75 * QL, nx = 15, nz = 11, i2, t;
      for (i2 = 0; i2 < nx; i2++) {
        var x = -VHX + 2 * VHX * i2 / (nx - 1), mz = Math.round(2 * VHZ * VS * dV);
        for (t = 0; t < mz; t++) {
          var z = -VHZ + 2 * VHZ * (t + R()) / mz, y = vf(x, z);
          V2L(x, z, 0, B3);
          putT(B3[0], B3[1], B3[2], B3[0], B3[1], B3[2], y < 0.55 ? 0 : 1, y < 0.55 ? 0 : 1, 0.7, 0);
        }
      }
      for (i2 = 0; i2 < nz; i2++) {
        var z2 = -VHZ + 2 * VHZ * i2 / (nz - 1), mx = Math.round(2 * VHX * VS * dV);
        for (t = 0; t < mx; t++) {
          var x2 = -VHX + 2 * VHX * (t + R()) / mx, y2 = vf(x2, z2);
          V2L(x2, z2, 0, B3);
          putT(B3[0], B3[1], B3[2], B3[0], B3[1], B3[2], y2 < 0.55 ? 0 : 1, y2 < 0.55 ? 0 : 1, 0.7, 0);
        }
      }
      // the lowest point: a small ring on the mesh that lights up when the ball settles in it
      var dR = Math.round(60 * QL), mxp = path[2 * NPATH - 2], mzp = path[2 * NPATH - 1];
      V2L(mxp, mzp, 0.04, C3);
      for (t = 0; t < dR; t++) {
        var th = (t + R()) / dR * TAU;
        putT(C3[0] + 0.36 * Math.cos(th), C3[1], C3[2] + 0.36 * Math.sin(th), C3[0] + 0.36 * Math.cos(th), C3[1], C3[2] + 0.36 * Math.sin(th), 3, 1, 0.9, 0.9);
      }
      // the ball's trail: points along its path rise out of the plinth just as the ball passes them
      var nT = Math.round(260 * QL);
      for (t = 0; t < nT; t++) {
        var sT = (t + R()) / nT, iT = 1;
        while (iT < NPATH - 1 && plen[iT] < sT) iT++;
        var xT = path[2 * iT], zT = path[2 * iT + 1];
        var rT = 1 - Math.pow(1 - sT, 1 / 2.2), uT = RL0 + (RL1 - RL0) * rT;
        V2L(xT, zT, 0.06, B3);
        putT(B3[0], B3[1], B3[2], B3[0], PT * 0.5, B3[2], 0, 1, 1.0, cl((uT - TY0) / (TY1 - TY0)) / 0.88);
      }
    })();

    // ---- attention: a row of words as bars; one lights up and reaches out to the others
    var AB = [0.36, 0.6, 0.45, 0.65, 0.32, 0.52, 0.4], AGAP = 0.12, AH = 0.28, SRC = 2;
    var AWT = [0.35, 0.85, 1, 0.95, 0.15, 0.55, 0.25];     // how strongly the lit word attends to each
    var AY = PT + 0.85, AZ = 0.2, ABX = [];
    (function attention() {
      var tot = 0, c;
      for (c = 0; c < AB.length; c++) tot += AB[c] + (c ? AGAP : 0);
      var x = TOX[2] - tot / 2;
      for (c = 0; c < AB.length; c++) { ABX.push(x + AB[c] / 2); x += AB[c] + AGAP; }
      var dB = 130 * QL;
      for (c = 0; c < AB.length; c++) {
        var cx = ABX[c], hw = AB[c] / 2, src = c === SRC;
        var kh = src ? 3 : AWT[c] > 0.5 ? 0 : 1, sz = src ? 1.1 : 0.7 + 0.35 * AWT[c], dd = src ? 0.2 : 0.55 + 0.25 * AWT[c];
        lineT(cx - hw, AY - AH / 2, AZ, cx + hw, AY - AH / 2, AZ, dB, kh, 1, sz, dd);
        lineT(cx - hw, AY + AH / 2, AZ, cx + hw, AY + AH / 2, AZ, dB, kh, 1, sz, dd);
        lineT(cx - hw, AY - AH / 2, AZ, cx - hw, AY + AH / 2, AZ, dB, kh, 1, sz, dd);
        lineT(cx + hw, AY - AH / 2, AZ, cx + hw, AY + AH / 2, AZ, dB, kh, 1, sz, dd);
        // a faint fill
        var nf = Math.round(AB[c] * 90 * QL);
        for (var t = 0; t < nf; t++) {
          var fx = cx + (R() - 0.5) * AB[c] * 0.9, fy = AY + (R() - 0.5) * AH * 0.8;
          putT(fx, fy, AZ, fx, fy, AZ, src ? 3 : 1, 1, src ? 0.8 : 0.5, dd);
        }
      }
      // the lines of attention: arcs above the bars, as bright and dense as the attention is strong
      for (c = 0; c < AB.length; c++) {
        if (c === SRC) continue;
        var w = AWT[c], ax = ABX[SRC], bx = ABX[c], hgt = 0.3 + 0.27 * Math.abs(c - SRC);
        var L = Math.abs(bx - ax) * 1.3 + hgt, mcount = Math.round(L * (30 + 140 * w) * QL);
        for (var t2 = 0; t2 < mcount; t2++) {
          var s = (t2 + R()) / mcount;
          var hx = ax + (bx - ax) * s, hy = AY + AH / 2 + 0.05 + hgt * Math.sin(PI * s);
          putT(hx, hy, AZ, ax, AY + AH / 2, AZ, w > 0.5 ? 0 : 1, 3, 0.45 + 0.75 * w, 0.28 + 0.3 * s + 0.04 * Math.abs(c - SRC));
        }
      }
    })();

    // ================================================================ dust, wide and thin, and whatever is left
    while (n < N) {
      var dx1 = -80 + R() * 160, dz1 = -60 + R() * 120, dy1 = 0.3 + Math.pow(R(), 1.6) * 30;
      var br = R() < 0.04;
      put(dx1, dy1, dz1, dx1, dy1, dz1, br ? 0 : 1, br ? 0 : 1, br ? 0.5 : 0.3 + 0.45 * R(), G_DUST, 0);
    }

    // ================================================================ solids
    var solids = new THREE.Group();
    var core = ctx.core;
    // a dark material tinted like the lower sky, so a backing reads as a pane in the air, not a black hole
    function tinted() {
      var uni = {}, key;
      for (key in core.uniforms) uni[key] = core.uniforms[key];
      uni.uCore = { value: new THREE.Color() };
      return new THREE.ShaderMaterial({ uniforms: uni, vertexShader: core.vertexShader, fragmentShader: core.fragmentShader, side: THREE.DoubleSide });
    }
    var backMat = tinted();
    var canvasBack = new THREE.Mesh(new THREE.BoxGeometry(PS + 0.3, PS + 0.3, 0.25), backMat);
    C2W(PS / 2, PS / 2, -0.3, H3);
    canvasBack.position.set(H3[0], H3[1], H3[2]); canvasBack.quaternion.copy(CQ);
    canvasBack.onBeforeRender = function () { if (backMat.uniforms.uMid) backMat.uniforms.uCore.value.copy(backMat.uniforms.uMid.value).multiplyScalar(0.55); };
    solids.add(canvasBack);
    var loupeBack = new THREE.Mesh(new THREE.BoxGeometry(2 * LH + 0.5, 2 * LH + 0.5, 0.12), core);
    loupeBack.quaternion.copy(CQ);
    solids.add(loupeBack);
    var LB_PATCH = [0, 0, 0], LB_OPEN = [0, 0, 0];
    C2W(patchA, patchB, -0.3, LB_PATCH); C2W(LA, LB, LW - 0.22, LB_OPEN);

    function canvasEl(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    function texOf(c) { var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
    var FONT = '"Segoe UI", system-ui, sans-serif';
    // the drawing board: dark, with a faint grid, as a sheet of drawing paper on an instrument screen
    var BW = 10.0, BH = 12.6, BPX = HIGH ? 1024 : 512, BSC = BPX / BW, BPY = Math.round(BH * BSC);
    var boardCv = canvasEl(BPX, BPY);
    (function () {
      var g = boardCv.getContext('2d');
      var gr = g.createLinearGradient(0, 0, 0, BPY);
      gr.addColorStop(0, '#061713'); gr.addColorStop(1, '#030b09');
      g.fillStyle = gr; g.fillRect(0, 0, BPX, BPY);
      for (var x = 0; x <= BW + 0.01; x += 0.5) {
        var major = Math.abs(x / 2.5 - Math.round(x / 2.5)) < 0.01;
        g.fillStyle = major ? 'rgba(150,255,215,0.075)' : 'rgba(150,255,215,0.035)';
        g.fillRect(Math.round(x * BSC), 0, major ? 2 : 1, BPY);
      }
      for (var y = 0; y <= BH + 0.01; y += 0.5) {
        var major2 = Math.abs(y / 2.5 - Math.round(y / 2.5)) < 0.01;
        g.fillStyle = major2 ? 'rgba(150,255,215,0.075)' : 'rgba(150,255,215,0.035)';
        g.fillRect(0, Math.round(y * BSC), BPX, major2 ? 2 : 1);
      }
      g.strokeStyle = 'rgba(170,255,225,0.16)'; g.lineWidth = 3; g.strokeRect(6, 6, BPX - 12, BPY - 12);
    })();
    // the list: three entries, each with its tag
    var LPX = HIGH ? 512 : 256, LSC = LPX / LW2, LPY = Math.round(LH2 * LSC);
    var listCv = canvasEl(LPX, LPY);
    (function () {
      var g = listCv.getContext('2d');
      g.fillStyle = '#040f0c'; g.fillRect(0, 0, LPX, LPY);
      function X(x) { return (x - (LXC - LW2 / 2)) * LSC; }
      function Y(y) { return (LH2 / 2 - y) * LSC; }
      var tags = ['A', 'B', 'C'];
      for (var s = 0; s < 3; s++) {
        var x0 = X(LX0 - 0.95), y0 = Y(SY[s] + 1.95), w = 4.85 * LSC, h = 3.9 * LSC, r = 0.3 * LSC;
        g.beginPath();
        g.moveTo(x0 + r, y0); g.lineTo(x0 + w - r, y0); g.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
        g.lineTo(x0 + w, y0 + h - r); g.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
        g.lineTo(x0 + r, y0 + h); g.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
        g.lineTo(x0, y0 + r); g.quadraticCurveTo(x0, y0, x0 + r, y0); g.closePath();
        g.fillStyle = 'rgba(120,255,200,0.035)'; g.fill();
        g.strokeStyle = 'rgba(170,255,225,0.22)'; g.lineWidth = Math.max(2, 0.04 * LSC); g.stroke();
        g.fillStyle = '#bff3dc'; g.font = '600 ' + Math.round(0.62 * LSC) + 'px ' + FONT;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(tags[s], X(LX0 - 0.5), Y(SY[s] + 1.35));
      }
    })();
    var boardTex = texOf(boardCv), listTex = texOf(listCv);
    var SCREEN_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
    var SCREEN_FS = [
      'uniform sampler2D uT; uniform float uFade;',
      'varying vec2 vUv;',
      'void main() {',
      '  vec2 fc = floor(gl_FragCoord.xy);',
      '  float dith = fract(sin(dot(fc, vec2(12.9898, 78.233))) * 43758.5453);',
      '  if (dith > clamp(uFade * 2.5, 0.0, 1.0)) discard;',
      '  gl_FragColor = vec4(texture2D(uT, vUv).rgb * uFade, 1.0);',
      '  #include <tonemapping_fragment>',
      '  #include <colorspace_fragment>',
      '}'].join('\n');
    function screenMat(tex) {
      return new THREE.ShaderMaterial({ uniforms: { uT: { value: tex }, uFade: { value: 0 } }, vertexShader: SCREEN_VS, fragmentShader: SCREEN_FS, side: THREE.DoubleSide });
    }
    var boardMat = screenMat(boardTex), listMat = screenMat(listTex);
    var board = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), boardMat);
    FD(0, 0, -0.45, H3); board.position.set(H3[0], H3[1], H3[2]); board.quaternion.copy(FDQ);
    solids.add(board);
    var boardBack = new THREE.Mesh(new THREE.BoxGeometry(BW, BH, 0.2), core);
    FD(0, 0, -0.58, H3); boardBack.position.set(H3[0], H3[1], H3[2]); boardBack.quaternion.copy(FDQ);
    solids.add(boardBack);
    var list = new THREE.Mesh(new THREE.PlaneGeometry(LW2, LH2), listMat);
    F2W(LXC, 0, -0.05, H3); list.position.set(H3[0], H3[1], H3[2]); list.quaternion.copy(FQ);
    solids.add(list);
    var listBack = new THREE.Mesh(new THREE.BoxGeometry(LW2, LH2, 0.2), core);
    F2W(LXC, 0, -0.18, H3); listBack.position.set(H3[0], H3[1], H3[2]); listBack.quaternion.copy(FQ);
    solids.add(listBack);
    // the plinths
    var plinthGeo = new THREE.BoxGeometry(2 * PW2 - 0.1, PT - 0.04, 2 * PD2 - 0.1);
    var plinths = [];
    for (var pc = 0; pc < 3; pc++) {
      var pm = new THREE.Mesh(plinthGeo, core);
      T2W(TOX[pc], (PT - 0.04) / 2, 0, H3); pm.position.set(H3[0], H3[1], H3[2]); pm.quaternion.copy(TQ);
      solids.add(pm); plinths.push(pm);
    }

    // ================================================================ lights
    var lights = new THREE.Group();
    var FS_END = ['  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '}'].join('\n');
    function lightMat(uniforms, body) {
      return new THREE.ShaderMaterial({
        uniforms: uniforms, vertexShader: SCREEN_VS, fragmentShader: body + '\n' + FS_END,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
      });
    }
    // the soft borders between the three groups: each group's ground glows faintly, the borders between them
    // stay dark with a fine bright seam
    var voroMat = lightMat({ uAmt: { value: 0 }, uC0: { value: new THREE.Vector2(KC[0][0], KC[0][1]) }, uC1: { value: new THREE.Vector2(KC[1][0], KC[1][1]) }, uC2: { value: new THREE.Vector2(KC[2][0], KC[2][1]) }, uHalf: { value: new THREE.Vector2(KBW + 0.2, KBH + 0.2) } }, [
      'uniform float uAmt; uniform vec2 uC0; uniform vec2 uC1; uniform vec2 uC2; uniform vec2 uHalf; varying vec2 vUv;',
      'void main() {',
      '  vec2 p = (vUv - 0.5) * 2.0 * uHalf;',
      '  float d0 = distance(p, uC0), d1 = distance(p, uC1), d2 = distance(p, uC2);',
      '  float a = min(d0, min(d1, d2)), b = d0 + d1 + d2 - a - max(d0, max(d1, d2));',
      '  float seam = 1.0 - smoothstep(0.0, 0.12, b - a);',
      '  float near = exp(-a * a * 1.6);',
      '  vec2 e = min(vUv, 1.0 - vUv); float edge = smoothstep(0.0, 0.05, min(e.x, e.y * 1.6));',
      '  vec3 c = vec3(0.55, 1.0, 0.82) * (0.05 * near + 0.03 * (1.0 - seam) + 0.32 * seam * smoothstep(0.0, 0.3, b - 0.2));',
      '  gl_FragColor = vec4(c * edge * uAmt, 1.0);'
    ].join('\n'));
    var voro = new THREE.Mesh(new THREE.PlaneGeometry(2 * KBW + 0.4, 2 * KBH + 0.4), voroMat);
    K2L(0, 0, B3); T2W(B3[0], B3[1], B3[2] - 0.08, H3); voro.position.set(H3[0], H3[1], H3[2]);
    voro.quaternion.setFromEuler(E.set(-KB_TILT, TYAW, 0, 'YXZ'));
    lights.add(voro);
    // ---- the picture's pixels as soft glowing tiles under the points, so each pixel reads as a square:
    // on the picture (where an island has gone they go dark), on each lifted island, and in the magnifier
    var pixData = new Uint8Array(NP * 4);
    for (p = 0; p < NP; p++) {
      pixData[p * 4] = Math.round(bri[p] * 255); pixData[p * 4 + 1] = lab[p] + 1; pixData[p * 4 + 2] = 0; pixData[p * 4 + 3] = 255;
    }
    var pixTex = new THREE.DataTexture(pixData, GN, GN, THREE.RGBAFormat);
    pixTex.magFilter = THREE.NearestFilter; pixTex.minFilter = THREE.NearestFilter; pixTex.needsUpdate = true;
    var TILE_GLSL = [
      'uniform sampler2D uPix;',
      'const vec3 MINT = vec3(0.72, 1.0, 0.88);',
      'const vec3 AMBER = vec3(0.89, 0.40, 0.045);',
      'float tile(vec2 f, float m0) { vec2 q = abs(f - 0.5); return 1.0 - smoothstep(m0, m0 + 0.05, max(q.x, q.y)); }',
      'vec4 texel(vec2 cell) { return texture2D(uPix, (cell + 0.5) / ' + GN.toFixed(1) + '); }',
      'float idOf(vec4 t) { return floor(t.g * 255.0 + 0.5) - 1.0; }',
      'vec3 glowOf(float v) { return MINT * (0.012 + 0.26 * v * v); }'
    ].join('\n');
    var picTileMat = new THREE.ShaderMaterial({
      uniforms: { uPix: { value: pixTex }, uGone: { value: [0, 0, 0, 0, 0, 0] }, uAmt: { value: 0 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: SCREEN_VS,
      fragmentShader: [TILE_GLSL, 'uniform float uGone[6]; uniform float uAmt; varying vec2 vUv;',
        'void main() {',
        '  vec2 g = vUv * ' + GN.toFixed(1) + ';',
        '  vec4 t = texel(floor(g));',
        '  float id = idOf(t), gone = 0.0;',
        '  for (int k = 0; k < 6; k++) if (abs(id - float(k)) < 0.5) gone = uGone[k];',
        '  vec3 c = glowOf(t.r) * tile(fract(g), 0.4) * (1.0 - gone) * uAmt;',
        '  gl_FragColor = vec4(c, 1.0);'
      ].join('\n') + '\n' + FS_END
    });
    var picTiles = new THREE.Mesh(new THREE.PlaneGeometry(PS, PS), picTileMat);
    C2W(PS / 2, PS / 2, -0.03, H3); picTiles.position.set(H3[0], H3[1], H3[2]); picTiles.quaternion.copy(CQ);
    picTiles.frustumCulled = false;
    lights.add(picTiles);
    // one quad per island over its own box, moved by its own matrix; only its own pixels are drawn
    var iv = [], iuv = [], iid = [], iix = [];
    for (k = 0; k < K; k++) {
      var a0 = 99, a1 = -99, b0 = 99, b1 = -99;
      for (p = 0; p < NP; p++) if (lab[p] === k) {
        var ci2 = p % GN, cj2 = (p / GN) | 0;
        a0 = Math.min(a0, ci2); a1 = Math.max(a1, ci2 + 1); b0 = Math.min(b0, cj2); b1 = Math.max(b1, cj2 + 1);
      }
      var corners = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
      for (var cv = 0; cv < 4; cv++) {
        C2W(corners[cv][0] * CELL, corners[cv][1] * CELL, 0.0, H3);
        iv.push(H3[0], H3[1], H3[2]); iuv.push(corners[cv][0] / GN, corners[cv][1] / GN); iid.push(k);
      }
      iix.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
    }
    var islGeo = new THREE.BufferGeometry();
    islGeo.setAttribute('position', new THREE.Float32BufferAttribute(iv, 3));
    islGeo.setAttribute('uv', new THREE.Float32BufferAttribute(iuv, 2));
    islGeo.setAttribute('aId', new THREE.Float32BufferAttribute(iid, 1));
    islGeo.setIndex(iix);
    var islM = [];
    for (k = 0; k < 6; k++) islM.push(new THREE.Matrix4());
    var islTileMat = new THREE.ShaderMaterial({
      uniforms: { uPix: { value: pixTex }, uM: { value: islM }, uOn: { value: [0, 0, 0, 0, 0, 0] }, uAmt: { value: 0 },
        uAmbR: { value: -1 }, uLand: { value: new THREE.Vector2(IA.ca / CELL, IA.cb / CELL) } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: ['attribute float aId; uniform mat4 uM[6]; uniform float uOn[6];',
        'varying vec2 vUv; varying float vId; varying float vOn;',
        'void main() {',
        '  int k = int(aId + 0.5);',
        '  vUv = uv; vId = aId; vOn = uOn[k];',
        '  gl_Position = projectionMatrix * modelViewMatrix * (uM[k] * vec4(position, 1.0));',
        '}'].join('\n'),
      fragmentShader: [TILE_GLSL, 'uniform float uAmt; uniform float uAmbR; uniform vec2 uLand;',
        'varying vec2 vUv; varying float vId; varying float vOn;',
        'void main() {',
        '  vec2 g = vUv * ' + GN.toFixed(1) + ', cell = floor(g);',
        '  vec4 t = texel(cell);',
        '  if (abs(idOf(t) - vId) > 0.5) discard;',
        '  vec3 c = glowOf(t.r) * 1.25;',
        // the row's island turns amber outwards from where the row lands
        '  float am = abs(vId - ' + AMB.toFixed(1) + ') < 0.5 ? 1.0 - smoothstep(uAmbR - 1.5, uAmbR, distance(cell + 0.5, uLand)) : 0.0;',
        '  c = mix(c, AMBER * (0.1 + 0.45 * t.r), am);',
        '  gl_FragColor = vec4(c * tile(fract(g), 0.4) * vOn * uAmt, 1.0);'
      ].join('\n') + '\n' + FS_END
    });
    var islTiles = new THREE.Mesh(islGeo, islTileMat);
    islTiles.frustumCulled = false;
    lights.add(islTiles);
    // each island is a thin dark plate made of its own pixels, moved by the same matrices, so a lifted island
    // hides what lies behind it and reads as a separate object
    var sv = [], sn = [], sid = [], six = [], nq = 0, eps = 0.01;
    for (p = 0; p < NP; p++) {
      if (lab[p] < 0) continue;
      var qi = p % GN, qj = (p / GN) | 0;
      var qc = [[qi, qj], [qi + 1, qj], [qi + 1, qj + 1], [qi, qj + 1]];
      for (var qv = 0; qv < 4; qv++) {
        C2W(qc[qv][0] * CELL + (qv === 1 || qv === 2 ? eps : -eps), qc[qv][1] * CELL + (qv >= 2 ? eps : -eps), -0.14, H3);
        sv.push(H3[0], H3[1], H3[2]); sn.push(0, sL, cL); sid.push(lab[p]);
      }
      six.push(nq * 4, nq * 4 + 1, nq * 4 + 2, nq * 4, nq * 4 + 2, nq * 4 + 3);
      nq++;
    }
    var slabGeo = new THREE.BufferGeometry();
    slabGeo.setAttribute('position', new THREE.Float32BufferAttribute(sv, 3));
    slabGeo.setAttribute('normal', new THREE.Float32BufferAttribute(sn, 3));
    slabGeo.setAttribute('aId', new THREE.Float32BufferAttribute(sid, 1));
    slabGeo.setIndex(six);
    var slabUni = {};
    for (var key2 in core.uniforms) slabUni[key2] = core.uniforms[key2];
    slabUni.uM = { value: islM };
    var slabMat = new THREE.ShaderMaterial({
      uniforms: slabUni, fragmentShader: core.fragmentShader, side: THREE.DoubleSide,
      vertexShader: ['attribute float aId; uniform mat4 uM[6]; varying vec3 vW; varying vec3 vN;',
        'void main() {',
        '  mat4 m = modelMatrix * uM[int(aId + 0.5)];',
        '  vec4 w = m * vec4(position, 1.0); vW = w.xyz; vN = mat3(m) * normal;',
        '  gl_Position = projectionMatrix * viewMatrix * w;',
        '}'].join('\n')
    });
    var slabs = new THREE.Mesh(slabGeo, slabMat);
    slabs.frustumCulled = false;
    solids.add(slabs);
    // the magnifier's tiles: the five by five pixels, enlarged
    var loupeTileMat = new THREE.ShaderMaterial({
      uniforms: { uPix: { value: pixTex }, uAmt: { value: 0 }, uOrg: { value: new THREE.Vector2(pi0L, pj0L) } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: SCREEN_VS,
      fragmentShader: [TILE_GLSL, 'uniform float uAmt; uniform vec2 uOrg; varying vec2 vUv;',
        'void main() {',
        '  vec2 g = vUv * ' + LP.toFixed(1) + ';',
        '  vec4 t = texel(uOrg + floor(g));',
        '  gl_FragColor = vec4(glowOf(t.r) * 1.5 * tile(fract(g), 0.42) * uAmt, 1.0);'
      ].join('\n') + '\n' + FS_END
    });
    var loupeTiles = new THREE.Mesh(new THREE.PlaneGeometry(LP * MP, LP * MP), loupeTileMat);
    loupeTiles.quaternion.copy(CQ); loupeTiles.frustumCulled = false;
    lights.add(loupeTiles);
    var LT_PATCH = [0, 0, 0], LT_OPEN = [0, 0, 0];
    C2W(patchA, patchB, -0.02, LT_PATCH); C2W(LA, LB, LW - 0.04, LT_OPEN);

    // the trail the ball leaves on the mesh: a narrow ribbon along its path
    var trailPos = new Float32Array(NPATH * 6), trailT = new Float32Array(NPATH * 2), trailIx = [];
    for (i = 0; i < NPATH; i++) {
      var i0 = Math.max(0, i - 1), i1 = Math.min(NPATH - 1, i + 1);
      var tdx = path[2 * i1] - path[2 * i0], tdz = path[2 * i1 + 1] - path[2 * i0 + 1], tl = Math.sqrt(tdx * tdx + tdz * tdz) || 1;
      var tnx = -tdz / tl * 0.06 / VS, tnz = tdx / tl * 0.06 / VS;
      for (var sd = 0; sd < 2; sd++) {
        var sg = sd ? 1 : -1;
        V2L(path[2 * i] + sg * tnx, path[2 * i + 1] + sg * tnz, 0.06, B3); T2W(B3[0], B3[1], B3[2], H3);
        trailPos[i * 6 + sd * 3] = H3[0]; trailPos[i * 6 + sd * 3 + 1] = H3[1]; trailPos[i * 6 + sd * 3 + 2] = H3[2];
        trailT[i * 2 + sd] = plen[i];
      }
      if (i < NPATH - 1) trailIx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    }
    var trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
    trailGeo.setAttribute('aT', new THREE.BufferAttribute(trailT, 1));
    trailGeo.setIndex(trailIx);
    var trailMat = new THREE.ShaderMaterial({
      uniforms: { uP: { value: 0 }, uAmt: { value: 0 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'attribute float aT; varying float vT; void main() { vT = aT; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: ['uniform float uP; uniform float uAmt; varying float vT;',
        'void main() {',
        '  if (vT > uP) discard;',
        '  float a = 0.35 + 0.65 * smoothstep(uP - 0.3, uP, vT);',
        '  gl_FragColor = vec4(vec3(0.75, 1.0, 0.9) * 1.3 * a * uAmt, 1.0);'
      ].join('\n') + '\n' + FS_END
    });
    var trail = new THREE.Mesh(trailGeo, trailMat);
    trail.frustumCulled = false;
    lights.add(trail);
    // the scan line: one bright line passes down over the drawing, with a faint glow above it
    var scanMat = lightMat({ uS: { value: -1 }, uAmt: { value: 0 } }, [
      'uniform float uS; uniform float uAmt; varying vec2 vUv;',
      'void main() {',
      '  float y = 1.0 - uS, d = vUv.y - y;',
      '  float line = exp(-abs(d) * 160.0) * 1.3 + step(0.0, d) * exp(-d * 9.0) * 0.12;',
      '  vec2 e = min(vUv, 1.0 - vUv); float edge = smoothstep(0.0, 0.03, min(e.x, e.y));',
      '  gl_FragColor = vec4(vec3(0.72, 1.0, 0.88) * line * edge * uAmt, 1.0);'
    ].join('\n'));
    var scan = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 12.0), scanMat);
    FD(0, 0, 0.08, H3); scan.position.set(H3[0], H3[1], H3[2]); scan.quaternion.copy(FDQ);
    lights.add(scan);
    // the glow round the entry that matches, and the tick beside it
    var matchMat = lightMat({ uAmt: { value: 0 } }, [
      'uniform float uAmt; varying vec2 vUv;',
      'void main() {',
      '  vec2 p = abs(vUv - 0.5) * 2.0;',
      '  vec2 q = max(p - vec2(0.8), 0.0); float d = length(q) + min(max(p.x - 0.8, p.y - 0.8), 0.0) - 0.08;',
      '  float rim = exp(-abs(d) * 60.0) * 0.9 + exp(-max(d, 0.0) * 9.0) * 0.12 * step(0.0, d);',
      '  gl_FragColor = vec4(vec3(0.7, 1.0, 0.88) * rim * uAmt, 1.0);'
    ].join('\n'));
    var matchQ = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 4.3), matchMat);
    F2W(LX0 - 0.95 + 4.85 / 2, SY[1], 0.05, H3); matchQ.position.set(H3[0], H3[1], H3[2]); matchQ.quaternion.copy(FQ);
    lights.add(matchQ);
    var tickMat = lightMat({ uP: { value: 0 }, uAmt: { value: 0 } }, [
      'uniform float uP; uniform float uAmt; varying vec2 vUv;',
      'float seg(vec2 p, vec2 a, vec2 b, out float t) { vec2 pa = p - a, ba = b - a; t = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * t); }',
      'void main() {',
      '  vec2 p = vUv - 0.5;',
      '  vec2 A = vec2(-0.3, 0.02), B = vec2(-0.1, -0.2), C = vec2(0.32, 0.26);',
      '  float t1, t2; float d1 = seg(p, A, B, t1), d2 = seg(p, B, C, t2);',
      '  float l1 = length(B - A), l2 = length(C - B);',
      '  float s1 = t1 * l1 / (l1 + l2), s2 = (l1 + t2 * l2) / (l1 + l2);',
      '  float on1 = step(s1, uP), on2 = step(s2, uP);',
      '  float d = min(mix(1.0, d1, on1), mix(1.0, d2, on2));',
      '  float c = (1.0 - smoothstep(0.035, 0.05, d)) * 1.6 + exp(-d * 16.0) * 0.35;',
      '  gl_FragColor = vec4(vec3(0.82, 1.0, 0.92) * c * uAmt, 1.0);'
    ].join('\n'));
    var tick = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), tickMat);
    F2W(LX0 + 3.05, SY[1] - 1.3, 0.15, H3); tick.position.set(H3[0], H3[1], H3[2]); tick.quaternion.copy(FQ);
    lights.add(tick);

    // ================================================================ the story, worked out from u
    var Mg = new THREE.Matrix4(), Mt = new THREE.Matrix4(), Mw = new THREE.Matrix4();
    var qT = new THREE.Quaternion(), qI = new THREE.Quaternion(), vT = new THREE.Vector3();
    function islandsV(u) { return sm((u - LI0) / (LI1 - LI0)); }
    // the row's island lifts as a whole, exactly as its outline's points would cross
    function ambT(u) { var c = cl(islandsV(u) / ISOFT); return c * c * (3 - 2 * c); }
    // an island part of the way out of the picture, as one matrix
    function islMatrix(I, t, out) {
      qT.copy(qI).slerp(I.q, t);
      vT.set(I.ca + I.da * t, I.cb + I.db * t, I.h * t);
      Mt.compose(vT, qT, ONE);
      Mt.multiply(Mw.makeTranslation(-I.ca, -I.cb, 0));
      out.copy(CW).multiply(Mt).multiply(CWi);
      return out;
    }
    function ambMatrix(t, out) { return islMatrix(IA, t, out); }
    // as the view moves on to the face, the islands sink back almost into the picture
    var Ms = new THREE.Matrix4(), Msq = new THREE.Matrix4(), Mr = new THREE.Matrix4();
    function squashMatrix(u, out) {
      var sq = 1 - 0.9 * sm((u - SQ0) / (SQ1 - SQ0));
      return out.copy(CW).multiply(Ms.makeScale(1, 1, sq)).multiply(CWi);
    }
    // the strip carried from the face to its place beside B (face coordinates): smaller, along an arc
    var Ls = new THREE.Matrix4(), Mstrip = new THREE.Matrix4(), Mrow = new THREE.Matrix4();
    function stripMatrix(u, out) {
      var t = sm((u - TV0) / (TV1 - TV0)), s = 1 + (LSC0 - 1) * t;
      // its left foot travels from the face to the place beside B
      var fx = SX0 + (PX0 - SX0) * t, fy = SB0 + (PB - SB0) * t + 1.2 * Math.sin(PI * t);
      var fz = SZ0 + (PZ - SZ0) * t + 1.6 * Math.sin(PI * t);
      Ls.makeScale(s, s, s);
      Ls.elements[12] = fx - s * SX0; Ls.elements[13] = fy - s * SB0; Ls.elements[14] = fz - s * SZ0;
      return out.copy(FW).multiply(Ls).multiply(FWi);
    }
    var ROW1 = [0, 0, 0], LANDp = [0, 0, 0], RTMP = [0, 0, 0], FROW = [0, 0, 0], CARRY = [0, 0, 0];
    C2W(PS * 0.62, PS + 1.9, 1.4, ROW1);
    F2W(0.4, FB * FSC + 1.5, 1.2, FROW);
    F2W(SX0 + SDX * (NB - 1) + 0.4, SB0 + 0.55, SZ0, CARRY);
    function landAt(u, out) {
      ambMatrix(ambT(u), Mg); squashMatrix(u, Mr); Mr.multiply(Mg);
      return applyE(Mr.elements, LAND_C[0], LAND_C[1], LAND_C[2], out);
    }
    function rowAt(u, time, out) {
      var bob = 0.18 * Math.sin(time * 0.8);
      var x = ROW1[0], y = ROW1[1] + bob, z = ROW1[2];
      var f = sm((u - DR0) / (DR1 - DR0));
      if (f > 0) {
        // over in a short high arc and down into the house
        landAt(u, LANDp);
        var g = f;
        x += (LANDp[0] - x) * g; z += (LANDp[2] - z) * g;
        y += (LANDp[1] - y) * (g * g) + 3.2 * Math.sin(PI * g) * (1 - g * 0.5) - bob * g;
      }
      // over to the face in a long arc, and waiting above it
      var fw = sm((u - RW0) / (RW1 - RW0));
      if (fw > 0) {
        x += (FROW[0] - x) * fw; z += (FROW[2] - z) * fw;
        y += (FROW[1] + bob - y) * fw + 5.0 * Math.sin(PI * fw);
      }
      // down to the strip's right end, then along with the strip to the list
      var fc = sm((u - RC0) / (RC1 - RC0));
      if (fc > 0) {
        stripMatrix(u, Mrow);
        applyE(Mrow.elements, CARRY[0], CARRY[1], CARRY[2], RTMP);
        x += (RTMP[0] - x) * fc; y += (RTMP[1] - y) * fc; z += (RTMP[2] - z) * fc;
      }
      var f2 = sm((u - RF0) / (RF1 - RF0));
      if (f2 > 0) {
        ballAt(0, RTMP);
        x += (RTMP[0] - x) * f2; z += (RTMP[2] - z) * f2;
        y += (RTMP[1] - y) * f2 + 6.5 * Math.sin(PI * f2);
      }
      var r = cl((u - RL0) / (RL1 - RL0));
      if (r > 0) {
        ballAt(1 - Math.pow(1 - r, 2.2), RTMP);
        x = RTMP[0]; y = RTMP[1]; z = RTMP[2];
      }
      out[0] = x; out[1] = y; out[2] = z;
      return out;
    }

    // a share that is not on stage yet waits as a wide, thin cloud: scaled out round a point on the floor
    var Mgf = new THREE.Matrix4(), Mgt = new THREE.Matrix4(), Mgs = new THREE.Matrix4();
    function gatherMatrix(cx, cz, w, out) {
      var gs = 1 + 1.9 * w, gy = 1 + 0.45 * w;
      out.makeTranslation(cx, 0, cz).multiply(Mgs.makeScale(gs, gy, gs));
      out.elements[12] -= cx * gs; out.elements[14] -= cz * gs;
      return out;
    }

    var picMid = [0, 0, 0], islFlat = [0, 0, 0], islUp = [0, 0, 0], faceMid = [0, 0, 0], toyMid = T2W(0, PT + 1.2, 0, [0, 0, 0]);
    C2W(PS / 2, PS / 2, 0, picMid);
    (function () {
      for (var k2 = 0; k2 < K; k2++) {
        C2W(ISL[k2].ca, ISL[k2].cb, 0, B3);
        islFlat[0] += B3[0] / K; islFlat[1] += B3[1] / K; islFlat[2] += B3[2] / K;
        applyE(ISL[k2].W.elements, B3[0], B3[1], B3[2], C3);
        islUp[0] += C3[0] / K; islUp[1] += C3[1] / K; islUp[2] += C3[2] / K;
      }
    })();
    F2W(5.0, 0, 0, faceMid);
    var loupeMid = [0, 0, 0];
    C2W(LA, LB, LW, loupeMid);
    var PIC_ANCHOR = [0, 0, 0], FACE_ANCHOR = [0, 0, 0], TOY_ANCHOR = T2W(0, PT + 2.9, 0, [0, 0, 0]);
    C2W(PS * 0.3, PS + 0.9, 0.3, PIC_ANCHOR);
    F2W(0, FB * FSC + 1.0, 0.2, FACE_ANCHOR);

    // camera rests: each picture right of the middle on a wide view, in the upper part on a phone
    var cams = [
      // (a little right of and further back from the picture, so that the magnifier at its right edge stays wholly
      // in the frame on a wide view)
      { u: 0.16, pos: [-5, 11.5, 28], look: [-2.5, 12.6, -9], tall: [3, 5.5, -9], fov: 40, blur: 9 },
      { u: 0.37, pos: [40, 16, 24], look: [-3, 12, 3], tall: [4, 5.5, 0], fov: 42, blur: 12 },
      { u: 0.585, pos: F2W(2.5, 1.0, 29, [0, 0, 0]), look: F2W(-0.55, 0.3, 0, [0, 0, 0]), tall: F2W(6.0, -6.5, 0, [0, 0, 0]), fov: 42, blur: 9 },
      { u: 0.775, pos: T2W(-0.3, 4.6, 15.5, [0, 0, 0]), look: T2W(-0.9, -1.0, 0, [0, 0, 0]), tall: T2W(0, -4.5, 0, [0, 0, 0]), fov: 44, blur: 11 }
    ];

    var F3 = [0, 0, 0];
    return {
      camera: cams,
      row: rowAt,
      anchors: {
        picture: PIC_ANCHOR,
        islands: function (u, time, out) {
          var v = islandsV(u);
          out[0] = islFlat[0] + (islUp[0] - islFlat[0]) * v;
          out[1] = islFlat[1] + (islUp[1] - islFlat[1]) * v + 4.5;
          out[2] = islFlat[2] + (islUp[2] - islFlat[2]) * v;
          return out;
        },
        face: FACE_ANCHOR,
        toys: TOY_ANCHOR
      },
      solids: solids,
      lights: lights,
      update: function (u, time, api) {
        // everything drawn apart from the points gives way as the light leaves
        var pres = api.presence * (1 - sm((u - 0.8) / 0.05));
        // 1: the magnifier opens out of the picture and closes again
        var lo = sm((u - LO0) / (LO1 - LO0)) * (1 - sm((u - LC0) / (LC1 - LC0)));
        api.setBlend(G_PIC, lo, 0.35);
        var ls = Math.max(0.02, lo);
        loupeBack.visible = lo > 0.02;
        loupeBack.position.set(LB_PATCH[0] + (LB_OPEN[0] - LB_PATCH[0]) * lo, LB_PATCH[1] + (LB_OPEN[1] - LB_PATCH[1]) * lo, LB_PATCH[2] + (LB_OPEN[2] - LB_PATCH[2]) * lo);
        var lsc = (LP * CELL / (2 * LH)) + (1 - LP * CELL / (2 * LH)) * ls;
        loupeBack.scale.set(lsc, lsc, 1);

        // 2: lines along the borders, the islands lift, the row's island turns amber
        api.setBlend(G_RUN, cl((u - RU0) / (RU1 - RU0)), 0.08);
        api.setBlend(G_ISL, islandsV(u), ISOFT);
        squashMatrix(u, Msq);
        api.setGroup(G_ISL, Msq);
        ambMatrix(ambT(u), Mg);
        Mg.premultiply(Msq);
        api.setGroup(G_AMB, Mg);
        // the house is amber from when the row lands in it until shortly before the scene leaves
        var v3 = sm((u - AM0) / (AM1 - AM0)) * (1 - sm((u - 0.735) / 0.05));
        api.setBlend(G_AMB, v3, 0.2);
        // the tiles: gone from the picture as each island leaves it, on the island once it has arrived
        var viT = islandsV(u), gone = picTileMat.uniforms.uGone.value, on = islTileMat.uniforms.uOn.value;
        for (var ki = 0; ki < K; ki++) {
          var ck = cl((viT - ISL[ki].d * (1 - ISOFT)) / ISOFT);
          gone[ki] = sm(ck / 0.14);
          on[ki] = ki === AMB ? gone[ki] : sm((ck - 0.75) / 0.25);
          islMatrix(ISL[ki], ck * ck * (3 - 2 * ck), islM[ki]);
          islM[ki].premultiply(Msq);
        }
        islTileMat.uniforms.uAmbR.value = v3 > 0 ? (v3 - 0.12) / 0.72 * IA.r / CELL : -2;
        picTileMat.uniforms.uAmt.value = pres;
        islTileMat.uniforms.uAmt.value = pres;
        loupeTileMat.uniforms.uAmt.value = lo * lo * pres;
        loupeTiles.position.set(LT_PATCH[0] + (LT_OPEN[0] - LT_PATCH[0]) * lo, LT_PATCH[1] + (LT_OPEN[1] - LT_PATCH[1]) * lo, LT_PATCH[2] + (LT_OPEN[2] - LT_PATCH[2]) * lo);
        loupeTiles.scale.set(lsc, lsc, 1);
        loupeTiles.visible = lo > 0.01;

        // 3: the face and the list gather; a scan passes, the strip rises, travels and finds its match
        var ff = sm((u - FF0) / (FF1 - FF0));
        api.setFormed(G_FACE, 0.1 + 0.9 * ff);
        api.setFormed(G_WEB, 0.1 + 0.9 * ff);
        // until then their points wait as a wide, thin cloud round them
        gatherMatrix(FCX, FCZ, 1 - ff, Mgf);
        api.setGroup(G_FACE, Mgf);
        api.setBlend(G_WEB, cl((u - ST0) / (ST1 - ST0)), 0.06);
        stripMatrix(u, Mstrip);
        Mstrip.premultiply(Mgf);
        api.setGroup(G_WEB, Mstrip);
        api.setBlend(G_FACE, cl((u - DS0) / (DS1 - DS0)), 0.06);
        var sc = (u - SC0) / (SC1 - SC0);
        scan.visible = sc > 0 && sc < 1;
        scanMat.uniforms.uS.value = sc;
        scanMat.uniforms.uAmt.value = scan.visible ? sm(sc / 0.08) * sm((1 - sc) / 0.08) * pres : 0;
        var mt = sm((u - MT0) / (MT1 - MT0));
        // the screens go dark once the view has left them
        var sfade = pres * ff * (1 - sm((u - 0.66) / 0.06));
        boardMat.uniforms.uFade.value = sfade * 0.9;
        listMat.uniforms.uFade.value = sfade;
        var bs = Math.max(0.001, ff);
        board.scale.y = bs; boardBack.scale.y = bs; list.scale.y = bs; listBack.scale.y = bs;
        board.visible = boardBack.visible = list.visible = listBack.visible = ff > 0.002;
        matchMat.uniforms.uAmt.value = mt * sfade;
        tickMat.uniforms.uP.value = sm((u - TK0) / (TK1 - TK0));
        tickMat.uniforms.uAmt.value = cl((u - TK0) / 0.003) * sfade;

        // 4: the toys gather and run
        var tf = sm((u - TF0) / (TF1 - TF0));
        api.setFormed(G_TOY, 0.1 + 0.9 * tf);
        gatherMatrix(TC[0], TC[2], 1 - tf, Mgt);
        api.setGroup(G_TOY, Mgt);
        for (var pc2 = 0; pc2 < 3; pc2++) {
          plinths[pc2].visible = tf > 0.002;
          plinths[pc2].scale.y = Math.max(0.001, tf);
          plinths[pc2].position.y = (PT - 0.04) / 2 * Math.max(0.001, tf);
        }
        var v6 = cl((u - TY0) / (TY1 - TY0));
        api.setBlend(G_TOY, v6, 0.12);
        voroMat.uniforms.uAmt.value = sm((v6 - 0.3) / 0.4) * pres * tf;
        var r = cl((u - RL0) / (RL1 - RL0));
        trailMat.uniforms.uP.value = 1 - Math.pow(1 - r, 2.2);
        trailMat.uniforms.uAmt.value = (r > 0 ? 1 : 0) * pres * tf;

        for (var g = 0; g < 4; g++) api.setFormed(g, 1);
        api.setFormed(G_DUST, 0.15);

        // what is sharp: the picture and its magnifier, the islands, the face and its list, the toys
        var w1 = sm((u - 0.2) / 0.1), w2 = sm((u - 0.4) / 0.12), w3 = sm((u - 0.6) / 0.1);
        var lw = 0.5 * lo;
        F3[0] = picMid[0] + (loupeMid[0] - picMid[0]) * lw; F3[1] = picMid[1] + (loupeMid[1] - picMid[1]) * lw; F3[2] = picMid[2] + (loupeMid[2] - picMid[2]) * lw;
        var vi = islandsV(u);
        var ix = islFlat[0] + (islUp[0] - islFlat[0]) * vi, iy = islFlat[1] + (islUp[1] - islFlat[1]) * vi, iz = islFlat[2] + (islUp[2] - islFlat[2]) * vi;
        F3[0] += (ix - F3[0]) * w1; F3[1] += (iy - F3[1]) * w1; F3[2] += (iz - F3[2]) * w1;
        F3[0] += (faceMid[0] - F3[0]) * w2; F3[1] += (faceMid[1] - F3[1]) * w2; F3[2] += (faceMid[2] - F3[2]) * w2;
        F3[0] += (toyMid[0] - F3[0]) * w3; F3[1] += (toyMid[1] - F3[1]) * w3; F3[2] += (toyMid[2] - F3[2]) * w3;
        api.setFocus(F3[0], F3[1], F3[2]);
      },
      dispose: function () {
        solids.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
        lights.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
        backMat.dispose(); boardMat.dispose(); listMat.dispose(); boardTex.dispose(); listTex.dispose(); pixTex.dispose();
      }
    };
  }
});
