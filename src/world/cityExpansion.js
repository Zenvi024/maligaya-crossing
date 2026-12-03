// =========================================================================
// 2X ORGANIC LIVING FILIPINO CITY EXPANSION (STUDIO POLISHED!)
// - Continuous Curved Stone-Embanked Ilog Maligaya River + 7 Tangent Bridges
// - Seamless Curved Spline Avenues + Junction Aprons + East Maligaya Rotonda
// - 12 Everyday Angled Filipino Shops + Chapel + Covered Court + Waiting Sheds
// - 32 Detailed Pitched-Roof Filipino Townhouses with Porches, Fences & Gardens
// - 8 Live Moving Curved-Road Vehicles (Jeepneys, Tricycles & Sedans!)
// - Fiesta Banderitas, Sitting Neighbors, Streetfood Carts, Parked Trikes & 40 NPCs
// =========================================================================

import { InstancedBatcher } from '../vfx/instancing.js';
import { applyWindShader } from '../vfx/windShader.js';
import {
  RIVER_BRIDGES, ROTONDA_CENTER, CURVED_ROAD_SPLINES,
  getRiverCenterZ, getRiverHalfWidth
} from './riverMath.js';
import {
  makeSignTexture, makeWallTex, makeRoofTex, loadAiSignTexture, makePinoyTarpTexture
} from './textures.js';

