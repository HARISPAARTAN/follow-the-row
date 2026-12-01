// Scene 7, "The answer": assistants and search.
// Several hundred pages hang in the dark like a library without shelves. High at the front right stands the
// question, where the row sits, and from it a searchlight reaches into the pages. Narrow at its source and
// widening, with dust drifting in it, the beam always ends on the page it lights. It hops from page to page;
// each page it touches flares, three of them (the candidates) stay lit. Then two go dark again, one after
// the other, and the beam comes to rest on the one page that answers. That page turns white-hot at its edges,
// slides forwards out of the field along the beam and three of its lines glow amber: the passage. The row
// flies down the beam to it.
// Then the answer: in front of the page a glass card rises with a few lines of answer and, under them, the
// source it was taken from (chapter and page). A thin line of light ties the card to the passage, and the row
// moves onto the source line.
// Last the test bench: the camera pulls back, the field turns out to be one of several stacks of pages, and
// in front of them three lanes, A, B and C, one per search method, fire small question marks of light. At the
// end of each lane a column grows with every question answered from the right passage; the three end at
// clearly different heights, each with a short range mark on its top, and the tallest lights up. The row
// ends on top of it.
//
// What each part of the scene does here:
//   pos / kind      the pages (quiet once read), the other stacks, the bench and its columns, the beam's dust
//   alt / kindAlt   the pages before the beam comes, loose dust for the stacks and the bench, the columns
//                   flat on the bench, the dust gathered at the source
//   delay           when the beam reaches a page, how high up a column a point sits, how far along the beam a
//                   mote is
//   group           0 pages the beam touches, 1 other pages and the dust, 2 the page that answers, 3 the two
//                   other candidates, 4 the other stacks, 5 the bench and its lanes, 6 the three columns,
//                   7 the beam's dust
//   setGroup        pages drift slowly; the page that answers slides forwards; the beam's dust turns and
//                   stretches with the beam
//   solids          a dark backing behind the page that answers, the answer card, the bench and its letters
//   lights          the beam (a wide soft halo, a cone with dust and streaks in it, a bright core), the glow at
//                   its source, the faint paper of every page with the pool of light where the beam falls on
//                   it, the found page's paper and the amber glow behind its passage, the line from the
//                   passage to the card, the question marks running down the lanes, the glow of the tallest
//                   column
SHOW.scenes.push({
  id: 'answer', order: 7,
  leave: 'stream',
  touch: 1,
  city: 0.4,
  mood: { top: '#0a0620', bottom: '#04030b', horizon: '#2a1757', cool: '#e2d9ff', neon: '#c77dff' },

  build: function (ctx) {
    var THREE = ctx.THREE, N = ctx.count, R = ctx.rand;
    var pos = ctx.pos, alt = ctx.alt, kind = ctx.kind, kindAlt = ctx.kindAlt;
    var delay = ctx.delay, group = ctx.group, size = ctx.size;
    var Q = N / 300000;
    var HIGH = ctx.quality === 'high';
    var n = 0;
    var LOFF = 12;                         // shapes kept in their own frame are lifted by this, to stay above the floor

    function sm(v) { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }
    function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

    function put(hx, hy, hz, ax, ay, az, k, ka, s, g, d) {
      if (n >= N) return -1;
      var i3 = n * 3;
      pos[i3] = hx; pos[i3 + 1] = hy; pos[i3 + 2] = hz;
      alt[i3] = ax; alt[i3 + 1] = ay; alt[i3 + 2] = az;
      kind[n] = k; kindAlt[n] = ka; size[n] = s; group[n] = g; delay[n] = d;
      return n++;
    }

    function sub(a, b, o) { o[0] = a[0] - b[0]; o[1] = a[1] - b[1]; o[2] = a[2] - b[2]; return o; }
    function len(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); }
    function nrm(a) { var l = len(a) || 1; a[0] /= l; a[1] /= l; a[2] /= l; return a; }
    function d3(a, b) { var dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2]; return Math.sqrt(dx * dx + dy * dy + dz * dz); }
    function distSeg(P, A, B) {
      var abx = B[0] - A[0], aby = B[1] - A[1], abz = B[2] - A[2];
      var t = cl(((P[0] - A[0]) * abx + (P[1] - A[1]) * aby + (P[2] - A[2]) * abz) / (abx * abx + aby * aby + abz * abz));
      var dx = P[0] - A[0] - abx * t, dy = P[1] - A[1] - aby * t, dz = P[2] - A[2] - abz * t;
      return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }

    // ---------------- the main places (scene metres)
    var S = [30, 22, 4];                  // the question: where the row sits and the beam starts
    var FC = [8, 12.5, -32];              // middle of the field of pages
    var PW = 2.6, PH = 3.6;               // a page
    var F0 = [8, 12, -20];                // the page that answers, in the field
    var CA = [-8, 17, -38];               // the first other candidate
    var CB = [24, 15, -36];               // the second other candidate

    // the pages the beam stops on, in the order of its search (1 is the page that answers, 5 and 9 the
    // other candidates)
    var STOP = [[18, 9, -30], F0, [0, 8, -24], [-20, 9, -26], [-16, 16, -40], CA, [-4, 13, -30], [6, 20, -50], [12, 18, -40], CB];
    var TA = [0.09, 0.125, 0.172, 0.182, 0.192, 0.204, 0.222, 0.232, 0.242, 0.256];   // when the beam arrives
    var TL = [0.10, 0.165, 0.175, 0.185, 0.195, 0.212, 0.225, 0.235, 0.245, 0.29];    // when it leaves
    var IGN0 = 0.03, IGN1 = 0.09;         // the beam reaches out from the question to the first page
    var U0 = 0.03, U1 = 0.29;             // the search, as a 0..1 measure for the pages it touches
    var ARR = 0.318;                      // the beam is back on the page that answers
    var SL0 = 0.32, SL1 = 0.355;          // which then slides forwards
    function cv(u) { return cl((u - U0) / (U1 - U0)); }

    var dirF = nrm(sub(F0, S, [0, 0, 0]));
    var F1D = 20;                                            // how far from the source the page that answers comes to rest
    var F1 = [S[0] + dirF[0] * F1D, S[1] + dirF[1] * F1D, S[2] + dirF[2] * F1D];

    // the bench: a dark table in front of the pages with three lanes (A, B, C) side by side, running away
    // from the viewer towards the pages, a column at the far end of each; the middle one ends tallest
    var BY = 4.0;                         // height of the bench's top
    var BX0 = 8, BX1 = 26, BZ0 = 7.5, BZ1 = 35;
    var LANEX = [12.5, 17, 21.5], LZ0 = 31.5, LZ1 = 14, COLZ = 11, COLW = 3.0;
    var COLH = [6.0, 9.6, 3.9], TOP = 1;  // the columns' heights; TOP is the tallest
    var HMAX = 11;
    var BENCH = [LANEX[TOP], BY + COLH[TOP] + 1.15, COLZ];

    // the four camera rests
    var CAM1 = [26.6, 15.4, 40.3];
    var CAM2 = [32.6, 19.1, 22.8];
    var CAM3 = [24, 14, 8];
    var CAM3F = [26.5, 16.2, 6.0];        // the point the field keeps clear in front of the card (near the third view)
    var CAM4 = [-6, 20, 62];

    // the beam: narrow while it searches, opening to the size of the page when it rests
    var TAN0 = 0.032, TAN1 = 0.09, R0 = 0.06;

    // ---------------- page frames
    var E = new THREE.Euler(), M4 = new THREE.Matrix4();
    function frame(c, yaw, pitch, roll, sc) {
      E.set(pitch, yaw, roll, 'YXZ');
      M4.makeRotationFromEuler(E);
      var e = M4.elements;
      return { c: c, ux: [e[0], e[1], e[2]], uy: [e[4], e[5], e[6]], s: sc || 1 };
    }
    function yawTo(c, P) { return Math.atan2(P[0] - c[0], P[2] - c[2]); }
    function pitchTo(c, P) { var dx = P[0] - c[0], dy = P[1] - c[1], dz = P[2] - c[2]; return -Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)); }

    // ---------------- the page that answers: its frame in the field and once it has come forwards
    var qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();
    var vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3(), vZ = new THREE.Vector3(0, 0, 1);
    var FM = new THREE.Matrix4(), FMo = new THREE.Matrix4();
    E.set(pitchTo(F0, S) * 0.7, yawTo(F0, S), 0.03, 'YXZ'); qa.setFromEuler(E);
    var FB = [(S[0] + CAM2[0]) / 2, (S[1] + CAM2[1]) / 2, (S[2] + CAM2[2]) / 2];
    E.set(pitchTo(F1, FB) * 0.8, yawTo(F1, FB), 0, 'YXZ'); qb.setFromEuler(E);
    var FSC = 2.1;                                           // its size once it has come forwards
    function slide(u) { return sm((u - SL0) / (SL1 - SL0)); }
    function bobY(time, ph) { return 0.28 * Math.sin(time * 0.21 + ph) + 0.1 * Math.sin(time * 0.53 + ph * 2.1); }
    function foundMatrix(u, time) {
      var e = slide(u);
      var px = F0[0] + (F1[0] - F0[0]) * e, py = F0[1] + (F1[1] - F0[1]) * e + bobY(time, 2.2) * (1 - e * 0.7), pz = F0[2] + (F1[2] - F0[2]) * e;
      qc.copy(qa).slerp(qb, e);
      var sc = 1.0 + (FSC - 1) * e;
      vA.set(px, py, pz); vB.set(sc, sc, sc);
      FM.compose(vA, qc, vB);
      return FM;
    }

    // ---------------- the beam's end: it reaches out, hops from page to page, and comes back to the answer
    function lerp3(a, b, f, o) { o[0] = a[0] + (b[0] - a[0]) * f; o[1] = a[1] + (b[1] - a[1]) * f; o[2] = a[2] + (b[2] - a[2]) * f; return o; }
    var FP = [0, 0, 0];
    function foundCentre(u, time, o) {
      var e = foundMatrix(u, time).elements;
      o[0] = e[12]; o[1] = e[13]; o[2] = e[14]; return o;
    }
    function stopAt(k, u, time, o) {
      if (k === 1) return foundCentre(u, time, o);
      o[0] = STOP[k][0]; o[1] = STOP[k][1]; o[2] = STOP[k][2]; return o;
    }
    var TP0 = [0, 0, 0], TP1 = [0, 0, 0];
    function tipAt(u, time, o) {
      if (u < TA[0]) {
        stopAt(0, u, time, TP1);
        return lerp3(S, TP1, sm((u - IGN0) / (IGN1 - IGN0)), o);
      }
      var last = STOP.length - 1;
      if (u >= TL[last]) {
        // from the last candidate back to the page that answers
        stopAt(last, u, time, TP0); foundCentre(u, time, TP1);
        return lerp3(TP0, TP1, sm((u - TL[last]) / (ARR - TL[last])), o);
      }
      for (var k = 0; k < STOP.length; k++) {
        if (u <= TL[k]) {
          if (u >= TA[k]) return stopAt(k, u, time, o);
          stopAt(k - 1, u, time, TP0); stopAt(k, u, time, TP1);
          return lerp3(TP0, TP1, sm((u - TL[k - 1]) / (TA[k] - TL[k - 1])), o);
        }
      }
      return stopAt(last, u, time, o);
    }
    function tanAt(u) { return TAN0 + (TAN1 - TAN0) * sm((u - ARR + 0.004) / (SL1 - ARR + 0.004)); }

    // ---------------- the answer card: it rises in front of the page that answers, facing the third view
    var CW = 6.0, CH = 3.7;
    var CARD = [0, 0, 0];
    (function () {
      vA.set(5.6, -2.6, 3.2).applyQuaternion(qb);
      CARD[0] = F1[0] + vA.x; CARD[1] = F1[1] + vA.y; CARD[2] = F1[2] + vA.z;
    })();
    var qCard = new THREE.Quaternion();
    E.set(pitchTo(CARD, CAM3), yawTo(CARD, CAM3), 0, 'YXZ'); qCard.setFromEuler(E);
    var cardRight = new THREE.Vector3(1, 0, 0).applyQuaternion(qCard), cardUp = new THREE.Vector3(0, 1, 0).applyQuaternion(qCard);
    var SRC_L = [-CW / 2 + 0.42, -CH / 2 + 0.75];   // where the source line starts on the card (card metres)

    // ---------------- the field of pages: a deep cloud, densest in its middle, thinning outwards
    var pages = [];
    var SPECIAL = [CA, F0, CB];
    var BENCH_C = [(BX0 + BX1) / 2, BY, (BZ0 + BZ1) / 2];
    function freeSpot(c, minD) {
      if (d3(c, S) < 9 || d3(c, F1) < 6.5) return false;
      for (var k = 0; k < STOP.length; k++) if (distSeg(c, S, STOP[k]) < 2.9) return false;   // the beam's ways stay clear
      if (distSeg(c, CAM2, F1) < 6 || d3(c, CAM1) < 15 || d3(c, CAM2) < 12 || d3(c, CAM3F) < 10) return false;
      if (distSeg(c, CAM3F, CARD) < 5 || d3(c, CARD) < 6.5) return false;        // the card's view stays open
      if (c[0] > BX0 - 6 && c[0] < BX1 + 6 && c[2] > BZ0 - 6 && c[2] < BZ1 + 6) return false;   // the bench
      if (distSeg(c, CAM4, BENCH_C) < 16 || distSeg(c, CAM4, BENCH) < 12) return false;     // and its view
      for (var j = 0; j < SPECIAL.length; j++) if (d3(c, SPECIAL[j]) < 4.3) return false;
      for (var i = 0; i < pages.length; i++) if (d3(c, pages[i].c) < minD) return false;
      return true;
    }
    function facing(c, spread) {
      var y1 = yawTo(c, S), y2 = yawTo(c, CAM1);
      return y1 * 0.6 + y2 * 0.4 + (R() - 0.5) * spread;
    }
    // the pages the beam stops on (all but the three candidates) face the question
    for (var si = 0; si < STOP.length; si++) {
      if (si === 1 || si === 5 || si === 9) continue;
      var sp0 = frame(STOP[si], yawTo(STOP[si], S), pitchTo(STOP[si], S) * 0.6, (R() - 0.5) * 0.06, 1.0);
      sp0.stop = true;
      pages.push(sp0);
    }
    var NPAGES = 320, NNEAR = 26, tries = 0;
    while (pages.length < NPAGES && tries < 60000) {
      tries++;
      var c, near = pages.length >= NPAGES - NNEAR;
      if (!near) {
        var ex = (R() - 0.5) * 2, ey = (R() - 0.5) * 2, ez = (R() - 0.5) * 2;
        var r2 = ex * ex + ey * ey + ez * ez;
        if (r2 > 1 || R() > Math.exp(-r2 * 0.9) + 0.2) continue;
        c = [FC[0] + ex * 34, FC[1] + ey * 11 - ez * 2, FC[2] + ez * 28];
        if (c[1] < 1.9) continue;
      } else {
        // a few pages close to the camera's way, which pass as large soft discs
        c = [-8 + R() * 60, 2 + R() * 24, -2 + R() * 40];
      }
      if (!freeSpot(c, near ? 5 : 3.5)) continue;
      var pg = frame(c, near ? yawTo(c, CAM1) + (R() - 0.5) * 0.5 : facing(c, 0.7), (R() - 0.5) * 0.22, (R() - 0.5) * 0.09, 0.85 + 0.3 * R());
      pg.near = near;
      pages.push(pg);
    }
    // the two other candidates face the question
    var pgA = frame(CA, yawTo(CA, S), pitchTo(CA, S) * 0.6, 0.03, 1.08);
    var pgB = frame(CB, yawTo(CB, S), pitchTo(CB, S) * 0.6, -0.04, 1.08);

    // which pages the beam touches on its search, and when (as a 0..1 measure of the search)
    (function () {
      var T = [0, 0, 0], D = [0, 0, 0];
      for (var pi = 0; pi < pages.length; pi++) { pages[pi].ts = -1; }
      var NS = 700;
      for (var i = 0; i <= NS; i++) {
        var u = IGN0 + (TL[STOP.length - 1] - IGN0) * i / NS;
        tipAt(u, 0, T);
        sub(T, S, D);
        var L = len(D); if (L < 0.5) continue;
        D[0] /= L; D[1] /= L; D[2] /= L;
        for (var pj = 0; pj < pages.length; pj++) {
          var p = pages[pj];
          if (p.ts >= 0 || p.near) continue;
          var px = p.c[0] - S[0], py = p.c[1] - S[1], pz = p.c[2] - S[2];
          var along = px * D[0] + py * D[1] + pz * D[2];
          if (along < 0 || along > L + 0.4) continue;
          var ox = px - D[0] * along, oy = py - D[1] * along, oz = pz - D[2] * along;
          if (Math.sqrt(ox * ox + oy * oy + oz * oz) < R0 + TAN0 * along + 0.9) p.ts = cv(u);
        }
      }
      for (pi = 0; pi < pages.length; pi++) pages[pi].touched = pages[pi].ts >= 0;
    })();

    // ---------------- writing a page: an outline, a heading and lines of short dashes (no readable text)
    var W3 = [0, 0, 0];
    function onPage(pg, lx, ly, out) {
      var s = pg.s;
      out[0] = pg.c[0] + (pg.ux[0] * lx + pg.uy[0] * ly) * s;
      out[1] = pg.c[1] + (pg.ux[1] * lx + pg.uy[1] * ly) * s;
      out[2] = pg.c[2] + (pg.ux[2] * lx + pg.uy[2] * ly) * s;
      return out;
    }
    // emit(lx, ly, part, lineIndex): part 0 outline, 1 heading, 2 text line
    function pageLayout(dO, dL, emit, lines) {
      var hw = PW / 2, hh = PH / 2, i, m, t;
      var per = 2 * (PW + PH), mo = Math.max(8, Math.round(per * dO));
      for (i = 0; i < mo; i++) {
        t = (i + R()) / mo * per;
        var lx, ly;
        if (t < PW) { lx = -hw + t; ly = -hh; }
        else if (t < PW + PH) { lx = hw; ly = -hh + (t - PW); }
        else if (t < 2 * PW + PH) { lx = hw - (t - PW - PH); ly = hh; }
        else { lx = -hw; ly = hh - (t - 2 * PW - PH); }
        emit(lx, ly, 0, -1);
      }
      var x0 = -hw + 0.32, x1 = hw - 0.32, top = hh - 0.42;
      for (var li = 0; li < lines.length; li++) {
        var L = lines[li];
        if (L.w <= 0) continue;
        var y = top - L.y, xEnd = x0 + (x1 - x0) * L.w, x = x0 + (L.indent || 0);
        while (x < xEnd) {
          var wl = Math.min(xEnd - x, 0.09 + Math.pow(R(), 1.4) * 0.38);
          m = Math.max(1, Math.round(wl * dL * (L.head ? 1.6 : 1)));
          for (i = 0; i < m; i++) emit(x + wl * R(), y + (R() - 0.5) * (L.head ? 0.07 : 0.035), L.head ? 1 : 2, li);
          x += wl + 0.075 + R() * 0.05;
        }
      }
    }
    function makeLines(count) {
      var out = [{ y: 0, w: 0.35 + 0.25 * R(), head: true }], y = 0.42, para = 0;
      for (var i = 0; i < count; i++) {
        var endPara = R() < 0.2 || i === count - 1;
        out.push({ y: y, w: endPara ? 0.25 + 0.45 * R() : 0.9 + 0.1 * R(), indent: para === 0 ? 0.2 : 0 });
        para = endPara ? 0 : para + 1;
        y += endPara ? 0.4 : 0.235;
        if (y > PH - 0.85) break;
      }
      return out;
    }

    // how many points a page gets: more where the camera comes near and sees it sharp
    function need(c) {
      var d = Math.min(d3(c, CAM1), d3(c, CAM2), d3(c, CAM3F) * 1.2);
      return Math.max(0.35, Math.min(1.3, 40 / d));
    }

    // ---- the page that answers, in its own frame (lifted by LOFF; its group matrix places it)
    var linesF = [
      { y: 0, w: 0.5, head: true },
      { y: 0.42, w: 1, indent: 0.2 }, { y: 0.655, w: 0.96 }, { y: 0.89, w: 0.98 }, { y: 1.125, w: 0.55 },
      { y: 1.52, w: 0.97, indent: 0.2 }, { y: 1.755, w: 1 }, { y: 1.99, w: 0.72 },
      { y: 2.39, w: 0.99, indent: 0.2 }, { y: 2.625, w: 0.94 }, { y: 2.86, w: 0.4 }
    ];
    var PASSAGE0 = 5, PASSAGE1 = 7;
    var passageY = PH / 2 - 0.42 - (linesF[PASSAGE0].y + linesF[PASSAGE1].y) / 2;
    var dq = Math.max(0.65, Math.sqrt(Q));
    pageLayout(150 * dq, 260 * dq, function (lx, ly, part, li) {
      var pas = part === 2 && li >= PASSAGE0 && li <= PASSAGE1;
      var k = part === 0 ? 3 : pas ? 2 : 0;
      var s = part === 0 ? 1.0 : part === 1 ? 1.05 : pas ? 1.45 : 0.85;
      put(lx, ly + LOFF, 0, lx, ly + LOFF, 0, k, 0, s, 2, part === 0 ? 0.15 : pas ? 0.8 : 0.5 * R());
    }, linesF);

    // ---- the two other candidates (scene coordinates): lit when the beam reaches them, dim when they lose
    var dA = cv(TA[5]), dB = cv(TA[9]), dF = cv(TA[1]);
    function writeCand(pg, d) {
      pageLayout(62 * dq, 105 * dq, function (lx, ly, part) {
        onPage(pg, lx, ly, W3);
        put(W3[0], W3[1], W3[2], W3[0], W3[1], W3[2], part === 0 ? 3 : 0, 1, part === 0 ? 0.9 : 0.7, 3, d);
      }, makeLines(10));
    }
    writeCand(pgA, dA);
    writeCand(pgB, dB);

    // ---- the field: densities scaled to fit the budget; a page the beam has read grows quiet, the others
    // once the answer is found
    var budgetPages = Math.round(0.42 * N);
    var rawSum = 0, pgw = new Float32Array(pages.length);
    for (var pi = 0; pi < pages.length; pi++) {
      pgw[pi] = need(pages[pi].c) * (pages[pi].touched ? 1.2 : 1) * (pages[pi].stop ? 1.4 : 1);
      rawSum += pgw[pi] * 25;
    }
    var dens = budgetPages / rawSum;
    for (pi = 0; pi < pages.length; pi++) {
      var pg2 = pages[pi], w = pgw[pi];
      var g = pg2.touched ? 0 : 1;
      var dl = pg2.touched ? pg2.ts : 0.5;
      pageLayout(dens * w, dens * w * 0.95, function (lx, ly, part) {
        onPage(pg2, lx, ly, W3);
        var s = part === 0 ? 0.8 : part === 1 ? 0.74 : 0.58;
        put(W3[0], W3[1], W3[2], W3[0], W3[1], W3[2], 1, 0, s, g, dl);
      }, makeLines(9 + Math.floor(R() * 3)));
    }

    // ---------------- the other stacks of pages, seen when the camera pulls back; until then loose dust
    var STACKS = [[-42, 12, -52, 12, 8, 9, 34], [56, 11, -56, 12, 8, 9, 34], [-10, 15, -90, 16, 8, 7, 40], [-50, 10, -22, 9, 7, 8, 24]];
    var stackPages = [];
    for (var sk = 0; sk < STACKS.length; sk++) {
      var ST = STACKS[sk], got = 0, tr = 0;
      while (got < ST[6] && tr < 4000) {
        tr++;
        var sx = (R() - 0.5) * 2, sy = (R() - 0.5) * 2, sz2 = (R() - 0.5) * 2;
        if (sx * sx + sy * sy + sz2 * sz2 > 1) continue;
        var scn = [ST[0] + sx * ST[3], Math.max(2.2, ST[1] + sy * ST[4]), ST[2] + sz2 * ST[5]];
        var okS = true;
        for (var q2 = 0; q2 < stackPages.length && okS; q2++) if (d3(scn, stackPages[q2].c) < 3.2) okS = false;
        if (!okS) continue;
        stackPages.push(frame(scn, yawTo(scn, CAM4) + (R() - 0.5) * 0.8, (R() - 0.5) * 0.2, (R() - 0.5) * 0.08, 0.9 + 0.25 * R()));
        got++;
      }
    }
    function dustSpot(o) {
      o[0] = -70 + R() * 140; o[1] = 1 + Math.pow(R(), 1.4) * 32; o[2] = -78 + R() * 120;
      return o;
    }
    var DS = [0, 0, 0];
    var stackDens = Math.max(1, Math.round(0.12 * N / stackPages.length)) / 25;
    for (var sp1 = 0; sp1 < stackPages.length; sp1++) {
      var spg = stackPages[sp1];
      pageLayout(stackDens * 1.15, stackDens * 0.8, function (lx, ly, part) {
        onPage(spg, lx, ly, W3);
        dustSpot(DS);
        put(W3[0], W3[1], W3[2], DS[0], DS[1], DS[2], part === 0 ? 0 : 1, 1, part === 0 ? 0.75 : 0.55, 4, R());
      }, makeLines(8 + Math.floor(R() * 3)));
    }

    // ---------------- the bench: its outline, the edges of its three lanes and the sockets of the columns;
    // until it forms it is loose dust
    var eDens = 70 * Math.max(0.5, Math.pow(Q, 0.6));
    function benchLine(x0, y0, z0, x1, y1, z1, dens, k, s) {
      var L = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0) + (z1 - z0) * (z1 - z0)), m = Math.max(2, Math.round(L * dens));
      for (var i = 0; i < m; i++) {
        var t = (i + R()) / m;
        dustSpot(DS);
        put(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, DS[0], DS[1], DS[2], k, 1, s, 5, R() * 0.9);
      }
    }
    // the table's top edge and its lower edge at the front
    benchLine(BX0, BY, BZ0, BX1, BY, BZ0, eDens * 0.8, 1, 0.6);
    benchLine(BX0, BY, BZ1, BX1, BY, BZ1, eDens, 0, 0.7);
    benchLine(BX0, BY, BZ0, BX0, BY, BZ1, eDens, 0, 0.7);
    benchLine(BX1, BY, BZ0, BX1, BY, BZ1, eDens, 0, 0.7);
    benchLine(BX0, BY - 0.7, BZ1, BX1, BY - 0.7, BZ1, eDens * 0.5, 1, 0.5);
    for (var ln = 0; ln < 3; ln++) {
      var lx = LANEX[ln];
      // the lane's two edges and a start bar
      benchLine(lx - 1.2, BY + 0.02, LZ0, lx - 1.2, BY + 0.02, LZ1, eDens * 0.75, 1, 0.55);
      benchLine(lx + 1.2, BY + 0.02, LZ0, lx + 1.2, BY + 0.02, LZ1, eDens * 0.75, 1, 0.55);
      benchLine(lx - 1.2, BY + 0.02, LZ0, lx + 1.2, BY + 0.02, LZ0, eDens * 1.4, 0, 0.75);
      // the column's socket on the bench
      var c0 = lx - COLW / 2, c1 = lx + COLW / 2, z0 = COLZ - COLW / 2, z1 = COLZ + COLW / 2;
      benchLine(c0, BY + 0.02, z0, c1, BY + 0.02, z0, eDens * 1.2, 0, 0.65);
      benchLine(c0, BY + 0.02, z1, c1, BY + 0.02, z1, eDens * 1.2, 0, 0.65);
      benchLine(c0, BY + 0.02, z0, c0, BY + 0.02, z1, eDens * 1.2, 0, 0.65);
      benchLine(c1, BY + 0.02, z0, c1, BY + 0.02, z1, eDens * 1.2, 0, 0.65);
    }

    // ---------------- the three columns: gathered from the dust from the bottom up (delay by height), each
    // with a short range mark on its top; the tallest is drawn white-hot
    var cDens = 150 * Math.max(0.55, Math.pow(Q, 0.6));
    function colPut(x, y, z, k, s) {
      dustSpot(DS);
      put(x, y, z, DS[0], DS[1], DS[2], k, 1, s, 6, cl((y - BY) / HMAX) * 0.92);
    }
    for (var cl3 = 0; cl3 < 3; cl3++) {
      var cx = LANEX[cl3], h = COLH[cl3], hot = cl3 === TOP;
      var x0 = cx - COLW / 2, x1 = cx + COLW / 2, z0c = COLZ - COLW / 2, z1c = COLZ + COLW / 2, yTop = BY + h;
      var kEdge = hot ? 3 : 0, i2, m2, t2;
      // four upright edges
      var EDG = [[x0, z0c], [x1, z0c], [x1, z1c], [x0, z1c]];
      for (var eg = 0; eg < 4; eg++) {
        m2 = Math.round(h * cDens * (eg === 0 ? 0.6 : 1));
        for (i2 = 0; i2 < m2; i2++) { t2 = (i2 + R()) / m2; colPut(EDG[eg][0], BY + h * t2, EDG[eg][1], kEdge, hot ? 1.0 : 0.95); }
      }
      // the top square
      for (eg = 0; eg < 4; eg++) {
        var ea = EDG[eg], eb = EDG[(eg + 1) % 4];
        m2 = Math.round(COLW * cDens * 1.2);
        for (i2 = 0; i2 < m2; i2++) { t2 = (i2 + R()) / m2; colPut(ea[0] + (eb[0] - ea[0]) * t2, yTop, ea[1] + (eb[1] - ea[1]) * t2, kEdge, hot ? 1.0 : 0.85); }
      }
      // a faint front and side face
      m2 = Math.round(h * COLW * 34 * Math.max(0.5, Q));
      for (i2 = 0; i2 < m2; i2++) {
        var fy = BY + R() * h;
        if (R() < 0.6) colPut(x0 + R() * COLW, fy, z1c, 1, 0.5); else colPut(x0, fy, z0c + R() * COLW, 1, 0.5);
      }
      // the range mark: an upright double line with a wide cap at each end, centred on the column's top and
      // standing just in front of it
      var mz = z1c + 0.3, r0 = yTop - 1.0, r1 = yTop + 1.0, kR = hot ? 3 : 0, CAPW = 1.7;
      m2 = Math.round((r1 - r0) * cDens * 1.6);
      for (i2 = 0; i2 < m2; i2++) {
        t2 = r0 + (r1 - r0) * (i2 + R()) / m2;
        colPut(cx - 0.07, t2, mz, kR, 1.1); colPut(cx + 0.07, t2, mz, kR, 1.1);
      }
      m2 = Math.round(CAPW * cDens * 1.8);
      for (i2 = 0; i2 < m2; i2++) { t2 = (i2 + R()) / m2 - 0.5; colPut(cx + t2 * CAPW, r0, mz, kR, 1.1); colPut(cx + t2 * CAPW, r1, mz, kR, 1.1); }
    }

    // ---------------- the beam's dust, in the beam's own frame (along +z from the source, lifted by LOFF);
    // gathered at the source while the beam is off. Its group matrix stretches it to the beam's length.
    var BL = 80;
    var nMote = Math.round(14000 * Q);
    for (var mi = 0; mi < nMote; mi++) {
      var mz = 0.6 + Math.pow(R(), 0.75) * (BL - 0.6);
      var ma = R() * 2 * Math.PI, mr = Math.sqrt(R()) * (R0 + TAN0 * mz) * 1.05;
      var mx = Math.cos(ma) * mr, my = Math.sin(ma) * mr;
      var bm = R() < 0.1;
      put(mx, my + LOFF, mz, mx * 0.04, my * 0.04 + LOFF, mz * 0.02, 0, 1, bm ? 0.75 : 0.36 + 0.3 * R(), 7, cl(mz / BL));
    }

    // ---------------- dust, wide and thin, and whatever is left over (it drifts with the other pages)
    while (n < N) {
      var ddx = -70 + R() * 140, ddz = -78 + R() * 120, ddy = 0.3 + Math.pow(R(), 1.6) * 34;
      var brd = R() < 0.035;
      put(ddx, ddy, ddz, ddx, ddy, ddz, brd ? 0 : 1, brd ? 0 : 1, brd ? 0.5 : 0.3 + 0.45 * R(), 1, 0);
    }

    // ================= lights
    var lights = new THREE.Group();
    var BEAM_COL = 'vec3(0.62, 0.57, 1.0)';
    var NOISE3 = [
      'float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }',
      'float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);',
      '  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),',
      '             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }'
    ].join('\n');

    // ---- the beam: open cones along +z with dust and slow streaks in them; their length and opening are
    // set every frame, so the beam always ends on the page it lights
    function coneGeo(NR, NL) {
      var v = [], t = [], idx = [];
      for (var j = 0; j <= NL; j++) {
        var a = j / NL;
        a = a * a * 0.3 + a * 0.7;
        for (var i = 0; i <= NR; i++) {
          var ph = i / NR * Math.PI * 2;
          v.push(Math.cos(ph), Math.sin(ph), 0); t.push(a);
        }
      }
      for (j = 0; j < NL; j++) for (var i2 = 0; i2 < NR; i2++) {
        var a0 = j * (NR + 1) + i2, b0 = a0 + NR + 1;
        idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1);
      }
      var gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      gg.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1));
      gg.setIndex(idx);
      gg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 120);
      return gg;
    }
    var beamU = { uAmt: { value: 0 }, uTime: { value: 0 }, uLen: { value: 1 }, uTan: { value: TAN0 }, uR0: { value: R0 } };
    function beamMat(widen, strength, sharp, falloff, dustAmt) {
      return new THREE.ShaderMaterial({
        uniforms: { uAmt: beamU.uAmt, uTime: beamU.uTime, uLen: beamU.uLen, uTan: beamU.uTan, uR0: beamU.uR0, uK: { value: widen } },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: [
          'attribute float aT; uniform float uLen; uniform float uTan; uniform float uR0; uniform float uK;',
          'varying float vT; varying vec3 vL; varying vec3 vNv; varying vec3 vPv; varying float vMir;',
          'void main() {',
          '  float z = aT * uLen;',
          // its reflection in the floor stays faint
          '  vMir = modelMatrix[1][1] < 0.0 ? 0.4 : 1.0;',
          '  float r = (uR0 + uTan * z) * uK;',
          '  vec3 p = vec3(position.xy * r, z);',
          '  vT = aT; vL = p;',
          '  vec3 nl = normalize(vec3(position.xy, -uTan * uK));',
          '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
          '  vNv = normalMatrix * nl; vPv = mv.xyz;',
          '  gl_Position = projectionMatrix * mv;',
          '}'].join('\n'),
        fragmentShader: [
          'uniform float uAmt; uniform float uTime; uniform float uLen;',
          'varying float vT; varying vec3 vL; varying vec3 vNv; varying vec3 vPv; varying float vMir;',
          NOISE3,
          'void main() {',
          '  float ln = max(length(vNv), 1e-5), lp = max(length(vPv), 1e-5);',
          '  float face = clamp(abs(dot(vNv / ln, vPv / lp)), 0.001, 1.0);',
          '  float body = exp(log(face) * ' + sharp + ');',
          // bright at the source, a little fainter along the way, ending softly right at the page
          '  float fall = exp(-vT * ' + falloff + ') * smoothstep(0.0, 0.012, vT) * (1.0 - smoothstep(0.965, 1.0, vT));',
          '  float ang = atan(vL.y, vL.x + 0.00001);',
          '  float streak = n3(vec3(ang * 3.0, vL.z * 0.06 - uTime * 0.05, 1.7));',
          '  float dust = n3(vec3(vL.xy * 1.6, vL.z * 0.5 - uTime * 0.3));',
          '  float m = (0.45 + 0.75 * streak) * mix(1.0, 0.45 + 0.9 * dust, ' + dustAmt + ');',
          '  vec3 c = ' + BEAM_COL + ' * body * fall * m * vMir * uAmt * ' + strength + ';',
          '  c = clamp(c, 0.0, 8.0);',
          '  gl_FragColor = vec4(c, 1.0);',
          '  #include <tonemapping_fragment>',
          '  #include <colorspace_fragment>',
          '}'].join('\n')
      });
    }
    var beamHaloMat = beamMat(2.3, '0.22', '1.2', '0.3', '0.3');
    var beamOuterMat = beamMat(1.0, '1.1', '1.5', '0.25', '1.0');
    var beamCoreMat = beamMat(0.28, '1.7', '2.2', '0.5', '0.5');
    var beamHalo = new THREE.Mesh(coneGeo(48, 40), beamHaloMat);
    var beamOuter = new THREE.Mesh(coneGeo(48, 40), beamOuterMat);
    var beamCore = new THREE.Mesh(coneGeo(24, 40), beamCoreMat);
    var beamRig = new THREE.Group();
    beamRig.position.set(S[0], S[1], S[2]);
    beamRig.add(beamHalo); beamRig.add(beamOuter); beamRig.add(beamCore);
    beamHalo.frustumCulled = false; beamOuter.frustumCulled = false; beamCore.frustumCulled = false;
    lights.add(beamRig);

    // ---- the glow at the beam's source: a camera-facing billboard with a soft core and a thin streak; it
    // keeps about the same size on screen however near the camera comes
    var flareMat = new THREE.ShaderMaterial({
      uniforms: { uC: { value: new THREE.Vector3(S[0], S[1], S[2]) }, uSize: { value: 1.5 }, uAmt: { value: 0 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: [
        'uniform vec3 uC; uniform float uSize; varying vec2 vUv;',
        'void main() {',
        '  vUv = uv;',
        '  vec4 mv = modelViewMatrix * vec4(uC, 1.0);',
        '  float k = clamp(-mv.z / 34.0, 0.3, 1.0);',
        '  mv.xy += (uv - 0.5) * 2.0 * uSize * k * vec2(3.0, 1.0);',
        '  gl_Position = projectionMatrix * mv;',
        '}'].join('\n'),
      fragmentShader: [
        'uniform float uAmt; varying vec2 vUv;',
        'void main() {',
        '  vec2 d = (vUv - 0.5) * 2.0; d.x *= 3.0;',
        '  float r2 = dot(d, d);',
        '  float g = exp(-r2 * 6.0) * 0.4 + exp(-r2 * 40.0) * 0.9;',
        '  float streak = exp(-d.y * d.y * 300.0) * exp(-abs(d.x) * 1.4) * 0.22;',
        '  gl_FragColor = vec4(' + BEAM_COL + ' * (g + streak) * uAmt, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'].join('\n')
    });
    var flare = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flareMat);
    flare.frustumCulled = false;
    lights.add(flare);

    // ---- the paper of every page: faint, a pool of light where the beam falls on it, a short glow after
    // the beam has passed it, and lit while it is a candidate; it fades where the camera blur is strong
    var nq = pages.length + 2;
    var qPos = new Float32Array(nq * 12), qC = new Float32Array(nq * 12), qI = new Float32Array(nq * 16), qUv = new Float32Array(nq * 8);
    var qIdx = [];
    var CORN = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    function addQuad(qi, pg, bobI, candI, tone, ts) {
      for (var v = 0; v < 4; v++) {
        onPage(pg, CORN[v][0] * PW / 2, CORN[v][1] * PH / 2, W3);
        var o = qi * 12 + v * 3, o4 = qi * 16 + v * 4;
        qPos[o] = W3[0]; qPos[o + 1] = W3[1]; qPos[o + 2] = W3[2];
        qC[o] = pg.c[0]; qC[o + 1] = pg.c[1]; qC[o + 2] = pg.c[2];
        qI[o4] = bobI; qI[o4 + 1] = candI; qI[o4 + 2] = tone; qI[o4 + 3] = ts;
        qUv[qi * 8 + v * 2] = (CORN[v][0] + 1) / 2; qUv[qi * 8 + v * 2 + 1] = (CORN[v][1] + 1) / 2;
      }
      var b = qi * 4;
      qIdx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    for (pi = 0; pi < pages.length; pi++) addQuad(pi, pages[pi], pages[pi].touched ? 0 : 1, 0, pages[pi].near ? 0.4 : 0.6 + 0.7 * R(), pages[pi].touched ? pages[pi].ts : -1);
    addQuad(pages.length, pgA, 2, 1, 0.5, -1);
    addQuad(pages.length + 1, pgB, 2, 2, 0.5, -1);
    var paperGeo = new THREE.BufferGeometry();
    paperGeo.setAttribute('position', new THREE.BufferAttribute(qPos, 3));
    paperGeo.setAttribute('aC', new THREE.BufferAttribute(qC, 3));
    paperGeo.setAttribute('aI', new THREE.BufferAttribute(qI, 4));
    paperGeo.setAttribute('uv', new THREE.BufferAttribute(qUv, 2));
    paperGeo.setIndex(qIdx);
    paperGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 10, -20), 120);
    var paperMat = new THREE.ShaderMaterial({
      uniforms: {
        uS: { value: new THREE.Vector3(S[0], S[1], S[2]) }, uDir: { value: new THREE.Vector3(0, 0, -1) },
        uCos0: { value: 0.999 }, uCos1: { value: 0.9999 },
        uAmt: { value: 0 }, uReachD: { value: 0 }, uBob: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
        uCand: { value: new THREE.Vector2() }, uBase: { value: 1 }, uSw: { value: 0 }, uAg: { value: 0 },
        uFocL: { value: new THREE.Vector3() }, uBlur: { value: 14 }
      },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: [
        'attribute vec3 aC; attribute vec4 aI;',
        'uniform vec3 uBob[3]; uniform vec2 uCand; uniform float uSw; uniform float uAg; uniform vec3 uFocL; uniform float uBlur;',
        'varying vec2 vUv; varying vec3 vP; varying float vCand; varying float vTone; varying float vAfter; varying float vSharp;',
        'void main() {',
        '  int b = int(aI.x + 0.5);',
        '  vec3 off = b == 0 ? uBob[0] : (b == 1 ? uBob[1] : uBob[2]);',
        '  vP = position + off;',
        '  vCand = aI.y < 0.5 ? 0.0 : (aI.y < 1.5 ? uCand.x : uCand.y);',
        '  vTone = aI.z; vUv = uv;',
        // a short glow on pages the beam has just passed
        '  float since = uSw - aI.w;',
        '  vAfter = aI.w < 0.0 ? 0.0 : step(0.0, since) * exp(-max(since, 0.0) / 0.05) * uAg;',
        // where the camera blur is strong the paper gives way to the soft discs of its points
        '  vec3 wc = (modelMatrix * vec4(aC + off, 1.0)).xyz, wf = (modelMatrix * vec4(uFocL, 1.0)).xyz;',
        '  float coc = uBlur * abs(distance(cameraPosition, wf) / max(0.5, distance(cameraPosition, wc)) - 1.0);',
        '  vSharp = (1.0 - smoothstep(2.0, 8.0, coc)) * (modelMatrix[1][1] < 0.0 ? 0.12 : 1.0);',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0);',
        '}'].join('\n'),
      fragmentShader: [
        'uniform vec3 uS; uniform vec3 uDir; uniform float uCos0; uniform float uCos1; uniform float uAmt; uniform float uReachD; uniform float uBase;',
        'varying vec2 vUv; varying vec3 vP; varying float vCand; varying float vTone; varying float vAfter; varying float vSharp;',
        'void main() {',
        '  vec2 e2 = min(vUv, 1.0 - vUv);',
        '  float m = min(e2.x, e2.y * 1.38);',
        '  float edge = smoothstep(0.0, 0.04, m);',
        '  float rim = 1.0 - smoothstep(0.0, 0.1, m);',
        // the pool of light the beam throws on the paper, never past the page it ends on
        '  vec3 dc = vP - uS; float dist = max(length(dc), 1e-3);',
        '  float pool = smoothstep(uCos0, uCos1, dot(dc / dist, uDir)) * uAmt * (1.0 - smoothstep(uReachD - 0.6, uReachD, dist));',
        '  float glow = 0.016 * vTone * uBase + pool * (0.4 + 0.6 * rim) + vAfter * (0.12 + 0.3 * rim) + vCand * (0.2 + 0.45 * rim);',
        '  vec3 c = vec3(0.68, 0.64, 1.0) * glow * edge * vSharp;',
        '  gl_FragColor = vec4(clamp(c, 0.0, 4.0), 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'].join('\n')
    });
    var paper = new THREE.Mesh(paperGeo, paperMat);
    paper.frustumCulled = false;
    lights.add(paper);

    // ---- the found page's paper, the beam's pool on it, its white-hot rim and the amber glow behind its passage
    var fpMat = new THREE.ShaderMaterial({
      uniforms: { uLit: { value: 0 }, uHot: { value: 0 }, uPas: { value: 0 }, uBeam: { value: 0 }, uPY: { value: 0.5 + passageY / PH } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform float uLit; uniform float uHot; uniform float uPas; uniform float uBeam; uniform float uPY; varying vec2 vUv;',
        'void main() {',
        '  vec2 e2 = min(vUv, 1.0 - vUv);',
        '  float m = min(e2.x, e2.y * 1.38);',
        '  float edge = smoothstep(0.0, 0.015, m);',
        '  float rim = 1.0 - smoothstep(0.0, 0.06, m);',
        '  float hot = 1.0 - smoothstep(0.0, 0.025, m);',
        '  vec2 sp = (vUv - vec2(0.5, 0.5)) * vec2(1.0, 1.38);',
        '  float pool = exp(-dot(sp, sp) * 3.0);',
        '  vec3 c = vec3(0.68, 0.64, 1.0) * (0.014 + uLit * 0.16 * rim + uBeam * 0.2 * pool) * edge;',
        '  c += vec3(1.0, 0.97, 1.0) * hot * uHot * 0.55;',
        '  float by = (vUv.y - uPY) * 8.0;',
        '  float band = exp(-by * by) * smoothstep(0.03, 0.16, vUv.x) * smoothstep(0.97, 0.84, vUv.x);',
        '  c += vec3(0.89, 0.40, 0.045) * band * uPas * 0.3;',
        '  gl_FragColor = vec4(c, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'].join('\n')
    });
    var fpGeo = new THREE.PlaneGeometry(PW + 0.08, PH + 0.08);
    fpGeo.translate(0, 0, 0.03);
    var fPaper = new THREE.Mesh(fpGeo, fpMat);
    fPaper.matrixAutoUpdate = false; fPaper.frustumCulled = false;
    lights.add(fPaper);

    // ---- the line of light from the passage to the card: two crossed strips along +z, laid between the two
    // ends every frame; a soft pulse runs along it towards the card
    var tieGeo = new THREE.BufferGeometry();
    (function () {
      var v = [], t = [], idx = [];
      for (var s = 0; s < 2; s++) {
        for (var j = 0; j <= 16; j++) {
          var a = j / 16;
          v.push(s === 0 ? -1 : 0, s === 0 ? 0 : -1, a, s === 0 ? 1 : 0, s === 0 ? 0 : 1, a);
          t.push(a, -1, a, 1);
        }
      }
      for (s = 0; s < 2; s++) for (var k = 0; k < 16; k++) {
        var b = s * 34 + k * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
      tieGeo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      tieGeo.setAttribute('aT', new THREE.Float32BufferAttribute(t, 2));
      tieGeo.setIndex(idx);
      tieGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0.5), 20);
    })();
    var tieMat = new THREE.ShaderMaterial({
      uniforms: { uAmt: { value: 0 }, uDraw: { value: 0 }, uTime: { value: 0 }, uLen: { value: 1 }, uW: { value: 0.09 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: [
        'attribute vec2 aT; uniform float uLen; uniform float uW; varying vec2 vT;',
        'void main() {',
        '  vT = aT;',
        '  vec3 p = vec3(position.xy * uW, position.z * uLen);',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);',
        '}'].join('\n'),
      fragmentShader: [
        'uniform float uAmt; uniform float uDraw; uniform float uTime; varying vec2 vT;',
        'void main() {',
        '  float across = exp(-vT.y * vT.y * 5.0);',
        '  float drawn = 1.0 - smoothstep(uDraw - 0.04, uDraw, vT.x);',
        '  float pulse = exp(-pow((fract(uTime * 0.25) - vT.x) * 7.0, 2.0));',
        // warm where it leaves the amber passage, cool where it reaches the card
        '  vec3 col = mix(vec3(0.89, 0.40, 0.045) * 1.2, vec3(0.72, 0.68, 1.0), smoothstep(0.0, 0.35, vT.x));',
        '  vec3 c = col * across * drawn * (0.9 + 0.8 * pulse) * uAmt;',
        '  gl_FragColor = vec4(clamp(c, 0.0, 4.0), 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'].join('\n')
    });
    var tie = new THREE.Mesh(tieGeo, tieMat);
    tie.matrixAutoUpdate = false; tie.frustumCulled = false;
    lights.add(tie);

    // ---- the question marks of light running down the three lanes: small upright cards that always face the
    // camera, drawn from a glyph texture
    function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    function texOf(c) {
      var t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    }
    var FONT = '"Segoe UI", system-ui, sans-serif';
    var glyphCv = canvas(128, 128);
    (function () {
      var g = glyphCv.getContext('2d');
      g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#fff'; g.font = '700 104px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('?', 64, 70);
    })();
    var glyphTex = new THREE.CanvasTexture(glyphCv);
    var QH = 0.95;                                    // height of a question mark
    var NQ = 7;                                       // marks on a lane at a time
    var laneGeo = new THREE.BufferGeometry();
    (function () {
      var v = [], uv = [], info = [], idx = [], n4 = 0;
      for (var l = 0; l < 3; l++) {
        for (var k = 0; k < NQ; k++) {
          for (var c = 0; c < 4; c++) {
            var cx = c === 0 || c === 3 ? -0.5 : 0.5, cy = c < 2 ? 0 : 1;
            v.push(cx, cy, 0); uv.push(cx + 0.5, cy); info.push(l, k);
          }
          idx.push(n4, n4 + 1, n4 + 2, n4, n4 + 2, n4 + 3);
          n4 += 4;
        }
      }
      laneGeo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      laneGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      laneGeo.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 2));
      laneGeo.setIndex(idx);
      laneGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(LANEX[1], BY, (LZ0 + LZ1) / 2), 30);
    })();
    var laneMat = new THREE.ShaderMaterial({
      uniforms: {
        uG: { value: glyphTex }, uAmt: { value: 0 }, uTime: { value: 0 },
        uX: { value: new THREE.Vector3(LANEX[0], LANEX[1], LANEX[2]) }, uZ: { value: new THREE.Vector2(LZ0 - 0.6, LZ1 + 0.4) }, uY: { value: BY + 0.12 }, uH: { value: QH }
      },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: [
        'attribute vec2 aInfo; uniform float uTime; uniform vec3 uX; uniform vec2 uZ; uniform float uY; uniform float uH;',
        'varying vec2 vUv; varying float vA;',
        'void main() {',
        '  vUv = uv;',
        '  float l = aInfo.x, k = aInfo.y;',
        // each mark walks from the front of its lane to the column, then starts again; some places in the run stay empty
        '  float run = k / ' + NQ + '.0 + uTime * 0.035 + l * 0.29;',
        '  float a = fract(run), lap = floor(run);',
        '  float h = fract(sin((k + lap * 31.0) * 12.9898 + l * 78.233) * 43758.5453);',
        '  vA = step(0.28, h) * smoothstep(0.0, 0.08, a) * (1.0 - smoothstep(0.88, 1.0, a));',
        '  float x = l < 0.5 ? uX.x : (l < 1.5 ? uX.y : uX.z);',
        '  vec4 mv = modelViewMatrix * vec4(x, uY, mix(uZ.x, uZ.y, a), 1.0);',
        '  mv.xy += position.xy * vec2(uH * 0.75, uH);',
        '  gl_Position = projectionMatrix * mv;',
        '}'].join('\n'),
      fragmentShader: [
        'uniform sampler2D uG; uniform float uAmt; varying vec2 vUv; varying float vA;',
        'void main() {',
        '  float a = texture2D(uG, vec2(0.5 + (vUv.x - 0.5) * 0.75, vUv.y)).r;',
        '  vec3 c = vec3(0.78, 0.49, 1.0) * a * vA * uAmt * 1.4;',
        '  gl_FragColor = vec4(c, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'].join('\n')
    });
    var laneMarks = new THREE.Mesh(laneGeo, laneMat);
    laneMarks.frustumCulled = false;
    lights.add(laneMarks);

    // ---- the glow of the tallest column: a see-through box that follows its height and lights up at the end
    var glowGeo = new THREE.BoxGeometry(COLW + 0.2, 1, COLW + 0.2);
    glowGeo.translate(0, 0.5, 0);
    var glowMat = new THREE.ShaderMaterial({
      uniforms: { uAmt: { value: 0 }, uLit: { value: 0 }, uLow: { value: HIGH ? 0 : 1 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      // the copy under the floor has a mirrored matrix; on low detail, where the bench does not hide it, it is dropped
      vertexShader: 'uniform float uLow; varying vec3 vP; varying vec3 vNv; varying vec3 vPv; varying float vKeep; void main() { vP = position; vKeep = (uLow > 0.5 && modelMatrix[1][1] < 0.0) ? 0.0 : 1.0; vec4 mv = modelViewMatrix * vec4(position, 1.0); vNv = normalMatrix * normal; vPv = mv.xyz; gl_Position = projectionMatrix * mv; }',
      fragmentShader: [
        'uniform float uAmt; uniform float uLit; varying vec3 vP; varying vec3 vNv; varying vec3 vPv; varying float vKeep;',
        'void main() {',
        '  float ln = max(length(vNv), 1e-5), lp = max(length(vPv), 1e-5);',
        '  float face = clamp(abs(dot(vNv / ln, vPv / lp)), 0.0, 1.0);',
        '  float rim = 1.0 - face;',
        '  vec3 c = vec3(0.78, 0.74, 1.0) * (0.04 + 0.14 * uLit + rim * (0.08 + 0.35 * uLit)) * (0.6 + 0.4 * vP.y) * uAmt * vKeep;',
        '  gl_FragColor = vec4(clamp(c, 0.0, 2.0), 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'].join('\n')
    });
    var colGlow = new THREE.Mesh(glowGeo, glowMat);
    colGlow.matrixAutoUpdate = false; colGlow.frustumCulled = false;
    lights.add(colGlow);

    // ================= solids: a dark backing behind the page that answers, the answer card, the bench and
    // the letters of its lanes
    var solids = new THREE.Group();
    var backGeo = new THREE.PlaneGeometry(PW + 0.18, PH + 0.18);
    backGeo.translate(0, 0, -0.1);
    var back = new THREE.Mesh(backGeo, ctx.core);
    back.matrixAutoUpdate = false;
    solids.add(back);

    function rrect(g, x, y, w, h, r) {
      g.beginPath();
      g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
      g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
      g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y);
      g.closePath();
    }
    // a screen that dims and dissolves with its own fade
    var SCREEN_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
    var SCREEN_FS = [
      'uniform sampler2D uA; uniform float uFade; uniform float uGain;',
      'varying vec2 vUv;',
      'void main() {',
      '  vec2 fc = floor(gl_FragCoord.xy);',
      '  float dith = fract(sin(dot(fc, vec2(12.9898, 78.233))) * 43758.5453);',
      '  if (dith > clamp(uFade * 2.5, 0.0, 1.0)) discard;',
      '  vec3 c = texture2D(uA, vUv).rgb * uGain * uFade * uFade;',
      '  gl_FragColor = vec4(c, 1.0);',
      '  #include <tonemapping_fragment>',
      '  #include <colorspace_fragment>',
      '}'].join('\n');
    function screenMat(tex, gain) {
      return new THREE.ShaderMaterial({ uniforms: { uA: { value: tex }, uFade: { value: 0 }, uGain: { value: gain } }, vertexShader: SCREEN_VS, fragmentShader: SCREEN_FS, side: THREE.DoubleSide });
    }

    // the answer card: dark glass, a few grey lines of answer, a rule, the source line and the example tag
    var CPX = HIGH ? 2048 : 1024, CPY = Math.round(CPX * CH / CW), CS = CPX / CW;
    var cardCv = canvas(CPX, CPY);
    (function drawCard() {
      var g = cardCv.getContext('2d');
      var bg = g.createLinearGradient(0, 0, 0, CPY);
      bg.addColorStop(0, '#1a1438'); bg.addColorStop(1, '#0b0920');
      g.fillStyle = bg; g.fillRect(0, 0, CPX, CPY);
      var gl = g.createRadialGradient(CPX * 0.15, 0, 0, CPX * 0.15, 0, CPX * 0.8);
      gl.addColorStop(0, 'rgba(190,175,255,0.16)'); gl.addColorStop(1, 'rgba(190,175,255,0)');
      g.fillStyle = gl; g.fillRect(0, 0, CPX, CPY);
      // the glass edge
      g.lineWidth = 0.035 * CS; g.strokeStyle = 'rgba(214,204,255,0.75)';
      rrect(g, 0.03 * CS, 0.03 * CS, CPX - 0.06 * CS, CPY - 0.06 * CS, 0.16 * CS); g.stroke();
      // the answer: grey dashes in four lines, the last one short
      var x0 = 0.48 * CS, x1 = CPX - 0.48 * CS, rows = [0.9, 1.3, 1.7, 2.1], ends = [1, 0.94, 0.97, 0.52];
      g.fillStyle = 'rgba(196,190,222,0.62)';
      var seed = 7;
      function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
      for (var r = 0; r < rows.length; r++) {
        var x = x0 + (r === 0 ? 0.25 * CS : 0), xe = x0 + (x1 - x0) * ends[r], y = rows[r] * CS;
        while (x < xe - 0.1 * CS) {
          var w = Math.min(xe - x, (0.18 + 0.5 * rnd()) * CS);
          rrect(g, x, y - 0.065 * CS, w, 0.13 * CS, 0.065 * CS); g.fill();
          x += w + 0.12 * CS;
        }
      }
      // the rule and the source line
      g.fillStyle = 'rgba(200,190,255,0.22)'; g.fillRect(x0, 2.55 * CS, x1 - x0, 0.02 * CS);
      var sy = CH / 2 - SRC_L[1];
      g.fillStyle = '#EEEAFF'; g.font = '600 ' + Math.round(0.36 * CS) + 'px ' + FONT; g.textBaseline = 'middle';
      g.fillText('Source \u00b7 chapter 4 \u00b7 page 27', (CW / 2 + SRC_L[0] + 0.36) * CS, sy * CS);
      // the tag
      var tx = 'example', px = Math.round(0.2 * CS);
      g.font = '600 ' + px + 'px ' + FONT;
      var tw = g.measureText(tx).width, th = px * 1.7, twd = tw + px * 1.4;
      var ty = 0.42 * CS;
      rrect(g, x1 - twd, ty - th / 2, twd, th, th / 2);
      g.fillStyle = 'rgba(199,125,255,0.12)'; g.fill();
      g.lineWidth = Math.max(2, px * 0.09); g.strokeStyle = '#C77DFF'; g.stroke();
      g.fillStyle = '#D9B4FF'; g.fillText(tx, x1 - twd + px * 0.7, ty + px * 0.04);
    })();
    var cardTex = texOf(cardCv);
    var cardMat = screenMat(cardTex, 1.0);
    var card = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), cardMat);
    card.matrixAutoUpdate = false;
    solids.add(card);

    // the bench: a dark table on two legs, and the letters of its lanes standing at their starts
    var benchMeshGeo = (function () {
      var parts = [
        [(BX0 + BX1) / 2, BY - 0.35, (BZ0 + BZ1) / 2, BX1 - BX0, 0.7, BZ1 - BZ0],
        [BX0 + 3, (BY - 0.7) / 2, (BZ0 + BZ1) / 2, 1.2, BY - 0.7, BZ1 - BZ0 - 3],
        [BX1 - 3, (BY - 0.7) / 2, (BZ0 + BZ1) / 2, 1.2, BY - 0.7, BZ1 - BZ0 - 3]
      ];
      var pos2 = [];
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i], bg = new THREE.BoxGeometry(p[3], p[4], p[5]).toNonIndexed();
        bg.translate(p[0], p[1], p[2]);
        var a = bg.getAttribute('position').array;
        for (var j = 0; j < a.length; j++) pos2.push(a[j]);
        bg.dispose();
      }
      var gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute(pos2, 3));
      gg.computeVertexNormals();
      return gg;
    })();
    var benchMesh = new THREE.Mesh(benchMeshGeo, ctx.core);
    benchMesh.matrixAutoUpdate = false; benchMesh.visible = false;
    solids.add(benchMesh);
    var LPX = HIGH ? 512 : 256;
    var letterCv = canvas(LPX * 3, LPX);
    (function () {
      var g = letterCv.getContext('2d');
      for (var l = 0; l < 3; l++) {
        var x = l * LPX;
        var bg = g.createLinearGradient(0, 0, 0, LPX);
        bg.addColorStop(0, '#1a1438'); bg.addColorStop(1, '#0b0920');
        g.fillStyle = bg; g.fillRect(x, 0, LPX, LPX);
        g.lineWidth = LPX * 0.03; g.strokeStyle = l === TOP ? 'rgba(236,230,255,0.95)' : 'rgba(200,190,255,0.5)';
        rrect(g, x + LPX * 0.05, LPX * 0.05, LPX * 0.9, LPX * 0.9, LPX * 0.12); g.stroke();
        g.fillStyle = l === TOP ? '#FFFFFF' : '#CFC8F2';
        g.font = '600 ' + Math.round(LPX * 0.62) + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(['A', 'B', 'C'][l], x + LPX / 2, LPX * 0.54);
      }
    })();
    var letterTex = texOf(letterCv);
    var letterMat = screenMat(letterTex, 0.95);
    var LS = 1.7;                                     // size of a letter tile
    var letterGeo = (function () {
      var v = [], uv = [], idx = [];
      var tilt = 0.55;                                // leaning back towards the last view
      var cy = Math.cos(tilt), sy = Math.sin(tilt);
      for (var l = 0; l < 3; l++) {
        var x0 = LANEX[l] - LS / 2, x1 = x0 + LS, zb = LZ0 + 2.2, yb = BY + 0.05;
        var yt = yb + LS * cy, zt = zb - LS * sy;
        v.push(x0, yb, zb, x1, yb, zb, x1, yt, zt, x0, yt, zt);
        uv.push(l / 3, 0, (l + 1) / 3, 0, (l + 1) / 3, 1, l / 3, 1);
        idx.push(l * 4, l * 4 + 1, l * 4 + 2, l * 4, l * 4 + 2, l * 4 + 3);
      }
      var gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      gg.setIndex(idx);
      return gg;
    })();
    var letters = new THREE.Mesh(letterGeo, letterMat);
    solids.add(letters);

    // ================= the story, worked out from u
    var Mg = new THREE.Matrix4(), Mt = new THREE.Matrix4(), Moff = new THREE.Matrix4().makeTranslation(0, -LOFF, 0);
    var D3 = [0, 0, 0], TIP = [0, 0, 0];
    // the row rests just beyond the right end of the passage, so its halo leaves the lines free
    function passagePoint(u, time, out) {
      foundMatrix(u, time);
      vC.set(PW / 2 + 0.55, passageY, 0.35).applyMatrix4(FM);
      out[0] = vC.x; out[1] = vC.y; out[2] = vC.z;
      return out;
    }
    function passageMid(u, time, out) {
      foundMatrix(u, time);
      vC.set(0, passageY, 0.1).applyMatrix4(FM);
      out[0] = vC.x; out[1] = vC.y; out[2] = vC.z;
      return out;
    }
    // the found page's top edge, where its label sits clear of the passage
    function pageTop(u, time, out) {
      foundMatrix(u, time);
      vC.set(0, PH / 2 + 0.2, 0.1).applyMatrix4(FM);
      out[0] = vC.x; out[1] = vC.y; out[2] = vC.z;
      return out;
    }
    // the right end of the passage, where the line to the card leaves
    function passageEnd(u, time, out) {
      foundMatrix(u, time);
      vC.set(PW / 2 - 0.15, passageY, 0.06).applyMatrix4(FM);
      out[0] = vC.x; out[1] = vC.y; out[2] = vC.z;
      return out;
    }
    var P1 = [0, 0, 0], P2 = [0, 0, 0], P3 = [0, 0, 0];
    // a point on the card (card metres), where the card stands at the given moment
    var vD = new THREE.Vector3();
    function cardRise(u) { return sm((u - 0.385) / 0.085); }
    function cardPoint(u, cx, cy, cz, out) {
      var e = cardRise(u);
      out[0] = CARD[0] + cardRight.x * cx + cardUp.x * cy;
      out[1] = CARD[1] + cardRight.y * cx + cardUp.y * cy - 3.2 * (1 - e);
      out[2] = CARD[2] + cardRight.z * cx + cardUp.z * cy;
      vD.set(0, 0, cz).applyQuaternion(qCard);
      out[0] += vD.x; out[1] += vD.y; out[2] += vD.z;
      return out;
    }
    var FLY0 = 0.335, FLY1 = 0.358, TO_CARD0 = 0.48, TO_CARD1 = 0.535, TO_BENCH0 = 0.62, TO_BENCH1 = 0.73;
    function rowAt(u, time, out) {
      var by = 0.22 * Math.sin(time * 0.8);
      var f = sm((u - FLY0) / (FLY1 - FLY0));
      if (f <= 0) { out[0] = S[0]; out[1] = S[1] + by; out[2] = S[2]; return out; }
      // down the beam to the passage
      passagePoint(u, time, P1);
      var ax = S[0] + (P1[0] - S[0]) * f, ay = S[1] + by + (P1[1] - S[1] - by) * f, az = S[2] + (P1[2] - S[2]) * f;
      var g = sm((u - TO_CARD0) / (TO_CARD1 - TO_CARD0));
      if (g > 0) {
        // on to the start of the card's source line, in a small arc
        cardPoint(u, SRC_L[0], SRC_L[1], 0.3, P2);
        var h = Math.sin(g * Math.PI) * 1.2;
        ax += (P2[0] - ax) * g; ay += (P2[1] - ay) * g + h; az += (P2[2] - az) * g;
      }
      var k = sm((u - TO_BENCH0) / (TO_BENCH1 - TO_BENCH0));
      if (k > 0) {
        // and down in a long arc onto the tallest column
        var hb = Math.sin(k * Math.PI) * 7 + 0.15 * Math.sin(time * 0.7) * k;
        ax += (BENCH[0] - ax) * k; ay += (BENCH[1] + 0.5 - ay) * k + hb; az += (BENCH[2] - az) * k;
      }
      out[0] = ax; out[1] = ay; out[2] = az;
      return out;
    }
    function stacksV(u) { return sm((u - 0.585) / 0.12); }
    function benchV(u) { return sm((u - 0.59) / 0.08); }
    function colsV(u) { return sm((u - 0.63) / 0.12); }
    // the height the tallest column has reached (follows the rise of its own points)
    function topHeight(u) { return Math.max(0, (colsV(u) - 0.05) * HMAX / 0.828); }

    // camera rests; the look points put each rest's subject right of the middle, and on a phone in the upper
    // two thirds
    var look1 = [-3.5, 10.6, -39.5], tall1 = [18.9, 5.3, -8.8];
    var look2 = [3.3, 14.5, -26.8], tall2 = [5.9, -3.4, -46.4];
    var look3 = [17.4, 12.7, -13.65], tall3 = [20.8, 12.6, -14];
    var look4 = [11, 6, 14.9], tall4 = [17, 2, 19];

    return {
      camera: [
        { u: 0.15, pos: CAM1, look: look1, tall: tall1, fov: 46, blur: 12 },
        { u: 0.36, pos: CAM2, look: look2, tall: tall2, fov: 40, blur: 14 },
        { u: 0.57, pos: CAM3, look: look3, tall: tall3, fov: 46, blur: 14 },
        { u: 0.77, pos: CAM4, look: look4, tall: tall4, fov: 40, blur: 10 }
      ],
      row: rowAt,
      anchors: {
        page: pageTop,
        beam: S,
        answer: function (u, time, out) { return cardPoint(u, 0, CH / 2 + 0.2, 0.05, out); },
        bench: BENCH
      },
      solids: solids,
      lights: lights,
      update: function (u, time, api) {
        var pres = api.presence;
        var t = api.reducedMotion ? 0 : time;
        // the pages drift slowly, each set in its own rhythm
        var b0y = bobY(t, 0), b1y = bobY(t, 1.9), b2y = bobY(t, 4.1);
        var b0x = 0.18 * Math.sin(t * 0.13), b1x = 0.18 * Math.sin(t * 0.11 + 2.0), b2x = 0.15 * Math.sin(t * 0.17 + 1.0);
        var bob = paperMat.uniforms.uBob.value;
        Mt.makeTranslation(b0x, b0y, 0); api.setGroup(0, Mt); bob[0].set(b0x, b0y, 0);
        Mt.makeTranslation(b1x, b1y, 0); api.setGroup(1, Mt); bob[1].set(b1x, b1y, 0);
        Mt.makeTranslation(b2x, b2y, 0); api.setGroup(3, Mt); bob[2].set(b2x, b2y, 0);

        // the beam: from the source to the page it lights, never further
        var reach = sm((u - IGN0) / (IGN1 - IGN0));
        tipAt(u, t, TIP);
        sub(TIP, S, D3);
        var L = len(D3);
        if (L > 0.05) { D3[0] /= L; D3[1] /= L; D3[2] /= L; } else { L = 0.05; D3[0] = -0.7; D3[1] = -0.3; D3[2] = -0.65; }
        vA.set(D3[0], D3[1], D3[2]);
        beamRig.quaternion.setFromUnitVectors(vZ, vA);
        var tn = tanAt(u);
        var later = sm((u - 0.44) / 0.1), gone = 1 - sm((u - 0.8) / 0.08);
        var amt = cl(reach * 3) * (1 - 0.5 * later) * gone * pres;
        beamU.uAmt.value = amt;
        beamU.uLen.value = L;
        beamU.uTan.value = tn;
        beamU.uTime.value = t;
        flareMat.uniforms.uAmt.value = (0.3 + 0.7 * reach) * (1 - 0.3 * later) * (1 - sm((u - 0.82) / 0.1)) * pres;
        // the beam's dust turns with the beam and stretches to its length and opening
        var kz = L / BL, kxy = kz * tn / TAN0;
        Mg.makeRotationFromQuaternion(beamRig.quaternion);
        Mt.makeScale(kxy, kxy, kz);
        Mg.multiply(Mt);
        Mt.makeTranslation(S[0], S[1], S[2]);
        Mg.premultiply(Mt).multiply(Moff);
        api.setGroup(7, Mg);
        api.setBlend(7, reach, 0.3);
        api.setFormed(7, 0.8);

        // the paper: the beam's pool of light, the glow after the beam has passed, the candidates
        var s = cv(u);
        paperMat.uniforms.uDir.value.copy(vA);
        paperMat.uniforms.uCos0.value = 1 / Math.sqrt(1 + tn * tn * 1.7);
        paperMat.uniforms.uCos1.value = 1 / Math.sqrt(1 + tn * tn * 0.25);
        paperMat.uniforms.uAmt.value = amt;
        paperMat.uniforms.uReachD.value = L + 0.7;
        paperMat.uniforms.uSw.value = s;
        paperMat.uniforms.uAg.value = pres * (1 - sm((u - U1) / 0.03));
        paperMat.uniforms.uBase.value = pres;

        // pages the beam has read flare and grow quiet; the others when the answer is found
        api.setBlend(0, s, 0.035);
        api.setBlend(1, sm((u - 0.3) / 0.06), 0.3);
        // the candidates: lit as the beam reaches them; then, as it leaves the last, that one goes dark,
        // and a moment later the other
        var SO3 = 0.06, lowB = dB * (1 - SO3) - 0.01, lowA = dA * (1 - SO3) - 0.01;
        var v3 = u < TL[9] ? s : 1 + (lowB - 1) * sm((u - TL[9]) / 0.012) + (lowA - lowB) * sm((u - 0.304) / 0.012);
        api.setBlend(3, v3, SO3);
        paperMat.uniforms.uCand.value.set(cl((v3 - dA * (1 - SO3)) / SO3) * pres, cl((v3 - dB * (1 - SO3)) / SO3) * pres);
        // the page that answers: lit as a candidate, white-hot when the beam rests on it, then its passage
        var settle = sm((u - ARR + 0.01) / 0.03);
        var v2a = cl((s - dF) / 0.04 + 0.5);
        // before the scene leaves the passage goes cool again; only the row stays amber
        var v2 = (0.4 * v2a + 0.6 * sm((u - 0.325) / 0.03)) * (1 - 0.4 * sm((u - 0.8) / 0.03));
        api.setBlend(2, v2, 0.12);
        foundMatrix(u, t);
        FMo.multiplyMatrices(FM, Moff);
        api.setGroup(2, FMo);
        fPaper.matrix.copy(FM); fPaper.matrixWorldNeedsUpdate = true;
        back.matrix.copy(FM); back.matrixWorldNeedsUpdate = true;
        var fade2 = 1 - sm((u - 0.84) / 0.08);
        var act4 = sm((u - 0.6) / 0.1);
        fpMat.uniforms.uLit.value = (0.5 * cl(v2a) + 0.5 * settle) * pres * fade2 * (1 - 0.4 * act4);
        fpMat.uniforms.uHot.value = settle * pres * (1 - 0.6 * act4) * fade2;
        fpMat.uniforms.uPas.value = cl((v2 - 0.75) / 0.2) * pres * fade2;
        fpMat.uniforms.uBeam.value = settle * amt;

        // the answer card rises in front of the page; a line of light ties it to the passage
        var ce = cardRise(u);
        cardPoint(u, 0, 0, 0, P3);
        vB.set(1, 1, 1); vC.set(P3[0], P3[1], P3[2]);
        card.matrix.compose(vC, qCard, vB); card.matrixWorldNeedsUpdate = true;
        cardMat.uniforms.uFade.value = sm((u - 0.385) / 0.06) * (1 - sm((u - 0.61) / 0.06)) * pres;
        passageEnd(u, t, P1);
        cardPoint(u, -CW / 2 + 0.05, CH / 2 - 0.55, 0.02, P2);
        sub(P2, P1, D3);
        var tl = Math.max(0.01, len(D3));
        vA.set(D3[0] / tl, D3[1] / tl, D3[2] / tl);
        qc.setFromUnitVectors(vZ, vA);
        vC.set(P1[0], P1[1], P1[2]); vB.set(1, 1, 1);
        tie.matrix.compose(vC, qc, vB); tie.matrixWorldNeedsUpdate = true;
        tieMat.uniforms.uLen.value = tl;
        tieMat.uniforms.uDraw.value = sm((u - 0.45) / 0.05) * 1.05;
        tieMat.uniforms.uAmt.value = ce * pres * (1 - sm((u - 0.62) / 0.08));     // gone once the bench takes over
        tieMat.uniforms.uTime.value = t;
        tie.visible = tieMat.uniforms.uDraw.value > 0.001 && tieMat.uniforms.uAmt.value > 0.001;
        card.visible = cardMat.uniforms.uFade.value > 0.001;

        // the test bench: the other stacks gather, the bench forms, the question marks run, the columns grow
        var v4 = stacksV(u), v5 = benchV(u), v6 = colsV(u);
        api.setBlend(4, v4, 0.3);
        api.setFormed(4, 0.35 + 0.65 * v4);
        api.setBlend(5, v5, 0.25);
        api.setFormed(5, 0.35 + 0.65 * v5);
        api.setBlend(6, v6, 0.1);
        api.setFormed(6, 1);
        var benchFade = sm((u - 0.6) / 0.06) * (1 - sm((u - 0.84) / 0.06)) * pres;
        letterMat.uniforms.uFade.value = benchFade;
        // the table rises out of the floor as the bench forms, and is gone before and after
        benchMesh.visible = v5 > 0.01 && u < 0.9;
        benchMesh.matrix.makeScale(1, Math.max(0.01, v5), 1); benchMesh.matrixWorldNeedsUpdate = true;
        laneMat.uniforms.uAmt.value = sm((u - 0.62) / 0.04) * (1 - sm((u - 0.8) / 0.05)) * pres;
        laneMat.uniforms.uTime.value = t;
        laneMarks.visible = laneMat.uniforms.uAmt.value > 0.001;
        letters.visible = benchFade > 0.001;
        var hTop = Math.min(COLH[TOP], topHeight(u));
        Mg.makeScale(1, Math.max(0.01, hTop), 1);
        Mg.setPosition(LANEX[TOP], BY, COLZ);
        colGlow.matrix.copy(Mg); colGlow.matrixWorldNeedsUpdate = true;
        glowMat.uniforms.uAmt.value = sm((u - 0.64) / 0.03) * (1 - sm((u - 0.82) / 0.06)) * pres;
        glowMat.uniforms.uLit.value = sm((u - 0.735) / 0.03);
        colGlow.visible = glowMat.uniforms.uAmt.value > 0.001;

        for (var g = 0; g < 4; g++) api.setFormed(g, 1);

        // focus: where the beam ends, then the page that answers, then the card, then the bench
        passageMid(u, t, P1);
        var w1 = sm((u - 0.27) / 0.06), w2 = sm((u - 0.4) / 0.12), w3 = sm((u - 0.6) / 0.12);
        var fx = TIP[0] + (P1[0] - TIP[0]) * w1, fy = TIP[1] + (P1[1] - TIP[1]) * w1, fz = TIP[2] + (P1[2] - TIP[2]) * w1;
        fx += (CARD[0] - fx) * w2; fy += (CARD[1] - fy) * w2; fz += (CARD[2] - fz) * w2;
        fx += (LANEX[TOP] - fx) * w3; fy += (BY + 3 - fy) * w3; fz += (COLZ + 6 - fz) * w3;
        api.setFocus(fx, fy, fz);
        paperMat.uniforms.uFocL.value.set(fx, fy, fz);
      },
      dispose: function () {
        beamHalo.geometry.dispose(); beamOuter.geometry.dispose(); beamCore.geometry.dispose();
        beamHaloMat.dispose(); beamOuterMat.dispose(); beamCoreMat.dispose();
        flare.geometry.dispose(); flareMat.dispose();
        paperGeo.dispose(); paperMat.dispose(); fpGeo.dispose(); fpMat.dispose(); backGeo.dispose();
        tieGeo.dispose(); tieMat.dispose(); laneGeo.dispose(); laneMat.dispose(); glyphTex.dispose();
        glowGeo.dispose(); glowMat.dispose(); card.geometry.dispose(); cardMat.dispose(); cardTex.dispose();
        benchMeshGeo.dispose(); letterGeo.dispose(); letterMat.dispose(); letterTex.dispose();
      }
    };
  }
});
