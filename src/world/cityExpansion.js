// =========================================================================
// 2X ORGANIC LIVING FILIPINO CITY EXPANSION
// - Curved Spline Avenues, East Maligaya Rotonda Monument & Cul-de-Sacs
// - Meandering Curved Ilog Maligaya River + 7 Bridges + Bangkas + Bamboo
// - 45+ Angled Realistic Filipino Shops, Townhouses, Apartments & Chapel
// - 90+ Organic Scattered Trees + 28 Extra Living NPCs + 20 Streetlamps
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

function createRoadRibbonMesh(pts2D, width, y, mat, segsPerSpan = 10) {
  const vecs = pts2D.map(([x, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(vecs);
  const steps = Math.max(12, (pts2D.length - 1) * segsPerSpan);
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
    // Perpendicular horizontal normal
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

export function buildCurvedRiverAndBridges(w, sharedWaterMat) {
  const grp = new THREE.Group();
  const xMin = -238, xMax = 238, segs = 128;

  // 1. Curved Animated GLSL River Surface Ribbon (Ilog Maligaya!)
  const wPos = [], wNorm = [], wUv = [], wIdx = [];
  const bPos = [], bNorm = [], bIdx = [];
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const x = xMin + (xMax - xMin) * f;
    const cz = getRiverCenterZ(x);
    const hw = getRiverHalfWidth(x);
    wPos.push(x, 0.06, cz - hw, x, 0.06, cz + hw);
    wNorm.push(0, 1, 0, 0, 1, 0);
    wUv.push(f * 36, 0, f * 36, 1);

    // Submerged curved riverbed floor underneath so wading shows real water depth!
    bPos.push(x, -0.52, cz - hw - 0.5, x, -0.52, cz + hw + 0.5);
    bNorm.push(0, 1, 0, 0, 1, 0);
    if (i < segs) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      wIdx.push(a, b, c, b, d, c);
      bIdx.push(a, b, c, b, d, c);
    }
  }
  const waterGeo = new THREE.BufferGeometry();
  waterGeo.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3));
  waterGeo.setAttribute('normal', new THREE.Float32BufferAttribute(wNorm, 3));
  waterGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wUv, 2));
  waterGeo.setIndex(wIdx);
  if (sharedWaterMat) sharedWaterMat.side = THREE.DoubleSide;
  const riverMesh = new THREE.Mesh(waterGeo, sharedWaterMat);
  grp.add(riverMesh);
  w.maligayaCreekMesh = riverMesh;

  const bedGeo = new THREE.BufferGeometry();
  bedGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
  bedGeo.setAttribute('normal', new THREE.Float32BufferAttribute(bNorm, 3));
  bedGeo.setIndex(bIdx);
  const bedMesh = new THREE.Mesh(bedGeo, new THREE.MeshLambertMaterial({ color: 0x164e63 }));
  grp.add(bedMesh);

  // 2. Curved Stone Riprap Embankments, Bamboo Groves & Riverbank Boulders (Instanced!)
  const rivBatch = new InstancedBatcher(grp);
  const stoneM = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const sandM = new THREE.MeshLambertMaterial({ color: 0x9ca3af });
  const bambooPoleM = new THREE.MeshLambertMaterial({ color: 0x65a30d });
  const bambooLeafM = applyWindShader(new THREE.MeshLambertMaterial({ color: 0x16a34a }), 'pine');
  const rockM = new THREE.MeshLambertMaterial({ color: 0x475569 });

  rivBatch
    .define('bank',    new THREE.BoxGeometry(4.2, 0.36, 0.85), stoneM)
    .define('shore',   new THREE.BoxGeometry(4.2, 0.14, 1.45), sandM)
    .define('bamPole', new THREE.CylinderGeometry(0.08, 0.11, 4.8, 5), bambooPoleM)
    .define('bamTop',  new THREE.DodecahedronGeometry(1.15, 0), bambooLeafM)
    .define('rock',    new THREE.DodecahedronGeometry(0.55, 0), rockM);

  for (let x = -226; x <= 226; x += 4.0) {
    const nearBridge = RIVER_BRIDGES.some(br => Math.abs(x - br.x) < br.halfW + 1.8);
    if (nearBridge) continue;
    const cz = getRiverCenterZ(x);
    const czNext = getRiverCenterZ(x + 2.0);
    const slopeAng = -Math.atan2(czNext - cz, 2.0);
    const hw = getRiverHalfWidth(x);
    [-1, 1].forEach(side => {
      const bz = cz + side * (hw + 0.35);
      rivBatch.add('bank',  [x, 0.12, bz], [0, slopeAng, 0]);
      rivBatch.add('shore', [x, 0.05, cz + side * (hw + 0.95)], [0, slopeAng, 0]);
    });
    // Natural scattered bamboo clumps & mossy river boulders along bends
    const hVal = Math.abs(Math.sin(x * 12.7));
    if (hVal > 0.72 && Math.abs(x) > 24) {
      const side = (Math.floor(x) % 2 === 0) ? 1 : -1;
      const bmz = cz + side * (hw + 2.1 + (hVal - 0.72) * 4.5);
      for (let k = 0; k < 3; k++) {
        rivBatch.add('bamPole', [x + (k - 1) * 0.42, 2.3, bmz + (k % 2) * 0.32], [0.06 * (k - 1), 0, 0.08 * side]);
      }
      rivBatch.add('bamTop', [x, 4.9, bmz], null, [1.25, 0.9, 1.25]);
    } else if (hVal < 0.22) {
      const side = (Math.floor(x) % 2 === 0) ? -1 : 1;
      rivBatch.add('rock', [x, 0.16, cz + side * (hw - 0.1)], [hVal, hVal * 3, 0], [1.1, 0.6, 0.9]);
    }
  }
  rivBatch.build();

  // 3. 7 Grounded Arched Concrete & Wooden Bridges spanning Ilog Maligaya!
  const concDeckM = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const concRailM = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
  const woodDeckM = new THREE.MeshLambertMaterial({ color: 0x92400e });
  const woodRailM = new THREE.MeshLambertMaterial({ color: 0x78350f });
  const yellowCurbM = new THREE.MeshLambertMaterial({ color: 0xfacc15 });

  RIVER_BRIDGES.forEach((br) => {
    const cz = getRiverCenterZ(br.x);
    const span = getRiverHalfWidth(br.x) * 2 + 4.4;
    const bw = br.halfW * 2;
    const bg = new THREE.Group();
    bg.position.set(br.x, 0, cz);

    const deckM = br.vehicle ? concDeckM : woodDeckM;
    const railM = br.vehicle ? concRailM : woodRailM;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.32, span), deckM);
    deck.position.y = 0.22;
    deck.receiveShadow = true;
    bg.add(deck);

    // Side safety parapets + Filipino yellow/black painted bridge rails
    [-br.halfW + 0.22, br.halfW - 0.22].forEach(rx => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.92, span), railM);
      rail.position.set(rx, 0.72, 0);
      bg.add(rail);
      if (br.vehicle) {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, span + 0.1), yellowCurbM);
        trim.position.set(rx, 1.18, 0);
        bg.add(trim);
      }
      // End bridge piers grounded solidly into both embankments
      [-span / 2 + 0.4, span / 2 - 0.4].forEach(rz => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.45, 0.55), railM);
        post.position.set(rx, 0.72, rz);
        bg.add(post);
      });
    });
    // Subtle bridge centerline dashes for vehicular bridges
    if (br.vehicle) {
      const dashM = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      for (let dz = -span / 2 + 1.2; dz < span / 2 - 0.8; dz += 2.2) {
        const d = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 1.1), dashM);
        d.position.set(0, 0.39, dz);
        bg.add(d);
      }
    }
    grp.add(bg);
  });

  // 4. 4 Docked Wooden Filipino Bangka Outrigger Boats bobbing gently on Ilog Maligaya!
  const hullM = new THREE.MeshLambertMaterial({ color: 0x0284c7 });
  const hullTrimM = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
  const katigM = new THREE.MeshLambertMaterial({ color: 0xd97706 });
  w.riverBangkas = [];
  [-176, -118, 118, 182].forEach((bx, bi) => {
    const cz = getRiverCenterZ(bx);
    const bk = new THREE.Group();
    bk.position.set(bx, 0.16, cz + (bi % 2 === 0 ? -0.6 : 0.6));
    bk.rotation.y = (bi % 2 === 0 ? 0.18 : -0.22);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.42, 0.92), bi % 2 === 0 ? hullM : new THREE.MeshLambertMaterial({ color: 0xdc2626 }));
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.12, 0.96), hullTrimM); stripe.position.y = 0.14;
    const prow1 = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.9, 4), hullTrimM); prow1.rotation.z = -Math.PI / 2; prow1.position.x = 2.1;
    const prow2 = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.9, 4), hullTrimM); prow2.rotation.z = Math.PI / 2; prow2.position.x = -2.1;
    // Bamboo Katig outriggers!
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
  // 1. CURVED SPLINE ROADS, SIDEWALKS & EAST MALIGAYA ROTONDA ROUNDABOUT!
  // -----------------------------------------------------------------------
  const roadMat = new THREE.MeshLambertMaterial({ color: 0x2c3244, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const sidewalkMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8, side: THREE.DoubleSide });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });

  const roadCurves = [];
  CURVED_ROAD_SPLINES.forEach((sp) => {
    // Raised sidewalk apron underneath curved asphalt
    const sw = createRoadRibbonMesh(sp.pts, sp.width + 3.2, 0.03, sidewalkMat, 10);
    expGrp.add(sw.mesh);
    // Smooth curved asphalt surface
    const rd = createRoadRibbonMesh(sp.pts, sp.width, 0.10, roadMat, 10);
    expGrp.add(rd.mesh);
    roadCurves.push({ id: sp.id, curve: rd.curve, width: sp.width });

    // Dashed Filipino yellow centerline markings following the exact spline tangent!
    const len = rd.curve.getLength();
    const dashCnt = Math.floor(len / 4.2);
    for (let i = 1; i < dashCnt; i++) {
      const t = i / dashCnt;
      const pt = rd.curve.getPoint(t);
      const tan = rd.curve.getTangent(t);
      const dm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 1.85), dashMat);
      dm.position.set(pt.x, 0.13, pt.z);
      dm.rotation.y = Math.atan2(tan.x, tan.z);
      expGrp.add(dm);
    }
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
  // Central Landscaped Rotonda Island + Yellow/Black Philippine Curbs
  const rotLawn = new THREE.Mesh(new THREE.CylinderGeometry(10.1, 10.3, 0.34, 32), new THREE.MeshLambertMaterial({ color: 0x3b8c47 }));
  rotLawn.position.y = 0.17;
  const rotCurb = new THREE.Mesh(new THREE.TorusGeometry(10.15, 0.22, 8, 36), new THREE.MeshLambertMaterial({ color: 0xfacc15 }));
  rotCurb.rotation.x = Math.PI / 2; rotCurb.position.y = 0.26;
  // Iconic Philippine Heritage Sun Obelisk Monument in center!
  const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.0, 0.85, 8), new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })); ped1.position.y = 0.65;
  const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 1.2, 8), new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })); ped2.position.y = 1.65;
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.15, 7.6, 4), new THREE.MeshLambertMaterial({ color: 0xf8fafc }));
  obelisk.position.y = 6.0; obelisk.rotation.y = Math.PI / 4; obelisk.castShadow = true;
  const sunOrb = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  sunOrb.position.y = 10.6;
  const rotPlaque = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.1), new THREE.MeshBasicMaterial({ map: makeSignTexture('MALIGAYA ROTONDA · EST. 1968', '#0f172a', '#fde047', '#38bdf8'), side: THREE.DoubleSide }));
  rotPlaque.position.set(-2.55, 1.65, 0); rotPlaque.rotation.y = -Math.PI / 2;
  rotGrp.add(rotApron, rotRoad, rotDash, rotLawn, rotCurb, ped1, ped2, obelisk, sunOrb, rotPlaque);

  // Bougainvillea planters & curved stone benches on the Rotonda Island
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
  // 2. AUTHENTIC EVERYDAY FILIPINO COMMERCIAL SHOPS (ANGLED ALONG CURVES!)
  // -----------------------------------------------------------------------
  const concreteM = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const winGlowM = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  const doorWoodM = new THREE.MeshLambertMaterial({ color: 0x5c3a21 });
  const awningPoleM = new THREE.MeshLambertMaterial({ color: 0x334155 });

  const addPinoyShop = ({ x, z, rotY = 0, w: bw = 8.4, h = 4.6, d = 6.6, wallHex = '#fef3c7', roofHex = '#0284c7', title, sub, bg1, bg2, acc, aiSign = null }) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const wm = new THREE.MeshLambertMaterial({ map: makeWallTex(wallHex, '#cbd5e1') });
    const rm = new THREE.MeshLambertMaterial({ map: makeRoofTex(roofHex, '#0f172a') });
    const body = new THREE.Mesh(new THREE.BoxGeometry(bw, h, d), wm);
    body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.9, 0.42, d + 1.0), rm);
    roof.position.y = h + 0.22;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.4, 0.16, 1.9), rm);
    canopy.position.set(0, 3.1, d / 2 + 0.85); canopy.rotation.x = 0.20;
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.3, 0.12), doorWoodM);
    door.position.set(0, 1.15, d / 2 + 0.04);
    [-bw * 0.30, bw * 0.30].forEach(wx => {
      const wn = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), winGlowM);
      wn.position.set(wx, 2.0, d / 2 + 0.06); g.add(wn);
    });
    const signTex = aiSign
      ? loadAiSignTexture(aiSign, title, bg1, acc, bg2)
      : makePinoyTarpTexture(title, sub, bg1, bg2, acc);
    const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(bw - 0.6, 6.8), 2.05), new THREE.MeshBasicMaterial({ map: signTex }));
    signBoard.position.set(0, h - 0.55, d / 2 + 0.10);
    g.add(body, roof, canopy, door, signBoard);
    expGrp.add(g);
    // Conservative bounding collider accounting for rotation
    const rPad = Math.max(bw, d) * 0.52;
    w.townColliders.push({ minX: x - rPad, maxX: x + rPad, minZ: z - rPad, maxZ: z + rPad });
  };

  // Everyday Authentic Filipino Shops hugging East Rotonda, Kalye Mabini, West Paseo & Avenida Rizal!
  const scenicShops = [
    { x: 162, z: -12, rotY: 0.26,  w: 8.6, h: 4.8, wallHex: '#e0f2fe', roofHex: '#0284c7', title: 'AQUA-MALIGAYA', sub: 'WATER REFILLING • ₱25/GALLON • FREE DELIVERY', bg1: '#0284c7', bg2: '#0f172a', acc: '#7dd3fc' },
    { x: 184, z: -22, rotY: 0.14,  w: 8.8, h: 4.5, wallHex: '#fef08a', roofHex: '#b91c1c', title: 'KUYA JUN VULCANIZING', sub: '24 HRS • HANGIN • PATCH • TIRE REPAIR', bg1: '#b91c1c', bg2: '#1e293b', acc: '#fde047' },
    { x: 206, z: -18, rotY: -0.22, w: 9.2, h: 4.6, wallHex: '#dbeafe', roofHex: '#1d4ed8', title: 'MALIGAYA FOAM CARWASH', sub: 'MOTOR ₱70 • KOTSE ₱150 • UNDERWASH', bg1: '#1d4ed8', bg2: '#0c4a6e', acc: '#facc15' },
    { x: 170, z: 18,  rotY: -1.12, w: 8.2, h: 5.0, wallHex: '#fce7f3', roofHex: '#db2777', title: 'LABA-MAX LAUNDRY', sub: 'WASH • DRY • FOLD • ₱165 PER LOAD!', bg1: '#0d9488', bg2: '#be185d', acc: '#fef08a' },
    { x: 172, z: 36,  rotY: -1.42, w: 9.4, h: 5.4, wallHex: '#ffedd5', roofHex: '#c2410c', title: 'SANTOS HARDWARE', sub: 'SEMENTO • YERO • PINTURA • LUMBER', bg1: '#c2410c', bg2: '#1e293b', acc: '#fde047' },
    { x: 168, z: 74,  rotY: -1.30, w: 8.6, h: 4.8, wallHex: '#dcfce7', roofHex: '#15803d', title: 'BOTIKA NG BAYAN', sub: 'GENERIC GAMOT • VITAMINS • 24/7 OPEN', bg1: '#15803d', bg2: '#064e3b', acc: '#fef08a' },
    { x: 184, z: 92,  rotY: -0.82, w: 8.4, h: 4.6, wallHex: '#fee2e2', roofHex: '#dc2626', title: "TITO'S LECHON MANOK", sub: 'MAINIT! WHOLE ₱295 • LIEMPO • ATSARA', bg1: '#991b1b', bg2: '#451a03', acc: '#facc15' },
    { x: 122, z: 92,  rotY: 0.08,  w: 8.2, h: 4.6, wallHex: '#fef3c7', roofHex: '#b91c1c', title: 'ALING NENA EAST BRANCH', sub: 'SARI-SARI • LOAD • YELO • SOFTDRINKS', bg1: '#b91c1c', bg2: '#1d4ed8', acc: '#fde047', aiSign: 'sarisari' },
    { x: 54,  z: 124, rotY: 3.04,  w: 8.6, h: 4.7, wallHex: '#e2e8f0', roofHex: '#1e3a8a', title: 'MANG ERNING BARBERSHOP', sub: 'GUPIT ₱60 • AHIT • HOT TOWEL • MASSAGE', bg1: '#1e3a8a', bg2: '#b91c1c', acc: '#fde047' },
    { x: -54, z: 124, rotY: -3.02, w: 8.6, h: 4.7, wallHex: '#fef3c7', roofHex: '#991b1b', title: 'ALING TESS PARES MAMI', sub: 'BEEF PARES ₱75 • GOTO • TOKWA • SIOPAO', bg1: '#7f1d1d', bg2: '#1e293b', acc: '#fde047' },
    { x: -138, z: 32, rotY: 1.38,  w: 8.4, h: 4.8, wallHex: '#e0f2fe', roofHex: '#0369a1', title: 'MALIGAYA DENTAL CLINIC', sub: 'CHECK-UP • CLEANING • BRACES • OPTICAL', bg1: '#0369a1', bg2: '#0f172a', acc: '#bae6fd' },
    { x: -176, z: 6,  rotY: 0.22,  w: 8.4, h: 4.6, wallHex: '#fef3c7', roofHex: '#b91c1c', title: 'SARI-SARI WEST CORNER', sub: 'LOAD • YELO • CHICHIRYA • COLD DRINKS', bg1: '#b91c1c', bg2: '#1d4ed8', acc: '#fde047', aiSign: 'sarisari' }
  ];
  scenicShops.forEach(addPinoyShop);

  // West Paseo Acacia Park & Sto. Niño Community Chapel (x = -132, z = 12!)
  const chapGrp = new THREE.Group();
  chapGrp.position.set(-132, 0, 12);
  chapGrp.rotation.y = -0.35;
  const chBody = new THREE.Mesh(new THREE.BoxGeometry(8.5, 5.2, 10.5), new THREE.MeshLambertMaterial({ color: 0xfef3c7 })); chBody.position.y = 2.6; chBody.castShadow = true;
  const chRoof = buildCleanGableRoof(8.5, 10.5, 2.4, new THREE.MeshLambertMaterial({ color: 0xfef3c7 }), new THREE.MeshLambertMaterial({ color: 0xb91c1c }));
  chRoof.position.y = 5.2;
  const chCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.1, 0.22), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); chCrossV.position.set(0, 8.6, 5.1);
  const chCrossH = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 0.22), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); chCrossH.position.set(0, 9.0, 5.1);
  const chSign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.3), new THREE.MeshBasicMaterial({ map: makeSignTexture('KAPILYA NG STO. NIÑO', '#1e293b', '#fde047', '#f59e0b') }));
  chSign.position.set(0, 4.4, 5.32);
  const chDoor = new THREE.Mesh(new THREE.BoxGeometry(2.0, 3.0, 0.16), doorWoodM); chDoor.position.set(0, 1.5, 5.26);
  chapGrp.add(chBody, chRoof, chCrossV, chCrossH, chSign, chDoor);
  expGrp.add(chapGrp);
  w.townColliders.push({ minX: -138, maxX: -126, minZ: 6, maxZ: 18 });

  // Classic Filipino Curved-Roof Barangay Covered Court in West Subdivision (x = -182, z = -10)
  const covGrp = new THREE.Group();
  covGrp.position.set(-182, 0, -10);
  covGrp.rotation.y = 0.28;
  const ccFloor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.14, 10), new THREE.MeshLambertMaterial({ color: 0x1d4ed8 })); ccFloor.position.y = 0.07;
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
  [[112, -2, 0.4], [156, 62, -1.45], [-146, 36, 1.5], [26, 118, Math.PI]].forEach(([sx, sz, srot]) => {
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
  // 3. 32+ ORGANIC ANGLED FILIPINO TOWNHOUSES, APARTMENTS & SCENIC HOMES (INSTANCED!)
  // -----------------------------------------------------------------------
  const houseBatch = new InstancedBatcher(expGrp);
  const whiteLam = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const darkTrimM = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const balconyRailM = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const glassM = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const tankM = new THREE.MeshLambertMaterial({ color: 0x0284c7 });

  houseBatch
    .define('wall',    new THREE.BoxGeometry(1, 1, 1), whiteLam, { castShadow: true, receiveShadow: true })
    .define('roof',    new THREE.ConeGeometry(0.76, 0.42, 4), whiteLam, { castShadow: true })
    .define('flatRf',  new THREE.BoxGeometry(1.06, 0.18, 1.06), darkTrimM)
    .define('win',     new THREE.BoxGeometry(0.20, 0.22, 0.06), glassM)
    .define('balc',    new THREE.BoxGeometry(0.55, 0.12, 0.25), balconyRailM)
    .define('tank',    new THREE.CylinderGeometry(0.45, 0.45, 0.95, 8), tankM);

  const wallPalette = [0xfef3c7, 0xdbeafe, 0xdcfce7, 0xffedd5, 0xfce7f3, 0xe2e8f0, 0xfde68a, 0xe0e7ff];
  const roofPalette = [0xb91c1c, 0x1d4ed8, 0x15803d, 0xc2410c, 0x475569, 0x9d174d];

  // Organic scattered & angled Filipino apartments + townhouses across West, East, and Avenida Rizal South!
  const angledHouses = [
    // West Subdivision Cul-de-Sac (angled naturally along curved road!)
    [-196, 10, 0.35, 9.5, 6.4, 7.6, true],  [-212, 22, 0.85, 9.2, 5.4, 7.2, false],
    [-216, 46, 1.48, 10.2, 8.2, 7.8, true], [-212, 70, 2.15, 9.4, 5.8, 7.4, false],
    [-196, 86, 2.68, 9.8, 7.2, 7.6, true],  [-176, 98, 2.95, 9.2, 5.5, 7.4, false],
    [-184, 42, -1.2, 8.8, 5.2, 7.0, false], [-182, 62, -0.5, 9.4, 6.2, 7.2, true],
    [-162, 68, 1.55, 9.6, 7.0, 7.4, true],  [-128, 76, -0.15, 10.0, 6.6, 7.6, true],
    [-124, 92, 0.22, 9.2, 5.4, 7.2, false], [-146, 128, 3.05, 10.5, 7.8, 7.8, true],
    // Avenida Rizal South Scenic District (varied setbacks, angles & multi-story apartments!)
    [-112, 124, 2.92, 10.8, 8.6, 8.0, true], [-82, 120, -2.98, 9.6, 6.0, 7.4, false],
    [-26, 128, 3.08, 11.2, 9.0, 8.2, true],  [26, 130, -3.02, 10.4, 7.6, 7.8, true],
    [82, 122, 2.94, 9.8, 6.2, 7.5, false],   [114, 128, -2.86, 11.0, 8.8, 8.2, true],
    [146, 130, -2.65, 10.0, 6.8, 7.6, true], [178, 132, -2.42, 9.6, 5.8, 7.4, false],
    // East Rotonda & Kalye Mabini Commercial-Residential Quarter
    [154, -26, 0.30, 10.2, 8.4, 7.8, true],  [196, 8, -0.35, 9.6, 6.2, 7.4, false],
    [214, 16, -1.25, 10.4, 7.8, 7.8, true],  [208, 40, -1.52, 9.8, 6.0, 7.4, false],
    [206, 66, -1.65, 10.6, 8.4, 8.0, true],  [208, 92, -2.10, 9.6, 6.4, 7.6, false],
    [192, 54, 1.40, 9.0, 5.4, 7.2, false],   [130, 72, 1.48, 9.8, 6.8, 7.6, true],
    [118, 36, 0.88, 9.2, 5.6, 7.2, false],   [134, -24, 0.12, 9.6, 6.4, 7.4, true],
    [-124, -26, -0.18, 9.8, 7.2, 7.6, true], [-154, -24, -0.34, 10.2, 6.0, 7.4, false]
  ];

  angledHouses.forEach(([hx, hz, rot, bw, bh, bd, isApt], hi) => {
    const wc = wallPalette[hi % wallPalette.length];
    const rc = roofPalette[(hi * 3 + 1) % roofPalette.length];
    houseBatch.add('wall', [hx, bh / 2, hz], [0, rot, 0], [bw, bh, bd], wc);
    if (isApt) {
      houseBatch.add('flatRf', [hx, bh + 0.09, hz], [0, rot, 0], [bw, 1, bd]);
      houseBatch.add('tank', [hx + Math.cos(rot) * (bw * 0.25), bh + 0.65, hz - Math.sin(rot) * (bw * 0.25)]);
    } else {
      houseBatch.add('roof', [hx, bh + bh * 0.18, hz], [0, rot + Math.PI / 4, 0], [bw * 1.12, bh * 0.85, bd * 1.12], rc);
    }
    // Front glowing windows rotated cleanly on facade
    const fx = Math.sin(rot) * (bd * 0.51), fz = Math.cos(rot) * (bd * 0.51);
    const rxv = Math.cos(rot) * (bw * 0.24), rzv = -Math.sin(rot) * (bw * 0.24);
    [-1, 1].forEach(side => {
      houseBatch.add('win', [hx + fx + rxv * side, 2.2, hz + fz + rzv * side], [0, rot, 0], [bw * 0.9, bh * 0.7, 1]);
      if (bh > 6.2) {
        houseBatch.add('win', [hx + fx + rxv * side, bh - 1.5, hz + fz + rzv * side], [0, rot, 0], [bw * 0.9, bh * 0.7, 1]);
      }
    });
    if (bh > 6.0) {
      houseBatch.add('balc', [hx + fx * 1.06, bh * 0.52, hz + fz * 1.06], [0, rot, 0], [bw * 0.85, 1, 2.8]);
    }
    const rPad = Math.max(bw, bd) * 0.50;
    w.townColliders.push({ minX: hx - rPad, maxX: hx + rPad, minZ: hz - rPad, maxZ: hz + rPad });
  });
  houseBatch.build();

  // -----------------------------------------------------------------------
  // 4. 95+ ORGANIC SCATTERED TROPICAL TREES & GROVES (ZERO GRID ROWS!)
  // -----------------------------------------------------------------------
  const treeBatch = new InstancedBatcher(expGrp);
  const trkM = new THREE.MeshLambertMaterial({ color: 0x5c4033 });
  const canM = applyWindShader(new THREE.MeshLambertMaterial({ color: 0xffffff }), 'pine');
  const shdM = new THREE.MeshBasicMaterial({ color: 0x090d1a, transparent: true, opacity: 0.24, depthWrite: false });
  treeBatch
    .define('trunk',  new THREE.CylinderGeometry(0.28, 0.44, 3.8, 6), trkM)
    .define('canopy', new THREE.DodecahedronGeometry(1.9, 1), canM, { castShadow: true })
    .define('shadow', new THREE.CircleGeometry(2.0, 10), shdM);

  const treeCols = [0x15803d, 0x166534, 0x22c55e, 0x2d6a4f, 0x1b4332, 0x40916c];
  // Deterministic pseudo-random organic forest/park/curb placement avoiding roads & river!
  let seed = 4201;
  const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  let placedTrees = 0;
  for (let tries = 0; tries < 420 && placedTrees < 96; tries++) {
    const zone = tries % 4;
    let tx, tz;
    if (zone === 0) { tx = -220 + rng() * 110; tz = -34 + rng() * 165; }      // West Paseo & Subdivision
    else if (zone === 1) { tx = 105 + rng() * 115; tz = -34 + rng() * 165; }  // East Rotonda & Mabini
    else if (zone === 2) { tx = -195 + rng() * 390; tz = 94 + rng() * 48; }   // Avenida Rizal South Parkbelt
    else { tx = -185 + rng() * 370; tz = -39 + rng() * 16; }                  // North Sierra Foothills Edge

    // Stay clear of Rotonda asphalt, river water, core town box, and placed building colliders
    if (Math.hypot(tx - rx, tz - rz) < 22) continue;
    if (Math.abs(tz - getRiverCenterZ(tx)) < getRiverHalfWidth(tx) + 3.2) continue;
    if (Math.abs(tx) < 98 && tz > -28 && tz < 92) continue;
    // Stay clear of curved road ribbons (sample 16 points per spline)
    let onRoad = false;
    for (let ci = 0; ci < roadCurves.length && !onRoad; ci++) {
      const rc = roadCurves[ci];
      for (let s = 0; s <= 14; s++) {
        const pt = rc.curve.getPoint(s / 14);
        if (Math.hypot(tx - pt.x, tz - pt.z) < rc.width * 0.72 + 2.2) { onRoad = true; break; }
      }
    }
    if (onRoad) continue;
    let hitCol = false;
    for (let ci = 0; ci < w.townColliders.length; ci++) {
      const c = w.townColliders[ci];
      if (tx > c.minX - 2.2 && tx < c.maxX + 2.2 && tz > c.minZ - 2.2 && tz < c.maxZ + 2.2) { hitCol = true; break; }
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
  // 5. 20 EXTRA GROUNDED STREETLAMPS ALONG ROTONDA, WEST PASEO & AVENIDA RIZAL!
  // -----------------------------------------------------------------------
  const poleM = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const coneGeo = new THREE.ConeGeometry(4.0, 7.8, 10, 1, true);
  const coneMat = new THREE.MeshBasicMaterial({ color: 0xffd27d, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });
  const poolGeo = new THREE.CircleGeometry(3.8, 12);
  const poolMat = new THREE.MeshBasicMaterial({ color: 0xffe49e, transparent: true, opacity: 0.22, depthWrite: false });
  const expLampBulbM = new THREE.MeshBasicMaterial({ color: 0xfff3bf });
  w.lampBulbMaterials.push(expLampBulbM);

  [
    // East Rotonda Ring (4 lamps!)
    [rx - 19.6, rz], [rx + 19.6, rz], [rx, rz - 19.6], [rx, rz + 19.6],
    // Kalye Mabini & East Bypass
    [168, -4], [194, -14], [166, 44], [160, 82], [186, 104],
    // Avenida Rizal South Boulevard
    [-162, 106], [-118, 104], [-68, 100], [-22, 110], [22, 110], [68, 100], [118, 104],
    // West Paseo del Rio & Subdivision
    [-124, -10], [-150, 18], [-152, 66], [-192, 30]
  ].forEach(([lx, lz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7.6, 6), poleM); pole.position.set(lx, 3.8, lz);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.26, 0.45), expLampBulbM); bulb.position.set(lx, 7.65, lz);
    const cone = new THREE.Mesh(coneGeo, coneMat); cone.position.set(lx, 3.8, lz); cone.visible = false;
    const pool = new THREE.Mesh(poolGeo, poolMat); pool.rotation.x = -Math.PI / 2; pool.position.set(lx, 0.04, lz); pool.visible = false;
    expGrp.add(pole, bulb, cone, pool);
    w.lampCones.push(cone);
    w.lampGroundPools.push(pool);
  });

  // -----------------------------------------------------------------------
  // 6. 28 EXTRA LIVING NEIGHBORHOOD NPCS STROLLING THE 2X EXPANDED CITY!
  // -----------------------------------------------------------------------
  const shirts = [0x38bdf8, 0xf472b6, 0xfacc15, 0x4ade80, 0xfb923c, 0xc084fc, 0xf8fafc, 0xef4444];
  const pants  = [0x1e293b, 0x334155, 0x1d4ed8, 0x451a03];
  const skins  = [0xc68642, 0xd49a6a, 0xb5743c, 0xbc7d42];
  w.splineWalkers = [];

  // 16 curved-road strollers walking smoothly back & forth along our curved splines!
  roadCurves.forEach((rc, rci) => {
    const countHere = rci < 6 ? 2 : 1;
    for (let k = 0; k < countHere; k++) {
      const idx = rci * 3 + k;
      const npc = buildVoxelPerson({
        shirt: shirts[idx % shirts.length],
        pants: pants[idx % pants.length],
        skin: skins[idx % skins.length],
        hair: idx % 3 === 0 ? 0x3f2e21 : 0x1a1a2e
      });
      const sideOffset = (k % 2 === 0 ? 1 : -1) * (rc.width * 0.5 + 1.0);
      const t0 = 0.15 + ((idx * 0.29) % 0.7);
      const pt = rc.curve.getPoint(t0);
      npc.position.set(pt.x, 0, pt.z);
      expGrp.add(npc);
      w.splineWalkers.push({
        mesh: npc,
        curve: rc.curve,
        t: t0,
        dir: k % 2 === 0 ? 1 : -1,
        speed: (2.2 + (idx % 4) * 0.45) / Math.max(18, rc.curve.getLength()),
        sideOffset,
        phase: idx * 1.4
      });
    }
  });

  // 12 lively pedestrians strolling around East Maligaya Rotonda & West Paseo Park!
  for (let i = 0; i < 12; i++) {
    const isRot = i < 6;
    const cx = isRot ? rx : -134;
    const cz = isRot ? rz : 12;
    const rad = isRot ? (19.6 + (i % 2) * 1.4) : (10.5 + (i % 3) * 2.2);
    const ang = (i / 6) * Math.PI * 2;
    const npc = buildVoxelPerson({
      shirt: shirts[(i + 2) % shirts.length],
      pants: pants[i % pants.length],
      skin: skins[i % skins.length]
    });
    npc.position.set(cx + Math.cos(ang) * rad, 0, cz + Math.sin(ang) * rad);
    expGrp.add(npc);
    w.splineWalkers.push({
      mesh: npc,
      orbit: { cx, cz, rad, ang, dir: i % 2 === 0 ? 1 : -1, angSpd: (2.2 + (i % 3) * 0.4) / rad },
      phase: i * 1.1
    });
  }

  w.townGroup.add(expGrp);
  w.cityExpanded = true;
  w.expansionShopCount = scenicShops.length;
  w.expansionHouseCount = angledHouses.length;
  w.expansionTreeCount = placedTrees;
  w.expansionNpcCount = w.splineWalkers.length;
}
