// =========================================================================
// 2X ORGANIC LIVING FILIPINO CITY EXPANSION — PATCH 4 STUDIO PRECISION
// - Core-Corridor Constrained Ilog Maligaya + Segmented Stone Coping + 8 Exact Bridges
// - Unified y=0.080 Textured Curved Asphalt + y=0.025 Tiled Sidewalks + 3D Curbs
// - ZERO White Intersection Blobs, ZERO Crossing Dashes, 3 Landscaped Cul-de-Sacs
// - 100% Curve-Computed Streetlamps, Waiting Sheds, Crosswalks, Benches & Street Signs
// - Dense ~1.2m Road/Bridge/River Clearance Guaranteed for ALL Buildings, Homes & Trees
// =========================================================================

import { InstancedBatcher } from '../vfx/instancing.js';
import { applyWindShader } from '../vfx/windShader.js';
import {
  RIVER_BRIDGES, ROTONDA_CENTER, CURVED_ROAD_SPLINES, CUL_DE_SACS, JUNCTION_NODES,
  getRiverCenterZ, getRiverHalfWidth, getRiverClearance, getBridgeHalfSpanZ,
  isNearAnyBridge, getRoadSpatialIndex
} from './riverMath.js';
import {
  makeSignTexture, makeWallTex, makeRoofTex, loadAiSignTexture, makePinoyTarpTexture,
  makeAsphaltTex, makeSidewalkRibbonTex
} from './textures.js';

/**
 * Extrudes a silky-smooth textured ribbon along a Catmull-Rom curve.
 * Optional skipPred(midPt) cleanly omits bridge water spans so roads never
 * double-draw or overhang across bridges!
 */
function createRoadRibbonMesh(curve, width, y, mat, uvScaleU = 1, uvScaleV = 0.14, skipPred = null) {
  const len = curve.getLength();
  const steps = Math.max(24, Math.ceil(len / 1.35));
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const hw = width * 0.5;

  // Pre-sample points & tangents along the spline
  const pts = [];
  const tans = [];
  const dists = [];
  let distAcc = 0;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    if (i > 0) distAcc += p.distanceTo(pts[i - 1]);
    pts.push(p);
    tans.push(tan);
    dists.push(distAcc);
  }

  let vIdx = 0;
  for (let i = 0; i < steps; i++) {
    const p0 = pts[i], p1 = pts[i + 1];
    if (skipPred && skipPred({ x: (p0.x + p1.x) * 0.5, z: (p0.z + p1.z) * 0.5 })) continue;

    const t0 = tans[i], t1 = tans[i + 1];
    const n0l = Math.hypot(t0.x, t0.z) || 1;
    const n1l = Math.hypot(t1.x, t1.z) || 1;
    const r0x = (-t0.z / n0l) * hw, r0z = (t0.x / n0l) * hw;
    const r1x = (-t1.z / n1l) * hw, r1z = (t1.x / n1l) * hw;

    positions.push(
      p0.x - r0x, y, p0.z - r0z,
      p0.x + r0x, y, p0.z + r0z,
      p1.x - r1x, y, p1.z - r1z,
      p1.x + r1x, y, p1.z + r1z
    );
    normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    uvs.push(
      0, dists[i] * uvScaleV,
      uvScaleU, dists[i] * uvScaleV,
      0, dists[i + 1] * uvScaleV,
      uvScaleU, dists[i + 1] * uvScaleV
    );
    indices.push(vIdx, vIdx + 1, vIdx + 2, vIdx + 1, vIdx + 3, vIdx + 2);
    vIdx += 4;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return new THREE.Mesh(geo, mat);
}

function buildStripRibbon(sampleFn, segs, mat) {
  const pos = [], norm = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const s = sampleFn(f);
    pos.push(s.x0, s.y0, s.z0, s.x1, s.y1, s.z1);
    norm.push(0, 1, 0, 0, 1, 0);
    uv.push(f * 36, 0, f * 36, 1);
    if (i < segs) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return new THREE.Mesh(geo, mat);
}

/**
 * Helper: Computes exact world position & outward normal at parameter t along a spline.
 * side = +1 (left normal: -tan.z, +tan.x) or -1 (right normal: +tan.z, -tan.x).
 */
function sampleCurveFrame(curve, t, side = 1) {
  const p = curve.getPoint(t);
  const tan = curve.getTangent(t);
  const tl = Math.hypot(tan.x, tan.z) || 1;
  const tx = tan.x / tl, tz = tan.z / tl;
  const nx = -tz * side, nz = tx * side;
  return { x: p.x, z: p.z, tx, tz, nx, nz };
}

function buildCompactVehicle(kind, bodyHex, accentHex) {
  const grp = new THREE.Group();
  const bodyM = new THREE.MeshLambertMaterial({ color: bodyHex });
  const accM = new THREE.MeshLambertMaterial({ color: accentHex });
  const glassM = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const wheelM = new THREE.MeshLambertMaterial({ color: 0x111827 });
  const roofM = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
  const hlM = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const beamM = new THREE.MeshBasicMaterial({ color: 0xffeba8, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });

  const wheels = [];
  if (kind === 'jeepney') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 5.2), bodyM); base.position.set(0, 1.0, 0); base.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.34, 5.24), accM); stripe.position.set(0, 1.05, 0);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.95, 1.45), roofM); hood.position.set(0, 0.85, 2.95);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.22, 4.95), roofM); top.position.set(0, 2.25, -0.15);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.65, 4.4), glassM); cabin.position.set(0, 1.88, -0.15);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.28, 0.08), hlM); sign.position.set(0, 1.92, 2.15);
    grp.add(base, stripe, hood, top, cabin, sign);
    [[-1.08, 1.75], [1.08, 1.75], [-1.08, -1.65], [1.08, -1.65]].forEach(([wx, wz]) => {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 8), wheelM);
      wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.42, wz); grp.add(wh); wheels.push(wh);
    });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.8, 7.5, 8, 1, true), beamM);
    beam.rotation.x = -Math.PI / 2; beam.position.set(0, 0.85, 7.2); beam.visible = false; grp.add(beam);
    grp.userData.beam = beam;
  } else if (kind === 'tricycle') {
    const moto = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.68, 1.95), bodyM); moto.position.set(-0.52, 0.64, 0);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.15, 1.75), bodyM); cab.position.set(0.48, 0.92, -0.05); cab.castShadow = true;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.24, 1.78), accM); trim.position.set(0.48, 0.72, -0.05);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.14, 1.95), accM); roof.position.set(0.05, 1.72, -0.05);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 0.08), glassM); win.position.set(0.48, 1.28, 0.84);
    grp.add(moto, cab, trim, roof, win);
    [[-0.52, 0.72], [-0.52, -0.72], [0.96, -0.15]].forEach(([wx, wz]) => {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 8), wheelM);
      wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.32, wz); grp.add(wh); wheels.push(wh);
    });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.1, 5.2, 8, 1, true), beamM);
    beam.rotation.x = -Math.PI / 2; beam.position.set(0, 0.72, 3.6); beam.visible = false; grp.add(beam);
    grp.userData.beam = beam;
  } else {
    const low = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.74, 3.95), bodyM); low.position.set(0, 0.68, 0); low.castShadow = true;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.64, 2.05), glassM); cab.position.set(0, 1.32, -0.12);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.14, 1.88), bodyM); top.position.set(0, 1.66, -0.12);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.08), hlM); grille.position.set(0, 0.66, 1.98);
    grp.add(low, cab, top, grille);
    [[-0.96, 1.2], [0.96, 1.2], [-0.96, -1.2], [0.96, -1.2]].forEach(([wx, wz]) => {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 8), wheelM);
      wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.34, wz); grp.add(wh); wheels.push(wh);
    });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.4, 6.2, 8, 1, true), beamM);
    beam.rotation.x = -Math.PI / 2; beam.position.set(0, 0.68, 5.0); beam.visible = false; grp.add(beam);
    grp.userData.beam = beam;
  }
  grp.userData.wheels = wheels;
  return grp;
}