function createRoadRibbonMesh(pts2D, width, y, mat, segsPerSpan = 12) {
  const vecs = pts2D.map(([x, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(vecs);
  const steps = Math.max(14, (pts2D.length - 1) * segsPerSpan);
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const hw = width * 0.5;
  let distAcc = 0;
  let prevPt = null;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    if (prevPt) distAcc += p.distanceTo(prevPt);
    prevPt = p;
    const nx = -tan.z, nz = tan.x;
    const nl = Math.hypot(nx, nz) || 1;
    const rx = (nx / nl) * hw, rz = (nz / nl) * hw;

    positions.push(p.x - rx, y, p.z - rz);
    positions.push(p.x + rx, y, p.z + rz);
    normals.push(0, 1, 0, 0, 1, 0);
    uvs.push(0, distAcc * 0.12, 1, distAcc * 0.12);

    if (i < steps) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return { mesh: new THREE.Mesh(geo, mat), curve };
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
    // Compact Modern Filipino Sedan / Crossover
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

export function buildCurvedRiverAndBridges(w, sharedWaterMat) {
  const grp = new THREE.Group();
  const xMin = -238, xMax = 238, segs = 136;

  // 1. Curved Animated GLSL River Surface & Submerged Riverbed (Upward +Y Winding!)
  if (sharedWaterMat) sharedWaterMat.side = THREE.DoubleSide;
  const riverMesh = buildStripRibbon((f) => {
    const x = xMin + (xMax - xMin) * f;
    const cz = getRiverCenterZ(x);
    const hw = getRiverHalfWidth(x);
    return { x0: x, y0: 0.07, z0: cz - hw, x1: x, y1: 0.07, z1: cz + hw };
  }, segs, sharedWaterMat);
  grp.add(riverMesh);
  w.maligayaCreekMesh = riverMesh;

  const bedMesh = buildStripRibbon((f) => {
    const x = xMin + (xMax - xMin) * f;
    const cz = getRiverCenterZ(x);
    const hw = getRiverHalfWidth(x) + 0.5;
    return { x0: x, y0: -0.52, z0: cz - hw, x1: x, y1: -0.52, z1: cz + hw };
  }, segs, new THREE.MeshLambertMaterial({ color: 0x164e63, side: THREE.DoubleSide }));
  grp.add(bedMesh);

  // 2. Silky-Smooth Continuous Curved Stone Riprap Coping & Grassy Embankment Shoulders (ZERO Jagged Gaps!)
  const copingMat = new THREE.MeshLambertMaterial({ color: 0x788596, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const shoreMat = new THREE.MeshLambertMaterial({ color: 0x9aa5b4, side: THREE.DoubleSide });
  [-1, 1].forEach(side => {
    const coping = buildStripRibbon((f) => {
      const x = xMin + (xMax - xMin) * f;
      const cz = getRiverCenterZ(x);
      const hw = getRiverHalfWidth(x);
      const zIn = cz + side * (hw - 0.12);
      const zOut = cz + side * (hw + 0.82);
      return side > 0
        ? { x0: x, y0: 0.24, z0: zIn, x1: x, y1: 0.24, z1: zOut }
        : { x0: x, y0: 0.24, z0: zOut, x1: x, y1: 0.24, z1: zIn };
    }, segs, copingMat);
    const shore = buildStripRibbon((f) => {
      const x = xMin + (xMax - xMin) * f;
      const cz = getRiverCenterZ(x);
      const hw = getRiverHalfWidth(x);
      const zIn = cz + side * (hw + 0.72);
      const zOut = cz + side * (hw + 1.85);
      return side > 0
        ? { x0: x, y0: 0.06, z0: zIn, x1: x, y1: 0.06, z1: zOut }
        : { x0: x, y0: 0.06, z0: zOut, x1: x, y1: 0.06, z1: zIn };
    }, segs, shoreMat);
    grp.add(coping, shore);
  });

  // 3. Natural Bamboo Groves, Wild River Shrubs & Mossy Boulders along River Bends (Instanced!)
  const rivBatch = new InstancedBatcher(grp);
  const bambooPoleM = new THREE.MeshLambertMaterial({ color: 0x65a30d });
  const bambooLeafM = applyWindShader(new THREE.MeshLambertMaterial({ color: 0x16a34a }), 'pine');
  const rockM = new THREE.MeshLambertMaterial({ color: 0x526072 });
  const shrubM = new THREE.MeshLambertMaterial({ color: 0x22c55e });

  rivBatch
    .define('bamPole', new THREE.CylinderGeometry(0.08, 0.11, 4.8, 5), bambooPoleM)
    .define('bamTop',  new THREE.DodecahedronGeometry(1.18, 0), bambooLeafM)
    .define('rock',    new THREE.DodecahedronGeometry(0.55, 0), rockM)
    .define('shrub',   new THREE.DodecahedronGeometry(0.72, 0), shrubM);

  for (let x = -224; x <= 224; x += 5.0) {
    const nearBridge = RIVER_BRIDGES.some(br => Math.abs(x - br.x) < br.halfW + 3.2);
    if (nearBridge) continue;
    const cz = getRiverCenterZ(x);
    const hw = getRiverHalfWidth(x);
    const hVal = Math.abs(Math.sin(x * 12.7));
    if (hVal > 0.68 && Math.abs(x) > 20) {
      const side = (Math.floor(x) % 2 === 0) ? 1 : -1;
      const bmz = cz + side * (hw + 2.5 + (hVal - 0.68) * 4.2);
      for (let k = 0; k < 3; k++) {
        rivBatch.add('bamPole', [x + (k - 1) * 0.42, 2.3, bmz + (k % 2) * 0.32], [0.06 * (k - 1), 0, 0.08 * side]);
      }
      rivBatch.add('bamTop', [x, 4.9, bmz], null, [1.28, 0.9, 1.28]);
    } else if (hVal < 0.25) {
      const side = (Math.floor(x) % 2 === 0) ? -1 : 1;
      rivBatch.add('rock', [x, 0.22, cz + side * (hw + 0.25)], [hVal, hVal * 3, 0], [1.1, 0.58, 0.9]);
    } else if (hVal > 0.38 && hVal < 0.52) {
      const side = (Math.floor(x) % 2 === 0) ? 1 : -1;
      rivBatch.add('shrub', [x, 0.38, cz + side * (hw + 1.5)], [0, hVal * 5, 0], [1.2, 0.75, 1.0]);
    }
  }
  rivBatch.build();

  // 4. 7 Grounded Tangent-Aligned Concrete & Wooden Bridges spanning Ilog Maligaya (Zero Gaps!)
  const concDeckM = new THREE.MeshLambertMaterial({ color: 0x3b4458 });
  const concRailM = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const woodDeckM = new THREE.MeshLambertMaterial({ color: 0x92400e });
  const woodRailM = new THREE.MeshLambertMaterial({ color: 0x78350f });
  const yellowCurbM = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
  const pierDarkM = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const bollardGlowM = new THREE.MeshLambertMaterial({ color: 0xfef08a, emissive: 0xd97706, emissiveIntensity: 0.45 });

  RIVER_BRIDGES.forEach((br) => {
    const cz = getRiverCenterZ(br.x);
    const slope = Math.atan2(getRiverCenterZ(br.x + 3) - getRiverCenterZ(br.x - 3), 6);
    const span = getRiverHalfWidth(br.x) * 2 + 6.4;
    const bw = br.halfW * 2;
    const bg = new THREE.Group();
    bg.position.set(br.x, 0, cz);
    // Gentle alignment for scenic curved bridges (keeps straight core roads aligned!)
    if (Math.abs(br.x) > 100) bg.rotation.y = -slope * 0.45;

    const deckM = br.vehicle ? concDeckM : woodDeckM;
    const railM = br.vehicle ? concRailM : woodRailM;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.36, span), deckM);
    deck.position.y = 0.24;
    deck.receiveShadow = true;
    bg.add(deck);

    // Flared Concrete Approach Aprons joining curved riverbanks & roads seamlessly!
    [-1, 1].forEach(dir => {
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.5, 0.24, 2.2), deckM);
      ramp.position.set(0, 0.14, dir * (span / 2 + 0.85));
      ramp.rotation.x = dir * 0.08;
      bg.add(ramp);
      // Underwater support pilings anchoring the bridge into riverbed!
      [-bw * 0.36, 0, bw * 0.36].forEach(px => {
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 1.4, 8), pierDarkM);
        pile.position.set(px, -0.22, dir * (span * 0.28));
        bg.add(pile);
      });
    });

    // Side safety parapets + Filipino painted curbs + subtle corner bridge bollard lights
    [-br.halfW + 0.22, br.halfW - 0.22].forEach(rx => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.94, span), railM);
      rail.position.set(rx, 0.74, 0);
      bg.add(rail);
      if (br.vehicle) {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, span + 0.1), yellowCurbM);
        trim.position.set(rx, 1.22, 0);
        bg.add(trim);
      }
      [-span / 2 + 0.4, span / 2 - 0.4].forEach(rz => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.48, 0.58), railM);
        post.position.set(rx, 0.76, rz);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.20, 6, 6), bollardGlowM);
        cap.position.set(rx, 1.60, rz);
        bg.add(post, cap);
      });
    });

    if (br.vehicle) {
      const dashM = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      for (let dz = -span / 2 + 1.2; dz < span / 2 - 0.8; dz += 2.2) {
        const d = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 1.1), dashM);
        d.position.set(0, 0.44, dz);
        bg.add(d);
      }
    }
    grp.add(bg);
  });

  // 5. 5 Docked Wooden Filipino Bangka Outrigger Boats bobbing gently on Ilog Maligaya!
  const hullCols = [0x0284c7, 0xdc2626, 0x15803d, 0x0284c7, 0xea580c];
  const hullTrimM = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
  const katigM = new THREE.MeshLambertMaterial({ color: 0xd97706 });
  w.riverBangkas = [];
  [-184, -120, -24, 122, 184].forEach((bx, bi) => {
    const cz = getRiverCenterZ(bx);
    const slope = Math.atan2(getRiverCenterZ(bx + 2) - getRiverCenterZ(bx - 2), 4);
    const bk = new THREE.Group();
    bk.position.set(bx, 0.18, cz + (bi % 2 === 0 ? -0.55 : 0.55));
    bk.rotation.y = -slope + (bi % 2 === 0 ? 0.08 : -0.08);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.42, 0.94), new THREE.MeshLambertMaterial({ color: hullCols[bi % hullCols.length] }));
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.58, 0.12, 0.98), hullTrimM); stripe.position.y = 0.14;
    const prow1 = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.9, 4), hullTrimM); prow1.rotation.z = -Math.PI / 2; prow1.position.x = 2.15;
    const prow2 = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.9, 4), hullTrimM); prow2.rotation.z = Math.PI / 2; prow2.position.x = -2.15;
    [-1.15, 1.15].forEach(kz => {
      const floatPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.0, 5), katigM);
      floatPole.rotation.z = Math.PI / 2; floatPole.position.set(0, -0.02, kz);
      bk.add(floatPole);
    });
    [-0.75, 0.75].forEach(kx => {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.08, 2.35), katigM);
      cross.position.set(kx, 0.12, 0);
      bk.add(cross);
    });
    bk.add(hull, stripe, prow1, prow2);
    grp.add(bk);
    w.riverBangkas.push({ mesh: bk, phase: bi * 1.6 });
  });

  w.townGroup.add(grp);
}

