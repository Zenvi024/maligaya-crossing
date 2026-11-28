// =========================================================================
// BIG WALKABLE 3D BACKYARD FARM ("LIKOD-BAHAY BUKID") BEHIND BAHAY #14
// Stardew Valley × Animal Crossing Filipino Homestead:
// - 36 Dynamic 3D Crop Plots (4 growth stages + wet soil + golden harvest star)
// - 5 Permanent Fruit Orchard Trees (Calamansi, Mangga, Saging, Papaya, Buko)
// - Roaming Animated 3D Chickens, Piglets/Hogs, Swimming Ducks, Goat & Carabao
// - Coop, Pigpen, Duck Pond, Pasture, Greenhouse, Auto-Sprinklers, Posong Tubig
// - Artisan Shed, Palengke Shipping Crate & 8 Placeable 3D Yard Decor Sets!
// =========================================================================

import { CROPS, FRUIT_TREES } from '../data.js';
import { ctx } from '../state.js';
import { makeTileTex, makeSignTexture, makePixelTexture } from './textures.js';
import { InstancedBatcher } from '../vfx/instancing.js';

export function buildBackyardFarm(w) {
  const { scene } = w;
  w.farmGroup = new THREE.Group();
  w.farmGroup.visible = false;
  scene.add(w.farmGroup);

  w.farmColliders = [];
  w.farmPlotMeshes = [];
  w.farmTreeMeshes = [];
  w.farmAnimalMeshes = [];
  w.farmSprinklers = [];
  w.farmDecorGroups = {};
  w.farmStructureGroups = {};

  // Warm lush countryside meadow ground
  const meadowTex = makeTileTex('#4a8c4a', '#3f7d40', 22, 18);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(88, 72),
    new THREE.MeshLambertMaterial({ map: meadowTex })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  w.farmGroup.add(ground);

  // Stone stepping path from Bahay Back Porch (z=+22) to central farm hub & pastures
  const pathMat = new THREE.MeshLambertMaterial({ map: makeTileTex('#b8a58b', '#9c8970', 6, 12) });
  const mainPath = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.05, 16), pathMat);
  mainPath.position.set(0, 0.025, 16.5);
  w.farmGroup.add(mainPath);
  const crossPath = new THREE.Mesh(new THREE.BoxGeometry(36, 0.05, 2.8), pathMat);
  crossPath.position.set(0, 0.024, 12.2);
  w.farmGroup.add(crossPath);

  // Back facade of Bahay ni Nanay #14 at South Edge (z = +25.5) with cozy back porch & gate!
  const bahayBackM = new THREE.MeshLambertMaterial({ color: 0xa46c4c });
  const roofBackM = new THREE.MeshLambertMaterial({ color: 0x5c6770 });
  const woodM = new THREE.MeshLambertMaterial({ color: 0x78350f });
  const bambooM = new THREE.MeshLambertMaterial({ color: 0xca8a04 });
  const nipaM = new THREE.MeshLambertMaterial({ color: 0xa16207 });
  const stoneM = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  const darkWoodM = new THREE.MeshLambertMaterial({ color: 0x451a03 });

  const bBack = new THREE.Mesh(new THREE.BoxGeometry(16, 6.8, 3.2), bahayBackM);
  bBack.position.set(0, 3.4, 26.2);
  w.farmGroup.add(bBack);
  const bRoof = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.55, 4.4), roofBackM);
  bRoof.position.set(0, 7.0, 26.0);
  w.farmGroup.add(bRoof);
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.35, 3.2), woodM);
  porchDeck.position.set(0, 0.175, 23.2);
  w.farmGroup.add(porchDeck);
  const gateSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 1.05),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('★ BUKID NI JUN-JUN · BACK TO BAHAY ★', '#451a03', '#ffd166', '#ffd166'), side: THREE.DoubleSide })
  );
  gateSign.position.set(0, 4.6, 24.45);
  gateSign.rotation.y = Math.PI;
  w.farmGroup.add(gateSign);
  const exitGlow = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.06, 1.4),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.72 })
  );
  exitGlow.position.set(0, 0.04, 21.6);
  w.farmGroup.add(exitGlow);

  // GPU-Instanced Perimeter Bamboo Fence, Lush Shade Trees, Wildflowers & Distant Sierra Madre!
  const fBatch = new InstancedBatcher(w.farmGroup);
  const whiteLam = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c4033 });
  const mtMat = new THREE.MeshLambertMaterial({ color: 0x2d4a5c });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  fBatch
    .define('fPost',    new THREE.CylinderGeometry(0.14, 0.16, 1.65, 6), bambooM)
    .define('fRail',    new THREE.BoxGeometry(1, 0.14, 0.12), bambooM)
    .define('tTrunk',   new THREE.CylinderGeometry(0.38, 0.55, 3.8, 7), trunkMat)
    .define('tCanopy',  new THREE.DodecahedronGeometry(1, 0), whiteLam)
    .define('flower',   new THREE.DodecahedronGeometry(0.24, 0), whiteLam)
    .define('lampPost', new THREE.CylinderGeometry(0.10, 0.14, 3.6, 6), darkWoodM)
    .define('lampOrb',  new THREE.SphereGeometry(0.28, 8, 8), bulbMat)
    .define('mountain', new THREE.ConeGeometry(26, 1, 5), mtMat);

  // Perimeter Fence (x = -30..+30, z = -23..+24)
  for (let fx = -30; fx <= 30; fx += 4) {
    fBatch.add('fPost', [fx, 0.82, -23]);
    if (Math.abs(fx) > 9) fBatch.add('fPost', [fx, 0.82, 24]);
  }
  fBatch.add('fRail', [0, 0.55, -23], null, [60, 1, 1]);
  fBatch.add('fRail', [0, 1.15, -23], null, [60, 1, 1]);
  [-19.5, 19.5].forEach(sx => {
    fBatch.add('fRail', [sx, 0.55, 24], null, [21, 1, 1]);
    fBatch.add('fRail', [sx, 1.15, 24], null, [21, 1, 1]);
  });
  for (let fz = -23; fz <= 24; fz += 4) {
    fBatch.add('fPost', [-30, 0.82, fz]);
    fBatch.add('fPost', [30, 0.82, fz]);
  }
  [-30, 30].forEach(sx => {
    fBatch.add('fRail', [sx, 0.55, 0.5], [0, Math.PI / 2, 0], [47, 1, 1]);
    fBatch.add('fRail', [sx, 1.15, 0.5], [0, Math.PI / 2, 0], [47, 1, 1]);
  });

  // Perimeter Mango, Acacia & Narra Shade Trees framing the Bukid
  const canopyCols = [0x15803d, 0x166534, 0x22c55e, 0x4d7c0f];
  const borderTrees = [
    [-34, -22], [-24, -27], [-12, -28], [0, -28], [12, -28], [24, -27], [34, -22],
    [-35, -10], [-35, 2], [-35, 14], [35, -10], [35, 2], [35, 14],
    [-33, 25], [-22, 27], [22, 27], [33, 25]
  ];
  borderTrees.forEach(([tx, tz], ti) => {
    fBatch.add('tTrunk', [tx, 1.9, tz]);
    const r = 2.2 + (ti % 3) * 0.45;
    fBatch.add('tCanopy', [tx, 4.7, tz], null, [r * 1.15, r * 0.82, r * 1.15], canopyCols[ti % 4]);
    fBatch.add('tCanopy', [tx + 1.1, 4.3, tz + 0.5], null, [r * 0.75, r * 0.65, r * 0.75], canopyCols[(ti + 1) % 4]);
  });

  // Warm Farm Lantern Posts along paths & zones
  [[-11.5, 10.5], [11.5, 10.5], [-11.5, -10.5], [11.5, -10.5], [-14, 15], [14, 15], [-24, 12.5], [24, -6]].forEach(([lx, lz]) => {
    fBatch.add('lampPost', [lx, 1.8, lz]);
    fBatch.add('lampOrb',  [lx, 3.7, lz]);
  });

  // Scattered Wildflowers around meadow borders
  const flCols = [0xfacc15, 0xf472b6, 0xfb7185, 0x38bdf8, 0xfef08a, 0xc084fc];
  for (let i = 0; i < 42; i++) {
    const ang = i * 1.37;
    const fx = Math.cos(ang) * (25 + (i % 4) * 1.3);
    const fz = Math.sin(ang) * (19 + (i % 3) * 1.2);
    if (Math.abs(fx) < 12 && fz > -10 && fz < 10) continue;
    fBatch.add('flower', [fx, 0.2, fz], null, null, flCols[i % flCols.length]);
  }

  // Sierra Madre Ridge Backdrop
  for (let mx = -80; mx <= 80; mx += 24) {
    const mh = 18 + Math.abs(Math.sin(mx * 0.06)) * 14;
    fBatch.add('mountain', [mx, mh / 2 - 2, -52], null, [1, mh, 1]);
  }

  fBatch.build();

  // -----------------------------------------------------------------------
  // 1. 36 DYNAMIC 3D CROP PLOTS (Starter 18 + Expandable 18)
  // -----------------------------------------------------------------------
  const plotFrameM = new THREE.MeshLambertMaterial({ color: 0x92400e });
  const soilDryM = new THREE.MeshLambertMaterial({ color: 0x7c5233 });
  const soilWetM = new THREE.MeshLambertMaterial({ color: 0x3e2715 });
  const soilLockM = new THREE.MeshLambertMaterial({ color: 0x4b7f47 });
  const starMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

  const plotGeo = new THREE.BoxGeometry(2.35, 0.16, 2.35);
  const borderGeo = new THREE.BoxGeometry(2.55, 0.12, 2.55);
  const seedGeo = new THREE.SphereGeometry(0.16, 5, 5);
  const sproutGeo = new THREE.ConeGeometry(0.32, 0.55, 5);
  const bushGeo = new THREE.DodecahedronGeometry(0.58, 0);
  const fruitGeo = new THREE.SphereGeometry(0.24, 6, 6);
  const starGeo = new THREE.OctahedronGeometry(0.22, 0);

  w.farmPlotSoilMats = { dry: soilDryM, wet: soilWetM, locked: soilLockM };

  for (let idx = 0; idx < 36; idx++) {
    const isExp = idx >= 18;
    const localIdx = isExp ? idx - 18 : idx;
    const col = localIdx % 6;
    const row = Math.floor(localIdx / 6);
    const px = -7.5 + col * 3.0;
    const pz = isExp ? (-8.0 + row * 3.0) : (1.0 + row * 3.0);

    const pGrp = new THREE.Group();
    pGrp.position.set(px, 0, pz);

    const rim = new THREE.Mesh(borderGeo, plotFrameM);
    rim.position.y = 0.06;
    pGrp.add(rim);

    const soil = new THREE.Mesh(plotGeo, isExp ? soilLockM : soilDryM);
    soil.position.y = 0.10;
    pGrp.add(soil);

    // Stage meshes toggled dynamically by syncFarmMeshes()
    const seedGrp = new THREE.Group();
    [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].forEach(([ox, oz]) => {
      const sd = new THREE.Mesh(seedGeo, darkWoodM);
      sd.position.set(ox, 0.22, oz);
      seedGrp.add(sd);
    });
    seedGrp.visible = false;
    pGrp.add(seedGrp);

    const sproutMat = new THREE.MeshLambertMaterial({ color: 0x4ade80 });
    const sproutGrp = new THREE.Group();
    [[-0.4, 0], [0.4, 0.2], [0, -0.4]].forEach(([ox, oz]) => {
      const sp = new THREE.Mesh(sproutGeo, sproutMat);
      sp.position.set(ox, 0.42, oz);
      sproutGrp.add(sp);
    });
    sproutGrp.visible = false;
    pGrp.add(sproutGrp);

    const leafMat = new THREE.MeshLambertMaterial({ color: 0x22c55e });
    const bush = new THREE.Mesh(bushGeo, leafMat);
    bush.position.y = 0.65;
    bush.scale.set(1.25, 0.85, 1.25);
    bush.visible = false;
    pGrp.add(bush);

    const fruitMat = new THREE.MeshLambertMaterial({ color: 0xef4444 });
    const fruitGrp = new THREE.Group();
    [[-0.36, 0.85, 0.22], [0.34, 0.92, -0.2], [0.05, 1.02, 0.15]].forEach(([fx, fy, fz]) => {
      const fr = new THREE.Mesh(fruitGeo, fruitMat);
      fr.position.set(fx, fy, fz);
      fruitGrp.add(fr);
    });
    fruitGrp.visible = false;
    pGrp.add(fruitGrp);

    const readyStar = new THREE.Mesh(starGeo, starMat);
    readyStar.position.y = 1.65;
    readyStar.visible = false;
    pGrp.add(readyStar);

    w.farmGroup.add(pGrp);
    w.farmPlotMeshes.push({
      idx, x: px, z: pz, group: pGrp, rim, soil,
      seedGrp, sproutGrp, bush, leafMat, fruitGrp, fruitMat, readyStar
    });
  }

  // Crop Field Signpost (offset neatly clear of Bougainvillea archway!)
  const fieldSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 0.85),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🌾 BAHAY KUBO CROP BEDS', '#14532d', '#fde047', '#fff'), side: THREE.DoubleSide })
  );
  fieldSign.position.set(-5.8, 2.2, 9.8);
  w.farmGroup.add(fieldSign);

  // Auto-Sprinklers (4 brass spinning heads between beds — visible when upgraded!)
  const spBrass = new THREE.MeshLambertMaterial({ color: 0xd97706 });
  w.farmStructureGroups.sprinklers = new THREE.Group();
  [[-4.5, 4.0], [4.5, 4.0], [-4.5, -5.0], [4.5, -5.0]].forEach(([sx, sz]) => {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.75, 6), spBrass);
    base.position.set(sx, 0.375, sz);
    w.farmStructureGroups.sprinklers.add(base);
    const head = new THREE.Group();
    head.position.set(sx, 0.82, sz);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.1), spBrass);
    const mist = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.04, 5, 14), new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.55 }));
    mist.rotation.x = Math.PI / 2;
    head.add(bar, mist);
    w.farmStructureGroups.sprinklers.add(head);
    w.farmSprinklers.push(head);
  });
  w.farmStructureGroups.sprinklers.visible = false;
  w.farmGroup.add(w.farmStructureGroups.sprinklers);

  // Bamboo Shade Net / Greenhouse Canopy (visible when upgraded — Typhoon shield!)
  w.farmStructureGroups.greenhouse = new THREE.Group();
  [[-10.2, -9.8], [10.2, -9.8], [-10.2, 9.2], [10.2, 9.2], [-10.2, 0], [10.2, 0]].forEach(([gx, gz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 4.8, 6), bambooM);
    col.position.set(gx, 2.4, gz);
    w.farmStructureGroups.greenhouse.add(col);
  });
  const ghNet = new THREE.Mesh(
    new THREE.BoxGeometry(21.2, 0.14, 19.8),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.22, depthWrite: false })
  );
  ghNet.position.set(0, 4.85, -0.3);
  w.farmStructureGroups.greenhouse.add(ghNet);
  w.farmStructureGroups.greenhouse.visible = false;
  w.farmGroup.add(w.farmStructureGroups.greenhouse);

  // -----------------------------------------------------------------------
  // 2. BACKYARD FRUIT ORCHARD (5 Permanent Tree Slots on East Meadow)
  // -----------------------------------------------------------------------
  const orchardCoords = [[19.5, 9.0], [23.8, 5.0], [19.5, 1.0], [23.8, -3.0], [19.5, -7.0]];
  const orchSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 0.85),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🥭 BACKYARD ORCHARD', '#713f12', '#fde047', '#fff'), side: THREE.DoubleSide })
  );
  orchSign.position.set(21.5, 2.2, 11.4);
  w.farmGroup.add(orchSign);

  orchardCoords.forEach(([ox, oz], ti) => {
    const tg = new THREE.Group();
    tg.position.set(ox, 0, oz);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.18, 6, 12), stoneM);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.1;
    tg.add(ring);
    const dirt = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.14, 10), soilDryM);
    dirt.position.y = 0.07;
    tg.add(dirt);

    const sapling = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.2, 6), new THREE.MeshLambertMaterial({ color: 0x4ade80 }));
    sapling.position.y = 0.75;
    sapling.visible = false;
    tg.add(sapling);

    const treeFull = new THREE.Group();
    const trk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 3.2, 7), trunkMat);
    trk.position.y = 1.6;
    const leafM = new THREE.MeshLambertMaterial({ color: 0x15803d });
    const cr1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.9, 0), leafM); cr1.position.y = 3.8;
    const cr2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 0), leafM); cr2.position.set(0.9, 3.4, 0.6);
    treeFull.add(trk, cr1, cr2);

    const fMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
    const fruitCluster = new THREE.Group();
    [[-1.1, 3.1, 0.9], [1.1, 3.2, 0.8], [0, 2.9, 1.4], [-0.7, 3.9, -1.0], [0.8, 3.8, -0.9]].forEach(([fx, fy, fz]) => {
      const fr = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 6), fMat);
      fr.position.set(fx, fy, fz);
      fruitCluster.add(fr);
    });
    fruitCluster.visible = false;
    treeFull.add(fruitCluster);
    treeFull.visible = false;
    tg.add(treeFull);

    w.farmGroup.add(tg);
    w.farmTreeMeshes.push({ idx: ti, group: tg, sapling, treeFull, leafM, fruitCluster, fMat });
  });

  // -----------------------------------------------------------------------
  // 3. CHICKEN COOP, PIGPEN, DUCK POND & NORTH PASTURE STRUCTURES
  // -----------------------------------------------------------------------
  // A. Chicken Coop (x = -21, z = 7) — unlocked at Day 1!
  const coopGrp = new THREE.Group();
  coopGrp.position.set(-21.5, 0, 7.0);
  const coopBody = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.8, 3.8), bambooM); coopBody.position.set(-1.5, 1.8, -1.2); coopGrp.add(coopBody);
  const coopRoof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 1.8, 4), nipaM); coopRoof.position.set(-1.5, 4.0, -1.2); coopRoof.rotation.y = Math.PI / 4; coopGrp.add(coopRoof);
  const coopDoor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.3, 0.14), darkWoodM); coopDoor.position.set(-1.5, 1.1, 0.72); coopGrp.add(coopDoor);
  const nestBox = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.55, 1.2), woodM); nestBox.position.set(2.2, 0.28, -1.0); coopGrp.add(nestBox);
  const coopEggs = new THREE.Group();
  const eggM = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });
  [[-0.45, 0], [0, 0.15], [0.45, -0.1]].forEach(([ex, ez]) => {
    const eg = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), eggM);
    eg.scale.set(1, 1.25, 1);
    eg.position.set(2.2 + ex, 0.68, -1.0 + ez);
    coopEggs.add(eg);
  });
  coopGrp.add(coopEggs);
  const coopSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 0.75),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🐔 KULUNGAN NG MANOK', '#78350f', '#fde047', '#fff'), side: THREE.DoubleSide })
  );
  coopSign.position.set(0.5, 2.4, 3.6);
  coopGrp.add(coopSign);
  w.farmGroup.add(coopGrp);
  w.farmStructureGroups.coop = coopGrp;
  w.farmStructureGroups.coopEggs = coopEggs;
  w.farmColliders.push({ minX: -25.8, maxX: -20.2, minZ: 3.7, maxZ: 7.9 });

  // B. Pigpen (x = -21, z = -9)
  const pigGrp = new THREE.Group();
  pigGrp.position.set(-21.5, 0, -9.0);
  const mudPool = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.08, 12), new THREE.MeshLambertMaterial({ color: 0x5c4033 }));
  mudPool.position.set(0.5, 0.04, 0.5);
  pigGrp.add(mudPool);
  const pigShelter = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.4, 3.0), woodM); pigShelter.position.set(-1.8, 1.2, -2.5); pigGrp.add(pigShelter);
  const pigRoof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.25, 3.8), nipaM); pigRoof.position.set(-1.8, 2.55, -2.5); pigGrp.add(pigRoof);
  const trough = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.55, 0.9), stoneM); trough.position.set(2.2, 0.28, -2.2); pigGrp.add(trough);
  // Pen wooden rails
  [[0, 0.65, 3.6, 9.6, 0.16, 0.16], [0, 0.65, -4.4, 9.6, 0.16, 0.16], [-4.8, 0.65, -0.4, 0.16, 0.16, 8.0], [4.8, 0.65, -0.4, 0.16, 0.16, 8.0]].forEach(([rx, ry, rz, rw, rh, rd]) => {
    const r = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, rd), woodM); r.position.set(rx, ry, rz); pigGrp.add(r);
  });
  const pigSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 0.78),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🐷 KULUNGAN NG BABOY', '#831843', '#fbcfe8', '#fff'), side: THREE.DoubleSide })
  );
  pigSign.position.set(0, 2.2, 3.8);
  pigGrp.add(pigSign);
  w.farmGroup.add(pigGrp);
  w.farmStructureGroups.pigpen = pigGrp;

  // Placeholder sign when Pigpen isn't built yet
  const pigLockedSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 0.95),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🔨 BUILD PIGPEN AT HARDWARE!', '#334155', '#fde047', '#f97316'), side: THREE.DoubleSide })
  );
  pigLockedSign.position.set(-21.5, 1.6, -9.0);
  w.farmGroup.add(pigLockedSign);
  w.farmStructureGroups.pigpenLocked = pigLockedSign;

  // C. Backyard Duck Pond (x = +19, z = -14)
  const pondGrp = new THREE.Group();
  pondGrp.position.set(19.0, 0, -14.0);
  const pWater = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.12, 18), new THREE.MeshPhongMaterial({ color: 0x0ea5e9, specular: 0xbae6fd, shininess: 110 }));
  pWater.position.y = 0.06;
  pondGrp.add(pWater);
  const pRim = new THREE.Mesh(new THREE.TorusGeometry(4.75, 0.28, 7, 18), stoneM);
  pRim.rotation.x = Math.PI / 2; pRim.position.y = 0.14;
  pondGrp.add(pRim);
  const duckHut = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.9, 2.2), bambooM); duckHut.position.set(4.5, 0.95, -2.5); pondGrp.add(duckHut);
  const duckRoof = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.1, 4), nipaM); duckRoof.position.set(4.5, 2.45, -2.5); duckRoof.rotation.y = Math.PI / 4; pondGrp.add(duckRoof);
  const pondSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 0.78),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🦆 ITIKAN · DUCK POND', '#0369a1', '#fef08a', '#fff'), side: THREE.DoubleSide })
  );
  pondSign.position.set(0, 2.1, 5.2);
  pondGrp.add(pondSign);
  w.farmGroup.add(pondGrp);
  w.farmStructureGroups.pond = pondGrp;

  const pondLockedSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 0.95),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🔨 BUILD DUCK POND AT HARDWARE!', '#334155', '#38bdf8', '#fde047'), side: THREE.DoubleSide })
  );
  pondLockedSign.position.set(19.0, 1.6, -14.0);
  w.farmGroup.add(pondLockedSign);
  w.farmStructureGroups.pondLocked = pondLockedSign;

  // D. North Grazing Pasture (Goat & Mini Carabao, x = 0, z = -17)
  const pastGrp = new THREE.Group();
  pastGrp.position.set(0, 0, -17.0);
  const hayBale = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 1.4), new THREE.MeshLambertMaterial({ color: 0xeab308 }));
  hayBale.position.set(-5.5, 0.55, -2.5);
  pastGrp.add(hayBale);
  const pastShade = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.25, 3.6), nipaM); pastShade.position.set(4.5, 3.1, -2.5); pastGrp.add(pastShade);
  [[2.0, -4.0], [7.0, -4.0], [2.0, -1.0], [7.0, -1.0]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.1, 6), woodM); p.position.set(px, 1.55, pz); pastGrp.add(p);
  });
  const pastSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.4, 0.78),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🐃 KAMBING & KALABAW PASTURE', '#14532d', '#fde047', '#fff'), side: THREE.DoubleSide })
  );
  pastSign.position.set(4.5, 3.7, -0.6);
  pastGrp.add(pastSign);
  w.farmGroup.add(pastGrp);
  w.farmStructureGroups.pasture = pastGrp;

  const pastLockedSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 0.95),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('🔨 BUILD PASTURE AT HARDWARE!', '#334155', '#86efac', '#fde047'), side: THREE.DoubleSide })
  );
  pastLockedSign.position.set(0, 1.6, -17.0);
  w.farmGroup.add(pastLockedSign);
  w.farmStructureGroups.pastureLocked = pastLockedSign;

  // -----------------------------------------------------------------------
  // 4. HOMESTEAD UTILITY COURTYARD (Posong Tubig, Artisan Shed, Shipping Crate)
  // -----------------------------------------------------------------------
  // Posong Tubig (Hand-Pump Well at -15.5, 16.5)
  const wellG = new THREE.Group();
  wellG.position.set(-15.5, 0, 16.5);
  const wPad = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.25, 10), stoneM); wPad.position.y = 0.125; wellG.add(wPad);
  const wPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.5, 8), new THREE.MeshLambertMaterial({ color: 0x15803d })); wPipe.position.y = 0.95; wellG.add(wPipe);
  const wArm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.12), darkWoodM); wArm.position.set(0.45, 1.45, 0); wArm.rotation.z = 0.35; wellG.add(wArm);
  const wBucket = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.3, 0.55, 8), new THREE.MeshLambertMaterial({ color: 0x38bdf8 })); wBucket.position.set(-0.65, 0.45, 0.35); wellG.add(wBucket);
  const wSign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.62), new THREE.MeshBasicMaterial({ map: makeSignTexture('💧 POSONG TUBIG', '#0369a1', '#fff', '#38bdf8'), side: THREE.DoubleSide }));
  wSign.position.set(0, 2.3, 0); wellG.add(wSign);
  w.farmGroup.add(wellG);

  // Artisan Shed & Endgame Aging Barrels (-9.5, 17.5)
  const artG = new THREE.Group();
  artG.position.set(-9.5, 0, 17.5);
  const aTable = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.0, 1.8), woodM); aTable.position.y = 0.5; artG.add(aTable);
  const aRoof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.24, 2.8), nipaM); aRoof.position.y = 2.9; artG.add(aRoof);
  [[-1.8, -0.8], [1.8, -0.8], [-1.8, 0.8], [1.8, 0.8]].forEach(([ax, az]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.9, 5), bambooM); p.position.set(ax, 1.45, az); artG.add(p);
  });
  [[-1.1, 0xf97316], [0, 0x9333ea], [1.1, 0x84cc16]].forEach(([jx, jc]) => {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.55, 8), new THREE.MeshLambertMaterial({ color: jc }));
    jar.position.set(jx, 1.28, 0);
    artG.add(jar);
  });
  // 3 Oak Artisan Aging Barrels (Kesong Puti, Gourmet Bagoong, Sukang Iloko!)
  const barrelM = new THREE.MeshLambertMaterial({ color: 0x7c2d12 });
  const hoopM = new THREE.MeshLambertMaterial({ color: 0x334155 });
  [-0.7, 0.0, 0.7].forEach((bz) => {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.85, 8), barrelM);
    br.position.set(-2.5, 0.425, bz); artG.add(br);
    const hp = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 5, 10), hoopM);
    hp.rotation.x = Math.PI / 2; hp.position.set(-2.5, 0.62, bz); artG.add(hp);
  });
  const artSign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.72), new THREE.MeshBasicMaterial({ map: makeSignTexture('🫙 ARTISAN & AGING BARRELS', '#7c2d12', '#fde047', '#fff'), side: THREE.DoubleSide }));
  artSign.position.set(0, 3.4, 0); artG.add(artSign);
  w.farmGroup.add(artG);
  w.farmColliders.push({ minX: -12.4, maxX: -7.4, minZ: 16.4, maxZ: 18.6 });

  // Kuya Enteng — Hirable 3D Farm Helper NPC (auto-waters, feeds & ships eggs daily!)
  const helperG = new THREE.Group();
  if (w.buildVoxelPerson) {
    const enteng = w.buildVoxelPerson({ shirt: 0x0284c7, pants: 0x334155, skin: 0xb0723b, hair: 0x1f2937 });
    const hBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.78, 0.07, 10), new THREE.MeshLambertMaterial({ color: 0xe6c280 }));
    hBrim.position.set(0, 2.32, 0); enteng.add(hBrim);
    const hCrown = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.36, 10), new THREE.MeshLambertMaterial({ color: 0xd4a359 }));
    hCrown.position.set(0, 2.52, 0); enteng.add(hCrown);
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.38, 8), new THREE.MeshLambertMaterial({ color: 0x38bdf8 }));
    can.position.set(0.55, 0.75, 0.25); enteng.add(can);
    helperG.add(enteng);
    w.kuyaEntengMesh = enteng;
  }
  helperG.position.set(-11.6, 0, 3.5);
  helperG.visible = false;
  w.farmGroup.add(helperG);
  w.farmStructureGroups.helper = helperG;

  // Farm Companion Mode — Bantay & Muning roam inside your Backyard Farm too!
  const fbMat = new THREE.MeshLambertMaterial({ color: 0xd4a373 });
  w.farmBantay = new THREE.Group();
  const fbB = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.48, 0.48), fbMat); fbB.position.y = 0.56; w.farmBantay.add(fbB);
  const fbH = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.44), fbMat); fbH.position.set(0.62, 0.82, 0); w.farmBantay.add(fbH);
  [[-0.36, -0.16], [-0.36, 0.16], [0.36, -0.16], [0.36, 0.16]].forEach(([lx, lz]) => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.16), fbMat); l.position.set(lx, 0.18, lz); w.farmBantay.add(l);
  });
  w.farmBantayTail = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.12), fbMat); w.farmBantayTail.position.set(-0.68, 0.72, 0); w.farmBantay.add(w.farmBantayTail);
  w.farmBantay.position.set(-3.5, 0, 14.5);
  w.farmBantay.visible = false;
  w.farmGroup.add(w.farmBantay);

  const fmMat = new THREE.MeshLambertMaterial({ color: 0xf97316 });
  w.farmMuning = new THREE.Group();
  const fmB = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.36, 0.36), fmMat); fmB.position.y = 0.36; w.farmMuning.add(fmB);
  const fmH = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.34), fmMat); fmH.position.set(0.42, 0.56, 0); w.farmMuning.add(fmH);
  w.farmMuning.position.set(3.5, 0, 14.5);
  w.farmMuning.visible = false;
  w.farmGroup.add(w.farmMuning);

  // Palengke Shipping Crate (+9.5, 17.5)
  const shipG = new THREE.Group();
  shipG.position.set(9.5, 0, 17.5);
  const sBox = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.35, 1.8), new THREE.MeshLambertMaterial({ color: 0xb45309 })); sBox.position.y = 0.675; shipG.add(sBox);
  const sLid = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.22, 1.95), new THREE.MeshLambertMaterial({ color: 0xfacc15 })); sLid.position.y = 1.42; shipG.add(sLid);
  const sSign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.74), new THREE.MeshBasicMaterial({ map: makeSignTexture('📦 SHIPPING CRATE', '#451a03', '#ffd166', '#ffd166'), side: THREE.DoubleSide }));
  sSign.position.set(0, 2.45, 0); shipG.add(sSign);
  w.farmGroup.add(shipG);
  w.farmColliders.push({ minX: 8.0, maxX: 11.0, minZ: 16.4, maxZ: 18.6 });

  // -----------------------------------------------------------------------
  // 5. PLACEABLE 3D YARD DECOR SETS (Animal Crossing Customization!)
  // -----------------------------------------------------------------------
  const makeDecorGroup = (id) => {
    const dg = new THREE.Group();
    dg.visible = false;
    w.farmGroup.add(dg);
    w.farmDecorGroups[id] = dg;
    return dg;
  };

  // Gumamela Planters
  const dGum = makeDecorGroup('gumamela_pot');
  [[-3.2, 19.5], [3.2, 19.5], [-11.5, 8.8], [11.5, 8.8]].forEach(([gx, gz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.55, 8), new THREE.MeshLambertMaterial({ color: 0xc2410c })); p.position.set(gx, 0.275, gz);
    const f = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52, 0), new THREE.MeshLambertMaterial({ color: 0xe11d48 })); f.position.set(gx, 0.85, gz);
    dGum.add(p, f);
  });

  // Bougainvillea Garden Arch
  const dArch = makeDecorGroup('boug_arch');
  const archRing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.34, 7, 16, Math.PI), new THREE.MeshLambertMaterial({ color: 0xec4899 }));
  archRing.position.set(0, 2.2, 13.8);
  [-2.6, 2.6].forEach(ax => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.4, 6), bambooM);
    leg.position.set(ax, 1.2, 13.8);
    dArch.add(leg);
  });
  dArch.add(archRing);

  // Capiz Lanterns
  const dCapiz = makeDecorGroup('capiz_lantern');
  [[-3.6, 15.5], [3.6, 15.5], [-12.2, 1.5], [12.2, 1.5]].forEach(([cx, cz]) => {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 2.6, 6), darkWoodM); st.position.set(cx, 1.3, cz);
    const gl = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: 0xfef3c7 })); gl.position.set(cx, 2.75, cz);
    dCapiz.add(st, gl);
  });

  // Papag Bench
  const dPapag = makeDecorGroup('papag_bench');
  const pb = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 1.4), bambooM); pb.position.set(14.5, 0.55, 16.5);
  [[-1.3, -0.5], [1.3, -0.5], [-1.3, 0.5], [1.3, 0.5]].forEach(([lx, lz]) => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 0.16), darkWoodM); l.position.set(14.5 + lx, 0.275, 16.5 + lz); dPapag.add(l);
  });
  dPapag.add(pb);

  // Mini Koi Pond
  const dKoi = makeDecorGroup('koi_pond');
  const kWat = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.12, 14), new THREE.MeshPhongMaterial({ color: 0x38bdf8, shininess: 110 })); kWat.position.set(14.5, 0.06, 12.0);
  const kRim = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.24, 6, 14), stoneM); kRim.rotation.x = Math.PI / 2; kRim.position.set(14.5, 0.14, 12.0);
  const kFish = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.24), new THREE.MeshBasicMaterial({ color: 0xf97316 })); kFish.position.set(14.9, 0.18, 12.2);
  dKoi.add(kWat, kRim, kFish);

  // Wooden Porch Swing
  const dSwing = makeDecorGroup('garden_swing');
  [[-1.4, 0], [1.4, 0]].forEach(([sx]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.0, 6), woodM); p.position.set(-14.5 + sx, 1.5, 12.0); dSwing.add(p);
  });
  const swTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 0.22), woodM); swTop.position.set(-14.5, 3.0, 12.0);
  const swSeat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.72), bambooM); swSeat.position.set(-14.5, 0.75, 12.0);
  dSwing.add(swTop, swSeat);

  // Birdhouse Post
  const dBird = makeDecorGroup('birdhouse');
  const bhPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.8, 6), woodM); bhPost.position.set(13.5, 1.4, 6.0);
  const bhBox = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.65), new THREE.MeshLambertMaterial({ color: 0x38bdf8 })); bhBox.position.set(13.5, 2.95, 6.0);
  const bhRoof = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.45, 4), new THREE.MeshLambertMaterial({ color: 0xef4444 })); bhRoof.position.set(13.5, 3.48, 6.0); bhRoof.rotation.y = Math.PI / 4;
  dBird.add(bhPost, bhBox, bhRoof);

  // Fiesta Fairy Lights
  const dFairy = makeDecorGroup('fairy_lights');
  const fLineM = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  const fBulbM = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  [10.2, -10.2].forEach(fz => {
    const line = new THREE.Mesh(new THREE.BoxGeometry(24, 0.04, 0.04), fLineM); line.position.set(0, 3.9, fz); dFairy.add(line);
    for (let bx = -10; bx <= 10; bx += 2.5) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), fBulbM); b.position.set(bx, 3.72, fz); dFairy.add(b);
    }
  });

  // Dynamic Animal Container (rebuilt cleanly whenever animals change!)
  w.farmAnimalsRoot = new THREE.Group();
  w.farmGroup.add(w.farmAnimalsRoot);

  // Warm Golden Sunlit Farm Lighting
  const farmL1 = new THREE.PointLight(0xffe4b5, 0.9, 75); farmL1.position.set(0, 14, 4); w.farmGroup.add(farmL1);
  const farmL2 = new THREE.PointLight(0xfde68a, 0.75, 65); farmL2.position.set(0, 12, -14); w.farmGroup.add(farmL2);

  // -----------------------------------------------------------------------
  // 3D ANIMAL BUILDER (Manok, Sisiw, Biik/Baboy, Itik, Kambing, Kalabaw!)
  // -----------------------------------------------------------------------
  function buildAnimal3D(an) {
    const g = new THREE.Group();
    const isBaby = an.age < (an.type === 'baboy' ? 3 : 2);
    const sc = isBaby ? 0.65 : 1.0;

    if (an.type === 'manok') {
      const bodyCol = isBaby ? 0xfef08a : 0xf8fafc;
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.42), new THREE.MeshLambertMaterial({ color: bodyCol })); b.position.y = 0.42;
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.30, 0.28), new THREE.MeshLambertMaterial({ color: bodyCol })); h.position.set(0.32, 0.68, 0);
      const comb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.08), new THREE.MeshLambertMaterial({ color: 0xef4444 })); comb.position.set(0.32, 0.86, 0);
      const beak = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.10), new THREE.MeshLambertMaterial({ color: 0xf97316 })); beak.position.set(0.50, 0.66, 0);
      g.add(b, h, comb, beak);
    } else if (an.type === 'baboy') {
      const pink = new THREE.MeshLambertMaterial({ color: 0xf9a8d4 });
      const snoutM = new THREE.MeshLambertMaterial({ color: 0xf472b6 });
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.68, 0.68), pink); b.position.y = 0.58;
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.48, 0.50), pink); h.position.set(0.72, 0.68, 0);
      const sn = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.26), snoutM); sn.position.set(1.02, 0.62, 0);
      [[-0.38, -0.22], [-0.38, 0.22], [0.38, -0.22], [0.38, 0.22]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.18), snoutM); leg.position.set(lx, 0.16, lz); g.add(leg);
      });
      g.add(b, h, sn);
    } else if (an.type === 'itik') {
      const dCol = isBaby ? 0xfde047 : 0x78350f;
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.42), new THREE.MeshLambertMaterial({ color: dCol })); b.position.y = 0.25;
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.26), new THREE.MeshLambertMaterial({ color: isBaby ? 0xfde047 : 0x15803d })); h.position.set(0.32, 0.50, 0);
      const bk = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.16), new THREE.MeshLambertMaterial({ color: 0xf97316 })); bk.position.set(0.52, 0.48, 0);
      g.add(b, h, bk);
    } else if (an.type === 'kambing') {
      const gCol = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
      const hCol = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 0.55), gCol); b.position.y = 0.78;
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 0.38), gCol); h.position.set(0.68, 1.05, 0);
      const horn = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.34), hCol); horn.position.set(0.60, 1.32, 0);
      [[-0.36, -0.18], [-0.36, 0.18], [0.36, -0.18], [0.36, 0.18]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.14), hCol); leg.position.set(lx, 0.24, lz); g.add(leg);
      });
      g.add(b, h, horn);
    } else {
      // Mini Kalabaw (Iconic Philippine Water Buffalo!)
      const cCol = new THREE.MeshLambertMaterial({ color: 0x334155 });
      const hCol = new THREE.MeshLambertMaterial({ color: 0x0f172a });
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.95, 0.88), cCol); b.position.y = 1.02;
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.58, 0.56), cCol); h.position.set(1.05, 1.25, 0);
      const horns = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.08, 6, 12, Math.PI), hCol);
      horns.position.set(0.95, 1.55, 0); horns.rotation.y = Math.PI / 2; horns.rotation.x = Math.PI;
      [[-0.58, -0.28], [-0.58, 0.28], [0.58, -0.28], [0.58, 0.28]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.58, 0.22), hCol); leg.position.set(lx, 0.29, lz); g.add(leg);
      });
      g.add(b, h, horns);
    }

    // Little golden produce indicator if ready!
    if (an.ready) {
      const pip = new THREE.Mesh(starGeo, starMat);
      pip.position.y = an.type === 'kalabaw' ? 2.25 : 1.45;
      g.add(pip);
      g.userData.readyPip = pip;
    }

    g.scale.setScalar(sc);
    return g;
  }

  // -----------------------------------------------------------------------
  // LIVE SYNC OF ALL 3D FARM PLOTS, TREES, STRUCTURES, DECOR & ANIMALS
  // -----------------------------------------------------------------------
  w.syncFarmMeshes = () => {
    const g = ctx.game;
    if (!g || !g.farm || !w.farmGroup) return;
    const f = g.farm;
    const up = f.upgrades;

    // 1. Sync 36 Crop Plots
    for (let i = 0; i < w.farmPlotMeshes.length; i++) {
      const pm = w.farmPlotMeshes[i];
      const pl = f.plots[i];
      const locked = i >= 18 && !up.expandedPlots;
      pm.rim.visible = !locked;
      pm.soil.material = locked ? w.farmPlotSoilMats.locked : (pl.watered ? w.farmPlotSoilMats.wet : w.farmPlotSoilMats.dry);

      if (locked || !pl.crop || !CROPS[pl.crop]) {
        pm.seedGrp.visible = false;
        pm.sproutGrp.visible = false;
        pm.bush.visible = false;
        pm.fruitGrp.visible = false;
        pm.readyStar.visible = false;
        continue;
      }

      const def = CROPS[pl.crop];
      const pct = pl.age / Math.max(1, def.growDays);
      pm.leafMat.color.setHex(def.color);
      pm.fruitMat.color.setHex(def.fruitColor);
      pm.seedGrp.visible = pct <= 0;
      pm.sproutGrp.visible = pct > 0 && pct < 0.5;
      pm.bush.visible = pct >= 0.5;
      pm.fruitGrp.visible = pct >= 1.0;
      pm.readyStar.visible = pct >= 1.0;
      pm.readyStar.scale.setScalar(def.mythic ? 1.55 : 1.0);
    }

    // 2. Sync 5 Fruit Orchard Trees
    for (let i = 0; i < w.farmTreeMeshes.length; i++) {
      const tm = w.farmTreeMeshes[i];
      const tr = f.trees[i];
      if (!tr || !tr.type || !FRUIT_TREES[tr.type]) {
        tm.sapling.visible = false;
        tm.treeFull.visible = false;
        continue;
      }
      const def = FRUIT_TREES[tr.type];
      const mature = tr.age >= def.growDays;
      tm.sapling.visible = !mature;
      tm.treeFull.visible = mature;
      tm.leafM.color.setHex(def.leafColor);
      tm.fMat.color.setHex(def.fruitColor);
      tm.fruitCluster.visible = mature && !!tr.hasFruit;
    }

    // 3. Sync Farm Buildings, Kuya Enteng Helper & Companion Pets!
    w.farmStructureGroups.coop.visible = !!up.coop;
    w.farmStructureGroups.coopEggs.visible = f.animals.some(a => a.type === 'manok' && a.ready);
    w.farmStructureGroups.pigpen.visible = !!up.pigpen;
    w.farmStructureGroups.pigpenLocked.visible = !up.pigpen;
    w.farmStructureGroups.pond.visible = !!up.pond;
    w.farmStructureGroups.pondLocked.visible = !up.pond;
    w.farmStructureGroups.pasture.visible = !!up.pasture;
    w.farmStructureGroups.pastureLocked.visible = !up.pasture;
    w.farmStructureGroups.sprinklers.visible = !!up.sprinklers;
    w.farmStructureGroups.greenhouse.visible = !!up.greenhouse;
    if (w.farmStructureGroups.helper) w.farmStructureGroups.helper.visible = !!up.helperHired;
    if (w.farmBantay) w.farmBantay.visible = !!g.petAdopted;
    if (w.farmMuning) w.farmMuning.visible = !!g.catAdopted;

    // 4. Sync Placeable Yard Decor (inside Farm + mirrored outside Bahay!)
    Object.entries(w.farmDecorGroups).forEach(([id, grp]) => {
      grp.visible = !!(f.yardDecor && f.yardDecor[id]);
    });
    if (w.townYardDecorGroups) {
      Object.entries(w.townYardDecorGroups).forEach(([id, grp]) => {
        grp.visible = !!(f.yardDecor && f.yardDecor[id]);
      });
    }

    // 5. Rebuild Roaming 3D Livestock Meshes
    while (w.farmAnimalsRoot.children.length > 0) {
      w.farmAnimalsRoot.remove(w.farmAnimalsRoot.children[0]);
    }
    w.farmAnimalMeshes = [];

    const zoneCenters = {
      manok:   { cx: -20.5, cz: 7.8,   rad: 2.8 },
      baboy:   { cx: -21.0, cz: -8.5,  rad: 2.6 },
      itik:    { cx: 19.0,  cz: -14.0, rad: 2.6 },
      kambing: { cx: -2.5,  cz: -16.5, rad: 3.4 },
      kalabaw: { cx: 3.0,   cz: -16.5, rad: 2.8 }
    };

    f.animals.forEach((an, idx) => {
      const zc = zoneCenters[an.type] || zoneCenters.manok;
      const mesh = buildAnimal3D(an);
      const ang = (idx * 2.1) % (Math.PI * 2);
      const r = zc.rad * (0.45 + (idx % 3) * 0.22);
      mesh.position.set(zc.cx + Math.cos(ang) * r, an.type === 'itik' ? 0.08 : 0, zc.cz + Math.sin(ang) * r);
      w.farmAnimalsRoot.add(mesh);
      w.farmAnimalMeshes.push({
        mesh, type: an.type, cx: zc.cx, cz: zc.cz,
        rad: r, ang, speed: an.type === 'manok' ? 0.65 : (an.type === 'itik' ? 0.48 : 0.28)
      });
    });
  };
}