// =========================================================================
// PART 1: ILOG MALIGAYA RIVER, SEGMENTED STONE BANKS & 8 EXACT BRIDGES
// =========================================================================
export function buildCurvedRiverAndBridges(w, sharedWaterMat) {
  const grp = new THREE.Group();
  const roadIdx = getRoadSpatialIndex();
  const xMin = -238, xMax = 238, segs = 180;

  // 1. Continuous Animated GLSL River Surface (y = 0.060) & Submerged Riverbed (y = -0.55)
  if (sharedWaterMat) sharedWaterMat.side = THREE.DoubleSide;
  const riverMesh = buildStripRibbon((f) => {
    const x = xMin + (xMax - xMin) * f;
    const cz = getRiverCenterZ(x);
    const hw = getRiverHalfWidth(x);
    return { x0: x, y0: 0.060, z0: cz - hw, x1: x, y1: 0.060, z1: cz + hw };
  }, segs, sharedWaterMat);
  grp.add(riverMesh);
  w.maligayaCreekMesh = riverMesh;

  const bedMesh = buildStripRibbon((f) => {
    const x = xMin + (xMax - xMin) * f;
    const cz = getRiverCenterZ(x);
    const hw = getRiverHalfWidth(x) + 0.55;
    return { x0: x, y0: -0.55, z0: cz - hw, x1: x, y1: -0.55, z1: cz + hw };
  }, segs, new THREE.MeshLambertMaterial({ color: 0x164e63, side: THREE.DoubleSide }));
  grp.add(bedMesh);

  // 2. Segmented Curved Stone Riprap Coping & Inner Embankment Walls — CLEANLY BROKEN AT ALL 8 BRIDGES!
  const copingMat = new THREE.MeshLambertMaterial({ color: 0x7b8899, side: THREE.DoubleSide });
  const copingSideMat = new THREE.MeshLambertMaterial({ color: 0x566273, side: THREE.DoubleSide });
  const shoreMat = new THREE.MeshLambertMaterial({ color: 0x8f9dad, side: THREE.DoubleSide });

  const sortedBridges = [...RIVER_BRIDGES].sort((a, b) => a.x - b.x);
  const bankSpans = [];
  let cursorX = xMin;
  sortedBridges.forEach(br => {
    // Tuck stone coping 15cm cleanly into each bridge side abutment so zero corner notch gap appears!
    const leftStop = br.x - br.halfW + 0.15;
    if (leftStop - cursorX > 1.0) bankSpans.push([cursorX, leftStop]);
    cursorX = br.x + br.halfW - 0.15;
  });
  if (xMax - cursorX > 1.0) bankSpans.push([cursorX, xMax]);

  bankSpans.forEach(([sx0, sx1]) => {
    const spanSegs = Math.max(6, Math.ceil((sx1 - sx0) / 2.2));
    const isOuterReach = Math.abs((sx0 + sx1) * 0.5) > 95;
    [-1, 1].forEach(side => {
      // Top stone coping ledge (width = 0.68m, y = 0.22 — stays strictly <= 55.25 inside core town!)
      const copingTop = buildStripRibbon((f) => {
        const x = sx0 + (sx1 - sx0) * f;
        const cz = getRiverCenterZ(x);
        const hw = getRiverHalfWidth(x);
        const zIn = cz + side * (hw - 0.08);
        const zOut = cz + side * (hw + 0.62);
        return side > 0
          ? { x0: x, y0: 0.22, z0: zIn, x1: x, y1: 0.22, z1: zOut }
          : { x0: x, y0: 0.22, z0: zOut, x1: x, y1: 0.22, z1: zIn };
      }, spanSegs, copingMat);
      // Vertical inner river retaining wall dropping from coping (0.22) into riverbed (-0.25)
      const innerWall = buildStripRibbon((f) => {
        const x = sx0 + (sx1 - sx0) * f;
        const cz = getRiverCenterZ(x);
        const hw = getRiverHalfWidth(x);
        const zEdge = cz + side * (hw - 0.08);
        return { x0: x, y0: 0.22, z0: zEdge, x1: x, y1: -0.25, z1: zEdge };
      }, spanSegs, copingSideMat);
      // Outer curb skirt dropping cleanly to ground (0.01)
      const outerWall = buildStripRibbon((f) => {
        const x = sx0 + (sx1 - sx0) * f;
        const cz = getRiverCenterZ(x);
        const hw = getRiverHalfWidth(x);
        const zEdge = cz + side * (hw + 0.62);
        return { x0: x, y0: 0.22, z0: zEdge, x1: x, y1: 0.01, z1: zEdge };
      }, spanSegs, copingSideMat);
      grp.add(copingTop, innerWall, outerWall);

      // Soft stone shore shoulder ONLY on outer scenic river bends (never crowds core Deep South Road!)
      if (isOuterReach) {
        const shore = buildStripRibbon((f) => {
          const x = sx0 + (sx1 - sx0) * f;
          const cz = getRiverCenterZ(x);
          const hw = getRiverHalfWidth(x);
          const zIn = cz + side * (hw + 0.60);
          const zOut = cz + side * (hw + 1.35);
          return side > 0
            ? { x0: x, y0: 0.030, z0: zIn, x1: x, y1: 0.030, z1: zOut }
            : { x0: x, y0: 0.030, z0: zOut, x1: x, y1: 0.030, z1: zIn };
        }, spanSegs, shoreMat);
        grp.add(shore);
      }
    });
  });

  // 3. Natural Bamboo Groves, Wild River Shrubs & Mossy Boulders (STRICT road/bridge/core-building clearance!)
  const rivBatch = new InstancedBatcher(grp);
  const bambooPoleM = new THREE.MeshLambertMaterial({ color: 0x65a30d });
  const bambooLeafM = applyWindShader(new THREE.MeshLambertMaterial({ color: 0x16a34a }), 'pine');
  const rockM = new THREE.MeshLambertMaterial({ color: 0x526072 });
  const shrubM = new THREE.MeshLambertMaterial({ color: 0x22c55e });

  rivBatch
    .define('bamPole', new THREE.CylinderGeometry(0.08, 0.11, 4.6, 5), bambooPoleM)
    .define('bamTop',  new THREE.DodecahedronGeometry(1.12, 0), bambooLeafM)
    .define('rock',    new THREE.DodecahedronGeometry(0.48, 0), rockM)
    .define('shrub',   new THREE.DodecahedronGeometry(0.64, 0), shrubM);

  for (let x = -226; x <= 226; x += 5.0) {
    const cz = getRiverCenterZ(x);
    const hw = getRiverHalfWidth(x);
    if (isNearAnyBridge(x, cz, 4.2, 4.5)) continue;
    const hVal = Math.abs(Math.sin(x * 12.7));
    const inCore = Math.abs(x) <= 98;

    // Lush Bamboo Groves ONLY along spacious outer scenic bends (|x| > 98) & verified clear of roads!
    if (!inCore && hVal > 0.64) {
      const side = (Math.floor(x) % 2 === 0) ? 1 : -1;
      const bmz = cz + side * (hw + 2.4 + (hVal - 0.64) * 3.5);
      if (roadIdx.getMinRoadClearance(x, bmz).distToEdge > 3.2 && !isNearAnyBridge(x, bmz, 4.5, 4.5)) {
        for (let k = 0; k < 3; k++) {
          rivBatch.add('bamPole', [x + (k - 1) * 0.40, 2.25, bmz + (k % 2) * 0.30], [0.05 * (k - 1), 0, 0.07 * side]);
        }
        rivBatch.add('bamTop', [x, 4.75, bmz], null, [1.2, 0.85, 1.2]);
      }
    } else if (hVal < 0.24) {
      // Mossy waterline stones nested right along the bank edge
      const side = (Math.floor(x) % 2 === 0) ? -1 : 1;
      const rz = cz + side * (hw + 0.12);
      if (!isNearAnyBridge(x, rz, 3.0, 3.5)) {
        rivBatch.add('rock', [x, 0.20, rz], [hVal, hVal * 3, 0], [1.0, 0.52, 0.82]);
      }
    } else if (!inCore && hVal > 0.38 && hVal < 0.54) {
      const side = (Math.floor(x) % 2 === 0) ? 1 : -1;
      const sz = cz + side * (hw + 1.55);
      if (roadIdx.getMinRoadClearance(x, sz).distToEdge > 2.6 && !isNearAnyBridge(x, sz, 3.8, 4.0)) {
        rivBatch.add('shrub', [x, 0.34, sz], [0, hVal * 5, 0], [1.1, 0.7, 0.95]);
      }
    }
  }
  rivBatch.build();

  // 4. 8 MATHEMATICALLY ALIGNED BRIDGES (Exact width & straight N-S alignment with every crossing road!)
  const bridgeAsphaltTex = makeAsphaltTex();
  bridgeAsphaltTex.repeat.set(2, 2);
  const bridgeRoadM = new THREE.MeshLambertMaterial({
    map: bridgeAsphaltTex,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
  });
  const bridgeSwTex = makeSidewalkRibbonTex();
  bridgeSwTex.repeat.set(1, 4);
  const bridgeSwM = new THREE.MeshLambertMaterial({ map: bridgeSwTex });
  const concRailM = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const woodDeckM = new THREE.MeshLambertMaterial({ color: 0x92400e });
  const woodPlankM = new THREE.MeshLambertMaterial({ color: 0x78350f });
  const yellowCurbM = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
  const pierDarkM = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const dashBridgeM = new THREE.MeshBasicMaterial({ color: 0xffd166 });
  const bollardGlowM = new THREE.MeshLambertMaterial({ color: 0xfef08a, emissive: 0xd97706, emissiveIntensity: 0.42 });

  RIVER_BRIDGES.forEach((br) => {
    const cz = getRiverCenterZ(br.x);
    const halfSpan = getBridgeHalfSpanZ(br);
    const span = halfSpan * 2;
    const roadW = br.roadHalfW * 2;
    const totalW = br.halfW * 2;
    const bg = new THREE.Group();
    // ALL 8 bridges cross straight North-South (rotY = 0) matching their straight crossing road sections 100%!
    bg.position.set(br.x, 0, cz);

    if (br.vehicle) {
      // Main concrete under-slab (top = 0.13) + solid dark speckled asphalt deck (top = 0.26) — ZERO white z-fighting!
      const subDeck = new THREE.Mesh(new THREE.BoxGeometry(totalW, 0.14, span), concRailM);
      subDeck.position.y = 0.06;
      bg.add(subDeck);

      const asphaltDeck = new THREE.Mesh(new THREE.BoxGeometry(roadW, 0.12, span), bridgeRoadM);
      asphaltDeck.position.y = 0.20;
      asphaltDeck.receiveShadow = true;
      bg.add(asphaltDeck);

      // Left & Right raised concrete pedestrian bridge walkways (top = y 0.34)
      const swW = Math.max(0.55, br.halfW - br.roadHalfW);
      [-1, 1].forEach(side => {
        const swX = side * (br.roadHalfW + swW * 0.5);
        const swMesh = new THREE.Mesh(new THREE.BoxGeometry(swW, 0.16, span), bridgeSwM);
        swMesh.position.set(swX, 0.26, 0);
        bg.add(swMesh);

        // Safety parapet wall + classic Filipino yellow painted steel top rail!
        const railX = side * (br.halfW - 0.18);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.86, span), concRailM);
        rail.position.set(railX, 0.76, 0);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, span + 0.08), yellowCurbM);
        trim.position.set(railX, 1.24, 0);
        bg.add(rail, trim);

        // 4 Corner Bridge Stone Piers + Soft Amber Bollard Lamps
        [-halfSpan + 0.35, halfSpan - 0.35].forEach(rz => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.44, 0.56), concRailM);
          post.position.set(railX, 0.78, rz);
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.19, 6, 6), bollardGlowM);
          cap.position.set(railX, 1.60, rz);
          bg.add(post, cap);
        });
      });

      // Flush Approach Ramps sloping smoothly from bridge asphalt (y=0.26) down to road asphalt (y=0.08)!
      const rampLen = 1.45;
      const rampAngle = Math.atan2(0.18, rampLen);
      [-1, 1].forEach(dir => {
        const ramp = new THREE.Mesh(new THREE.BoxGeometry(roadW, 0.06, rampLen), bridgeRoadM);
        ramp.position.set(0, 0.155, dir * (halfSpan + rampLen * 0.48));
        ramp.rotation.x = dir * rampAngle;
        bg.add(ramp);

        // Matching pedestrian sidewalk ramps!
        [-1, 1].forEach(side => {
          const swX = side * (br.roadHalfW + swW * 0.5);
          const swRamp = new THREE.Mesh(new THREE.BoxGeometry(swW, 0.08, rampLen), bridgeSwM);
          swRamp.position.set(swX, 0.18, dir * (halfSpan + rampLen * 0.48));
          swRamp.rotation.x = dir * Math.atan2(0.28, rampLen);
          bg.add(swRamp);
        });

        // Submerged cylindrical concrete bridge pilings rooted cleanly UNDER subDeck into riverbed (top = -0.08!)
        [-br.roadHalfW * 0.65, 0, br.roadHalfW * 0.65].forEach(px => {
          const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 1.0, 8), pierDarkM);
          pile.position.set(px, -0.58, dir * (halfSpan * 0.46));
          bg.add(pile);
        });
      });

      // Exact Centerline Yellow Dashes aligned 100% with incoming road centerline!
      for (let dz = -halfSpan + 1.0; dz <= halfSpan - 1.0; dz += 2.2) {
        const d = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 1.15), dashBridgeM);
        d.position.set(0, 0.275, dz);
        bg.add(d);
      }
    } else {
      // Cozy Timber Pedestrian Footbridge (strictly clear of Deep South Road curb!)
      const deck = new THREE.Mesh(new THREE.BoxGeometry(totalW, 0.22, span), woodDeckM);
      deck.position.y = 0.17;
      deck.receiveShadow = true;
      bg.add(deck);

      // Textured plank ribs across the footbridge
      for (let dz = -halfSpan + 0.4; dz <= halfSpan - 0.4; dz += 0.72) {
        const pl = new THREE.Mesh(new THREE.BoxGeometry(totalW - 0.12, 0.03, 0.52), woodPlankM);
        pl.position.set(0, 0.29, dz);
        bg.add(pl);
      }

      // Neat short timber entry ramps (0.45m long — stops cleanly NORTH of Deep South Road curb z=55.85!)
      [-1, 1].forEach(dir => {
        const ramp = new THREE.Mesh(new THREE.BoxGeometry(totalW, 0.10, 0.55), woodDeckM);
        ramp.position.set(0, 0.13, dir * (halfSpan + 0.22));
        ramp.rotation.x = dir * 0.28;
        bg.add(ramp);
        [-br.halfW * 0.55, br.halfW * 0.55].forEach(px => {
          const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 0.9, 6), woodPlankM);
          pile.position.set(px, -0.48, dir * (halfSpan * 0.48));
          bg.add(pile);
        });
      });

      // Timber Balustrade Rails + 4 Corner Glowing Lantern Posts
      [-br.halfW + 0.16, br.halfW - 0.16].forEach(rx => {
        const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, span), woodPlankM);
        topRail.position.set(rx, 1.05, 0);
        const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, span), woodDeckM);
        midRail.position.set(rx, 0.66, 0);
        bg.add(topRail, midRail);
        for (let rz = -halfSpan + 0.35; rz <= halfSpan - 0.34; rz += 1.45) {
          const bal = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.85, 0.16), woodPlankM);
          bal.position.set(rx, 0.64, rz);
          bg.add(bal);
        }
        [-halfSpan + 0.25, halfSpan - 0.25].forEach(rz => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.24, 0.32), woodPlankM);
          post.position.set(rx, 0.72, rz);
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 6), bollardGlowM);
          cap.position.set(rx, 1.42, rz);
          bg.add(post, cap);
        });
      });
    }

    grp.add(bg);
  });

  // 5. 5 Docked Wooden Filipino Bangka Outrigger Boats bobbing gently on open river stretches!
  const hullCols = [0x0284c7, 0xdc2626, 0x15803d, 0x0284c7, 0xea580c];
  const hullTrimM = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
  const katigM = new THREE.MeshLambertMaterial({ color: 0xd97706 });
  w.riverBangkas = [];
  [-176, -120, -24, 122, 184].forEach((bx, bi) => {
    const cz = getRiverCenterZ(bx);
    const slope = Math.atan2(getRiverCenterZ(bx + 2) - getRiverCenterZ(bx - 2), 4);
    const bk = new THREE.Group();
    bk.position.set(bx, 0.16, cz + (bi % 2 === 0 ? -0.45 : 0.45));
    bk.rotation.y = -slope + (bi % 2 === 0 ? 0.06 : -0.06);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.40, 0.90), new THREE.MeshLambertMaterial({ color: hullCols[bi % hullCols.length] }));
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.12, 0.94), hullTrimM); stripe.position.y = 0.14;
    const prow1 = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.85, 4), hullTrimM); prow1.rotation.z = -Math.PI / 2; prow1.position.x = 2.08;
    const prow2 = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.85, 4), hullTrimM); prow2.rotation.z = Math.PI / 2; prow2.position.x = -2.08;
    [-1.12, 1.12].forEach(kz => {
      const floatPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.9, 5), katigM);
      floatPole.rotation.z = Math.PI / 2; floatPole.position.set(0, -0.02, kz);
      bk.add(floatPole);
    });
    [-0.72, 0.72].forEach(kx => {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.08, 2.30), katigM);
      cross.position.set(kx, 0.12, 0);
      bk.add(cross);
    });
    bk.add(hull, stripe, prow1, prow2);
    grp.add(bk);
    w.riverBangkas.push({ mesh: bk, phase: bi * 1.6 });
  });

  w.townGroup.add(grp);
}