export function buildCityExpansion(w) {
  const expGrp = new THREE.Group();
  const { buildVoxelPerson, buildCleanGableRoof } = w;

  // -----------------------------------------------------------------------
  // 1. CURVED SPLINE ROADS, SEAMLESS JUNCTION APRONS & EAST MALIGAYA ROTONDA!
  // -----------------------------------------------------------------------
  const roadMat = new THREE.MeshLambertMaterial({ color: 0x2c3244, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const sidewalkMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8, side: THREE.DoubleSide });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });

  const roadCurves = [];
  CURVED_ROAD_SPLINES.forEach((sp) => {
    const sw = createRoadRibbonMesh(sp.pts, sp.width + 3.2, 0.03, sidewalkMat, 12);
    expGrp.add(sw.mesh);
    const rd = createRoadRibbonMesh(sp.pts, sp.width, 0.10, roadMat, 12);
    expGrp.add(rd.mesh);
    roadCurves.push({ id: sp.id, curve: rd.curve, width: sp.width });

    const len = rd.curve.getLength();
    const dashCnt = Math.floor(len / 4.2);
    for (let i = 1; i < dashCnt; i++) {
      const t = i / dashCnt;
      const pt = rd.curve.getPoint(t);
      // Skip painting dashes over river water (bridges paint their own dashes!)
      if (Math.abs(pt.z - getRiverCenterZ(pt.x)) < getRiverHalfWidth(pt.x) + 1.4) continue;
      const tan = rd.curve.getTangent(t);
      const dm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 1.85), dashMat);
      dm.position.set(pt.x, 0.13, pt.z);
      dm.rotation.y = Math.atan2(tan.x, tan.z);
      expGrp.add(dm);
    }
  });

  // Seamless Asphalt & Sidewalk Junction Aprons at every road intersection & cul-de-sac end!
  [
    [-92, -10, 5.2], [92, -10, 5.2], [-92, 25, 5.0], [92, 25, 5.0],
    [-92, 60, 5.0], [92, 60, 5.0], [-92, 102, 5.2], [92, 102, 5.2],
    [0, 116, 5.2], [-154, 18, 4.8], [-168, 114, 5.2], [164, 92, 5.2],
    [216, -6, 4.6], [-162, 88, 4.4], [-198, 104, 4.8], [198, 112, 4.8]
  ].forEach(([jx, jz, jr]) => {
    const swDisc = new THREE.Mesh(new THREE.CircleGeometry(jr + 1.65, 22), sidewalkMat);
    swDisc.rotation.x = -Math.PI / 2; swDisc.position.set(jx, 0.032, jz);
    const rdDisc = new THREE.Mesh(new THREE.CircleGeometry(jr, 22), roadMat);
    rdDisc.rotation.x = -Math.PI / 2; rdDisc.position.set(jx, 0.104, jz);
    expGrp.add(swDisc, rdDisc);
  });

  // Grand East Maligaya Rotonda (Philippine Roundabout Monument at x=138, z=12!)
  const rx = ROTONDA_CENTER.x, rz = ROTONDA_CENTER.z;
  const rotGrp = new THREE.Group();
  rotGrp.position.set(rx, 0, rz);
  const rotApron = new THREE.Mesh(new THREE.RingGeometry(8.8, 20.6, 48), sidewalkMat);
  rotApron.rotation.x = -Math.PI / 2; rotApron.position.y = 0.035;
  const rotRoad = new THREE.Mesh(new THREE.RingGeometry(10.2, 18.8, 48), roadMat);
  rotRoad.rotation.x = -Math.PI / 2; rotRoad.position.y = 0.11;
  const rotDash = new THREE.Mesh(new THREE.RingGeometry(14.3, 14.62, 48), dashMat);
  rotDash.rotation.x = -Math.PI / 2; rotDash.position.y = 0.135;
  const rotLawn = new THREE.Mesh(new THREE.CylinderGeometry(10.1, 10.3, 0.36, 36), new THREE.MeshLambertMaterial({ color: 0x3b8c47 }));
  rotLawn.position.y = 0.18;
  const rotCurb = new THREE.Mesh(new THREE.TorusGeometry(10.15, 0.24, 8, 36), new THREE.MeshLambertMaterial({ color: 0xfacc15 }));
  rotCurb.rotation.x = Math.PI / 2; rotCurb.position.y = 0.28;
  // Iconic Philippine Heritage Sun Obelisk Monument + Tiered Fountain Ring!
  const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.2, 0.85, 8), new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })); ped1.position.y = 0.65;
  const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.9, 1.25, 8), new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })); ped2.position.y = 1.65;
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.15, 7.8, 4), new THREE.MeshLambertMaterial({ color: 0xf8fafc }));
  obelisk.position.y = 6.1; obelisk.rotation.y = Math.PI / 4; obelisk.castShadow = true;
  const sunOrb = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0xa16207, emissiveIntensity: 0.45 }));
  sunOrb.position.y = 10.8;
  const rotPlaque = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.1), new THREE.MeshBasicMaterial({ map: makeSignTexture('MALIGAYA ROTONDA · EST. 1968', '#0f172a', '#fde047', '#38bdf8'), side: THREE.DoubleSide }));
  rotPlaque.position.set(-2.65, 1.65, 0); rotPlaque.rotation.y = -Math.PI / 2;
  rotGrp.add(rotApron, rotRoad, rotDash, rotLawn, rotCurb, ped1, ped2, obelisk, sunOrb, rotPlaque);

  const bushCols = [0xe11d48, 0xf472b6, 0xfb923c, 0xfacc15];
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2;
    const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), new THREE.MeshLambertMaterial({ color: bushCols[a % 4] }));
    fl.position.set(Math.cos(ang) * 7.2, 0.85, Math.sin(ang) * 7.2);
    rotGrp.add(fl);
  }
  expGrp.add(rotGrp);
  w.townColliders.push({ minX: rx - 9.8, maxX: rx + 9.8, minZ: rz - 9.8, maxZ: rz + 9.8 });

  // Iconic Highway Supermall Billboard right beside East Maligaya Rotonda (Google AI Supermall Artwork!)
  const bbGrp = new THREE.Group();
  bbGrp.position.set(118, 0, -14);
  bbGrp.rotation.y = -0.35;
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
  // 2. 12 EVERYDAY AUTHENTIC FILIPINO COMMERCIAL SHOPS (CLEANLY CLEARED OF RIVER & ROADS!)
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
    // Awning support poles + cozy front potted plants!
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
    const rPad = Math.max(bw, d) * 0.52;
    w.townColliders.push({ minX: x - rPad, maxX: x + rPad, minZ: z - rPad, maxZ: z + rPad });
  };

  const scenicShops = [
    { x: 162, z: -12, rotY: 0.26,  w: 8.6, h: 4.8, wallHex: '#e0f2fe', roofHex: '#0284c7', title: 'AQUA-MALIGAYA', sub: 'WATER REFILLING • ₱25/GALLON • FREE DELIVERY', bg1: '#0284c7', bg2: '#0f172a', acc: '#7dd3fc' },
    { x: 184, z: -22, rotY: 0.14,  w: 8.8, h: 4.5, wallHex: '#fef08a', roofHex: '#b91c1c', title: 'KUYA JUN VULCANIZING', sub: '24 HRS • HANGIN • PATCH • TIRE REPAIR', bg1: '#b91c1c', bg2: '#1e293b', acc: '#fde047' },
    { x: 206, z: -18, rotY: -0.22, w: 9.2, h: 4.6, wallHex: '#dbeafe', roofHex: '#1d4ed8', title: 'MALIGAYA FOAM CARWASH', sub: 'MOTOR ₱70 • KOTSE ₱150 • UNDERWASH', bg1: '#1d4ed8', bg2: '#0c4a6e', acc: '#facc15' },
    { x: 170, z: 14,  rotY: -1.12, w: 8.2, h: 5.0, wallHex: '#fce7f3', roofHex: '#db2777', title: 'LABA-MAX LAUNDRY', sub: 'WASH • DRY • FOLD • ₱165 PER LOAD!', bg1: '#0d9488', bg2: '#be185d', acc: '#fef08a' },
    // Santos Hardware cleanly relocated north of East River bend (zero river overlap!)
    { x: 178, z: 27,  rotY: -1.25, w: 9.4, h: 5.2, wallHex: '#ffedd5', roofHex: '#c2410c', title: 'SANTOS HARDWARE', sub: 'SEMENTO • YERO • PINTURA • LUMBER', bg1: '#c2410c', bg2: '#1e293b', acc: '#fde047' },
    { x: 172, z: 74,  rotY: -1.30, w: 8.6, h: 4.8, wallHex: '#dcfce7', roofHex: '#15803d', title: 'BOTIKA NG BAYAN', sub: 'GENERIC GAMOT • VITAMINS • 24/7 OPEN', bg1: '#15803d', bg2: '#064e3b', acc: '#fef08a' },
    { x: 186, z: 92,  rotY: -0.82, w: 8.4, h: 4.6, wallHex: '#fee2e2', roofHex: '#dc2626', title: "TITO'S LECHON MANOK", sub: 'MAINIT! WHOLE ₱295 • LIEMPO • ATSARA', bg1: '#991b1b', bg2: '#451a03', acc: '#facc15' },
    { x: 122, z: 92,  rotY: 0.08,  w: 8.2, h: 4.6, wallHex: '#fef3c7', roofHex: '#b91c1c', title: 'ALING NENA EAST BRANCH', sub: 'SARI-SARI • LOAD • YELO • SOFTDRINKS', bg1: '#b91c1c', bg2: '#1d4ed8', acc: '#fde047', aiSign: 'sarisari' },
    { x: 54,  z: 126, rotY: 3.04,  w: 8.6, h: 4.7, wallHex: '#e2e8f0', roofHex: '#1e3a8a', title: 'MANG ERNING BARBERSHOP', sub: 'GUPIT ₱60 • AHIT • HOT TOWEL • MASSAGE', bg1: '#1e3a8a', bg2: '#b91c1c', acc: '#fde047' },
    { x: -54, z: 126, rotY: -3.02, w: 8.6, h: 4.7, wallHex: '#fef3c7', roofHex: '#991b1b', title: 'ALING TESS PARES MAMI', sub: 'BEEF PARES ₱75 • GOTO • TOKWA • SIOPAO', bg1: '#7f1d1d', bg2: '#1e293b', acc: '#fde047' },
    { x: -136, z: 32, rotY: 1.38,  w: 8.4, h: 4.8, wallHex: '#e0f2fe', roofHex: '#0369a1', title: 'MALIGAYA DENTAL CLINIC', sub: 'CHECK-UP • CLEANING • BRACES • OPTICAL', bg1: '#0369a1', bg2: '#0f172a', acc: '#bae6fd' },
    { x: -176, z: 4,  rotY: 0.22,  w: 8.4, h: 4.6, wallHex: '#fef3c7', roofHex: '#b91c1c', title: 'SARI-SARI WEST CORNER', sub: 'LOAD • YELO • CHICHIRYA • COLD DRINKS', bg1: '#b91c1c', bg2: '#1d4ed8', acc: '#fde047', aiSign: 'sarisari' }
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

  // Classic Filipino Curved-Roof Barangay Covered Court in West Subdivision (x = -182, z = -10)
  const covGrp = new THREE.Group();
  covGrp.position.set(-182, 0, -10);
  covGrp.rotation.y = 0.28;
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

  // 4 Filipino Roadside Waiting Sheds (Silungan) along curved avenues!
  [[112, -2, 0.4], [156, 66, -1.45], [-146, 36, 1.5], [26, 118, Math.PI]].forEach(([sx, sz, srot]) => {
    const sg = new THREE.Group();
    sg.position.set(sx, 0, sz); sg.rotation.y = srot;
    const sRoof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.20, 2.2), new THREE.MeshLambertMaterial({ color: 0x0284c7 })); sRoof.position.y = 2.85;
    [-1.9, 1.9].forEach(px => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.8, 6), awningPoleM); p.position.set(px, 1.4, -0.75); sg.add(p); });
    const sBench = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.45, 0.72), concreteM); sBench.position.set(0, 0.25, -0.55);
    const sBack = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.6, 0.16), new THREE.MeshLambertMaterial({ color: 0xfef3c7 })); sBack.position.set(0, 1.4, -0.95);
    const sHdr = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 0.52), new THREE.MeshBasicMaterial({ map: makeSignTexture('WAITING SHED · BAWAL MAGTAPON', '#0284c7', '#fde047', '#fff') }));
    sHdr.position.set(0, 2.86, 1.12);
    sg.add(sRoof, sBench, sBack, sHdr);
    expGrp.add(sg);
  });

  // -----------------------------------------------------------------------
  // 3. 32 DETAILED REAL FILIPINO HOMES & TOWNHOUSES (PITCHED ROOFS, PORCHES, FENCES & GARDENS!)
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
    [-196, 10, 0.35, 9.5, 6.2, 7.6, true],  [-212, 22, 0.85, 9.2, 5.0, 7.2, false],
    [-216, 46, 1.48, 10.2, 7.4, 7.8, true], [-212, 70, 2.15, 9.4, 5.2, 7.4, false],
    [-196, 86, 2.68, 9.8, 6.8, 7.6, true],  [-176, 98, 2.95, 9.2, 5.2, 7.4, false],
    [-184, 42, -1.2, 8.8, 4.9, 7.0, false], [-182, 62, -0.5, 9.4, 6.0, 7.2, true],
    [-162, 68, 1.55, 9.6, 6.6, 7.4, true],  [-128, 76, -0.15, 10.0, 6.2, 7.6, true],
    [-124, 92, 0.22, 9.2, 5.0, 7.2, false], [-146, 128, 3.05, 10.5, 7.2, 7.8, true],
    [-112, 126, 2.92, 10.8, 7.6, 8.0, true],[-82, 122, -2.98, 9.6, 5.4, 7.4, false],
    [-26, 128, 3.08, 11.2, 7.8, 8.2, true], [26, 130, -3.02, 10.4, 7.0, 7.8, true],
    [82, 122, 2.94, 9.8, 5.4, 7.5, false],  [114, 128, -2.86, 11.0, 7.6, 8.2, true],
    [146, 130, -2.65, 10.0, 6.4, 7.6, true],[178, 132, -2.42, 9.6, 5.2, 7.4, false],
    [154, -26, 0.30, 10.2, 7.4, 7.8, true], [196, 8, -0.35, 9.6, 5.4, 7.4, false],
    [214, 16, -1.25, 10.4, 7.2, 7.8, true], [210, 28, -1.52, 9.8, 5.4, 7.4, false],
    [206, 66, -1.65, 10.6, 7.6, 8.0, true], [208, 92, -2.10, 9.6, 5.8, 7.6, false],
    [192, 68, 1.40, 9.0, 5.0, 7.2, false],  [130, 72, 1.48, 9.8, 6.4, 7.6, true],
    [118, 36, 0.88, 9.2, 5.2, 7.2, false],  [134, -24, 0.12, 9.6, 6.0, 7.4, true],
    [-124, -26, -0.18, 9.8, 6.6, 7.6, true],[-154, -24, -0.34, 10.2, 5.4, 7.4, false]
  ];

  angledHouses.forEach(([hx, hz, rot, bw, bh, bd, isTwoStory], hi) => {
    const wc = wallPalette[hi % wallPalette.length];
    const rc = roofPalette[(hi * 3 + 1) % roofPalette.length];
    const fx = Math.sin(rot), fz = Math.cos(rot);
    const rxv = Math.cos(rot), rzv = -Math.sin(rot);

    houseBatch.add('plinth', [hx, 0.12, hz], [0, rot, 0], [bw, 1, bd]);
    houseBatch.add('wall',   [hx, bh / 2 + 0.16, hz], [0, rot, 0], [bw, bh, bd], wc);
    houseBatch.add('eave',   [hx, bh + 0.22, hz], [0, rot, 0], [bw, 1, bd]);
    // REAL pitched Filipino hip roofs on EVERY home (tall 2-story gets slightly sleeker hip + water tank!)
    const rfH = isTwoStory ? 2.4 : 2.9;
    houseBatch.add('roof',   [hx, bh + 0.25 + rfH * 0.45, hz], [0, rot + Math.PI / 4, 0], [bw * 1.15, rfH * 2.1, bd * 1.15], rc);
    if (isTwoStory && hi % 2 === 0) {
      houseBatch.add('tank', [hx - fx * (bd * 0.34) + rxv * (bw * 0.32), bh + 0.72, hz - fz * (bd * 0.34) + rzv * (bw * 0.32)]);
    }

    // Wooden Front Door + Porch Canopy + Hollow-Block Front Fence!
    const frontX = hx + fx * (bd * 0.50), frontZ = hz + fz * (bd * 0.50);
    houseBatch.add('door',  [frontX + fx * 0.06, 1.32, frontZ + fz * 0.06], [0, rot, 0]);
    houseBatch.add('porch', [frontX + fx * 0.72, 2.75, frontZ + fz * 0.72], [0.16, rot, 0]);
    houseBatch.add('fence', [frontX + fx * 1.85, 0.48, frontZ + fz * 1.85], [0, rot, 0], [bw, 1, 1]);

    // Shuttered Framed Windows + Sun Visors (Left & Right, Ground + 2nd Floor!)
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
    // Lush front-yard flowering garden bushes!
    houseBatch.add('garden', [frontX + fx * 1.15 - rxv * (bw * 0.36), 0.58, frontZ + fz * 1.15 - rzv * (bw * 0.36)], null, [1.0, 0.8, 1.0], gardenPalette[hi % gardenPalette.length]);
    houseBatch.add('garden', [frontX + fx * 1.15 + rxv * (bw * 0.36), 0.52, frontZ + fz * 1.15 + rzv * (bw * 0.36)], null, [0.9, 0.72, 0.9], gardenPalette[(hi + 2) % gardenPalette.length]);

    const rPad = Math.max(bw, bd) * 0.50;
    w.townColliders.push({ minX: hx - rPad, maxX: hx + rPad, minZ: hz - rPad, maxZ: hz + rPad });
  });
  houseBatch.build();

  // -----------------------------------------------------------------------
  // 4. LIVING STREETLIFE VIGNETTES (BANDERITAS, PARKED TRIKES, BENCHES + SITTING NEIGHBORS, STREETFOOD CARTS!)
  // -----------------------------------------------------------------------
  // 4a. Festive Overhead Fiesta Banderitas across East Rotonda, West Paseo & Avenida Rizal!
  const wireM = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  const flagCols = [0xe63946, 0xffd166, 0x2a9d8f, 0x4dabf7, 0xf77f00];
  const flagGeo = new THREE.ConeGeometry(0.30, 0.62, 3);
  const flagMats = flagCols.map(c => applyWindShader(new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }), 'flag'));
  [
    [116, -6, 124, 6], [156, 2, 166, 12], [-148, 2, -138, 14],
    [-156, 22, -142, 24], [-18, 110, 18, 110], [140, 32, 158, 34]
  ].forEach(([x1, z1, x2, z2], bi) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const wire = new THREE.Mesh(new THREE.BoxGeometry(len, 0.04, 0.04), wireM);
    wire.position.set((x1 + x2) / 2, 6.2, (z1 + z2) / 2);
    wire.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    expGrp.add(wire);
    for (let k = 1; k <= 7; k++) {
      const f = k / 8;
      const fl = new THREE.Mesh(flagGeo, flagMats[(k + bi) % flagMats.length]);
      fl.position.set(x1 + (x2 - x1) * f, 5.95 - Math.sin(f * Math.PI) * 0.45, z1 + (z2 - z1) * f);
      fl.rotation.x = Math.PI;
      expGrp.add(fl);
    }
  });

  // 4b. 6 Parked Neighborhood Tricycles + 4 Streetfood/Buko Umbrellas!
  [
    [156, -6, 0.4, 0x0284c7, 0xfacc15], [166, 22, -1.2, 0xdc2626, 0xf8fafc],
    [-126, 24, 1.3, 0x16a34a, 0xfde047], [-170, 10, 0.2, 0x7e22ce, 0xfacc15],
    [46, 119, 3.0, 0xea580c, 0xfef08a], [-46, 119, -3.0, 0x0284c7, 0xf8fafc]
  ].forEach(([px, pz, prot, c1, c2]) => {
    const tk = buildCompactVehicle('tricycle', c1, c2);
    tk.position.set(px, 0, pz); tk.rotation.y = prot;
    expGrp.add(tk);
  });

  const umbCols = [0xef4444, 0x0284c7, 0xf59e0b, 0x16a34a];
  [[118, 28], [160, 22], [-126, 6], [12, 122]].forEach(([ux, uz], ui) => {
    const ug = new THREE.Group(); ug.position.set(ux, 0, uz);
    const cart = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.95, 0.95), new THREE.MeshLambertMaterial({ color: 0x92400e })); cart.position.y = 0.58;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 5), awningPoleM); pole.position.y = 1.4;
    const top = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.62, 8), new THREE.MeshLambertMaterial({ color: umbCols[ui % 4] })); top.position.y = 2.72;
    const vendor = buildVoxelPerson({ shirt: umbCols[(ui + 1) % 4], pants: 0x1e293b, skin: 0xc68642 });
    vendor.position.set(0, 0, -0.85);
    ug.add(cart, pole, top, vendor);
    expGrp.add(ug);
  });

  // 4c. 8 Wooden Sidewalk Benches with Sitting Neighbors Chatting (cleanly outside Rotonda asphalt lane!)
  const benchW = new THREE.MeshLambertMaterial({ color: 0x92400e });
  const benchL = new THREE.MeshLambertMaterial({ color: 0x334155 });
  [
    [116.5, 11.5, 1.5, 0x38bdf8], [159.5, 14, -1.5, 0xf472b6], [138, -9.8, 0.0, 0xfacc15], [132, 33.8, Math.PI, 0x4ade80],
    [-124, 14, -0.4, 0xfb923c], [-138, 22, 1.3, 0xc084fc], [-6, 122, Math.PI, 0x38bdf8], [62, 118, Math.PI, 0xef4444]
  ].forEach(([bx, bz, brot, scol], bi) => {
    const bg = new THREE.Group(); bg.position.set(bx, 0, bz); bg.rotation.y = brot;
    const st = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.72), benchW); st.position.y = 0.52;
    const bk = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.52, 0.12), benchW); bk.position.set(0, 0.84, -0.30);
    [-0.9, 0.9].forEach(lx => { const lg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.62), benchL); lg.position.set(lx, 0.26, 0); bg.add(lg); });
    const sitter = buildVoxelPerson({ shirt: scol, pants: 0x1e293b, skin: bi % 2 ? 0xd49a6a : 0xb5743c });
    sitter.position.set(bi % 2 ? -0.4 : 0.4, 0.22, 0.12);
    bg.add(st, bk, sitter);
    expGrp.add(bg);
  });

  // -----------------------------------------------------------------------
  // 5. 95+ ORGANIC SCATTERED TROPICAL TREES & GROVES (STRICT ROAD/ROTONDA CLEARANCE!)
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
  for (let tries = 0; tries < 480 && placedTrees < 98; tries++) {
    const zone = tries % 4;
    let tx, tz;
    if (zone === 0) { tx = -220 + rng() * 110; tz = -34 + rng() * 165; }
    else if (zone === 1) { tx = 105 + rng() * 115; tz = -34 + rng() * 165; }
    else if (zone === 2) { tx = -195 + rng() * 390; tz = 94 + rng() * 48; }
    else { tx = -185 + rng() * 370; tz = -39 + rng() * 16; }

    if (Math.hypot(tx - rx, tz - rz) < 23.5) continue;
    if (Math.abs(tz - getRiverCenterZ(tx)) < getRiverHalfWidth(tx) + 3.8) continue;
    if (Math.abs(tx) < 98 && tz > -28 && tz < 92) continue;
    let onRoad = false;
    for (let ci = 0; ci < roadCurves.length && !onRoad; ci++) {
      const rc = roadCurves[ci];
      for (let s = 0; s <= 16; s++) {
        const pt = rc.curve.getPoint(s / 16);
        if (Math.hypot(tx - pt.x, tz - pt.z) < rc.width * 0.78 + 2.6) { onRoad = true; break; }
      }
    }
    if (onRoad) continue;
    let hitCol = false;
    for (let ci = 0; ci < w.townColliders.length; ci++) {
      const c = w.townColliders[ci];
      if (tx > c.minX - 2.4 && tx < c.maxX + 2.4 && tz > c.minZ - 2.4 && tz < c.maxZ + 2.4) { hitCol = true; break; }
    }
    if (hitCol) continue;

    const sc = 0.82 + rng() * 0.56;
    treeBatch.add('shadow', [tx, 0.03, tz], [-Math.PI / 2, 0, 0], [sc, sc, 1]);
    treeBatch.add('trunk',  [tx, 1.9 * sc, tz], [0, rng() * 6, (rng() - 0.5) * 0.1], [sc, sc, sc]);
    treeBatch.add('canopy', [tx, 4.4 * sc, tz], [0, rng() * 6, 0], [sc * 1.15, sc * 0.85, sc * 1.15], treeCols[placedTrees % treeCols.length]);
    treeBatch.add('canopy', [tx + 0.9 * sc, 3.9 * sc, tz - 0.6 * sc], null, [sc * 0.78, sc * 0.72, sc * 0.78], treeCols[(placedTrees + 2) % treeCols.length]);
    placedTrees++;
  }
  treeBatch.build();

  // -----------------------------------------------------------------------
  // 6. 20 EXTRA STREETLAMPS SHARING REFINED SOFT-GLOW MATERIALS (ALL 74 FADE TOGETHER!)
  // -----------------------------------------------------------------------
  const poleM = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const coneGeo = new THREE.ConeGeometry(3.6, 7.6, 10, 1, true);
  const coneMat = w.lampConeMat || new THREE.MeshBasicMaterial({ color: 0xffd896, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const poolGeo = new THREE.CircleGeometry(5.2, 12);
  const poolMat = w.lampPoolMat || new THREE.MeshBasicMaterial({ color: 0xffe49e, transparent: true, opacity: 0.18, depthWrite: false });
  const expLampBulbM = new THREE.MeshBasicMaterial({ color: 0xfff3bf });
  w.lampBulbMaterials.push(expLampBulbM);

  [
    [rx - 19.6, rz], [rx + 19.6, rz], [rx, rz - 19.6], [rx, rz + 19.6],
    [168, -4], [194, -14], [164, 58], [160, 82], [186, 104],
    [-162, 106], [-118, 104], [-68, 100], [-22, 110], [22, 110], [68, 100], [118, 104],
    [-124, -10], [-150, 18], [-152, 66], [-192, 30]
  ].forEach(([lx, lz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7.6, 6), poleM); pole.position.set(lx, 3.8, lz);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.26, 0.45), expLampBulbM); bulb.position.set(lx, 7.65, lz);
    const cone = new THREE.Mesh(coneGeo, coneMat); cone.position.set(lx, 3.8, lz); cone.visible = false;
    const pool = new THREE.Mesh(poolGeo, poolMat); pool.rotation.x = -Math.PI / 2; pool.position.set(lx, 0.045, lz); pool.visible = false;
    expGrp.add(pole, bulb, cone, pool);
    w.lampCones.push(cone);
    w.lampGroundPools.push(pool);
  });

  // -----------------------------------------------------------------------
  // 7. 8 LIVE MOVING CURVED-ROAD VEHICLES (JEEPNEYS, TRICYCLES & SEDANS CRUISING THE 2X CITY!)
  // -----------------------------------------------------------------------
  w.expansionTraffic = [];
  const findCurve = (id) => roadCurves.find(r => r.id === id);
  const trafficSpecs = [
    // 2 vehicles orbiting East Maligaya Rotonda smoothly!
    { orbit: { cx: rx, cz: rz, rad: 14.5, ang: 0.4, spd: 0.44 }, kind: 'jeepney',  c1: 0xdc2626, c2: 0xfacc15 },
    { orbit: { cx: rx, cz: rz, rad: 14.5, ang: 3.5, spd: 0.44 }, kind: 'tricycle', c1: 0x0284c7, c2: 0xfde047 },
    // 2 vehicles sweeping Avenida Rizal South Blvd!
    { curveId: 'avenida_rizal', t: 0.12, dir: 1,  spd: 12.5, lane: 1.9,  kind: 'jeepney',  c1: 0x16a34a, c2: 0xfde047 },
    { curveId: 'avenida_rizal', t: 0.78, dir: -1, spd: 13.8, lane: -1.9, kind: 'sedan',    c1: 0xe2e8f0, c2: 0x334155 },
    // 2 vehicles cruising West Paseo del Rio!
    { curveId: 'west_paseo',    t: 0.25, dir: 1,  spd: 10.2, lane: 1.7,  kind: 'tricycle', c1: 0xea580c, c2: 0xfef08a },
    { curveId: 'west_paseo',    t: 0.74, dir: -1, spd: 11.4, lane: -1.7, kind: 'sedan',    c1: 0x2563eb, c2: 0x93c5fd },
    // 2 vehicles cruising East Bypass & Kalye Mabini!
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
  // 8. 40 LIVING NEIGHBORHOOD NPCS STROLLING, JOGGING & EXPLORING THE 2X CITY!
  // -----------------------------------------------------------------------
  const shirts = [0x38bdf8, 0xf472b6, 0xfacc15, 0x4ade80, 0xfb923c, 0xc084fc, 0xf8fafc, 0xef4444];
  const pants  = [0x1e293b, 0x334155, 0x1d4ed8, 0x451a03];
  const skins  = [0xc68642, 0xd49a6a, 0xb5743c, 0xbc7d42];
  w.splineWalkers = [];

  // 26 curved-road strollers walking smoothly along all curved sidewalks!
  roadCurves.forEach((rc, rci) => {
    const countHere = rci < 7 ? 3 : 2;
    for (let k = 0; k < countHere; k++) {
      const idx = w.splineWalkers.length;
      const npc = buildVoxelPerson({
        shirt: shirts[idx % shirts.length],
        pants: pants[idx % pants.length],
        skin: skins[idx % skins.length]
      });
      const sideOff = (k % 2 === 0 ? 1 : -1) * (rc.width * 0.5 + 1.05);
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

  // 14 Rotonda joggers, Sto. Niño Chapel & Avenida Rizal walkers!
  for (let i = 0; i < 14; i++) {
    const isChapel = i >= 8;
    const cx = isChapel ? -132 : rx;
    const cz = isChapel ? 12 : rz;
    const rad = isChapel ? (8.6 + (i % 3) * 1.4) : (19.6 + (i % 2) * 1.3);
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