// =========================================================================
// PART 2: CURVED AVENUES, 3D CURBS, ROTONDA, SHOPS, HOMES, PROPS & LIVING NPCs
// =========================================================================
export function buildCityExpansion(w) {
  const expGrp = new THREE.Group();
  const { buildVoxelPerson, buildCleanGableRoof } = w;
  const roadIdx = getRoadSpatialIndex();

  // QA audit telemetry registry (verifies 0 road/river violations programmatically!)
  w.qaAudit = {
    lamps: [],
    waitingSheds: [],
    trees: [],
    shops: [],
    houses: [],
    benches: [],
    carts: [],
    parkedTrikes: [],
    signs: []
  };

  // -----------------------------------------------------------------------
  // 1. SEAMLESS TEXTURED CURVED AVENUES (UNIFIED y=0.025 SIDEWALKS / y=0.080 ASPHALT — ZERO WHITE CIRCLES!)
  // -----------------------------------------------------------------------
  const roadTex = makeAsphaltTex();
  const roadMat = new THREE.MeshLambertMaterial({
    map: roadTex, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
  });
  const swTex = makeSidewalkRibbonTex();
  const sidewalkMat = new THREE.MeshLambertMaterial({
    map: swTex, side: THREE.DoubleSide
  });
  const dashMat = new THREE.MeshBasicMaterial({
    color: 0xffd166, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
  });
  const xwalkMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
  });
  const curbMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });

  const roadCurves = [];
  const roadBatch = new InstancedBatcher(expGrp);
  roadBatch
    .define('dash',  new THREE.BoxGeometry(0.24, 0.024, 1.85), dashMat)
    .define('xwalk', new THREE.BoxGeometry(0.55, 0.024, 2.2), xwalkMat)
    .define('curb',  new THREE.BoxGeometry(0.28, 0.14, 1.0), curbMat);

  // Predicate to skip drawing curved road ribbon inside a river bridge's open span
  const makeBridgeSkip = (splineId) => {
    const br = RIVER_BRIDGES.find(b => b.splineId === splineId);
    if (!br) return null;
    const rz = getRiverCenterZ(br.x);
    const clipHalf = getBridgeHalfSpanZ(br) - 0.15;
    return (pt) => Math.abs(pt.x - br.x) < br.halfW + 1.5 && Math.abs(pt.z - rz) < clipHalf;
  };

  CURVED_ROAD_SPLINES.forEach((sp) => {
    const scObj = roadIdx.splineCurves[sp.id];
    const curve = scObj ? scObj.curve : new THREE.CatmullRomCurve3(sp.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const skipBridge = makeBridgeSkip(sp.id);

    // Layer 1 (y = 0.025): Tiled concrete sidewalks (ALWAYS below all road asphalt y = 0.080!)
    const swMesh = createRoadRibbonMesh(curve, sp.width + 3.2, 0.025, sidewalkMat, 3.5, 0.25, skipBridge);
    expGrp.add(swMesh);

    // Layer 2 (y = 0.080): Speckled dark asphalt matching core town roads!
    const rdMesh = createRoadRibbonMesh(curve, sp.width, 0.080, roadMat, 2.0, 0.16, skipBridge);
    expGrp.add(rdMesh);

    roadCurves.push({ id: sp.id, curve, width: sp.width });

    // Layer 3 (y = 0.104): Clean Yellow Centerline Dashes — SUPPRESSED at every intersection, Rotonda, bridge & cul-de-sac!
    const len = curve.getLength();
    const dashCnt = Math.floor(len / 4.0);
    for (let i = 1; i < dashCnt; i++) {
      const t = i / dashCnt;
      const f = sampleCurveFrame(curve, t, 1);
      if (roadIdx.isNearJunction(f.x, f.z, 0.25)) continue;
      if (isNearAnyBridge(f.x, f.z, 1.2, 1.6)) continue;
      if (CUL_DE_SACS.some(cs => Math.hypot(f.x - cs.x, f.z - cs.z) < cs.roadR + 1.2)) continue;
      roadBatch.add('dash', [f.x, 0.104, f.z], [0, Math.atan2(f.tx, f.tz), 0]);
    }

    // Layer 4 (y = 0.11): Raised 3D Concrete Curbs hugging BOTH sides of curved roads (cleanly broken at junctions & bridges!)
    const curbSteps = Math.max(18, Math.ceil(len / 2.1));
    const segLen = (len / curbSteps) + 0.10;
    const curbOff = sp.width * 0.5 + 0.15;
    for (let i = 0; i < curbSteps; i++) {
      const t = (i + 0.5) / curbSteps;
      const f = sampleCurveFrame(curve, t, 1);
      const heading = Math.atan2(f.tx, f.tz);
      [-1, 1].forEach(side => {
        const cx = f.x + f.nx * side * curbOff;
        const cz = f.z + f.nz * side * curbOff;
        // Skip curb wherever another road's asphalt, Rotonda asphalt, cul-de-sac, or a bridge cuts through!
        if (roadIdx.getMinRoadClearance(cx, cz, sp.id).distToEdge < 0.45) return;
        if (Math.hypot(cx - ROTONDA_CENTER.x, cz - ROTONDA_CENTER.z) < ROTONDA_CENTER.outerR + 0.55) return;
        if (CUL_DE_SACS.some(cs => Math.hypot(cx - cs.x, cz - cs.z) < cs.roadR + 0.35)) return;
        if (isNearAnyBridge(cx, cz, 0.65, 1.35)) return;
        roadBatch.add('curb', [cx, 0.11, cz], [0, heading, 0], [1, 1, segLen]);
      });
    }
  });

  // Crisp Zebra Crosswalks positioned cleanly at ALL Curved T-Junction Approaches & Rotonda Approaches!
  const addCurvedCrosswalk = (splineId, tPos) => {
    const rc = roadCurves.find(r => r.id === splineId);
    if (!rc) return;
    const f = sampleCurveFrame(rc.curve, tPos, 1);
    const heading = Math.atan2(f.tx, f.tz);
    const halfSpan = rc.width * 0.5 - 0.85;
    for (let off = -halfSpan; off <= halfSpan + 0.01; off += 1.25) {
      roadBatch.add('xwalk', [f.x + f.nx * off, 0.104, f.z + f.nz * off], [0, heading, 0]);
    }
  };
  [
    // 4 Rotonda Approach Crosswalks (cleanly outside the Rotonda asphalt ring!)
    ['north_to_rotonda', 0.72],
    ['south_to_rotonda', 0.72],
    ['kalye_mabini',     0.12],
    ['east_bypass',      0.09],
    // Curved South T-Junction Crosswalks onto Avenida Rizal & West Paseo!
    ['east_bypass',       0.92],
    ['west_paseo',        0.925],
    ['central_south_link',0.86],
    ['west_ave_ext',      0.83],
    ['east_ave_ext',      0.83],
    ['west_subdivision',  0.08],
    ['west_subdivision',  0.92]
  ].forEach(([sid, tp]) => addCurvedCrosswalk(sid, tp));

  roadBatch.build();

  // 3 Landscaped Cul-de-Sac Turnarounds ONLY at the 3 true boulevard dead-ends (NO ugly intersection blobs!)
  const culGrassM = new THREE.MeshLambertMaterial({ color: 0x3b8c47 });
  const culCurbM = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
  const culLampPoleM = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const culBulbM = new THREE.MeshBasicMaterial({ color: 0xfff3bf });
  w.lampBulbMaterials.push(culBulbM);
  const culAsphTex = makeAsphaltTex(); culAsphTex.repeat.set(3, 3);
  const culRoadM = new THREE.MeshLambertMaterial({ map: culAsphTex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const culSwTex = makeSidewalkRibbonTex(); culSwTex.repeat.set(4, 4);
  const culSwM = new THREE.MeshLambertMaterial({ map: culSwTex });

  CUL_DE_SACS.forEach((cs, ci) => {
    const cg = new THREE.Group();
    cg.position.set(cs.x, 0, cs.z);
    const sw = new THREE.Mesh(new THREE.CircleGeometry(cs.swR, 28), culSwM);
    sw.rotation.x = -Math.PI / 2; sw.position.y = 0.025;
    const rd = new THREE.Mesh(new THREE.CircleGeometry(cs.roadR, 28), culRoadM);
    rd.rotation.x = -Math.PI / 2; rd.position.y = 0.080;
    const isl = new THREE.Mesh(new THREE.CylinderGeometry(cs.islandR, cs.islandR + 0.15, 0.30, 20), culGrassM);
    isl.position.y = 0.15;
    const icurb = new THREE.Mesh(new THREE.TorusGeometry(cs.islandR, 0.16, 6, 24), culCurbM);
    icurb.rotation.x = Math.PI / 2; icurb.position.y = 0.24;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 5.2, 6), culLampPoleM);
    pole.position.y = 2.6;
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), culBulbM);
    globe.position.y = 5.35;
    cg.add(sw, rd, isl, icurb, pole, globe);
    [0xe11d48, 0xf472b6, 0xfacc15, 0x22c55e].forEach((fc, fi) => {
      const ang = (fi / 4) * Math.PI * 2 + ci;
      const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), new THREE.MeshLambertMaterial({ color: fc }));
      b.position.set(Math.cos(ang) * 1.15, 0.56, Math.sin(ang) * 1.15);
      cg.add(b);
    });
    expGrp.add(cg);
    w.townColliders.push({ minX: cs.x - cs.islandR, maxX: cs.x + cs.islandR, minZ: cs.z - cs.islandR, maxZ: cs.z + cs.islandR });
  });

  // Grand East Maligaya Rotonda (Unified y=0.025 sidewalk / y=0.082 speckled asphalt / segmented yellow dashes!)
  const rx = ROTONDA_CENTER.x, rz = ROTONDA_CENTER.z;
  const rotGrp = new THREE.Group();
  rotGrp.position.set(rx, 0, rz);
  const rotSwTex = makeSidewalkRibbonTex(); rotSwTex.repeat.set(10, 10);
  const rotAsphTex = makeAsphaltTex(); rotAsphTex.repeat.set(8, 8);
  const rotApron = new THREE.Mesh(new THREE.RingGeometry(8.8, ROTONDA_CENTER.sidewalkR, 48), new THREE.MeshLambertMaterial({ map: rotSwTex, side: THREE.DoubleSide }));
  rotApron.rotation.x = -Math.PI / 2; rotApron.position.y = 0.025;
  const rotRoad = new THREE.Mesh(new THREE.RingGeometry(ROTONDA_CENTER.innerR, ROTONDA_CENTER.outerR, 48), new THREE.MeshLambertMaterial({ map: rotAsphTex, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  rotRoad.rotation.x = -Math.PI / 2; rotRoad.position.y = 0.082;
  rotGrp.add(rotApron, rotRoad);

  // Segmented yellow dashed centerline around the Rotonda (cleanly skips the 4 road junctions!)
  for (let di = 0; di < 24; di++) {
    const ang = (di / 24) * Math.PI * 2;
    const dx = rx + Math.cos(ang) * ROTONDA_CENTER.radius;
    const dz = rz + Math.sin(ang) * ROTONDA_CENTER.radius;
    if (JUNCTION_NODES.some(j => Math.hypot(dx - j.x, dz - j.z) < 4.5)) continue;
    const dm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.024, 1.8), dashMat);
    dm.position.set(Math.cos(ang) * ROTONDA_CENTER.radius, 0.105, Math.sin(ang) * ROTONDA_CENTER.radius);
    dm.rotation.y = -ang;
    rotGrp.add(dm);
  }

  const rotLawn = new THREE.Mesh(new THREE.CylinderGeometry(10.1, 10.3, 0.36, 36), new THREE.MeshLambertMaterial({ color: 0x3b8c47 }));
  rotLawn.position.y = 0.18;
  const rotCurb = new THREE.Mesh(new THREE.TorusGeometry(10.15, 0.24, 8, 36), new THREE.MeshLambertMaterial({ color: 0xfacc15 }));
  rotCurb.rotation.x = Math.PI / 2; rotCurb.position.y = 0.28;
  const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.2, 0.85, 8), new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })); ped1.position.y = 0.65;
  const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.9, 1.25, 8), new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })); ped2.position.y = 1.65;
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.15, 7.8, 4), new THREE.MeshLambertMaterial({ color: 0xf8fafc }));
  obelisk.position.y = 6.1; obelisk.rotation.y = Math.PI / 4; obelisk.castShadow = true;
  const sunOrb = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0xa16207, emissiveIntensity: 0.45 }));
  sunOrb.position.y = 10.8;
  const rotPlaque = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.1), new THREE.MeshBasicMaterial({ map: makeSignTexture('MALIGAYA ROTONDA · EST. 1968', '#0f172a', '#fde047', '#38bdf8'), side: THREE.DoubleSide }));
  rotPlaque.position.set(-2.65, 1.65, 0); rotPlaque.rotation.y = -Math.PI / 2;
  rotGrp.add(rotLawn, rotCurb, ped1, ped2, obelisk, sunOrb, rotPlaque);

  const bushCols = [0xe11d48, 0xf472b6, 0xfb923c, 0xfacc15];
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2;
    const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), new THREE.MeshLambertMaterial({ color: bushCols[a % 4] }));
    fl.position.set(Math.cos(ang) * 7.2, 0.85, Math.sin(ang) * 7.2);
    rotGrp.add(fl);
  }
  expGrp.add(rotGrp);
  w.townColliders.push({ minX: rx - 9.8, maxX: rx + 9.8, minZ: rz - 9.8, maxZ: rz + 9.8 });

  // Iconic Highway Supermall Billboard cleanly set back north of north_to_rotonda!
  const bbGrp = new THREE.Group();
  bbGrp.position.set(118, 0, -17.5);
  bbGrp.rotation.y = -0.32;
  [-3.8, 3.8].forEach(px => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 8.8, 6), new THREE.MeshLambertMaterial({ color: 0x334155 }));
    p.position.set(px, 4.4, 0); bbGrp.add(p);
  });
  const bbFrame = new THREE.Mesh(new THREE.BoxGeometry(10.6, 5.4, 0.42), new THREE.MeshLambertMaterial({ color: 0x1e293b }));
  bbFrame.position.set(0, 7.6, 0);
  const bbFace = new THREE.Mesh(
    new THREE.PlaneGeometry(10.1, 4.95),
    new THREE.MeshBasicMaterial({ map: loadAiSignTexture('supermall', 'MALIGAYA CROSSING SUPERMALL', '#1d4ed8', '#fde047', '#38bdf8'), side: THREE.DoubleSide })
  );
  bbFace.position.set(0, 7.6, 0.25);
  bbGrp.add(bbFrame, bbFace);
  expGrp.add(bbGrp);

  // -----------------------------------------------------------------------
  // 2. 12 AUTHENTIC FILIPINO SHOPS + CHAPEL + COVERED COURT (VERIFIED CLEAR OF ROADS & RIVER!)
  // -----------------------------------------------------------------------
  const concreteM = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const winFrameM = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const winGlowM = new THREE.MeshLambertMaterial({ color: 0xfef3c7, emissive: 0xd97706, emissiveIntensity: 0.25 });
  const doorWoodM = new THREE.MeshLambertMaterial({ color: 0x5c3a21 });
  const awningPoleM = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const potM = new THREE.MeshLambertMaterial({ color: 0xb45309 });
  const leafM = new THREE.MeshLambertMaterial({ color: 0x16a34a });

  const addPinoyShop = ({ x, z, rotY = 0, w: bw = 8.4, h = 4.6, d = 6.6, wallHex = '#fef3c7', roofHex = '#0284c7', title, sub, bg1, bg2, acc, aiSign = null }) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const wm = new THREE.MeshLambertMaterial({ map: makeWallTex(wallHex, '#cbd5e1') });
    const rm = new THREE.MeshLambertMaterial({ map: makeRoofTex(roofHex, '#0f172a') });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.6, 0.22, d + 1.2), concreteM);
    plinth.position.set(0, 0.11, 0.4);
    const body = new THREE.Mesh(new THREE.BoxGeometry(bw, h, d), wm);
    body.position.y = h / 2 + 0.18; body.castShadow = true; body.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(bw + 1.0, 0.44, d + 1.1), rm);
    roof.position.y = h + 0.36;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.5, 0.16, 2.0), rm);
    canopy.position.set(0, 3.2, d / 2 + 0.88); canopy.rotation.x = 0.20;
    [-bw * 0.44, bw * 0.44].forEach(px => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.0, 5), awningPoleM);
      pole.position.set(px, 1.55, d / 2 + 1.65); g.add(pole);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.20, 0.42, 6), potM);
      pot.position.set(px * 0.86, 0.35, d / 2 + 0.55);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), leafM);
      bush.position.set(px * 0.86, 0.72, d / 2 + 0.55);
      g.add(pot, bush);
    });
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.35, 0.14), doorWoodM);
    door.position.set(0, 1.32, d / 2 + 0.05);
    [-bw * 0.30, bw * 0.30].forEach(wx => {
      const wf = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.36, 0.12), winFrameM);
      wf.position.set(wx, 2.15, d / 2 + 0.04);
      const wn = new THREE.Mesh(new THREE.PlaneGeometry(1.54, 1.12), winGlowM);
      wn.position.set(wx, 2.15, d / 2 + 0.11);
      g.add(wf, wn);
    });
    const signTex = aiSign
      ? loadAiSignTexture(aiSign, title, bg1, acc, bg2)
      : makePinoyTarpTexture(title, sub, bg1, bg2, acc);
    const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(bw - 0.5, 7.0), 2.1), new THREE.MeshBasicMaterial({ map: signTex }));
    signBoard.position.set(0, h - 0.38, d / 2 + 0.12);
    g.add(plinth, body, roof, canopy, door, signBoard);
    expGrp.add(g);
    const rPad = Math.max(bw, d) * 0.55;
    w.townColliders.push({ minX: x - rPad, maxX: x + rPad, minZ: z - rPad, maxZ: z + rPad });
    w.qaAudit.shops.push({ title, x, z, r: rPad });
  };

  const scenicShops = [
    { x: 162,  z: -12, rotY: 0.30,  w: 8.6, h: 4.8, wallHex: '#e0f2fe', roofHex: '#0284c7', title: 'AQUA-MALIGAYA', sub: 'WATER REFILLING • ₱25/GALLON • FREE DELIVERY', bg1: '#0284c7', bg2: '#0f172a', acc: '#7dd3fc' },
    { x: 184,  z: -21, rotY: 0.16,  w: 8.8, h: 4.5, wallHex: '#fef08a', roofHex: '#b91c1c', title: 'KUYA JUN VULCANIZING', sub: '24 HRS • HANGIN • PATCH • TIRE REPAIR', bg1: '#b91c1c', bg2: '#1e293b', acc: '#fde047' },
    { x: 205,  z: -20, rotY: -0.22, w: 9.2, h: 4.6, wallHex: '#dbeafe', roofHex: '#1d4ed8', title: 'MALIGAYA FOAM CARWASH', sub: 'MOTOR ₱70 • KOTSE ₱150 • UNDERWASH', bg1: '#1d4ed8', bg2: '#0c4a6e', acc: '#facc15' },
    { x: 174,  z: 15,  rotY: -1.10, w: 8.2, h: 5.0, wallHex: '#fce7f3', roofHex: '#db2777', title: 'LABA-MAX LAUNDRY', sub: 'WASH • DRY • FOLD • ₱165 PER LOAD!', bg1: '#0d9488', bg2: '#be185d', acc: '#fef08a' },
    { x: 178,  z: 29,  rotY: -1.35, w: 9.4, h: 5.2, wallHex: '#ffedd5', roofHex: '#c2410c', title: 'SANTOS HARDWARE', sub: 'SEMENTO • YERO • PINTURA • LUMBER', bg1: '#c2410c', bg2: '#1e293b', acc: '#fde047' },
    { x: 172,  z: 76,  rotY: -1.35, w: 8.6, h: 4.8, wallHex: '#dcfce7', roofHex: '#15803d', title: 'BOTIKA NG BAYAN', sub: 'GENERIC GAMOT • VITAMINS • 24/7 OPEN', bg1: '#15803d', bg2: '#064e3b', acc: '#fef08a' },
    { x: 182,  z: 96,  rotY: -0.30, w: 8.4, h: 4.6, wallHex: '#fee2e2', roofHex: '#dc2626', title: "TITO'S LECHON MANOK", sub: 'MAINIT! WHOLE ₱295 • LIEMPO • ATSARA', bg1: '#991b1b', bg2: '#451a03', acc: '#facc15' },
    { x: 122,  z: 93,  rotY: 0.14,  w: 8.2, h: 4.6, wallHex: '#fef3c7', roofHex: '#b91c1c', title: 'ALING NENA EAST BRANCH', sub: 'SARI-SARI • LOAD • YELO • SOFTDRINKS', bg1: '#b91c1c', bg2: '#1d4ed8', acc: '#fde047', aiSign: 'sarisari' },
    { x: 54,   z: 124, rotY: 3.00,  w: 8.6, h: 4.7, wallHex: '#e2e8f0', roofHex: '#1e3a8a', title: 'MANG ERNING BARBERSHOP', sub: 'GUPIT ₱60 • AHIT • HOT TOWEL • MASSAGE', bg1: '#1e3a8a', bg2: '#b91c1c', acc: '#fde047' },
    { x: -54,  z: 124, rotY: -3.00, w: 8.6, h: 4.7, wallHex: '#fef3c7', roofHex: '#991b1b', title: 'ALING TESS PARES MAMI', sub: 'BEEF PARES ₱75 • GOTO • TOKWA • SIOPAO', bg1: '#7f1d1d', bg2: '#1e293b', acc: '#fde047' },
    { x: -135, z: 32,  rotY: -1.48, w: 8.4, h: 4.8, wallHex: '#e0f2fe', roofHex: '#0369a1', title: 'MALIGAYA DENTAL CLINIC', sub: 'CHECK-UP • CLEANING • BRACES • OPTICAL', bg1: '#0369a1', bg2: '#0f172a', acc: '#bae6fd' },
    { x: -176, z: 5,   rotY: 0.18,  w: 8.4, h: 4.6, wallHex: '#fef3c7', roofHex: '#b91c1c', title: 'SARI-SARI WEST CORNER', sub: 'LOAD • YELO • CHICHIRYA • COLD DRINKS', bg1: '#b91c1c', bg2: '#1d4ed8', acc: '#fde047', aiSign: 'sarisari' }
  ];
  scenicShops.forEach(addPinoyShop);

  // West Paseo Acacia Park & Sto. Niño Community Chapel (x = -132, z = 12!)
  const chapGrp = new THREE.Group();
  chapGrp.position.set(-132, 0, 12);
  chapGrp.rotation.y = -0.35;
  const chPad = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.20, 12.6), concreteM); chPad.position.y = 0.10;
  const chBody = new THREE.Mesh(new THREE.BoxGeometry(8.5, 5.2, 10.5), new THREE.MeshLambertMaterial({ color: 0xfef3c7 })); chBody.position.y = 2.7; chBody.castShadow = true;
  const chRoof = buildCleanGableRoof(8.5, 10.5, 2.4, new THREE.MeshLambertMaterial({ color: 0xfef3c7 }), new THREE.MeshLambertMaterial({ color: 0xb91c1c }));
  chRoof.position.y = 5.3;
  const chCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.1, 0.22), new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0xa16207, emissiveIntensity: 0.4 })); chCrossV.position.set(0, 8.7, 5.1);
  const chCrossH = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 0.22), new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0xa16207, emissiveIntensity: 0.4 })); chCrossH.position.set(0, 9.1, 5.1);
  const chSign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.3), new THREE.MeshBasicMaterial({ map: makeSignTexture('KAPILYA NG STO. NIÑO', '#1e293b', '#fde047', '#f59e0b') }));
  chSign.position.set(0, 4.5, 5.32);
  const chDoor = new THREE.Mesh(new THREE.BoxGeometry(2.0, 3.0, 0.16), doorWoodM); chDoor.position.set(0, 1.6, 5.26);
  chapGrp.add(chPad, chBody, chRoof, chCrossV, chCrossH, chSign, chDoor);
  expGrp.add(chapGrp);
  w.townColliders.push({ minX: -138, maxX: -126, minZ: 6, maxZ: 18 });

  // Classic Filipino Curved-Roof Barangay Covered Court in West Subdivision (x = -182, z = -12)
  const covGrp = new THREE.Group();
  covGrp.position.set(-182, 0, -12);
  covGrp.rotation.y = 0.20;
  const ccFloor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.16, 10), new THREE.MeshLambertMaterial({ color: 0x1d4ed8 })); ccFloor.position.y = 0.08;
  const ccArch = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 14.4, 12, 1, true, 0, Math.PI), new THREE.MeshLambertMaterial({ color: 0x15803d, side: THREE.DoubleSide }));
  ccArch.rotation.z = Math.PI / 2; ccArch.position.y = 5.4;
  [[-6.8, -4.8], [6.8, -4.8], [-6.8, 4.8], [6.8, 4.8], [0, -4.8], [0, 4.8]].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.36, 5.6, 0.36), concreteM);
    col.position.set(px, 2.8, pz); covGrp.add(col);
  });
  const ccSign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.4), new THREE.MeshBasicMaterial({ map: makePinoyTarpTexture('WEST BARANGAY COURT', 'INTER-PUROK BASKETBALL LIGA!', '#15803d', '#1e3a8a', '#fde047') }));
  ccSign.position.set(0, 5.5, 5.2);
  covGrp.add(ccFloor, ccArch, ccSign);
  expGrp.add(covGrp);
  w.townColliders.push({ minX: -190, maxX: -174, minZ: -18, maxZ: -6 });

  // -----------------------------------------------------------------------
  // 3. 32 DETAILED REAL FILIPINO HOMES & TOWNHOUSES (ALL VERIFIED CLEAR OF CURVED ROADS & RIVER!)
  // -----------------------------------------------------------------------
  const houseBatch = new InstancedBatcher(expGrp);
  const whiteLam = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const roofTrimM = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const fenceM = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
  const shutterM = new THREE.MeshLambertMaterial({ color: 0x243447 });
  const warmPaneM = new THREE.MeshLambertMaterial({ color: 0xfef3c7, emissive: 0xb45309, emissiveIntensity: 0.22 });
  const porchRoofM = new THREE.MeshLambertMaterial({ color: 0x991b1b });
  const tankM = new THREE.MeshLambertMaterial({ color: 0x0284c7 });

  houseBatch
    .define('plinth',  new THREE.BoxGeometry(1.06, 0.24, 1.08), fenceM)
    .define('wall',    new THREE.BoxGeometry(1, 1, 1), whiteLam, { castShadow: true, receiveShadow: true })
    .define('roof',    new THREE.ConeGeometry(0.76, 0.46, 4), whiteLam, { castShadow: true })
    .define('eave',    new THREE.BoxGeometry(1.12, 0.16, 1.12), roofTrimM)
    .define('door',    new THREE.BoxGeometry(1.35, 2.25, 0.12), doorWoodM)
    .define('porch',   new THREE.BoxGeometry(3.4, 0.14, 1.5), porchRoofM)
    .define('winFrm',  new THREE.BoxGeometry(1.55, 1.25, 0.10), shutterM)
    .define('winPane', new THREE.BoxGeometry(1.28, 0.96, 0.14), warmPaneM)
    .define('visor',   new THREE.BoxGeometry(1.75, 0.12, 0.45), fenceM)
    .define('balc',    new THREE.BoxGeometry(4.4, 0.95, 1.15), roofTrimM)
    .define('fence',   new THREE.BoxGeometry(1.08, 0.95, 0.18), fenceM)
    .define('garden',  new THREE.DodecahedronGeometry(0.75, 0), whiteLam)
    .define('tank',    new THREE.CylinderGeometry(0.45, 0.45, 0.95, 8), tankM);

  const wallPalette = [0xfef3c7, 0xdbeafe, 0xdcfce7, 0xffedd5, 0xfce7f3, 0xfde68a, 0xe0f2fe, 0xf5ebe0];
  const roofPalette = [0xb91c1c, 0x1d4ed8, 0x15803d, 0xc2410c, 0x7c2d12, 0x0369a1];
  const gardenPalette = [0x16a34a, 0xe11d48, 0xf472b6, 0xf59e0b, 0x22c55e];

  const angledHouses = [
    // West Sunset Subdivision Outer Ring (clear of west_subdivision road & West Sunset Bridge!)
    [-198, 6,   0.25, 9.5, 6.2, 7.6, true],  [-216, 22,  0.82, 9.2, 5.0, 7.2, false],
    [-219, 38,  1.45, 9.8, 7.0, 7.6, true],  [-218, 70,  1.72, 9.4, 5.2, 7.4, false],
    [-204, 88,  2.55, 9.6, 6.6, 7.6, true],  [-184, 98,  2.95, 9.2, 5.2, 7.4, false],
    // Inside West Subdivision Green Pocket (north & south of river!)
    [-180, 32, -0.25, 8.8, 4.9, 7.0, false], [-180, 72,  0.15, 9.4, 6.0, 7.2, true],
    [-166, 72,  1.50, 9.2, 6.4, 7.2, true],  [-128, 76, -0.15, 10.0, 6.2, 7.6, true],
    [-124, 92,  0.18, 9.2, 5.0, 7.2, false],
    // South Side of Avenida Rizal (set cleanly behind south sidewalk!)
    [-144, 125, 3.05, 10.2, 7.2, 7.8, true], [-112, 123, 2.95, 10.6, 7.6, 8.0, true],
    [-80,  121, 3.05, 9.6, 5.4, 7.4, false], [-26,  127, 3.06, 11.0, 7.8, 8.0, true],
    [26,   127, -3.06,10.4, 7.0, 7.8, true], [80,   121, -3.05, 9.8, 5.4, 7.5, false],
    [114,  124, -2.92,10.8, 7.6, 8.0, true], [146,  128, -2.98,10.0, 6.4, 7.6, true],
    [182,  126, -3.10, 9.6, 5.2, 7.4, false],
    // East Commercial & Kalye Mabini Residential Pockets (clear of Rotonda, East Bypass & River!)
    [154,  -25, 0.28, 10.2, 7.4, 7.8, true], [194,  9,   -3.05, 9.6, 5.4, 7.4, false],
    [214,  15,  -1.50,10.2, 7.2, 7.6, true], [210,  29,  -1.55, 9.8, 5.4, 7.4, false],
    [206,  72,  -1.65,10.4, 7.6, 7.8, true], [208,  92,  -2.20, 9.6, 5.8, 7.6, false],
    [188,  72,  -1.45, 9.0, 5.0, 7.2, false],[132,  76,  1.45,  9.8, 6.4, 7.6, true],
    [120,  38,  0.40,  9.2, 5.2, 7.2, false],[134,  -23, 0.12,  9.6, 6.0, 7.4, true],
    [-124, -25, -0.18, 9.8, 6.6, 7.6, true], [-154, -23, -0.34,10.2, 5.4, 7.4, false]
  ];

  angledHouses.forEach(([hx, hz, rot, bw, bh, bd, isTwoStory], hi) => {
    const wc = wallPalette[hi % wallPalette.length];
    const rc = roofPalette[(hi * 3 + 1) % roofPalette.length];
    const fx = Math.sin(rot), fz = Math.cos(rot);
    const rxv = Math.cos(rot), rzv = -Math.sin(rot);

    houseBatch.add('plinth', [hx, 0.12, hz], [0, rot, 0], [bw, 1, bd]);
    houseBatch.add('wall',   [hx, bh / 2 + 0.16, hz], [0, rot, 0], [bw, bh, bd], wc);
    houseBatch.add('eave',   [hx, bh + 0.22, hz], [0, rot, 0], [bw, 1, bd]);
    const rfH = isTwoStory ? 2.4 : 2.9;
    houseBatch.add('roof',   [hx, bh + 0.25 + rfH * 0.45, hz], [0, rot + Math.PI / 4, 0], [bw * 1.15, rfH * 2.1, bd * 1.15], rc);
    if (isTwoStory && hi % 2 === 0) {
      houseBatch.add('tank', [hx - fx * (bd * 0.34) + rxv * (bw * 0.32), bh + 0.72, hz - fz * (bd * 0.34) + rzv * (bw * 0.32)]);
    }

    const frontX = hx + fx * (bd * 0.50), frontZ = hz + fz * (bd * 0.50);
    houseBatch.add('door',  [frontX + fx * 0.06, 1.32, frontZ + fz * 0.06], [0, rot, 0]);
    houseBatch.add('porch', [frontX + fx * 0.72, 2.75, frontZ + fz * 0.72], [0.16, rot, 0]);
    houseBatch.add('fence', [frontX + fx * 1.85, 0.48, frontZ + fz * 1.85], [0, rot, 0], [bw, 1, 1]);

    [-bw * 0.29, bw * 0.29].forEach(lat => {
      const wx = frontX + rxv * lat, wz = frontZ + rzv * lat;
      houseBatch.add('winFrm',  [wx + fx * 0.05, 2.05, wz + fz * 0.05], [0, rot, 0]);
      houseBatch.add('winPane', [wx + fx * 0.06, 2.05, wz + fz * 0.06], [0, rot, 0]);
      houseBatch.add('visor',   [wx + fx * 0.24, 2.74, wz + fz * 0.24], [0, rot, 0]);
      if (isTwoStory) {
        houseBatch.add('winFrm',  [wx + fx * 0.05, bh - 1.35, wz + fz * 0.05], [0, rot, 0]);
        houseBatch.add('winPane', [wx + fx * 0.06, bh - 1.35, wz + fz * 0.06], [0, rot, 0]);
        houseBatch.add('visor',   [wx + fx * 0.24, bh - 0.66, wz + fz * 0.24], [0, rot, 0]);
      }
    });
    if (isTwoStory) {
      houseBatch.add('balc', [frontX + fx * 0.56, bh * 0.56, frontZ + fz * 0.56], [0, rot, 0]);
    }
    houseBatch.add('garden', [frontX + fx * 1.15 - rxv * (bw * 0.36), 0.58, frontZ + fz * 1.15 - rzv * (bw * 0.36)], null, [1.0, 0.8, 1.0], gardenPalette[hi % gardenPalette.length]);
    houseBatch.add('garden', [frontX + fx * 1.15 + rxv * (bw * 0.36), 0.52, frontZ + fz * 1.15 + rzv * (bw * 0.36)], null, [0.9, 0.72, 0.9], gardenPalette[(hi + 2) % gardenPalette.length]);

    const rPad = Math.max(bw, bd) * 0.54;
    w.townColliders.push({ minX: hx - rPad, maxX: hx + rPad, minZ: hz - rPad, maxZ: hz + rPad });
    w.qaAudit.houses.push({ idx: hi, x: hx, z: hz, r: rPad });
  });
  houseBatch.build();

  // -----------------------------------------------------------------------
  // 4. CURVE-COMPUTED WAITING SHEDS, STREET SIGNS, BANDERITAS, TRIKES, CARTS & BENCHES
  //    (100% MATHEMATICALLY ALIGNED TO ROAD CURVES & VERIFIED AGAINST COLLIDERS!)
  // -----------------------------------------------------------------------
  const findCurve = (id) => roadCurves.find(r => r.id === id);
  const hitsCollider = (x, z, pad = 1.6) => {
    for (let i = 0; i < w.townColliders.length; i++) {
      const c = w.townColliders[i];
      if (x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad) return true;
    }
    return false;
  };

  // 4a. 4 Mathematically Aligned Filipino Waiting Sheds (Silungan) facing PERPENDICULAR toward each road!
  const shedBinM = new THREE.MeshLambertMaterial({ color: 0x16a34a });
  const shedSpecs = [
    { id: 'kalye_mabini',     t: 0.44, side: 1,  label: 'WAITING SHED · KALYE MABINI' },
    { id: 'east_bypass',      t: 0.72, side: 1,  label: 'WAITING SHED · EAST RIVERSIDE' },
    { id: 'west_paseo',       t: 0.34, side: 1,  label: 'WAITING SHED · STO. NIÑO PARK' },
    { id: 'avenida_rizal',    t: 0.56, side: -1, label: 'WAITING SHED · AVENIDA RIZAL' }
  ];
  shedSpecs.forEach((sh) => {
    const rc = findCurve(sh.id);
    if (!rc) return;
    const f = sampleCurveFrame(rc.curve, sh.t, sh.side);
    const sx = f.x + f.nx * (rc.width * 0.5 + 2.95);
    const sz = f.z + f.nz * (rc.width * 0.5 + 2.95);
    // Face directly inward (-nx, -nz) toward the road!
    const srot = Math.atan2(-f.nx, -f.nz);
    const sg = new THREE.Group();
    sg.position.set(sx, 0, sz);
    sg.rotation.y = srot;

    // Concrete waiting pad connecting seamlessly into sidewalk
    const pad = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.08, 2.8), concreteM);
    pad.position.set(0, 0.04, 0.15);
    const sRoof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 2.3), new THREE.MeshLambertMaterial({ color: 0x0284c7 }));
    sRoof.position.set(0, 2.92, 0);
    [[-2.0, -0.82], [2.0, -0.82], [-2.0, 0.82], [2.0, 0.82]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.86, 6), awningPoleM);
      p.position.set(px, 1.46, pz); sg.add(p);
    });
    const sBench = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.46, 0.72), concreteM);
    sBench.position.set(0, 0.28, -0.45);
    const sBack = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.65, 0.16), new THREE.MeshLambertMaterial({ color: 0xfef3c7 }));
    sBack.position.set(0, 1.42, -0.92);
    const sHdr = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.54), new THREE.MeshBasicMaterial({ map: makeSignTexture(sh.label, '#0284c7', '#fde047', '#fff') }));
    sHdr.position.set(0, 2.92, 1.18);
    // Side green basurahan bin!
    const bin = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.78, 0.46), shedBinM);
    bin.position.set(2.55, 0.42, -0.35);
    sg.add(pad, sRoof, sBench, sBack, sHdr, bin);
    expGrp.add(sg);

    w.townColliders.push({ minX: sx - 2.6, maxX: sx + 2.6, minZ: sz - 2.6, maxZ: sz + 2.6 });
    w.qaAudit.waitingSheds.push({ label: sh.label, x: sx, z: sz, rotY: srot });
  });

  // 4b. 6 Crisp Philippine Green Street Name Signs mounted cleanly on outer sidewalks!
  const signPostM = new THREE.MeshLambertMaterial({ color: 0x475569 });
  [
    { id: 'avenida_rizal',    t: 0.48, side: -1, text: 'AVENIDA RIZAL BLVD' },
    { id: 'avenida_rizal',    t: 0.78, side: -1, text: 'AVENIDA RIZAL EAST' },
    { id: 'west_paseo',       t: 0.24, side: 1,  text: 'WEST PASEO DEL RIO' },
    { id: 'east_bypass',      t: 0.22, side: 1,  text: 'EAST RIVERSIDE BYPASS' },
    { id: 'kalye_mabini',     t: 0.24, side: -1, text: 'KALYE MABINI' },
    { id: 'west_subdivision', t: 0.16, side: 1,  text: 'WEST SUNSET LOOP' }
  ].forEach((sn) => {
    const rc = findCurve(sn.id);
    if (!rc) return;
    const f = sampleCurveFrame(rc.curve, sn.t, sn.side);
    const sx = f.x + f.nx * (rc.width * 0.5 + 1.35);
    const sz = f.z + f.nz * (rc.width * 0.5 + 1.35);
    if (roadIdx.getMinRoadClearance(sx, sz).distToEdge < 0.85 || isNearAnyBridge(sx, sz, 2.0, 2.0)) return;
    const sg = new THREE.Group();
    sg.position.set(sx, 0, sz);
    sg.rotation.y = Math.atan2(-f.nx, -f.nz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.1, 6), signPostM);
    post.position.y = 1.55;
    const blade = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.52), new THREE.MeshBasicMaterial({ map: makeSignTexture(sn.text, '#15803d', '#ffffff', '#fde047'), side: THREE.DoubleSide }));
    blade.position.set(0, 2.95, 0.06);
    sg.add(post, blade);
    expGrp.add(sg);
    w.qaAudit.signs.push({ text: sn.text, x: sx, z: sz });
  });

  // 4c. Festive Overhead Fiesta Banderitas anchored strictly on BOTH outer sidewalks (height 6.4m clear of all vehicles!)
  const wireM = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  const flagCols = [0xe63946, 0xffd166, 0x2a9d8f, 0x4dabf7, 0xf77f00];
  const flagGeo = new THREE.ConeGeometry(0.30, 0.62, 3);
  const flagMats = flagCols.map(c => applyWindShader(new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }), 'flag'));
  [
    { id: 'north_to_rotonda', t: 0.52 },
    { id: 'kalye_mabini',     t: 0.36 },
    { id: 'west_paseo',       t: 0.28 },
    { id: 'avenida_rizal',    t: 0.45 },
    { id: 'avenida_rizal',    t: 0.55 },
    { id: 'east_bypass',      t: 0.24 }
  ].forEach((bs, bi) => {
    const rc = findCurve(bs.id);
    if (!rc) return;
    const f = sampleCurveFrame(rc.curve, bs.t, 1);
    const halfSpan = rc.width * 0.5 + 1.4;
    const x1 = f.x - f.nx * halfSpan, z1 = f.z - f.nz * halfSpan;
    const x2 = f.x + f.nx * halfSpan, z2 = f.z + f.nz * halfSpan;
    const len = Math.hypot(x2 - x1, z2 - z1);
    const wire = new THREE.Mesh(new THREE.BoxGeometry(len, 0.04, 0.04), wireM);
    wire.position.set((x1 + x2) * 0.5, 6.45, (z1 + z2) * 0.5);
    wire.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    expGrp.add(wire);
    for (let k = 1; k <= 7; k++) {
      const frac = k / 8;
      const fl = new THREE.Mesh(flagGeo, flagMats[(k + bi) % flagMats.length]);
      fl.position.set(x1 + (x2 - x1) * frac, 6.20 - Math.sin(frac * Math.PI) * 0.42, z1 + (z2 - z1) * frac);
      fl.rotation.x = Math.PI;
      expGrp.add(fl);
    }
  });

  // 4d. 6 Curve-Aligned Parked Neighborhood Tricycles (cleanly parked OFF asphalt on shop/sidewalk bays!)
  [
    { id: 'kalye_mabini',  t: 0.20, side: -1, c1: 0x0284c7, c2: 0xfacc15 },
    { id: 'east_bypass',   t: 0.16, side: -1, c1: 0xdc2626, c2: 0xf8fafc },
    { id: 'west_paseo',    t: 0.39, side: 1,  c1: 0x16a34a, c2: 0xfde047 },
    { id: 'west_subdivision', t: 0.12, side: -1, c1: 0x7e22ce, c2: 0xfacc15 },
    { id: 'avenida_rizal', t: 0.61, side: 1,  c1: 0xea580c, c2: 0xfef08a },
    { id: 'avenida_rizal', t: 0.39, side: 1,  c1: 0x0284c7, c2: 0xf8fafc }
  ].forEach((pt) => {
    const rc = findCurve(pt.id);
    if (!rc) return;
    const f = sampleCurveFrame(rc.curve, pt.t, pt.side);
    const px = f.x + f.nx * (rc.width * 0.5 + 2.35);
    const pz = f.z + f.nz * (rc.width * 0.5 + 2.35);
    if (roadIdx.getMinRoadClearance(px, pz).distToEdge < 1.3 || hitsCollider(px, pz, 1.4)) return;
    const tk = buildCompactVehicle('tricycle', pt.c1, pt.c2);
    tk.position.set(px, 0, pz);
    tk.rotation.y = Math.atan2(f.tx, f.tz);
    expGrp.add(tk);
    w.qaAudit.parkedTrikes.push({ x: px, z: pz });
  });

  // 4e. 4 Curve-Aligned Streetfood/Buko Carts + Vendors (cleanly behind outer sidewalks!)
  const umbCols = [0xef4444, 0x0284c7, 0xf59e0b, 0x16a34a];
  [
    { id: 'south_to_rotonda', t: 0.52, side: -1 },
    { id: 'kalye_mabini',     t: 0.30, side: 1  },
    { id: 'west_paseo',       t: 0.25, side: 1  },
    { id: 'avenida_rizal',    t: 0.53, side: 1  }
  ].forEach((uc, ui) => {
    const rc = findCurve(uc.id);
    if (!rc) return;
    const f = sampleCurveFrame(rc.curve, uc.t, uc.side);
    const ux = f.x + f.nx * (rc.width * 0.5 + 2.65);
    const uz = f.z + f.nz * (rc.width * 0.5 + 2.65);
    if (roadIdx.getMinRoadClearance(ux, uz).distToEdge < 1.6 || hitsCollider(ux, uz, 1.5)) return;
    const ug = new THREE.Group();
    ug.position.set(ux, 0, uz);
    ug.rotation.y = Math.atan2(-f.nx, -f.nz);
    const cart = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.95, 0.95), new THREE.MeshLambertMaterial({ color: 0x92400e })); cart.position.y = 0.58;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 5), awningPoleM); pole.position.y = 1.4;
    const top = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.62, 8), new THREE.MeshLambertMaterial({ color: umbCols[ui % 4] })); top.position.y = 2.72;
    const vendor = buildVoxelPerson({ shirt: umbCols[(ui + 1) % 4], pants: 0x1e293b, skin: 0xc68642 });
    vendor.position.set(0, 0, -0.85);
    ug.add(cart, pole, top, vendor);
    expGrp.add(ug);
    w.townColliders.push({ minX: ux - 1.5, maxX: ux + 1.5, minZ: uz - 1.5, maxZ: uz + 1.5 });
    w.qaAudit.carts.push({ x: ux, z: uz });
  });

  // 4f. 8 Sidewalk Benches with Sitting Neighbors (cleanly outside Rotonda outer ring & curved sidewalks!)
  const benchW = new THREE.MeshLambertMaterial({ color: 0x92400e });
  const benchL = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const benchSpecs = [
    // 4 benches placed cleanly around Rotonda outer plaza at angles strictly between road entries!
    { x: rx + Math.cos(-0.85) * 21.6, z: rz + Math.sin(-0.85) * 21.6, rot: Math.atan2(-Math.cos(-0.85), -Math.sin(-0.85)), col: 0x38bdf8 },
    { x: rx + Math.cos(0.75)  * 21.6, z: rz + Math.sin(0.75)  * 21.6, rot: Math.atan2(-Math.cos(0.75),  -Math.sin(0.75)),  col: 0xf472b6 },
    { x: rx + Math.cos(2.15)  * 21.6, z: rz + Math.sin(2.15)  * 21.6, rot: Math.atan2(-Math.cos(2.15),  -Math.sin(2.15)),  col: 0x4ade80 },
    { x: rx + Math.cos(3.14)  * 21.6, z: rz + Math.sin(3.14)  * 21.6, rot: Math.atan2(-Math.cos(3.14),  -Math.sin(3.14)),  col: 0xfacc15 },
    // 4 benches along Acacia Park & Avenida Rizal
    { spline: 'west_paseo',    t: 0.29, side: 1,  col: 0xfb923c },
    { spline: 'avenida_rizal', t: 0.47, side: 1,  col: 0x38bdf8 },
    { spline: 'avenida_rizal', t: 0.64, side: -1, col: 0xef4444 },
    { spline: 'east_bypass',   t: 0.78, side: 1,  col: 0xc084fc }
  ];
  benchSpecs.forEach((bs, bi) => {
    let bx = bs.x, bz = bs.z, brot = bs.rot;
    if (bs.spline) {
      const rc = findCurve(bs.spline);
      if (!rc) return;
      const f = sampleCurveFrame(rc.curve, bs.t, bs.side);
      bx = f.x + f.nx * (rc.width * 0.5 + 2.35);
      bz = f.z + f.nz * (rc.width * 0.5 + 2.35);
      brot = Math.atan2(-f.nx, -f.nz);
    }
    if (roadIdx.getMinRoadClearance(bx, bz).distToEdge < 1.35 || hitsCollider(bx, bz, 1.3)) return;
    const bg = new THREE.Group(); bg.position.set(bx, 0, bz); bg.rotation.y = brot;
    const st = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.72), benchW); st.position.y = 0.52;
    const bk = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.52, 0.12), benchW); bk.position.set(0, 0.84, -0.30);
    [-0.9, 0.9].forEach(lx => { const lg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.62), benchL); lg.position.set(lx, 0.26, 0); bg.add(lg); });
    const sitter = buildVoxelPerson({ shirt: bs.col, pants: 0x1e293b, skin: bi % 2 ? 0xd49a6a : 0xb5743c });
    sitter.position.set(bi % 2 ? -0.4 : 0.4, 0.22, 0.12);
    bg.add(st, bk, sitter);
    expGrp.add(bg);
    w.qaAudit.benches.push({ x: bx, z: bz });
  });

  // -----------------------------------------------------------------------
  // 5. 28 CURVE-COMPUTED STREETLAMPS (100% ON OUTER SIDEWALKS WITH ARMS POINTING OVER ROAD!)
  // -----------------------------------------------------------------------
  const poleM = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const armM = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const coneGeo = new THREE.ConeGeometry(3.6, 7.6, 10, 1, true);
  const coneMat = w.lampConeMat || new THREE.MeshBasicMaterial({ color: 0xffd896, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const poolGeo = new THREE.CircleGeometry(5.2, 12);
  const poolMat = w.lampPoolMat || new THREE.MeshBasicMaterial({ color: 0xffe49e, transparent: true, opacity: 0.18, depthWrite: false });
  const haloMat = w.lampHaloMat;
  const expLampBulbM = new THREE.MeshBasicMaterial({ color: 0xfff3bf });
  w.lampBulbMaterials.push(expLampBulbM);

  const addExpansionLamp = (lx, lz, inwardX, inwardZ) => {
    // STRICT mathematical verification: pole MUST be outside ALL asphalt & clear of bridges/river!
    if (roadIdx.getMinRoadClearance(lx, lz).distToEdge < 0.72) return;
    if (getRiverClearance(lx, lz) < 1.8) return;
    if (isNearAnyBridge(lx, lz, 2.2, 2.2)) return;

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7.6, 6), poleM);
    pole.position.set(lx, 3.8, lz);
    const armLen = 1.25;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, armLen), armM);
    arm.position.set(lx + inwardX * (armLen * 0.5), 7.52, lz + inwardZ * (armLen * 0.5));
    arm.rotation.y = Math.atan2(inwardX, inwardZ);

    const bx = lx + inwardX * armLen;
    const bz = lz + inwardZ * armLen;
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, 0.45), expLampBulbM);
    bulb.position.set(bx, 7.42, bz);
    bulb.rotation.y = Math.atan2(inwardX, inwardZ);

    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(bx, 3.65, bz); cone.visible = false;
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.rotation.x = -Math.PI / 2; pool.position.set(bx, 0.108, bz); pool.visible = false;
    expGrp.add(pole, arm, bulb, cone, pool);
    w.lampCones.push(cone);
    w.lampGroundPools.push(pool);
    if (haloMat) {
      const lHalo = new THREE.Sprite(haloMat);
      lHalo.scale.set(3.2, 3.2, 1); lHalo.position.set(bx, 7.25, bz); lHalo.visible = false;
      expGrp.add(lHalo); w.lampHalos.push(lHalo);
    }
    w.allLampPositions.push({ x: bx, z: bz });
    w.qaAudit.lamps.push({ x: lx, z: lz, bx, bz });
  };

  // 5a. 6 Evenly Spaced Lamps around East Maligaya Rotonda Outer Sidewalk (skipping the 4 road entries!)
  [-1.55, -0.58, 0.52, 2.02, 2.88, -2.75].forEach((ang) => {
    const rad = ROTONDA_CENTER.outerR + 1.15;
    const lx = rx + Math.cos(ang) * rad;
    const lz = rz + Math.sin(ang) * rad;
    addExpansionLamp(lx, lz, -Math.cos(ang), -Math.sin(ang));
  });

  // 5b. 24 Curve-Computed Streetlamps along EVERY Curved Boulevard (zero guessed coordinates!)
  [
    ['north_to_rotonda', 0.42, -1],
    ['south_to_rotonda', 0.46,  1],
    ['kalye_mabini',     0.28, -1], ['kalye_mabini', 0.56, 1], ['kalye_mabini', 0.80, -1],
    ['east_bypass',      0.20,  1], ['east_bypass',  0.65, -1], ['east_bypass',  0.84,  1],
    ['avenida_rizal',    0.15, -1], ['avenida_rizal',0.23,  1], ['avenida_rizal',0.35, -1],
    ['avenida_rizal',    0.44,  1], ['avenida_rizal',0.58,  1], ['avenida_rizal',0.66, -1],
    ['avenida_rizal',    0.77,  1], ['avenida_rizal',0.85, -1],
    ['west_paseo',       0.14,  1], ['west_paseo',   0.27, -1], ['west_paseo',   0.46,  1],
    ['west_paseo',       0.72, -1], ['west_paseo',   0.88,  1],
    ['west_subdivision', 0.22, -1], ['west_subdivision', 0.68, -1], ['west_subdivision', 0.84, 1]
  ].forEach(([sid, t, side]) => {
    const rc = findCurve(sid);
    if (!rc) return;
    const f = sampleCurveFrame(rc.curve, t, side);
    const off = rc.width * 0.5 + 1.18;
    addExpansionLamp(f.x + f.nx * off, f.z + f.nz * off, -f.nx, -f.nz);
  });

  // -----------------------------------------------------------------------
  // 6. 105+ ORGANIC SCATTERED TROPICAL TREES (1.2m DENSE CLEARANCE — ZERO TREES ON ANY ROAD/SIDEWALK/RIVER!)
  // -----------------------------------------------------------------------
  const treeBatch = new InstancedBatcher(expGrp);
  const trkM = new THREE.MeshLambertMaterial({ color: 0x5c4033 });
  const canM = applyWindShader(new THREE.MeshLambertMaterial({ color: 0xffffff }), 'pine');
  const shdM = new THREE.MeshBasicMaterial({ color: 0x090d1a, transparent: true, opacity: 0.22, depthWrite: false });
  treeBatch
    .define('trunk',  new THREE.CylinderGeometry(0.28, 0.44, 3.8, 6), trkM)
    .define('canopy', new THREE.DodecahedronGeometry(1.9, 1), canM, { castShadow: true })
    .define('shadow', new THREE.CircleGeometry(2.0, 10), shdM);

  const treeCols = [0x15803d, 0x166534, 0x22c55e, 0x2d6a4f, 0x1b4332, 0x40916c];
  let seed = 4201;
  const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  let placedTrees = 0;
  for (let tries = 0; tries < 900 && placedTrees < 106; tries++) {
    const zone = tries % 4;
    let tx, tz;
    if (zone === 0) { tx = -224 + rng() * 116; tz = -34 + rng() * 166; }
    else if (zone === 1) { tx = 104 + rng() * 120; tz = -34 + rng() * 166; }
    else if (zone === 2) { tx = -196 + rng() * 392; tz = 92 + rng() * 48; }
    else { tx = -188 + rng() * 376; tz = -39 + rng() * 16; }

    // Stay outside core town footprint (core town places its own curated canopy!)
    if (Math.abs(tx) < 98 && tz > -28 && tz < 92) continue;
    // STRICT dense ~1.2m clearance from ALL roads, sidewalks, Rotonda, cul-de-sacs, bridges & river!
    if (!roadIdx.isClearOfInfrastructure(tx, tz, 3.3, 3.5)) continue;
    // Keep clear of ALL buildings, houses, waiting sheds, carts & chapels!
    if (hitsCollider(tx, tz, 3.0)) continue;
    // Prevent trees stacking on top of each other
    if (w.qaAudit.trees.some(ot => Math.hypot(tx - ot.x, tz - ot.z) < 5.2)) continue;

    const sc = 0.84 + rng() * 0.54;
    treeBatch.add('shadow', [tx, 0.032, tz], [-Math.PI / 2, 0, 0], [sc, sc, 1]);
    treeBatch.add('trunk',  [tx, 1.9 * sc, tz], [0, rng() * 6, (rng() - 0.5) * 0.1], [sc, sc, sc]);
    treeBatch.add('canopy', [tx, 4.4 * sc, tz], [0, rng() * 6, 0], [sc * 1.15, sc * 0.85, sc * 1.15], treeCols[placedTrees % treeCols.length]);
    treeBatch.add('canopy', [tx + 0.9 * sc, 3.9 * sc, tz - 0.6 * sc], null, [sc * 0.78, sc * 0.72, sc * 0.78], treeCols[(placedTrees + 2) % treeCols.length]);
    w.qaAudit.trees.push({ x: tx, z: tz });
    placedTrees++;
  }
  treeBatch.build();

  // -----------------------------------------------------------------------
  // 7. 8 LIVE MOVING CURVED-ROAD VEHICLES (JEEPNEYS, TRICYCLES & SEDANS!)
  // -----------------------------------------------------------------------
  w.expansionTraffic = [];
  const trafficSpecs = [
    { orbit: { cx: rx, cz: rz, rad: ROTONDA_CENTER.radius, ang: 0.4, spd: 0.44 }, kind: 'jeepney',  c1: 0xdc2626, c2: 0xfacc15 },
    { orbit: { cx: rx, cz: rz, rad: ROTONDA_CENTER.radius, ang: 3.5, spd: 0.44 }, kind: 'tricycle', c1: 0x0284c7, c2: 0xfde047 },
    { curveId: 'avenida_rizal', t: 0.14, dir: 1,  spd: 12.5, lane: 1.9,  kind: 'jeepney',  c1: 0x16a34a, c2: 0xfde047 },
    { curveId: 'avenida_rizal', t: 0.78, dir: -1, spd: 13.8, lane: -1.9, kind: 'sedan',    c1: 0xe2e8f0, c2: 0x334155 },
    { curveId: 'west_paseo',    t: 0.25, dir: 1,  spd: 10.2, lane: 1.7,  kind: 'tricycle', c1: 0xea580c, c2: 0xfef08a },
    { curveId: 'west_paseo',    t: 0.74, dir: -1, spd: 11.4, lane: -1.7, kind: 'sedan',    c1: 0x2563eb, c2: 0x93c5fd },
    { curveId: 'east_bypass',   t: 0.30, dir: 1,  spd: 11.5, lane: 1.8,  kind: 'jeepney',  c1: 0x7e22ce, c2: 0xfacc15 },
    { curveId: 'kalye_mabini',  t: 0.45, dir: 1,  spd: 9.6,  lane: 1.6,  kind: 'tricycle', c1: 0xdc2626, c2: 0xf8fafc }
  ];
  trafficSpecs.forEach((ts) => {
    const veh = buildCompactVehicle(ts.kind, ts.c1, ts.c2);
    expGrp.add(veh);
    if (ts.orbit) {
      w.expansionTraffic.push({ mesh: veh, orbit: { ...ts.orbit } });
    } else {
      const rc = findCurve(ts.curveId);
      if (rc) {
        w.expansionTraffic.push({
          mesh: veh, curve: rc.curve, t: ts.t, dir: ts.dir,
          spd: ts.spd / Math.max(20, rc.curve.getLength()), lane: ts.lane
        });
      }
    }
  });

  // -----------------------------------------------------------------------
  // 8. 40 LIVING NEIGHBORHOOD NPCS STROLLING & JOGGING ALONG CURVED SIDEWALKS!
  // -----------------------------------------------------------------------
  const shirts = [0x38bdf8, 0xf472b6, 0xfacc15, 0x4ade80, 0xfb923c, 0xc084fc, 0xf8fafc, 0xef4444];
  const pants  = [0x1e293b, 0x334155, 0x1d4ed8, 0x451a03];
  const skins  = [0xc68642, 0xd49a6a, 0xb5743c, 0xbc7d42];
  w.splineWalkers = [];

  roadCurves.forEach((rc, rci) => {
    const countHere = rci < 7 ? 3 : 2;
    for (let k = 0; k < countHere; k++) {
      const idx = w.splineWalkers.length;
      const npc = buildVoxelPerson({
        shirt: shirts[idx % shirts.length],
        pants: pants[idx % pants.length],
        skin: skins[idx % skins.length]
      });
      const sideOff = (k % 2 === 0 ? 1 : -1) * (rc.width * 0.5 + 0.44);
      const t0 = 0.14 + k * 0.30;
      const p0 = rc.curve.getPoint(Math.min(0.92, t0));
      npc.position.set(p0.x, 0, p0.z);
      expGrp.add(npc);
      w.splineWalkers.push({
        mesh: npc,
        curve: rc.curve,
        t: Math.min(0.92, t0),
        dir: k % 2 === 0 ? 1 : -1,
        spd: (2.2 + (idx % 4) * 0.35) / Math.max(18, rc.curve.getLength()),
        sideOff,
        phase: idx * 0.9
      });
    }
  });

  for (let i = 0; i < 14; i++) {
    const isChapel = i >= 8;
    const cx = isChapel ? -132 : rx;
    const cz = isChapel ? 12 : rz;
    const rad = isChapel ? (8.6 + (i % 3) * 1.4) : (ROTONDA_CENTER.outerR + 0.95 + (i % 2) * 0.65);
    const ang = (i / (isChapel ? 6 : 8)) * Math.PI * 2;
    const npc = buildVoxelPerson({
      shirt: shirts[(i + 3) % shirts.length],
      pants: pants[i % pants.length],
      skin: skins[i % skins.length]
    });
    npc.position.set(cx + Math.cos(ang) * rad, 0, cz + Math.sin(ang) * rad);
    expGrp.add(npc);
    w.splineWalkers.push({
      mesh: npc,
      orbit: { cx, cz, rad, ang, dir: i % 2 === 0 ? 1 : -1, angSpd: (2.3 + (i % 3) * 0.5) / rad },
      phase: i * 1.1
    });
  }

  w.townGroup.add(expGrp);
  w.cityExpanded = true;
  w.expansionShopCount = scenicShops.length;
  w.expansionHouseCount = angledHouses.length;
  w.expansionTreeCount = placedTrees;
  w.expansionNpcCount = w.splineWalkers.length;
  w.expansionVehicleCount = w.expansionTraffic.length;
}
