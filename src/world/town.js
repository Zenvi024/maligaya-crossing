// =========================================================================
// 3D WORLD ENGINE — 2X BARANGAY MALIGAYA, GPU INSTANCING & SPATIAL POLISH
// =========================================================================

import { LOCATIONS, OUTFITS, QUALITY_PRESETS, VEHICLE_COLORS } from '../data.js';
import { ctx } from '../state.js';
import {
  makePixelTexture, makeSignTexture, makePlazaMosaicTex, makeMuralTex,
  makeRoadTex, makeAsphaltTex, makeTileTex, makeWallTex, makeRoofTex, makeWaterRippleTex,
  replaceMaterialTexture, loadAiSignTexture, makePinoyTarpTexture
} from './textures.js';
import { InstancedBatcher } from '../vfx/instancing.js';
import { ParticlePools } from '../vfx/pools.js';
import { StudioPostFX } from '../vfx/postprocess.js';
import { applyWindShader } from '../vfx/windShader.js';
import { createWetPuddleMaterial } from '../vfx/wetPuddleShader.js';
import { buildAllInteriors } from './interiors.js';
import { buildCurvedRiverAndBridges, buildCityExpansion } from './cityExpansion.js';
import { buildAmbientTownRoutines } from './ambientRoutines.js';
import {
  getRiverCenterZ, getRiverHalfWidth, isNearAnyBridge, getRoadSpatialIndex
} from './riverMath.js';

export function createWorld() {
  const w = {
    scene: null,
    camera: null,
    renderer: null,
    postFX: null,
    wetPuddleMat: null,
    windShaderCount: 0,
    townGroup: null,
    mallGroup: null,
    bahayGroup: null,
    campusGroup: null,
    cbdGroup: null,
    baguioGroup: null,
    churchGroup: null,
    farmGroup: null,
    museumGroup: null,
    gardenPlantMeshes: [],

    skyDome: null, skyShaderMat: null, waterShaderMat: null, rimLight: null, lastSkyBucket: -1,
    sunLight: null, hemiLight: null, ambientLight: null,
    streetPointLights: [], allLampPositions: [], lampCones: [], lampGroundPools: [], lrtTrainGroup: null,
    floodWaterMesh: null, plazaGardenGroup: null, proCourtMesh: null,
    myBizSignMesh: null, myBizUpgradeGroup: null,
    bahayFirstRoof: null, bahaySecondFloorGroup: null, bahaySecondRoof: null,
    bahayThirdFloorGroup: null, bahayGarageGroup: null, bahayDecorGroups: {},
    renoMeshes: { banig: null, bed: null, aircon: null, pc: null, tv: null, trophies: [] },

    playerMesh: null, playerParts: {}, playerUmbrella: null,
    bikeMesh: null, ebikeMesh: null, vespaMesh: null, tricycleMesh: null, todaSidecarPassenger: null, jeepRideMesh: null,
    bikeWheels: [], ebikeWheels: [], vespaWheels: [], tricycleWheels: [], jeepRideWheels: [],
    vehiclePaintMats: [], playerHeadlightBeam: null, playerHeadlightGroundPool: null, playerTailLightMat: null,
    playerGearMeshes: {}, playerAccMeshes: {},

    tahoMesh: null, aspinMesh: null, aspinTail: null, tanodMesh: null,
    maritesMesh: null, balutMesh: null, peryaBooth: null, barberPoleMesh: null,
    homeFanBlades: null, muningMesh: null, ferrisWheelMesh: null, ferrisGondolas: [],
    peryaCarouselMesh: null, peryaCarouselHorses: [], peryaVikingMesh: null,
    peryaOctopusMesh: null, peryaOctopusArms: [], peryaGlowBulbs: [],
    petAccGroups: [],
    todaBeacon: null, todaPickupNpc: null, ecoPatrolMeshes: [], medMissionMeshes: [],
    bulletinBoardPos: { x: -35.5, z: 4.2 },
    farmGatePos: { x: -73.8, z: -20.5 },

    crowdNPCs: [], jeepMeshes: [], jeepSolarUpgrades: [], trikeMeshes: [], cloudMeshes: [], collectMeshes: [],
    swayPalms: [], mayaBirds: [], gamugamoMoths: [], headlightBeams: [], doorLightPools: [],
    deliveryBeacon: null, gpsBeaconMesh: null, flagBannerGroup: null, parolMesh: null,
    sunHaloSprite: null, moonHaloSprite: null, ledCtx: null, ledTex: null, ledScrollX: 0,
    vidCtx: null, vidTex: null,

    masterPlanGroups: {}, welcomeArchBeams: [], welcomeArchGoldMats: [],
    digSpotMeshes: [], skyLanterns: [], festivalPetals: [],

    fountainDrops: [], windowMaterials: [], lampBulbMaterials: [], roadMatRef: null,
    trafficLights: [], rooftopFans: [], skyPlanes: [],
    swanBoats: [], baguioMist: [], burnhamLakeMesh: null,
    bistroBulbs: [], sittingNPCs: [], sampayanClothes: [], campusFans: [], mallFountainDrops: [],
    rainPuddles: [], sunBeams: [], neonTubes: [], butterflies: [], plazaFireflies: [], roosterMesh: null,
    creekDragonflies: [], loobanHens: [], livingActionNpcs: [], bagsakanGroup: null, townYardDecorGroups: {},
    cbdBeacons: [], cbdTickerCtx: null, cbdTickerTex: null, cbdTickerX: 0,
    livingPersons: [],
    targetFogCol: new THREE.Color(0x93c5fd),
    targetSunCol: new THREE.Color(0xfff1c9),

    starFieldPoints: null, dustMotes: null, lampHalos: [], skylineWinMats: [],
    skylineFacadeMeshes: [], skylineDayMat: null, skylineNightMat: null, skylineBeacons: [],
    sorbetesCart: null, sorbetesDir: 1, fishballCart: null, courtBall: null, courtKids: [],
    banderitaFlags: [], maligayaCreekMesh: null, rainbowGroup: null,
    waterRippleTex: null, porchLightMats: [], sampaguitaGarlands: [], karinTvMat: null,
    rainPoints: null, fireflyPoints: null, sunMesh: null, moonMesh: null,
    courtFloodMats: [], churchVotiveFlames: [], escalatorSteps: [],

    townColliders: [], mallColliders: [], bahayColliders: [], campusColliders: [],
    cbdColliders: [], baguioColliders: [], churchColliders: [], farmColliders: [], museumColliders: [],

    particles: null,
    collectSharedGeo: null,
    collectSharedMat: null,
    tmpCamVec: new THREE.Vector3(),
    tmpProjVec: new THREE.Vector3()
  };

  const _skyTmpTop = new THREE.Color();
  const _skyTmpMid = new THREE.Color();
  const _skyTmpBot = new THREE.Color();
  const _skyTgtTop = new THREE.Color();
  const _skyTgtMid = new THREE.Color();
  const _skyTgtBot = new THREE.Color();
  const _skyWxTop  = new THREE.Color();
  const _skyWxMid  = new THREE.Color();
  const _skyWxBot  = new THREE.Color();
  const _SKY_KEYS = [
    { h: 0.0,  top: 0x050816, mid: 0x0f172a, bot: 0x1e293b, stars: 1.0 },
    { h: 4.8,  top: 0x091128, mid: 0x1e2948, bot: 0x334155, stars: 0.85 },
    { h: 5.8,  top: 0x1d356e, mid: 0x9d4edd, bot: 0xfb923c, stars: 0.25 },
    { h: 6.7,  top: 0x1d4ed8, mid: 0xf472b6, bot: 0xfde68a, stars: 0.0 },
    { h: 8.2,  top: 0x0284c7, mid: 0x38bdf8, bot: 0xdff4ff, stars: 0.0 },
    { h: 14.8, top: 0x0369a1, mid: 0x38bdf8, bot: 0xe0f2fe, stars: 0.0 },
    { h: 16.4, top: 0x1d4ed8, mid: 0x60a5fa, bot: 0xfef08a, stars: 0.0 },
    { h: 17.5, top: 0x312e81, mid: 0xea580c, bot: 0xfdba74, stars: 0.08 },
    { h: 18.4, top: 0x1e1b4b, mid: 0x9a3412, bot: 0xf97316, stars: 0.42 },
    { h: 19.4, top: 0x090e22, mid: 0x1e293b, bot: 0x334155, stars: 0.88 },
    { h: 21.0, top: 0x050816, mid: 0x0f172a, bot: 0x1e293b, stars: 1.0 },
    { h: 24.0, top: 0x050816, mid: 0x0f172a, bot: 0x1e293b, stars: 1.0 }
  ];

  function updateSkyDome(h, weather, dt = 0) {
    if (!w.skyShaderMat) return;
    const u = w.skyShaderMat.uniforms;
    const hr = ((h % 24) + 24) % 24;
    let k0 = _SKY_KEYS[0], k1 = _SKY_KEYS[_SKY_KEYS.length - 1];
    for (let i = 0; i < _SKY_KEYS.length - 1; i++) {
      if (hr >= _SKY_KEYS[i].h && hr <= _SKY_KEYS[i + 1].h) {
        k0 = _SKY_KEYS[i]; k1 = _SKY_KEYS[i + 1]; break;
      }
    }
    const span = Math.max(0.001, k1.h - k0.h);
    const rawT = (hr - k0.h) / span;
    const t = rawT * rawT * (3 - 2 * rawT); // smoothstep

    _skyTgtTop.setHex(k0.top).lerp(_skyTmpTop.setHex(k1.top), t);
    _skyTgtMid.setHex(k0.mid).lerp(_skyTmpMid.setHex(k1.mid), t);
    _skyTgtBot.setHex(k0.bot).lerp(_skyTmpBot.setHex(k1.bot), t);
    let tgtStars = k0.stars + (k1.stars - k0.stars) * t;

    // Smooth atmospheric weather tinting (overcast rain / dramatic typhoon!)
    const nightWeight = hr >= 19.0 || hr < 5.5 ? 1.0 : (hr >= 17.5 ? (hr - 17.5) / 1.5 : (hr < 7.0 ? (7.0 - hr) / 1.5 : 0.0));
    if (weather === 'typhoon') {
      _skyWxTop.setHex(nightWeight > 0.5 ? 0x060a14 : 0x111a2c);
      _skyWxMid.setHex(nightWeight > 0.5 ? 0x131d31 : 0x334155);
      _skyWxBot.setHex(nightWeight > 0.5 ? 0x1e293b : 0x475569);
      _skyTgtTop.lerp(_skyWxTop, 0.88);
      _skyTgtMid.lerp(_skyWxMid, 0.88);
      _skyTgtBot.lerp(_skyWxBot, 0.88);
      tgtStars = 0.0;
    } else if (weather === 'rain') {
      _skyWxTop.setHex(nightWeight > 0.5 ? 0x0a1122 : 0x2c3e58);
      _skyWxMid.setHex(nightWeight > 0.5 ? 0x1b273c : 0x5b6e87);
      _skyWxBot.setHex(nightWeight > 0.5 ? 0x28354b : 0x8fa3ba);
      _skyTgtTop.lerp(_skyWxTop, 0.78);
      _skyTgtMid.lerp(_skyWxMid, 0.78);
      _skyTgtBot.lerp(_skyWxBot, 0.78);
      tgtStars = 0.0;
    }

    if (dt > 0 && w._skyInitDone) {
      const rate = Math.min(1, dt * 1.85);
      u.uTopColor.value.lerp(_skyTgtTop, rate);
      u.uMidColor.value.lerp(_skyTgtMid, rate);
      u.uBotColor.value.lerp(_skyTgtBot, rate);
      u.uStars.value += (tgtStars - u.uStars.value) * rate;
    } else {
      u.uTopColor.value.copy(_skyTgtTop);
      u.uMidColor.value.copy(_skyTgtMid);
      u.uBotColor.value.copy(_skyTgtBot);
      u.uStars.value = tgtStars;
      w._skyInitDone = true;
    }
  }

  function buildCleanGableRoof(bw, bd, pitchH, wallMat, roofMat) {
    const grp = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(-bw / 2, 0);
    shape.lineTo(bw / 2, 0);
    shape.lineTo(0, pitchH);
    shape.closePath();
    const extrude = new THREE.ExtrudeGeometry(shape, { depth: bd, bevelEnabled: false });
    extrude.translate(0, 0, -bd / 2);
    const gable = new THREE.Mesh(extrude, wallMat);
    gable.castShadow = true;
    grp.add(gable);

    const slopeLen = Math.hypot(bw / 2 + 0.55, pitchH);
    const ang = Math.atan2(pitchH, bw / 2 + 0.55);
    const panelGeo = new THREE.BoxGeometry(slopeLen, 0.24, bd + 1.0);
    const leftP = new THREE.Mesh(panelGeo, roofMat);
    leftP.position.set(-(bw / 4 + 0.14), pitchH / 2 + 0.08, 0);
    leftP.rotation.z = ang;
    leftP.castShadow = true;
    const rightP = new THREE.Mesh(panelGeo, roofMat);
    rightP.position.set(bw / 4 + 0.14, pitchH / 2 + 0.08, 0);
    rightP.rotation.z = -ang;
    rightP.castShadow = true;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, bd + 1.1), roofMat);
    ridge.position.set(0, pitchH + 0.12, 0);
    grp.add(leftP, rightP, ridge);
    return grp;
  }

  // Shared stylized character geometries (sculpted, rounded, expressive — NOT boxy Roblox cubes!)
  const charGeo = {
    head:     new THREE.SphereGeometry(0.35, 14, 12),
    hairCap:  new THREE.SphereGeometry(0.365, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairTuft: new THREE.SphereGeometry(0.14, 8, 8),
    ear:      new THREE.SphereGeometry(0.08, 8, 6),
    eye:      new THREE.SphereGeometry(0.052, 8, 6),
    glint:    new THREE.SphereGeometry(0.018, 6, 6),
    cheek:    new THREE.SphereGeometry(0.048, 6, 6),
    nose:     new THREE.SphereGeometry(0.032, 6, 6),
    neck:     new THREE.CylinderGeometry(0.11, 0.13, 0.18, 8),
    torso:    new THREE.CylinderGeometry(0.32, 0.26, 0.78, 12),
    hipPelv:  new THREE.SphereGeometry(0.27, 10, 8),
    collar:   new THREE.TorusGeometry(0.20, 0.05, 6, 12),
    belt:     new THREE.CylinderGeometry(0.275, 0.275, 0.10, 12),
    sleeve:   new THREE.SphereGeometry(0.13, 8, 8),
    armUpper: new THREE.CylinderGeometry(0.095, 0.085, 0.34, 8),
    armLower: new THREE.CylinderGeometry(0.082, 0.072, 0.30, 8),
    hand:     new THREE.SphereGeometry(0.085, 8, 6),
    legUpper: new THREE.CylinderGeometry(0.12, 0.105, 0.38, 8),
    legLower: new THREE.CylinderGeometry(0.10, 0.088, 0.34, 8),
    shoe:     new THREE.SphereGeometry(0.13, 8, 6),
    sole:     new THREE.BoxGeometry(0.22, 0.06, 0.34),
    shadow:   new THREE.CircleGeometry(0.62, 16)
  };
  const sharedEyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const sharedGlintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const sharedCheekMat = new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.48 });
  const sharedCollarMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const sharedBeltMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const sharedSoleMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
  const sharedShadowMat = new THREE.MeshBasicMaterial({ color: 0x090d1a, transparent: true, opacity: 0.32, depthWrite: false });

  function buildVoxelPerson({ shirt = 0xf1faee, pants = 0x2b4570, skin = 0xc68642, hair = 0x1a1a2e, hat = null, pack = null, isPlayer = false }) {
    const grp = new THREE.Group();
    const bodyRoot = new THREE.Group();
    grp.add(bodyRoot);

    const skinMat = new THREE.MeshLambertMaterial({ color: skin });
    const hairMat = new THREE.MeshLambertMaterial({ color: hair });
    const shirtMat = new THREE.MeshLambertMaterial({ color: shirt });
    const pantsMat = new THREE.MeshLambertMaterial({ color: pants });
    const shoeMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });

    // Articulated Legs pivoted cleanly at hips (y = 0.78)
    const makeLeg = (sx) => {
      const hip = new THREE.Group();
      hip.position.set(sx, 0.78, 0);
      const u = new THREE.Mesh(charGeo.legUpper, pantsMat); u.position.y = -0.19; u.castShadow = isPlayer;
      const knee = new THREE.Group(); knee.position.set(0, -0.36, 0);
      const l = new THREE.Mesh(charGeo.legLower, pantsMat); l.position.y = -0.17; l.castShadow = isPlayer;
      const shoe = new THREE.Mesh(charGeo.shoe, shoeMat); shoe.scale.set(0.95, 0.72, 1.35); shoe.position.set(0, -0.34, 0.06);
      const sole = new THREE.Mesh(charGeo.sole, sharedSoleMat); sole.position.set(0, -0.39, 0.05);
      knee.add(l, shoe, sole);
      hip.add(u, knee);
      hip.userData.knee = knee;
      return hip;
    };
    const legL = makeLeg(-0.17);
    const legR = makeLeg(0.17);

    // Sculpted Tapered Torso + Pelvis + Collar + Belt
    const torsoGrp = new THREE.Group();
    torsoGrp.position.set(0, 1.18, 0);
    const torso = new THREE.Mesh(charGeo.torso, shirtMat); torso.scale.set(1.05, 1.0, 0.78); torso.castShadow = isPlayer;
    const pelv = new THREE.Mesh(charGeo.hipPelv, pantsMat); pelv.scale.set(1.08, 0.62, 0.84); pelv.position.y = -0.38;
    const belt = new THREE.Mesh(charGeo.belt, sharedBeltMat); belt.scale.set(1.04, 1.0, 0.80); belt.position.y = -0.32;
    const collar = new THREE.Mesh(charGeo.collar, sharedCollarMat); collar.rotation.x = Math.PI / 2; collar.position.y = 0.37;
    const neck = new THREE.Mesh(charGeo.neck, skinMat); neck.position.y = 0.44;
    torsoGrp.add(torso, pelv, belt, collar, neck);

    // Articulated Arms pivoted cleanly at rounded shoulders (y = 1.48)
    const makeArm = (sx) => {
      const sh = new THREE.Group();
      sh.position.set(sx, 1.48, 0);
      const slv = new THREE.Mesh(charGeo.sleeve, shirtMat);
      const u = new THREE.Mesh(charGeo.armUpper, shirtMat); u.position.y = -0.16;
      const elbow = new THREE.Group(); elbow.position.set(0, -0.32, 0);
      const l = new THREE.Mesh(charGeo.armLower, skinMat); l.position.y = -0.15;
      const hand = new THREE.Mesh(charGeo.hand, skinMat); hand.position.y = -0.32;
      elbow.add(l, hand);
      sh.add(slv, u, elbow);
      sh.userData.elbow = elbow;
      return sh;
    };
    const armL = makeArm(-0.41);
    const armR = makeArm(0.41);

    // Expressive Sculpted Rounded Head + Hair + Catchlight Eyes + Blush Cheeks + Smile
    const head = new THREE.Group();
    head.position.set(0, 1.94, 0);
    const skull = new THREE.Mesh(charGeo.head, skinMat); skull.scale.set(1.0, 1.03, 0.96); skull.castShadow = isPlayer;
    const hairCap = new THREE.Mesh(charGeo.hairCap, hairMat); hairCap.position.set(0, 0.04, -0.02); hairCap.rotation.x = -0.18;
    const tuft1 = new THREE.Mesh(charGeo.hairTuft, hairMat); tuft1.scale.set(1.3, 0.8, 1.0); tuft1.position.set(-0.14, 0.28, 0.16);
    const tuft2 = new THREE.Mesh(charGeo.hairTuft, hairMat); tuft2.scale.set(1.1, 0.75, 0.9); tuft2.position.set(0.14, 0.27, 0.17);
    const earL = new THREE.Mesh(charGeo.ear, skinMat); earL.position.set(-0.34, -0.02, 0);
    const earR = new THREE.Mesh(charGeo.ear, skinMat); earR.position.set(0.34, -0.02, 0);
    const nose = new THREE.Mesh(charGeo.nose, skinMat); nose.position.set(0, -0.04, 0.34);
    head.add(skull, hairCap, tuft1, tuft2, earL, earR, nose);

    const eyes = [];
    [-0.13, 0.13].forEach(ex => {
      const e = new THREE.Mesh(charGeo.eye, sharedEyeMat);
      e.scale.set(0.85, 1.15, 0.6);
      e.position.set(ex, 0.03, 0.31);
      const gl = new THREE.Mesh(charGeo.glint, sharedGlintMat);
      gl.position.set(0.018, 0.022, 0.035);
      e.add(gl);
      head.add(e);
      eyes.push(e);

      const ch = new THREE.Mesh(charGeo.cheek, sharedCheekMat);
      ch.scale.set(1.2, 0.65, 0.5);
      ch.position.set(ex * 1.48, -0.06, 0.28);
      head.add(ch);
    });

    if (hat !== null) {
      const capMat = new THREE.MeshLambertMaterial({ color: hat });
      const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), capMat);
      capDome.position.set(0, 0.08, 0);
      const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.05, 12, 1, false, -0.9, 1.8), capMat);
      capBrim.position.set(0, 0.14, 0.22);
      head.add(capDome, capBrim);
    }

    let packMat = null;
    if (pack !== null) {
      packMat = new THREE.MeshLambertMaterial({ color: pack });
      const pk = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.58, 0.24), packMat);
      pk.position.set(0, 0.02, -0.32);
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.26), sharedBeltMat);
      flap.position.set(0, 0.22, -0.32);
      torsoGrp.add(pk, flap);
    }

    bodyRoot.add(legL, legR, torsoGrp, armL, armR, head);

    // Soft Ground Contact Shadow Disc
    const shDisc = new THREE.Mesh(charGeo.shadow, sharedShadowMat);
    shDisc.rotation.x = -Math.PI / 2;
    shDisc.position.y = 0.03;
    grp.add(shDisc);

    if (isPlayer) {
      const umb = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.55, 6), shoeMat); pole.position.set(0.42, 2.0, 0.14);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.44, 10), new THREE.MeshLambertMaterial({ color: 0x4dabf7 })); canopy.position.set(0.22, 2.84, 0.1);
      umb.add(pole, canopy); umb.visible = false; grp.add(umb); w.playerUmbrella = umb;

      const bwGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.14, 12); bwGeo.rotateZ(Math.PI / 2);
      const bwMat = new THREE.MeshLambertMaterial({ color: 0x18181b });
      const rimMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
      const spokeGeo = new THREE.BoxGeometry(0.18, 0.62, 0.08);
      const makeSpokeWheel = (yPos, zPos, xPos = 0) => {
        const wg = new THREE.Group(); wg.position.set(xPos, yPos, zPos);
        wg.add(new THREE.Mesh(bwGeo, bwMat), new THREE.Mesh(spokeGeo, rimMat));
        return wg;
      };

      w.bikeMesh = new THREE.Group();
      const bF = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 1.5), new THREE.MeshLambertMaterial({ color: 0xe63946 })); bF.position.set(0, 0.65, 0);
      const bB = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.1, 0.1), new THREE.MeshLambertMaterial({ color: 0xd1d5db })); bB.position.set(0, 1.15, 0.62);
      const bw1 = makeSpokeWheel(0.42, 0.72), bw2 = makeSpokeWheel(0.42, -0.72);
      w.bikeWheels = [bw1, bw2];
      w.bikeMesh.add(bF, bB, bw1, bw2); w.bikeMesh.visible = false; grp.add(w.bikeMesh);

      w.ebikeMesh = new THREE.Group();
      const eD = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.35, 1.85), new THREE.MeshLambertMaterial({ color: 0x2563eb })); eD.position.set(0, 0.48, 0);
      const eFr = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.95, 0.32), new THREE.MeshLambertMaterial({ color: 0x38bdf8 })); eFr.position.set(0, 0.95, 0.78);
      const ew1 = makeSpokeWheel(0.36, 0.75), ew2 = makeSpokeWheel(0.36, -0.75);
      w.ebikeWheels = [ew1, ew2];
      w.ebikeMesh.add(eD, eFr, ew1, ew2); w.ebikeMesh.visible = false; grp.add(w.ebikeMesh);

      // Personal Driveable 3D Vespa Scooter (selectable paint + headlight!)
      const vespaPaintM = new THREE.MeshPhongMaterial({ color: 0xdbeafe, shininess: 95 });
      w.vehiclePaintMats.push(vespaPaintM);
      w.vespaMesh = new THREE.Group();
      const vBody = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.44, 1.95), vespaPaintM); vBody.position.set(0, 0.56, -0.05);
      const vShield = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.05, 0.28), vespaPaintM); vShield.position.set(0, 0.98, 0.80); vShield.rotation.x = -0.18;
      const vSeat = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.85), new THREE.MeshLambertMaterial({ color: 0x78350f })); vSeat.position.set(0, 0.88, -0.35);
      const vHandle = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.10, 0.12), rimMat); vHandle.position.set(0, 1.44, 0.72);
      const vLamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a })); vLamp.position.set(0, 1.38, 0.96);
      const vw1 = makeSpokeWheel(0.36, 0.76), vw2 = makeSpokeWheel(0.36, -0.76);
      w.vespaWheels = [vw1, vw2];
      w.vespaMesh.add(vBody, vShield, vSeat, vHandle, vLamp, vw1, vw2);
      w.vespaMesh.visible = false; grp.add(w.vespaMesh);

      // Personal Driveable 3D FILIPINO TODA TRICYCLE WITH SIDECAR & PASSENGER SEAT (Generous headroom!)
      w.tricycleMesh = new THREE.Group();
      const triMotoMat = new THREE.MeshPhongMaterial({ color: 0x16a34a, shininess: 85 });
      const triCabMat  = new THREE.MeshPhongMaterial({ color: 0xfacc15, shininess: 95 });
      const triRoofMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
      const triMotoBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.50, 1.85), triMotoMat); triMotoBody.position.set(0, 0.60, 0);
      const triHandle   = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.10, 0.12), rimMat); triHandle.position.set(0, 1.24, 0.72);
      const triHeadLamp = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a })); triHeadLamp.position.set(0, 1.18, 0.95);
      const triSideTub  = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.72, 1.72), triCabMat); triSideTub.position.set(0.96, 0.66, -0.05);
      const triSideWind = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.66, 0.08), new THREE.MeshPhongMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48 })); triSideWind.position.set(0.96, 1.38, 0.72);
      const triDriverWind = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.08), new THREE.MeshPhongMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42 })); triDriverWind.position.set(0.0, 1.56, 0.76);
      const triRoof     = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.12, 2.04), triRoofMat); triRoof.position.set(0.56, 2.30, -0.05);
      const triRoofTrim = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.07, 2.08), triCabMat); triRoofTrim.position.set(0.56, 2.22, -0.05);
      const triSign     = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.28), new THREE.MeshBasicMaterial({ map: makeSignTexture('MALIGAYA TODA #14', '#14532d', '#fde047', '#fff'), side: THREE.DoubleSide }));
      triSign.position.set(0.56, 2.46, 0.88);
      [[-0.36, 0.75], [0.36, 0.75], [1.48, 0.75], [-0.36, -0.88], [0.36, -0.88], [1.48, -0.88]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.44, 6), rimMat);
        post.position.set(px, 1.58, pz); w.tricycleMesh.add(post);
      });
      const tw1 = makeSpokeWheel(0.38, 0.78, 0), tw2 = makeSpokeWheel(0.38, -0.78, 0), tw3 = makeSpokeWheel(0.38, -0.15, 1.56);
      w.tricycleWheels = [tw1, tw2, tw3];
      // Visible 3D Passenger riding inside the TODA Sidecar when picked up!
      const pax = new THREE.Group();
      const paxTorso = new THREE.Mesh(charGeo.torso, new THREE.MeshLambertMaterial({ color: 0xf472b6 })); paxTorso.scale.set(0.85, 0.78, 0.75); paxTorso.position.set(0.96, 1.02, -0.12);
      const paxHead  = new THREE.Mesh(charGeo.head, new THREE.MeshLambertMaterial({ color: 0xc68642 })); paxHead.scale.set(0.85, 0.85, 0.85); paxHead.position.set(0.96, 1.48, -0.12);
      const paxHair  = new THREE.Mesh(charGeo.hairCap, new THREE.MeshLambertMaterial({ color: 0x1a1a2e })); paxHair.scale.set(0.86, 0.86, 0.86); paxHair.position.set(0.96, 1.52, -0.14);
      pax.add(paxTorso, paxHead, paxHair);
      pax.visible = false;
      w.todaSidecarPassenger = pax;
      w.playerTailLightMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
      const triTail1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.08), w.playerTailLightMat); triTail1.position.set(0, 0.80, -0.95);
      const triTail2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), w.playerTailLightMat); triTail2.position.set(1.32, 0.78, -0.92);
      w.tricycleMesh.add(triMotoBody, triHandle, triHeadLamp, triSideTub, triSideWind, triDriverWind, triRoof, triRoofTrim, triSign, tw1, tw2, tw3, pax, triTail1, triTail2);
      w.tricycleMesh.visible = false;
      grp.add(w.tricycleMesh);

      // Personal Custom Pinoy Owner-Type Jeep (Stainless/Painted + Roll Bar + Spare Tire + Headlights + Brake Lamps!)
      const jeepPaintM = new THREE.MeshPhongMaterial({ color: 0xdbeafe, shininess: 110 });
      const jeepChromeM = new THREE.MeshPhongMaterial({ color: 0xe2e8f0, shininess: 120 });
      const jeepCanvM = new THREE.MeshLambertMaterial({ color: 0x1e293b });
      w.vehiclePaintMats.push(jeepPaintM);
      w.jeepRideMesh = new THREE.Group();
      const jTub = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.75, 3.15), jeepPaintM); jTub.position.set(0, 0.78, -0.12);
      const jHood = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.68, 1.15), jeepPaintM); jHood.position.set(0, 0.96, 1.18);
      const jGrille = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.52, 0.12), jeepChromeM); jGrille.position.set(0, 0.88, 1.78);
      const jBumper = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.20, 0.24), jeepChromeM); jBumper.position.set(0, 0.50, 1.88);
      const jWind = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.65, 0.08), new THREE.MeshPhongMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, shininess: 100 }));
      jWind.position.set(0, 1.62, 0.66); jWind.rotation.x = -0.18;
      const jRoll1 = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.12, 2.25), jeepCanvM); jRoll1.position.set(0, 2.18, -0.35);
      [[-0.78, 0.65], [0.78, 0.65], [-0.78, -1.42], [0.78, -1.42]].forEach(([px, pz]) => {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.15, 6), jeepChromeM);
        bar.position.set(px, 1.62, pz); w.jeepRideMesh.add(bar);
      });
      const jSpare = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 10), bwMat);
      jSpare.rotation.x = Math.PI / 2; jSpare.position.set(0, 0.92, -1.78);
      [-0.55, 0.55].forEach(hx => {
        const hl = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        hl.position.set(hx, 0.95, 1.82); w.jeepRideMesh.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), w.playerTailLightMat);
        tl.position.set(hx * 1.18, 0.86, -1.72); w.jeepRideMesh.add(tl);
      });
      const jwGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.28, 12); jwGeo.rotateZ(Math.PI / 2);
      const jSpoke = new THREE.BoxGeometry(0.32, 0.58, 0.10);
      w.jeepRideWheels = [];
      [[-0.92, 0.46, 1.05], [0.92, 0.46, 1.05], [-0.92, 0.46, -1.05], [0.92, 0.46, -1.05]].forEach(([wx, wy, wz]) => {
        const wg = new THREE.Group(); wg.position.set(wx, wy, wz);
        wg.add(new THREE.Mesh(jwGeo, bwMat), new THREE.Mesh(jSpoke, jeepChromeM));
        w.jeepRideMesh.add(wg); w.jeepRideWheels.push(wg);
      });
      w.jeepRideMesh.add(jTub, jHood, jGrille, jBumper, jWind, jRoll1, jSpare);
      w.jeepRideMesh.visible = false; grp.add(w.jeepRideMesh);

      // Dual-Layer Soft-Feathered Volumetric Night Headlight Beam + Warm Ground Pool!
      const hlCan = document.createElement('canvas'); hlCan.width = 16; hlCan.height = 64;
      const hlCtx = hlCan.getContext('2d');
      const hlGr = hlCtx.createLinearGradient(0, 0, 0, 64);
      hlGr.addColorStop(0.0, 'rgba(255,250,210,0.85)');
      hlGr.addColorStop(0.45, 'rgba(254,240,138,0.34)');
      hlGr.addColorStop(1.0, 'rgba(254,240,138,0.0)');
      hlCtx.fillStyle = hlGr; hlCtx.fillRect(0, 0, 16, 64);
      const hlFadeTex = new THREE.CanvasTexture(hlCan);

      w.playerHeadlightBeam = new THREE.Group();
      const hlCone = new THREE.Mesh(
        new THREE.ConeGeometry(1.70, 8.6, 12, 1, true),
        new THREE.MeshBasicMaterial({ map: hlFadeTex, color: 0xfef08a, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
      );
      hlCone.rotation.x = -Math.PI / 2;
      hlCone.position.set(0, 0.96, 5.65);
      const hlCore = new THREE.Mesh(
        new THREE.ConeGeometry(0.75, 5.8, 10, 1, true),
        new THREE.MeshBasicMaterial({ map: hlFadeTex, color: 0xfffbeb, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
      );
      hlCore.rotation.x = -Math.PI / 2;
      hlCore.position.set(0, 0.96, 4.25);
      const hlPool = new THREE.Mesh(
        new THREE.CircleGeometry(2.6, 16),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      hlPool.rotation.x = -Math.PI / 2;
      hlPool.scale.set(1.0, 1.85, 1.0);
      hlPool.position.set(0, 0.06, 5.4);
      w.playerHeadlightGroundPool = hlPool;
      w.playerHeadlightBeam.add(hlCone, hlCore, hlPool);
      w.playerHeadlightBeam.visible = false;
      grp.add(w.playerHeadlightBeam);

      // Visible Equipped 3D Gear (attached cleanly to articulated head/body)
      const hpGrp = new THREE.Group();
      const hpMat = new THREE.MeshLambertMaterial({ color: 0x38bdf8 });
      const hpDark = new THREE.MeshLambertMaterial({ color: 0x0f172a });
      const hpBand = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.045, 6, 14, Math.PI), hpDark); hpBand.position.set(0, 0.04, 0);
      const hpL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.10, 10), hpMat); hpL.rotation.z = Math.PI / 2; hpL.position.set(-0.37, 0.0, 0);
      const hpR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.10, 10), hpMat); hpR.rotation.z = Math.PI / 2; hpR.position.set(0.37, 0.0, 0);
      hpGrp.add(hpBand, hpL, hpR); hpGrp.visible = false; head.add(hpGrp);

      const bookMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 0.28), new THREE.MeshLambertMaterial({ color: 0xfacc15 }));
      bookMesh.position.set(-0.56, 0.92, 0.14); bookMesh.visible = false; bodyRoot.add(bookMesh);

      const phoneGrp = new THREE.Group();
      const phBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.05), hpDark);
      const phScr = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.21), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); phScr.position.z = 0.03;
      phoneGrp.add(phBody, phScr); phoneGrp.position.set(0.45, 1.32, 0.42); phoneGrp.rotation.x = -0.5; phoneGrp.visible = false; bodyRoot.add(phoneGrp);
      w.playerGearMeshes = { headphones: hpGrp, book: bookMesh, phone: phoneGrp };

      // Wearable 3D Accessories
      const shadesM = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.13, 0.12), new THREE.MeshBasicMaterial({ color: 0x090d1e })); shadesM.position.set(0, 0.04, 0.32); shadesM.visible = false; head.add(shadesM);
      const buriGrp = new THREE.Group();
      const bBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.80, 0.06, 12), new THREE.MeshLambertMaterial({ color: 0xe6c280 })); bBrim.position.set(0, 0.34, 0);
      const bCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.42, 0.24, 12), new THREE.MeshLambertMaterial({ color: 0xd4a359 })); bCrown.position.set(0, 0.48, 0);
      buriGrp.add(bBrim, bCrown); buriGrp.visible = false; head.add(buriGrp);
      const scarfM = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.09, 8, 14), new THREE.MeshLambertMaterial({ color: 0xdc2626 })); scarfM.rotation.x = Math.PI / 2; scarfM.position.set(0, 1.56, 0.02); scarfM.visible = false; bodyRoot.add(scarfM);
      const sablayM = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.88, 0.44), new THREE.MeshLambertMaterial({ color: 0x7f1d1d })); sablayM.position.set(0.16, 1.20, 0.02); sablayM.rotation.z = 0.40; sablayM.visible = false; bodyRoot.add(sablayM);
      w.playerAccMeshes = { shades: shadesM, buri: buriGrp, scarf: scarfM, sablay: sablayM };

      w.playerParts = { legL, legR, armL, armR, shirtMat, pantsMat, packMat, bodyRoot };
    }

    grp.userData.limbs = { legL, legR, armL, armR };
    grp.userData.head = head;
    grp.userData.torso = torsoGrp;
    grp.userData.bodyRoot = bodyRoot;
    grp.userData.eyes = eyes;
    w.livingPersons.push(grp);
    return grp;
  }
  w.buildVoxelPerson = buildVoxelPerson;

  // =========================================================================
  // GRAND OPEN-AIR BARANGAY PERYA FIESTA CARNIVAL (Walkable Fairground Next to Basketball Court!)
  // Zero rectangular box building — 4 Animated 3D Rides + 3 Striped Booths + Fiesta Lights!
  // =========================================================================
  function buildGrandOpenAirPerya(loc) {
    const grp = new THREE.Group();
    const cx = loc.x, cz = loc.z;
    const redM    = new THREE.MeshLambertMaterial({ color: 0xdc2626 });
    const goldM   = new THREE.MeshPhongMaterial({ color: 0xfacc15, shininess: 95 });
    const blueM   = new THREE.MeshLambertMaterial({ color: 0x1d4ed8 });
    const purpM   = new THREE.MeshLambertMaterial({ color: 0x7e22ce });
    const tealM   = new THREE.MeshLambertMaterial({ color: 0x0d9488 });
    const whiteM  = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
    const steelM  = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const woodM   = new THREE.MeshLambertMaterial({ color: 0x78350f });
    const stripeTex = makePixelTexture(64, 16, (g) => {
      for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f8fafc' : '#dc2626'; g.fillRect(i * 8, 0, 8, 16); }
    });
    const stripeMat = new THREE.MeshLambertMaterial({ map: stripeTex });
    const blueStripeTex = makePixelTexture(64, 16, (g) => {
      for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fef08a' : '#7e22ce'; g.fillRect(i * 8, 0, 8, 16); }
    });
    const purpStripeMat = new THREE.MeshLambertMaterial({ map: blueStripeTex });
    const glowCols = [0xeab308, 0xe11d48, 0x0284c7, 0x16a34a, 0xc026d3];
    const glowMats = glowCols.map(c => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.42 }));
    const bulbGeo = new THREE.SphereGeometry(0.14, 6, 6);

    // 1. Open-Air Festive Carnival Fairground Apron + Striped Perimeter Picket Fence
    const padTex = makeTileTex('#334155', '#1e293b', 14, 12);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(19.0, 0.12, 16.4), new THREE.MeshLambertMaterial({ map: padTex }));
    pad.position.set(0, 0.06, 0); pad.receiveShadow = true; grp.add(pad);
    const walkway = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 15.8), new THREE.MeshLambertMaterial({ map: makeTileTex('#b45309', '#92400e', 6, 14) }));
    walkway.position.set(0, 0.07, 0); grp.add(walkway);
    const crossWalk = new THREE.Mesh(new THREE.BoxGeometry(18.2, 0.14, 3.2), new THREE.MeshLambertMaterial({ map: makeTileTex('#b45309', '#92400e', 14, 4) }));
    crossWalk.position.set(0, 0.07, 0); grp.add(crossWalk);

    // Short carnival rails on West, South & front corners (leaving WIDE open North arch & open East court walkway!)
    const addRail = (rx, rz, rw, rd) => {
      const r = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.78, rd), stripeMat);
      r.position.set(rx, 0.45, rz); grp.add(r);
    };
    addRail(-9.4, 0, 0.22, 16.2);      // West rail along West Ave
    addRail(0, 8.1, 18.8, 0.22);       // South rail along Maligaya Creek
    addRail(-6.6, -8.1, 5.6, 0.22);    // North-West rail
    addRail(6.6, -8.1, 5.6, 0.22);     // North-East rail
    addRail(9.4, -5.6, 0.22, 5.0);     // East-North rail
    addRail(9.4, 5.6, 0.22, 5.0);      // East-South rail (center lz = -3.1..+3.1 stays wide open straight to Basketball Court!)

    // 2. Glowing Perya Entrance Arch (Facing North onto South Blvd!)
    [-3.7, 3.7].forEach(px => {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.4, 0.65), stripeMat);
      pil.position.set(px, 2.7, -7.8); grp.add(pil);
      const topStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), goldM);
      topStar.position.set(px, 5.8, -7.8); grp.add(topStar);
    });
    const archBeam = new THREE.Mesh(new THREE.BoxGeometry(8.8, 3.3, 0.72), purpM);
    archBeam.position.set(0, 5.75, -7.8); grp.add(archBeam);
    const archSign = new THREE.Mesh(
      new THREE.PlaneGeometry(8.4, 3.0),
      new THREE.MeshBasicMaterial({ map: loadAiSignTexture('perya', 'BARANGAY PERYA · FIESTA CARNIVAL', '#2e1065', '#fde047', '#f472b6'), side: THREE.DoubleSide })
    );
    archSign.position.set(0, 5.75, -8.18); archSign.rotation.y = Math.PI; grp.add(archSign);
    const archSignIn = archSign.clone(); archSignIn.position.z = -7.42; archSignIn.rotation.y = 0; grp.add(archSignIn);
    for (let bi = 0; bi < 9; bi++) {
      const b = new THREE.Mesh(bulbGeo, glowMats[bi % glowMats.length]);
      b.position.set(-3.6 + bi * 0.9, 7.55, -7.8); grp.add(b);
      w.peryaGlowBulbs.push(b);
    }

    // 4 Tall Corner Carnival String-Light Poles + Overhead Crisscrossing Fiesta Bulbs!
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    [[-9.0, -7.8], [9.0, -7.8], [-9.0, 7.8], [9.0, 7.8]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 6.6, 6), steelM);
      p.position.set(px, 3.3, pz); grp.add(p);
    });
    [[[-9, -7.8], [9, 7.8]], [[9, -7.8], [-9, 7.8]], [[-9, 0], [9, 0]]].forEach(([[x1, z1], [x2, z2]], wi) => {
      const len = Math.hypot(x2 - x1, z2 - z1);
      const wire = new THREE.Mesh(new THREE.BoxGeometry(len, 0.04, 0.04), wireMat);
      wire.position.set((x1 + x2) / 2, 6.3, (z1 + z2) / 2);
      wire.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
      grp.add(wire);
      for (let i = 1; i <= 7; i++) {
        const f = i / 8;
        const b = new THREE.Mesh(bulbGeo, glowMats[(i + wi) % glowMats.length]);
        b.position.set(x1 + (x2 - x1) * f, 6.12 - Math.sin(f * Math.PI) * 0.35, z1 + (z2 - z1) * f);
        grp.add(b);
        w.peryaGlowBulbs.push(b);
      }
    });

    // 3. RIDE #1 — GIANT ILLUMINATED FERRIS WHEEL ("TSUBIBO") (Back-West: lx = -5.4, lz = +3.6)
    const fwGrp = new THREE.Group();
    fwGrp.position.set(-5.4, 0, 3.6);
    [-1.45, 1.45].forEach(ox => {
      [-0.75, 0.75].forEach(oz => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 9.8, 6), steelM);
        leg.position.set(ox, 4.7, oz);
        leg.rotation.z = ox > 0 ? 0.15 : -0.15;
        fwGrp.add(leg);
      });
    });
    const fwBase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.32, 2.6), purpM); fwBase.position.y = 0.16; fwGrp.add(fwBase);
    w.ferrisWheelMesh = new THREE.Group();
    w.ferrisWheelMesh.position.set(0, 9.2, 0);
    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(4.9, 0.18, 6, 22), new THREE.MeshLambertMaterial({ color: 0xeab308, emissive: 0xa16207, emissiveIntensity: 0.45 }));
    const innerRim = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.12, 6, 18), new THREE.MeshLambertMaterial({ color: 0xc026d3, emissive: 0x86198f, emissiveIntensity: 0.40 }));
    const fwHub = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.75, 12), redM); fwHub.rotation.x = Math.PI / 2;
    w.ferrisWheelMesh.add(outerRim, innerRim, fwHub);
    const gonCols = [0xef4444, 0x38bdf8, 0x22c55e, 0xfacc15, 0xec4899, 0xa855f7, 0xf97316, 0x14b8a6];
    w.ferrisGondolas = [];
    for (let gi = 0; gi < 8; gi++) {
      const a = (gi / 8) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.10, 9.8, 0.10), whiteM);
      sp.rotation.z = a; w.ferrisWheelMesh.add(sp);
      const gWrap = new THREE.Group();
      gWrap.position.set(Math.cos(a) * 4.9, Math.sin(a) * 4.9, 0);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.35, 4), goldM); roof.rotation.y = Math.PI / 4; roof.position.y = 0.35;
      const cab  = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.92, 0.95), new THREE.MeshLambertMaterial({ color: gonCols[gi] })); cab.position.y = -0.22;
      gWrap.add(roof, cab);
      w.ferrisWheelMesh.add(gWrap);
      w.ferrisGondolas.push(gWrap);
    }
    fwGrp.add(w.ferrisWheelMesh);
    grp.add(fwGrp);
    w.townColliders.push({ minX: cx - 7.8, maxX: cx - 3.0, minZ: cz + 2.0, maxZ: cz + 5.2 });

    // 4. RIDE #2 — SPINNING FIESTA CAROUSEL / MERRY-GO-ROUND (Front-West: lx = -5.4, lz = -3.8)
    const carBaseG = new THREE.Group();
    carBaseG.position.set(-5.4, 0, -3.8);
    const carDeck = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.25, 0.42, 16), goldM); carDeck.position.y = 0.21; carBaseG.add(carDeck);
    const carSpin = new THREE.Group();
    const carCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 3.6, 10), goldM); carCenter.position.y = 2.1; carSpin.add(carCenter);
    const carTent = new THREE.Mesh(new THREE.ConeGeometry(3.35, 1.9, 16), stripeMat); carTent.position.y = 4.75; carSpin.add(carTent);
    const carTrim = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.35, 0.38, 16), purpM); carTrim.position.y = 3.75; carSpin.add(carTrim);
    const carSpire = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: 0xfde047 })); carSpire.position.y = 5.9; carSpin.add(carSpire);
    w.peryaCarouselHorses = [];
    const horseCols = [0xf8fafc, 0xf472b6, 0x38bdf8, 0xfacc15, 0x4ade80, 0xfb923c];
    for (let hi = 0; hi < 6; hi++) {
      const a = (hi / 6) * Math.PI * 2;
      const hx = Math.cos(a) * 2.15, hz = Math.sin(a) * 2.15;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 5), goldM);
      pole.position.set(hx, 2.05, hz); carSpin.add(pole);
      const hg = new THREE.Group();
      const hm = new THREE.MeshLambertMaterial({ color: horseCols[hi] });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.95), hm);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.46, 0.36), hm); head.position.set(0, 0.34, 0.38);
      const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.38), redM); saddle.position.y = 0.22;
      hg.add(body, head, saddle);
      hg.position.set(hx, 1.45, hz);
      hg.rotation.y = -a;
      carSpin.add(hg);
      w.peryaCarouselHorses.push({ mesh: hg, phase: hi * 1.05 });
    }
    w.peryaCarouselMesh = carSpin;
    carBaseG.add(carSpin);
    grp.add(carBaseG);
    w.townColliders.push({ minX: cx - 8.4, maxX: cx - 2.4, minZ: cz - 6.8, maxZ: cz - 0.8 });

    // 5. RIDE #3 — SWINGING VIKING PIRATE SHIP ("ANCHORS AWAY") (Back-East: lx = +5.4, lz = +3.8)
    const vikBaseG = new THREE.Group();
    vikBaseG.position.set(5.4, 0, 3.8);
    const vPad = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.28, 3.2), blueM); vPad.position.y = 0.14; vikBaseG.add(vPad);
    [-1.25, 1.25].forEach(oz => {
      [-1.3, 1.3].forEach(ox => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 7.6, 6), blueM);
        leg.position.set(ox * 0.72, 3.7, oz);
        leg.rotation.z = ox > 0 ? 0.28 : -0.28;
        vikBaseG.add(leg);
      });
    });
    const vPivot = new THREE.Group();
    vPivot.position.set(0, 7.2, 0);
    const vAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.8, 8), goldM); vAxle.rotation.x = Math.PI / 2; vPivot.add(vAxle);
    [-0.95, 0.95].forEach(oz => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 5.2, 0.16), goldM);
      arm.position.set(0, -2.6, oz); vPivot.add(arm);
    });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.15, 1.8), woodM); hull.position.y = -5.1; vPivot.add(hull);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.28, 1.9), redM); trim.position.y = -4.5; vPivot.add(trim);
    [-2.5, 2.5].forEach(px => {
      const prow = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.55, 4), goldM);
      prow.position.set(px, -4.15, 0); prow.rotation.z = px > 0 ? -0.45 : 0.45; vPivot.add(prow);
    });
    w.peryaVikingMesh = vPivot;
    vikBaseG.add(vPivot);
    grp.add(vikBaseG);
    w.townColliders.push({ minX: cx + 2.2, maxX: cx + 8.6, minZ: cz + 2.0, maxZ: cz + 5.6 });

    // 6. RIDE #4 — SPINNING FIESTA OCTOPUS RIDE (Front-East: lx = +5.4, lz = -3.4)
    const octBaseG = new THREE.Group();
    octBaseG.position.set(5.4, 0, -3.4);
    const oDeck = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.05, 0.34, 14), tealM); oDeck.position.y = 0.17; octBaseG.add(oDeck);
    const octSpin = new THREE.Group();
    const oDome = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), purpM); oDome.position.y = 1.65; octSpin.add(oDome);
    const oCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 0.7, 8), goldM); oCrown.position.y = 2.65; octSpin.add(oCrown);
    w.peryaOctopusArms = [];
    const podCols = [0xfacc15, 0x38bdf8, 0xf43f5e, 0x4ade80];
    for (let oi = 0; oi < 4; oi++) {
      const ang = (oi / 4) * Math.PI * 2;
      const armPivot = new THREE.Group();
      armPivot.position.set(0, 1.6, 0);
      armPivot.rotation.y = ang;
      const armBar = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.18, 0.18), tealM);
      armBar.position.set(1.15, 0, 0); armPivot.add(armBar);
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.85), new THREE.MeshLambertMaterial({ color: podCols[oi] }));
      pod.position.set(2.3, 0.1, 0); armPivot.add(pod);
      octSpin.add(armPivot);
      w.peryaOctopusArms.push({ mesh: armPivot, phase: oi * 1.57 });
    }
    w.peryaOctopusMesh = octSpin;
    octBaseG.add(octSpin);
    grp.add(octBaseG);
    w.townColliders.push({ minX: cx + 2.8, maxX: cx + 8.0, minZ: cz - 6.0, maxZ: cz - 0.8 });

    // 7. OPEN-AIR CARNIVAL BOOTHS (Center Promenade: Color Game Tent, Drop Ball Plushies & Cotton Candy!)
    // 7A. Iconic 6-Color Pinoy Color Game Table & Striped Tent (lx = 0, lz = -1.6)
    const cgG = new THREE.Group(); cgG.position.set(0, 0, -1.6);
    const cgRoof = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.25, 4), purpStripeMat); cgRoof.rotation.y = Math.PI / 4; cgRoof.position.y = 3.55; cgG.add(cgRoof);
    [[-1.4, -1.1], [1.4, -1.1], [-1.4, 1.1], [1.4, 1.1]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.0, 5), whiteM); p.position.set(px, 1.5, pz); cgG.add(p);
    });
    const cgTbl = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.92, 1.5), woodM); cgTbl.position.y = 0.46; cgG.add(cgTbl);
    // Authentic 6-Color Betting Squares on top of table!
    [0xef4444, 0x2563eb, 0xfacc15, 0x22c55e, 0xec4899, 0xf8fafc].forEach((cc, ci) => {
      const sq = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.56), new THREE.MeshBasicMaterial({ color: cc }));
      sq.position.set(-0.74 + (ci % 3) * 0.74, 0.96, ci < 3 ? -0.34 : 0.34); cgG.add(sq);
    });
    const cgSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 0.56),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('🎲 COLOR GAME · TAYA NA!', '#7e22ce', '#fde047', '#fff'), side: THREE.DoubleSide })
    );
    cgSign.position.set(0, 2.85, -1.15); cgSign.rotation.y = Math.PI; cgG.add(cgSign);
    const barker = buildVoxelPerson({ shirt: 0xfacc15, pants: 0x1e293b, hat: 0xdc2626 });
    barker.position.set(0, 0, 1.05); barker.rotation.y = Math.PI; cgG.add(barker);
    w.livingActionNpcs.push({ mesh: barker, prop: null, phase: 2.1 });
    grp.add(cgG);
    w.townColliders.push({ minX: cx - 1.4, maxX: cx + 1.4, minZ: cz - 2.6, maxZ: cz - 0.6 });

    // 7B. Drop Ball / Ring Toss & Hanging Plushies Prize Tent (lx = 0, lz = +5.2)
    const rtG = new THREE.Group(); rtG.position.set(0, 0, 5.2);
    const rtRoof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.2, 4), stripeMat); rtRoof.rotation.y = Math.PI / 4; rtRoof.position.y = 3.5; rtG.add(rtRoof);
    [[-1.35, -1.0], [1.35, -1.0], [-1.35, 1.0], [1.35, 1.0]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.0, 5), whiteM); p.position.set(px, 1.5, pz); rtG.add(p);
    });
    const rtTbl = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 1.3), blueM); rtTbl.position.y = 0.45; rtG.add(rtTbl);
    // Hanging Colorful Teddy Plushie Prizes!
    [0xf472b6, 0x38bdf8, 0xfacc15, 0xa855f7].forEach((pc, pi) => {
      const toy = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), new THREE.MeshLambertMaterial({ color: pc }));
      toy.position.set(-0.9 + pi * 0.6, 2.55, -0.95); rtG.add(toy);
    });
    const rtSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 0.54),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('🎯 RING TOSS · PLUSHIES!', '#be123c', '#fef08a', '#fff'), side: THREE.DoubleSide })
    );
    rtSign.position.set(0, 2.95, -1.05); rtSign.rotation.y = Math.PI; rtG.add(rtSign);
    grp.add(rtG);
    w.townColliders.push({ minX: cx - 1.35, maxX: cx + 1.35, minZ: cz + 4.3, maxZ: cz + 6.1 });

    // 7C. Glowing Pink Cotton Candy & Popcorn Cart right inside the entrance!
    const ccCart = new THREE.Group(); ccCart.position.set(2.4, 0, -6.2);
    const ccBox = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.95, 0.9), new THREE.MeshLambertMaterial({ color: 0xec4899 })); ccBox.position.y = 0.48; ccCart.add(ccBox);
    const ccFluff1 = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf9a8d4 })); ccFluff1.position.set(-0.32, 1.25, 0); ccCart.add(ccFluff1);
    const ccFluff2 = new THREE.Mesh(new THREE.SphereGeometry(0.30, 8, 8), new THREE.MeshBasicMaterial({ color: 0x7dd3fc })); ccFluff2.position.set(0.32, 1.22, 0); ccCart.add(ccFluff2);
    grp.add(ccCart);

    // 7D. Cheerful Perya Fiesta Fairgoers watching the rides & booths!
    [
      { x: -1.8, z: -4.2, ry: 0.6,  shirt: 0x38bdf8, pants: 0x1e293b, phase: 0.4 },
      { x:  1.9, z:  1.2, ry: -0.9, shirt: 0xf472b6, pants: 0x334155, phase: 1.8 },
      { x: -2.0, z:  2.2, ry: 1.2,  shirt: 0x4ade80, pants: 0x1f2937, phase: 3.1 },
      { x:  2.6, z: -5.1, ry: Math.PI, shirt: 0xfb923c, pants: 0x0f172a, phase: 4.5 }
    ].forEach(fg => {
      const npc = buildVoxelPerson({ shirt: fg.shirt, pants: fg.pants });
      npc.position.set(fg.x, 0, fg.z); npc.rotation.y = fg.ry; grp.add(npc);
      w.livingActionNpcs.push({ mesh: npc, prop: null, phase: fg.phase });
    });

    // Warm glowing carnival ambient light at night!
    const peryaLight = new THREE.PointLight(0xfde047, 0.95, 38);
    peryaLight.position.set(0, 8.8, 0);
    grp.add(peryaLight);

    grp.position.set(cx, 0, cz);
    w.townGroup.add(grp);
  }

  // =========================================================================
  // OPEN-AIR 3D MALIGAYA TODA TRICYCLE TERMINAL (South Blvd!)
  // =========================================================================
  function buildTodaTerminal(loc) {
    const grp = new THREE.Group();
    const grnM = new THREE.MeshLambertMaterial({ color: 0x15803d });
    const ylwM = new THREE.MeshPhongMaterial({ color: 0xfacc15, shininess: 90 });
    const steelM = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const concM = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });

    const pad = new THREE.Mesh(new THREE.BoxGeometry(loc.w, 0.20, loc.d), concM);
    pad.position.y = 0.10; pad.receiveShadow = true; grp.add(pad);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(loc.w - 0.3, 0.22, 0.45), ylwM);
    stripe.position.set(0, 0.11, loc.d / 2 - 0.35); grp.add(stripe);

    // Steel Canopy Roof + Posts
    [[-3.8, -1.8], [3.8, -1.8], [-3.8, 1.8], [3.8, 1.8]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.6, 6), steelM);
      p.position.set(px, 1.8, pz); grp.add(p);
    });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.6, 0.26, loc.d + 0.6), grnM);
    roof.position.set(0, 3.7, 0); roof.rotation.x = 0.08; roof.castShadow = true; grp.add(roof);
    const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.7, 0.18, loc.d + 0.7), ylwM);
    roofTrim.position.set(0, 3.55, 0); roofTrim.rotation.x = 0.08; grp.add(roofTrim);

    // Glowing TODA Signboard facing South Blvd
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 1.05),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('🛺 MALIGAYA TODA · SAKAY NA!', '#14532d', '#fde047', '#fff'), side: THREE.DoubleSide })
    );
    sign.position.set(0, 4.35, loc.d / 2 + 0.18); grp.add(sign);

    // Waiting Bench + Fare Matrix Board
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.48, 0.65), new THREE.MeshLambertMaterial({ color: 0x78350f }));
    bench.position.set(-2.2, 0.34, -1.3); grp.add(bench);
    const fareBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.35),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('TODA FARE MATRIX · ₱95–₱180', '#0f172a', '#4ade80', '#fde047'), side: THREE.DoubleSide })
    );
    fareBoard.position.set(-2.2, 1.85, -1.95); grp.add(fareBoard);

    // Parked 3D Tricycle on the East Bay
    const parkedTri = build3DTricycle(0x16a34a, 'TODA #01');
    parkedTri.position.set(1.8, 0.12, 0.1); parkedTri.rotation.y = -0.35;
    grp.add(parkedTri);

    // Waving Kuya Bert TODA Dispatcher NPC
    const bert = buildVoxelPerson({ shirt: 0x16a34a, pants: 0x1e293b, hat: 0xfacc15 });
    bert.position.set(-0.3, 0.15, 0.4); grp.add(bert);
    w.livingActionNpcs.push({ mesh: bert, prop: null, phase: 0.9 });

    grp.position.set(loc.x, 0, loc.z);
    w.townGroup.add(grp);
    w.townColliders.push({ minX: loc.x - loc.w / 2, maxX: loc.x + loc.w / 2, minZ: loc.z - loc.d / 2, maxZ: loc.z + loc.d / 2 - 0.5 });
  }

  function buildSophisticatedBuilding(loc) {
    if (loc.style === 'perya') { buildGrandOpenAirPerya(loc); return; }
    if (loc.style === 'toda') { buildTodaTerminal(loc); return; }
    const grp = new THREE.Group();
    const wallMat = new THREE.MeshLambertMaterial({ map: makeWallTex(loc.wall) });
    const roofMat = new THREE.MeshLambertMaterial({ map: makeRoofTex(loc.roof) });
    const trimMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
    const frontDir = loc.face === 'south' ? 1 : -1;
    const frontZ = frontDir * (loc.d / 2 + 0.06);

    const base = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.55, 0.42, loc.d + 0.55), new THREE.MeshLambertMaterial({ color: 0x64748b }));
    base.position.set(0, 0.21, 0);
    grp.add(base);
    const body = new THREE.Mesh(new THREE.BoxGeometry(loc.w, loc.h, loc.d), wallMat);
    body.position.set(0, loc.h / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    grp.add(body);

    // Authentic Real-Life Filipino Architecture: Corner Concrete Pilasters & Mid-Level Belt Molding!
    if (loc.style !== 'stall' && loc.style !== 'church') {
      const pilMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.38, loc.h, 0.38), pilMat);
        pil.position.set(sx * (loc.w / 2 - 0.06), loc.h / 2, sz * (loc.d / 2 - 0.06));
        grp.add(pil);
      });
      if (loc.h >= 5.6) {
        const belt = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.26, 0.22, loc.d + 0.26), pilMat);
        belt.position.set(0, 3.65, 0);
        grp.add(belt);
      }
      // Split-type AC outdoor compressor box on side wall
      const acOut = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.58, 0.78), new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }));
      acOut.position.set(loc.w / 2 + 0.16, 2.8, -loc.d * 0.18);
      grp.add(acOut);
    }

    if (loc.style === 'gable') {
      const gRoof = buildCleanGableRoof(loc.w, loc.d, 2.2, wallMat, roofMat);
      gRoof.position.y = loc.h;
      grp.add(gRoof);
      if (loc.id === 'bahay') w.bahayFirstRoof = gRoof;
    } else if (loc.style === 'church') {
      const adobeTrim = new THREE.MeshLambertMaterial({ color: 0xd6c29f });
      const goldMat = new THREE.MeshPhongMaterial({ color: 0xfacc15, shininess: 80 });
      const bronzeBell = new THREE.MeshPhongMaterial({ color: 0x92400e, shininess: 60 });
      const gRoof = buildCleanGableRoof(loc.w, loc.d, 3.4, wallMat, roofMat); gRoof.position.y = loc.h; grp.add(gRoof);
      const ped1 = new THREE.Mesh(new THREE.BoxGeometry(10.5, 2.0, 0.65), adobeTrim); ped1.position.set(0, loc.h + 0.9, frontZ); grp.add(ped1);
      const ped2 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.8, 0.65), adobeTrim); ped2.position.set(0, loc.h + 2.6, frontZ); grp.add(ped2);
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.8, 0.45, 0.7), adobeTrim); cornice.position.set(0, loc.h * 0.55, frontZ); grp.add(cornice);
      [-4.6, -2.4, 2.4, 4.6].forEach(px => {
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, loc.h - 0.4, 8), adobeTrim);
        pil.position.set(px, (loc.h - 0.4) / 2, frontZ + frontDir * 0.14);
        grp.add(pil);
      });
      [-loc.w * 0.40, loc.w * 0.40].forEach(tx => {
        const tz = frontDir * (loc.d / 2 - 1.8);
        const tw = new THREE.Mesh(new THREE.BoxGeometry(3.8, 5.4, 3.8), wallMat); tw.position.set(tx, loc.h + 2.7, tz); grp.add(tw);
        const archOpen = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.3, 4.0), new THREE.MeshBasicMaterial({ color: 0x1e293b })); archOpen.position.set(tx, loc.h + 3.1, tz); grp.add(archOpen);
        const bell = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.95, 8), bronzeBell); bell.position.set(tx, loc.h + 3.0, tz); grp.add(bell);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(2.15, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), roofMat); dome.position.set(tx, loc.h + 5.35, tz); grp.add(dome);
        const tCross = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.3, 0.16), goldMat); tCross.position.set(tx, loc.h + 7.9, tz); grp.add(tCross);
      });
      const roseRim = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.18, 8, 16), adobeTrim); roseRim.position.set(0, loc.h - 3.0, frontZ + frontDir * 0.1); grp.add(roseRim);
      const rose = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.16, 14).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf59e0b })); rose.position.set(0, loc.h - 3.0, frontZ + frontDir * 0.08); grp.add(rose);
      const patio = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.36, 2.6), adobeTrim); patio.position.set(0, 0.18, frontDir * (loc.d / 2 + 1.3)); grp.add(patio);
      const crV = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.8, 0.36), goldMat); crV.position.set(0, loc.h + 4.8, frontZ); grp.add(crV);
      const crH = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.36, 0.36), goldMat); crH.position.set(0, loc.h + 5.2, frontZ); grp.add(crH);
    } else if (loc.style === 'mall') {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.6, 1.2, loc.d + 0.6), roofMat); parapet.position.set(0, loc.h + 0.6, 0); grp.add(parapet);
      const atrium = new THREE.Mesh(new THREE.BoxGeometry(10.5, 6.2, 0.4), new THREE.MeshLambertMaterial({ color: 0x38bdf8, emissive: 0x0c4a6e, transparent: true, opacity: 0.78 })); atrium.position.set(0, 3.2, frontZ + frontDir * 0.12); grp.add(atrium);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.45, 3.0), roofMat); canopy.position.set(0, 4.2, frontDir * (loc.d / 2 + 1.5)); grp.add(canopy);
      [-5.2, 5.2].forEach(px => { const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 4.2, 8), trimMat); pil.position.set(px, 2.1, frontDir * (loc.d / 2 + 2.7)); grp.add(pil); });
    } else if (loc.style === 'market') {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 1.2, 0.55, loc.d + 1.8), roofMat); roof.position.set(0, loc.h + 0.27, 0); grp.add(roof);
      [0x22c55e, 0xeab308, 0xef4444, 0xf97316].forEach((c, i) => {
        const cr = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 1.2), new THREE.MeshLambertMaterial({ color: c }));
        cr.position.set(-4.5 + i * 3.0, 0.45, frontDir * (loc.d / 2 + 0.8));
        grp.add(cr);
      });
    } else if (loc.style === 'civic') {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.8, 0.65, loc.d + 0.8), roofMat); roof.position.set(0, loc.h + 0.32, 0); grp.add(roof);
      const cols = loc.w > 14 ? [-6.8, -3.2, 3.2, 6.8] : [-4.2, 4.2];
      cols.forEach(cx => { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.36, loc.h - 0.5, 8), trimMat); col.position.set(cx, (loc.h - 0.5) / 2, frontDir * (loc.d / 2 + 0.32)); grp.add(col); });
    } else {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.7, 0.52, loc.d + 0.7), roofMat); roof.position.set(0, loc.h + 0.26, 0); grp.add(roof);
      const ac = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 1.2), new THREE.MeshLambertMaterial({ color: 0x94a3b8 })); ac.position.set(-loc.w * 0.25, loc.h + 0.95, 0); grp.add(ac);
      const fanGrp = new THREE.Group(); fanGrp.position.set(-loc.w * 0.25, loc.h + 1.43, 0);
      const darkBlade = new THREE.MeshLambertMaterial({ color: 0x1e293b });
      fanGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.16), darkBlade), new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.95), darkBlade));
      grp.add(fanGrp); w.rooftopFans.push(fanGrp);
      const tankStand = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.45, 1.2), new THREE.MeshLambertMaterial({ color: 0x475569 })); tankStand.position.set(loc.w * 0.26, loc.h + 0.72, -loc.d * 0.18); grp.add(tankStand);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.35, 10), new THREE.MeshPhongMaterial({ color: 0xcbd5e1, shininess: 70 })); tank.position.set(loc.w * 0.26, loc.h + 1.6, -loc.d * 0.18); grp.add(tank);
    }

    // Striped 3D Shop Awnings, Balconies, Grilles, Pipes & Storefront Neon
    if (['panaderia', 'sarisari', 'karinderya', 'ukay', 'mybiz', 'palengke', 'halohalo', 'nursery', 'kakanin', 'flowers', 'buko', 'agrivet'].includes(loc.id)) {
      const awCol = ['panaderia', 'karinderya'].includes(loc.id) ? 0xe63946
        : (['sarisari', 'nursery', 'buko', 'agrivet'].includes(loc.id) ? 0x16a34a
        : (['halohalo', 'kakanin'].includes(loc.id) ? 0x9333ea
        : (loc.id === 'flowers' ? 0xdb2777 : 0x2563eb)));
      const awTex = makePixelTexture(64, 16, (g) => {
        for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f8fafc' : ('#' + awCol.toString(16).padStart(6, '0')); g.fillRect(i * 8, 0, 8, 16); }
      });
      const awn = new THREE.Mesh(new THREE.BoxGeometry(Math.min(loc.w - 0.8, 7.2), 0.16, 1.5), new THREE.MeshLambertMaterial({ map: awTex }));
      awn.position.set(0, Math.min(3.25, loc.h - 1.48), frontZ + frontDir * 0.72);
      awn.rotation.x = frontDir * 0.24;
      grp.add(awn);
    }
    if (['bahay', 'barangay'].includes(loc.id)) {
      const bFloor = new THREE.Mesh(new THREE.BoxGeometry(loc.w * 0.52, 0.18, 1.25), new THREE.MeshLambertMaterial({ color: 0x64748b })); bFloor.position.set(0, 4.1, frontZ + frontDir * 0.62); grp.add(bFloor);
      const bRail = new THREE.Mesh(new THREE.BoxGeometry(loc.w * 0.52, 0.12, 0.12), new THREE.MeshLambertMaterial({ color: 0x1e293b })); bRail.position.set(0, 4.92, frontZ + frontDir * 1.18); grp.add(bRail);
      // Wrought-iron balusters for authentic Filipino balkonahe!
      const balM = new THREE.MeshLambertMaterial({ color: 0x1e293b });
      for (let bx = -loc.w * 0.24; bx <= loc.w * 0.24; bx += 0.65) {
        const bl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.78, 0.06), balM);
        bl.position.set(bx, 4.52, frontZ + frontDir * 1.18); grp.add(bl);
      }
    }
    if (loc.id === 'sarisari') {
      const gMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
      const gGeo = new THREE.BoxGeometry(0.06, 1.4, 0.06);
      for (let gx = -1.6; gx <= 1.6; gx += 0.4) {
        const bar = new THREE.Mesh(gGeo, gMat); bar.position.set(gx, 2.2, frontZ + frontDir * 0.18); grp.add(bar);
      }
      [0xef4444, 0x38bdf8, 0xfacc15, 0x22c55e, 0xa855f7].forEach((sc, si) => {
        const sac = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 0.05), new THREE.MeshLambertMaterial({ color: sc }));
        sac.position.set(-1.2 + si * 0.6, 2.55, frontZ + frontDir * 0.24);
        grp.add(sac);
      });
    }
    const pipeM = new THREE.MeshLambertMaterial({ color: 0x64748b });
    [-loc.w / 2 - 0.06, loc.w / 2 + 0.06].forEach(px => {
      const dp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, loc.h, 6), pipeM);
      dp.position.set(px, loc.h / 2, frontZ - frontDir * 0.25);
      grp.add(dp);
    });
    if (loc.id === 'panaderia') {
      const est = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.15, 0.75), new THREE.MeshPhongMaterial({ color: 0xfef08a, transparent: true, opacity: 0.55, shininess: 90 }));
      est.position.set(2.4, 1.05, frontZ + frontDir * 0.45);
      grp.add(est);
    }
    if (loc.id === 'karinderya') {
      const trayBase = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.85, 0.9), new THREE.MeshPhongMaterial({ color: 0xcbd5e1, shininess: 85 }));
      trayBase.position.set(2.6, 0.425, frontZ + frontDir * 0.55);
      grp.add(trayBase);
    }
    if (loc.id === 'agrivet') {
      [0xfef08a, 0xfb923c, 0x86efac].forEach((sc, si) => {
        const sack = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.05, 0.55), new THREE.MeshLambertMaterial({ color: sc }));
        sack.position.set(-3.4 + si * 0.95, 0.52, frontZ + frontDir * 0.6);
        grp.add(sack);
      });
    }
    if (loc.id === 'nursery' || loc.id === 'flowers') {
      const pColors = loc.id === 'flowers' ? [0xf43f5e, 0xfef08a, 0xec4899, 0xf8fafc] : [0x22c55e, 0x84cc16, 0xfacc15, 0xf472b6];
      pColors.forEach((fc, fi) => {
        const ox = (fi - 1.5) * 1.25;
        const pp = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.38, 6), new THREE.MeshLambertMaterial({ color: 0x9a3412 }));
        pp.position.set(ox, 0.19, frontZ + frontDir * 0.75);
        const pf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), new THREE.MeshLambertMaterial({ color: fc }));
        pf.position.set(ox, 0.58, frontZ + frontDir * 0.75);
        grp.add(pp, pf);
      });
    }
    if (loc.id === 'hardware') {
      const lum = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.65, 0.9), new THREE.MeshLambertMaterial({ color: 0xb45309 }));
      lum.position.set(3.2, 0.325, frontZ + frontDir * 0.7);
      grp.add(lum);
    }
    if (loc.id === 'buko') {
      const bM = new THREE.MeshLambertMaterial({ color: 0x4d7c0f });
      [[-1.6, 0.32], [-1.1, 0.32], [-1.35, 0.72]].forEach(([bx, by]) => {
        const bk = new THREE.Mesh(new THREE.SphereGeometry(0.30, 7, 7), bM);
        bk.position.set(bx, by, frontZ + frontDir * 0.65);
        grp.add(bk);
      });
    }
    if (loc.id === 'baitshop') {
      [-2.2, -1.8, -1.4].forEach((rx) => {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 2.8, 5), new THREE.MeshLambertMaterial({ color: 0xca8a04 }));
        rod.position.set(rx, 1.35, frontZ + frontDir * 0.55); rod.rotation.z = 0.15;
        grp.add(rod);
      });
    }
    if (loc.id === 'furniture') {
      const fb = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 0.8), new THREE.MeshLambertMaterial({ color: 0x92400e }));
      fb.position.set(-3.0, 0.275, frontZ + frontDir * 0.75);
      grp.add(fb);
    }
    if (loc.id === 'museum') {
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), new THREE.MeshPhongMaterial({ color: 0xffd166, shininess: 90 }));
      crest.position.set(0, loc.h + 1.45, frontZ);
      grp.add(crest);
    }
    const mtr = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.65, 0.48), new THREE.MeshLambertMaterial({ color: 0x94a3b8 }));
    mtr.position.set(-loc.w / 2 - 0.08, 1.85, 0.8);
    grp.add(mtr);

    if (['videoke', 'comshop', 'mall', 'perya', 'kakanin'].includes(loc.id)) {
      const nCol = loc.id === 'videoke' ? 0xf43f5e : (loc.id === 'comshop' ? 0x38bdf8 : (loc.id === 'perya' || loc.id === 'kakanin' ? 0xe879f9 : 0xfacc15));
      const nMat = new THREE.MeshBasicMaterial({ color: nCol });
      const nW = Math.min(loc.w - 0.8, 11.5);
      const nTop = new THREE.Mesh(new THREE.BoxGeometry(nW, 0.12, 0.12), nMat); nTop.position.set(0, loc.h - 0.18, frontZ + frontDir * 0.30); grp.add(nTop);
      const nBot = new THREE.Mesh(new THREE.BoxGeometry(nW, 0.12, 0.12), nMat); nBot.position.set(0, loc.h - 1.68, frontZ + frontDir * 0.30); grp.add(nBot);
      w.neonTubes.push({ mat: nMat, baseHex: nCol, phase: Math.random() * 6 });
    }
    if (['videoke', 'comshop', 'mybiz'].includes(loc.id)) {
      const mIdx = loc.id === 'videoke' ? 0 : (loc.id === 'comshop' ? 1 : 2);
      const mural = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(loc.d - 1.2, 4.6), 2.3), new THREE.MeshLambertMaterial({ map: makeMuralTex(mIdx) }));
      mural.position.set(loc.w / 2 + 0.06, 2.1, 0);
      mural.rotation.y = Math.PI / 2;
      grp.add(mural);
    }

    // Flush Framed Signboard — uses Google AI-Generated Authentic Filipino Artworks on Iconic Landmarks!
    const AI_SIGN_MAP = {
      sarisari:   { key: 'sarisari',   h: 2.35, wMax: 7.4 },
      mall:       { key: 'supermall',  h: 3.65, wMax: 11.4 },
      pamantasan: { key: 'school',     h: 2.85, wMax: 9.8 },
      karinderya: { key: 'karinderya', h: 2.45, wMax: 7.6 },
      halohalo:   { key: 'halohalo',   h: 2.25, wMax: 6.4 },
      panaderia:  { key: 'panaderia',  h: 2.35, wMax: 7.2 }
    };
    const aiCfg = AI_SIGN_MAP[loc.id];
    const signW = aiCfg ? Math.min(loc.w - 0.6, aiCfg.wMax) : Math.min(loc.w - 1.2, 9.4);
    const signH = aiCfg ? aiCfg.h : 1.26;
    const signY = aiCfg
      ? (loc.style === 'mall' ? loc.h - 1.55 : Math.max(3.65, loc.h - signH * 0.45 + 0.35))
      : (loc.style === 'mall' ? loc.h - 0.8 : (loc.h - 0.95));
    const signZ = frontZ + frontDir * (loc.style === 'church' ? 0.56 : 0.24);
    const signBack = new THREE.Mesh(new THREE.BoxGeometry(signW + 0.24, signH + 0.18, 0.18), new THREE.MeshLambertMaterial({ color: 0x0f172a }));
    signBack.position.set(0, signY, signZ - frontDir * 0.08);
    grp.add(signBack);
    const signTex = aiCfg ? loadAiSignTexture(aiCfg.key, loc.sign) : makeSignTexture(loc.sign);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), new THREE.MeshBasicMaterial({ map: signTex }));
    sign.position.set(0, signY, signZ + frontDir * 0.03);
    if (frontDir < 0) sign.rotation.y = Math.PI;
    grp.add(sign);

    if (loc.id === 'mybiz') {
      w.myBizSignMesh = sign;
      w.myBizUpgradeGroup = new THREE.Group();
      const bCanopy = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.3, 2.4), new THREE.MeshLambertMaterial({ color: 0xf43f5e })); bCanopy.position.set(0, 3.2, frontDir * (loc.d / 2 + 1.2));
      const bSign2 = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 1.2, 10), new THREE.MeshLambertMaterial({ color: 0x38bdf8 })); bSign2.position.set(2.5, loc.h + 1.1, 0);
      w.myBizUpgradeGroup.add(bCanopy, bSign2);
      w.myBizUpgradeGroup.visible = false;
      grp.add(w.myBizUpgradeGroup);
    }

    if (loc.style !== 'mall') {
      const door = new THREE.Mesh(new THREE.BoxGeometry(2.0, 3.0, 0.16), new THREE.MeshLambertMaterial({ color: 0x3d2817 })); door.position.set(0, 1.5, frontZ); grp.add(door);
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 0.95), new THREE.MeshLambertMaterial({ color: 0x94a3b8 })); step.position.set(0, 0.11, frontZ + frontDir * 0.42); grp.add(step);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), new THREE.MeshLambertMaterial({ color: 0xffd166 })); knob.position.set(0.7, 1.45, frontZ + frontDir * 0.12); grp.add(knob);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.8), new THREE.MeshBasicMaterial({ color: 0xffd27d, transparent: true, opacity: 0.26, depthWrite: false }));
      pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.03, frontZ + frontDir * 1.4); pool.visible = false; grp.add(pool); w.doorLightPools.push(pool);
    }

    const winMat = new THREE.MeshBasicMaterial({ color: 0x2b3447 });
    w.windowMaterials.push({ mat: winMat, hasGen: ['comshop', 'pamantasan', 'videoke', 'clinic', 'mall', 'palengke', 'lrt', 'mybiz', 'perya'].includes(loc.id) });
    if (loc.w >= 8.5 && loc.style !== 'mall') {
      const frameM = new THREE.MeshLambertMaterial({ color: 0x3d2817 });
      [-loc.w * 0.3, loc.w * 0.3].forEach(wx => {
        const wMesh = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.45, 0.14), winMat); wMesh.position.set(wx, loc.h * 0.50, frontZ); grp.add(wMesh);
        // Capiz/wood window cross muntin + classic Pinoy "media agua" slanted rain hood!
        const mV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.45, 0.18), frameM); mV.position.set(wx, loc.h * 0.50, frontZ + frontDir * 0.03); grp.add(mV);
        const mH = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.07, 0.18), frameM); mH.position.set(wx, loc.h * 0.50, frontZ + frontDir * 0.03); grp.add(mH);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.18, 0.30), trimMat); sill.position.set(wx, loc.h * 0.50 - 0.80, frontZ + frontDir * 0.08); grp.add(sill);
        const hood = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.10, 0.65), roofMat);
        hood.position.set(wx, loc.h * 0.50 + 0.86, frontZ + frontDir * 0.28);
        hood.rotation.x = frontDir * 0.28;
        grp.add(hood);
      });
    }

    if (loc.id === 'bahay') {
      w.parolMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.60, 0), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      w.parolMesh.position.set(3.4, 3.5, frontZ + frontDir * 0.8);
      grp.add(w.parolMesh);

      // 2nd Floor Bahay-na-Bato Upgrade
      w.bahaySecondFloorGroup = new THREE.Group();
      const sfBody = new THREE.Mesh(new THREE.BoxGeometry(loc.w - 0.6, 4.6, loc.d - 0.6), new THREE.MeshLambertMaterial({ color: 0xfef3c7 })); sfBody.position.set(0, loc.h + 2.3, 0);
      const sfRoof = buildCleanGableRoof(loc.w - 0.4, loc.d - 0.4, 2.2, wallMat, roofMat); sfRoof.position.y = loc.h + 4.6;
      w.bahaySecondRoof = sfRoof;
      const sfRail = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.2, 0.14, 0.14), new THREE.MeshLambertMaterial({ color: 0x1e293b })); sfRail.position.set(0, loc.h + 1.15, frontZ + frontDir * 0.5);
      for (let bx = -loc.w / 2; bx <= loc.w / 2; bx += 0.9) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.06), new THREE.MeshLambertMaterial({ color: 0x1e293b }));
        b.position.set(bx, loc.h + 0.72, frontZ + frontDir * 0.5); w.bahaySecondFloorGroup.add(b);
      }
      [-3.2, 0, 3.2].forEach(wx => {
        const sw = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.5, 0.16), winMat);
        sw.position.set(wx, loc.h + 2.5, frontZ - frontDir * 0.26);
        w.bahaySecondFloorGroup.add(sw);
      });
      w.bahaySecondFloorGroup.add(sfBody, sfRoof, sfRail);
      w.bahaySecondFloorGroup.visible = false;
      grp.add(w.bahaySecondFloorGroup);

      // 3rd Floor Ancestral Mansion + Rooftop Balkonahe Terrace!
      w.bahayThirdFloorGroup = new THREE.Group();
      const tfY = loc.h + 4.6;
      const tfDeck = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.5, 0.35, loc.d + 0.5), new THREE.MeshLambertMaterial({ color: 0x94a3b8 })); tfDeck.position.set(0, tfY + 0.18, 0);
      const tfPav = new THREE.Mesh(new THREE.BoxGeometry(loc.w - 2.4, 3.6, loc.d - 2.6), new THREE.MeshLambertMaterial({ color: 0xfffbeb })); tfPav.position.set(0, tfY + 2.1, -0.5);
      const tfRoof = buildCleanGableRoof(loc.w - 2.0, loc.d - 2.2, 2.1, new THREE.MeshLambertMaterial({ color: 0xfffbeb }), new THREE.MeshLambertMaterial({ color: 0x991b1b }));
      tfRoof.position.set(0, tfY + 3.9, -0.5);
      const tfCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshPhongMaterial({ color: 0xfacc15, shininess: 100 }));
      tfCrest.position.set(0, tfY + 6.45, frontDir * (loc.d / 2 - 1.4));
      const tfRailF = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.4, 0.9, 0.14), new THREE.MeshLambertMaterial({ color: 0x78350f })); tfRailF.position.set(0, tfY + 0.8, frontZ + frontDir * 0.15);
      [-3.5, 3.5].forEach(lx => {
        const lan = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        lan.position.set(lx, tfY + 1.5, frontZ + frontDir * 0.15);
        w.bahayThirdFloorGroup.add(lan);
      });
      w.bahayThirdFloorGroup.add(tfDeck, tfPav, tfRoof, tfCrest, tfRailF);
      w.bahayThirdFloorGroup.visible = false;
      grp.add(w.bahayThirdFloorGroup);

      // Side Carport Garage (cleanly fits east of Bahay between Bahay & Panaderia!)
      w.bahayGarageGroup = new THREE.Group();
      w.bahayGarageGroup.position.set(8.4, 0, -0.8);
      const gSlab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 6.2), new THREE.MeshLambertMaterial({ color: 0x94a3b8 })); gSlab.position.y = 0.09;
      const gRoof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.24, 6.6), roofMat); gRoof.position.y = 3.65;
      [[-2.0, -2.8], [2.0, -2.8], [-2.0, 2.8], [2.0, 2.8]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.6, 0.24), trimMat); p.position.set(px, 1.8, pz); w.bahayGarageGroup.add(p);
      });
      const gSign = new THREE.Mesh(
        new THREE.PlaneGeometry(3.8, 0.56),
        new THREE.MeshBasicMaterial({ map: makeSignTexture('🚙 JUN-JUN GARAGE', '#1e293b', '#fde047', '#38bdf8') })
      );
      gSign.position.set(0, 3.68, 3.34);
      w.bahayGarageGroup.add(gSlab, gRoof, gSign);
      w.bahayGarageGroup.visible = false;
      grp.add(w.bahayGarageGroup);
    }

    if (loc.id === 'carwash') {
      const tMat = new THREE.MeshLambertMaterial({ color: 0x18181b });
      [-3.5, 3.5].forEach(tx => { const t = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.22, 6, 10), tMat); t.position.set(tx, 0.75, frontZ + frontDir * 0.5); grp.add(t); });
    }
    if (loc.id === 'labada') {
      const jugM = new THREE.MeshPhongMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 });
      [-2.8, -1.8, -0.8].forEach(jx => { const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.75, 8), jugM); jug.position.set(jx, 0.375, frontZ + frontDir * 0.6); grp.add(jug); });
    }
    if (loc.id === 'mall') {
      const lc = document.createElement('canvas'); lc.width = 256; lc.height = 36;
      w.ledCtx = lc.getContext('2d');
      w.ledTex = new THREE.CanvasTexture(lc); w.ledTex.magFilter = THREE.NearestFilter;
      const ledBar = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 1.0), new THREE.MeshBasicMaterial({ map: w.ledTex }));
      ledBar.position.set(0, 7.6, frontZ + frontDir * 0.25); if (frontDir < 0) ledBar.rotation.y = Math.PI; grp.add(ledBar);
    }
    if (loc.id === 'videoke') {
      const vc = document.createElement('canvas'); vc.width = 64; vc.height = 48;
      w.vidCtx = vc.getContext('2d');
      w.vidTex = new THREE.CanvasTexture(vc); w.vidTex.magFilter = THREE.NearestFilter;
      const vScr = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ map: w.vidTex }));
      vScr.position.set(0, 2.3, frontZ + frontDir * 0.22); if (frontDir < 0) vScr.rotation.y = Math.PI; grp.add(vScr);
    }
    if (loc.id === 'karinderya') {
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 1.2), trimMat); tbl.position.set(-4.2, 0.8, frontDir * (loc.d / 2 + 1.4)); grp.add(tbl);
      const tleg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.8, 6), trimMat); tleg.position.set(-4.2, 0.4, frontDir * (loc.d / 2 + 1.4)); grp.add(tleg);
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.6, 8), new THREE.MeshLambertMaterial({ color: 0xe63946 })); umb.position.set(-4.2, 2.4, frontDir * (loc.d / 2 + 1.4)); grp.add(umb);
      const upole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6), trimMat); upole.position.set(-4.2, 1.1, frontDir * (loc.d / 2 + 1.4)); grp.add(upole);
    }
    if (loc.id === 'barber') {
      const bpTex = makePixelTexture(16, 32, (g) => {
        g.fillStyle = '#fff'; g.fillRect(0, 0, 16, 32);
        g.fillStyle = '#e63946'; for (let y = 0; y < 32; y += 8) g.fillRect(0, y, 16, 3);
        g.fillStyle = '#2563eb'; for (let y = 4; y < 32; y += 8) g.fillRect(0, y, 16, 2);
      });
      w.barberPoleMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.8, 10), new THREE.MeshLambertMaterial({ map: bpTex }));
      w.barberPoleMesh.position.set(loc.w * 0.35, 2.2, frontZ + frontDir * 0.45);
      grp.add(w.barberPoleMesh);
    }
    if (loc.id === 'ihaw') {
      const grill = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.95, 1.0), new THREE.MeshLambertMaterial({ color: 0x2b2d42 })); grill.position.set(0, 0.475, frontDir * (loc.d / 2 + 0.7)); grp.add(grill);
      const ember = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.7), new THREE.MeshBasicMaterial({ color: 0xff5400 })); ember.position.set(0, 0.98, frontDir * (loc.d / 2 + 0.7)); grp.add(ember);
    }
    if (loc.id === 'pamantasan') {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 10, 6), trimMat); pole.position.set(-loc.w / 2 - 1.5, 5, frontDir * (loc.d / 2)); grp.add(pole);
      w.flagBannerGroup = new THREE.Group(); w.flagBannerGroup.position.set(-loc.w / 2 - 1.5, 9.2, frontDir * (loc.d / 2));
      const fB = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.65, 0.08), new THREE.MeshLambertMaterial({ color: 0x0038a8 })); fB.position.set(1.2, 0.32, 0);
      const fR = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.65, 0.08), new THREE.MeshLambertMaterial({ color: 0xce1126 })); fR.position.set(1.2, -0.32, 0);
      w.flagBannerGroup.add(fB, fR); grp.add(w.flagBannerGroup);
    }

    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.22, 0.44, 6), new THREE.MeshLambertMaterial({ color: 0x9a3412 })); pot.position.set(loc.w * 0.42, 0.22, frontZ + frontDir * 0.5); grp.add(pot);
    const flw = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), new THREE.MeshLambertMaterial({ color: 0xec4899 })); flw.position.set(loc.w * 0.42, 0.68, frontZ + frontDir * 0.5); grp.add(flw);

    grp.position.set(loc.x, 0, loc.z);
    w.townGroup.add(grp);
    w.townColliders.push({ minX: loc.x - loc.w / 2 - 0.5, maxX: loc.x + loc.w / 2 + 0.5, minZ: loc.z - loc.d / 2 - 0.5, maxZ: loc.z + loc.d / 2 + 0.5 });
  }

  function buildElevatedLRT() {
    const conc = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(490, 1.3, 5.2), conc); deck.position.set(0, 13.0, -34); w.townGroup.add(deck);
    [-2.4, 2.4].forEach(dz => { const wall = new THREE.Mesh(new THREE.BoxGeometry(490, 1.0, 0.35), conc); wall.position.set(0, 14.1, -34 + dz); w.townGroup.add(wall); });
    const pierBatch = new InstancedBatcher(w.townGroup);
    pierBatch
      .define('pier', new THREE.BoxGeometry(2.2, 13.0, 2.2), conc, { castShadow: true })
      .define('cap',  new THREE.BoxGeometry(3.2, 1.2, 5.4), conc);
    for (let x = -220; x <= 220; x += 22) {
      pierBatch.add('pier', [x, 6.5, -34]);
      pierBatch.add('cap',  [x, 12.1, -34]);
    }
    pierBatch.build();

    w.lrtTrainGroup = new THREE.Group();
    const carMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
    const stripeMat = new THREE.MeshLambertMaterial({ color: 0x0284c7 });
    const winMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let c = 0; c < 4; c++) {
      const cx = c * 10.6;
      const body = new THREE.Mesh(new THREE.BoxGeometry(9.8, 3.0, 3.2), carMat); body.position.set(cx, 1.6, 0); w.lrtTrainGroup.add(body);
      const str = new THREE.Mesh(new THREE.BoxGeometry(9.85, 0.65, 3.26), stripeMat); str.position.set(cx, 1.1, 0); w.lrtTrainGroup.add(str);
      const win = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.0, 3.28), winMat); win.position.set(cx, 2.1, 0); w.lrtTrainGroup.add(win);
    }
    const tHeadM = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    [-0.85, 0.85].forEach(hz => { const hl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.35, 0.42), tHeadM); hl.position.set(36.75, 1.15, hz); w.lrtTrainGroup.add(hl); });
    const tBeam = new THREE.Mesh(new THREE.ConeGeometry(1.8, 9.0, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
    tBeam.rotation.z = Math.PI / 2; tBeam.position.set(41.2, 1.15, 0); w.lrtTrainGroup.add(tBeam);
    w.lrtTrainGroup.position.set(-140, 13.65, -34);
    w.townGroup.add(w.lrtTrainGroup);

    [-7, -2.5, 3.2, 7.5].forEach((cx, ci) => {
      const cm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.75, 0.45), new THREE.MeshLambertMaterial({ color: [0x38bdf8, 0xf43f5e, 0xfacc15, 0x34d399][ci] }));
      cm.position.set(cx, 14.6, -31.8); w.townGroup.add(cm);
    });
    const glassArchMat = new THREE.MeshPhongMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.36, shininess: 95, side: THREE.DoubleSide });
    const steelMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const blueRoofM = new THREE.MeshLambertMaterial({ color: 0x0284c7 });
    const trimGoldM = new THREE.MeshLambertMaterial({ color: 0xfacc15 });

    // Grounded Glass Canopy Arch resting directly on steel platform edge beams!
    // CylinderGeometry length (Y) rotates onto X via rotation.z = PI/2; half-arch (0..PI) curves cleanly UP (+Y) along Z!
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 24, 14, 1, true, 0, Math.PI), glassArchMat);
    canopy.rotation.z = Math.PI / 2; canopy.position.set(0, 14.5, -34); w.townGroup.add(canopy);
    [-11.5, -4, 4, 11.5].forEach(rx => {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.14, 6, 16, Math.PI), steelMat);
      rib.rotation.y = Math.PI / 2; rib.position.set(rx, 14.5, -34); w.townGroup.add(rib);
      // Steel tie-brackets connecting canopy arch base squarely into viaduct deck edges
      [-38.2, -29.8].forEach(bz => {
        const tie = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.8, 0.32), steelMat);
        tie.position.set(rx, 13.9, bz); w.townGroup.add(tie);
      });
    });
    // Solid Steel Fascia Beam along south edge of LRT platform (holds Station & Next-Train signs flush — zero floating!)
    const fasciaBeam = new THREE.Mesh(new THREE.BoxGeometry(24.2, 2.2, 0.42), steelMat);
    fasciaBeam.position.set(0, 15.2, -29.75); w.townGroup.add(fasciaBeam);
    const fasciaTrim = new THREE.Mesh(new THREE.BoxGeometry(24.3, 0.18, 0.48), blueRoofM);
    fasciaTrim.position.set(0, 16.32, -29.75); w.townGroup.add(fasciaTrim);
    const stSign = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 1.08), new THREE.MeshBasicMaterial({ map: makeSignTexture('LRT-2 MALIGAYA STATION', '#0f172a', '#38bdf8', '#ffd166') }));
    stSign.position.set(-2.2, 14.95, -29.50); w.townGroup.add(stSign);
    const nextSign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.68), new THREE.MeshBasicMaterial({ map: makeSignTexture('NEXT TRAIN: 2 MIN · CUBAO', '#090d1e', '#4ade80', '#38bdf8') }));
    nextSign.position.set(-2.2, 15.88, -29.50); w.townGroup.add(nextSign);

    // Grounded Concourse Skybridge connecting LRT Station building (z=-25) cleanly up to elevated platform (z=-31.4)
    const skyBridge = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.6, 4.6), new THREE.MeshLambertMaterial({ color: 0xcbd5e1 }));
    skyBridge.position.set(0, 10.6, -29.8); w.townGroup.add(skyBridge);
    const sbGlass = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.8, 4.72), glassArchMat);
    sbGlass.position.set(0, 10.8, -29.8); w.townGroup.add(sbGlass);

    // Covered Grounded Philippine LRT-2 Switchback Staircase Tower (x = 6.2..9.8, z = -31.2..-19.2)
    // EVERY roof corner rests squarely on a full grounded steel column — ZERO floating elements!
    const stairBatch = new InstancedBatcher(w.townGroup);
    stairBatch
      .define('colTall', new THREE.BoxGeometry(0.36, 14.6, 0.36), steelMat, { castShadow: true })
      .define('colLow',  new THREE.BoxGeometry(0.36, 8.6, 0.36),  steelMat, { castShadow: true })
      .define('step',    new THREE.BoxGeometry(1.75, 0.42, 0.72), conc);

    // 4 full-height grounded columns for Upper Stair Bay (y=0..14.6) + 2 grounded columns for Lower Entry Bay (y=0..8.6)
    [[6.2, -31.2], [9.8, -31.2], [6.2, -25.2], [9.8, -25.2]].forEach(([px, pz]) => stairBatch.add('colTall', [px, 7.3, pz]));
    [[6.2, -19.2], [9.8, -19.2]].forEach(([px, pz]) => stairBatch.add('colLow', [px, 4.3, pz]));

    for (let s = 0; s < 10; s++) {
      const f = s / 9;
      stairBatch.add('step', [7.05, 12.6 - f * 5.8, -31.0 + f * 5.6]);
      stairBatch.add('step', [8.95, 6.4 - f * 6.0, -25.0 + f * 5.6]);
    }
    stairBatch.build();

    // Solid concrete landing, ground apron & sloped concrete stair stringers underneath steps
    const midLand = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.50, 2.8), conc); midLand.position.set(8.0, 6.6, -25.2); w.townGroup.add(midLand);
    const botApron = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.20, 2.2), conc); botApron.position.set(8.0, 0.10, -19.2); w.townGroup.add(botApron);
    const upStringer = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.55, 8.4), conc);
    upStringer.position.set(7.05, 9.4, -28.2); upStringer.rotation.x = 0.79; w.townGroup.add(upStringer);
    const loStringer = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.55, 8.4), conc);
    loStringer.position.set(8.95, 3.1, -22.2); loStringer.rotation.x = 0.81; w.townGroup.add(loStringer);

    // Horizontal Grounded Two-Tier Steel & Blue Corrugated Roofs bolted directly onto the 6 steel columns!
    const upBayRoof = new THREE.Mesh(new THREE.BoxGeometry(4.15, 0.34, 6.55), blueRoofM);
    upBayRoof.position.set(8.0, 14.65, -28.2); w.townGroup.add(upBayRoof);
    const upBayRim = new THREE.Mesh(new THREE.BoxGeometry(4.25, 0.14, 6.65), trimGoldM);
    upBayRim.position.set(8.0, 14.44, -28.2); w.townGroup.add(upBayRim);

    const loBayRoof = new THREE.Mesh(new THREE.BoxGeometry(4.15, 0.34, 6.45), blueRoofM);
    loBayRoof.position.set(8.0, 8.65, -22.2); w.townGroup.add(loBayRoof);
    const loBayRim = new THREE.Mesh(new THREE.BoxGeometry(4.25, 0.14, 6.55), trimGoldM);
    loBayRim.position.set(8.0, 8.44, -22.2); w.townGroup.add(loBayRim);

    // Steel side safety rails & cross-braces enclosing the staircase cleanly
    [6.2, 9.8].forEach(rx => {
      const upperRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 6.0), steelMat);
      upperRail.position.set(rx, 7.3, -28.2); w.townGroup.add(upperRail);
      const lowerRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 6.0), steelMat);
      lowerRail.position.set(rx, 3.8, -22.2); w.townGroup.add(lowerRail);
    });
    // Grounded Front Entrance Header Beam + Sign mounted flush onto the front columns (z = -19.2)
    const portalBeam = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.88, 0.40), steelMat);
    portalBeam.position.set(8.0, 3.6, -19.2); w.townGroup.add(portalBeam);
    const enPortal = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.68), new THREE.MeshBasicMaterial({ map: makeSignTexture('LRT-2 STAIRS · ENTRANCE', '#0284c7', '#ffd166', '#fff'), side: THREE.DoubleSide }));
    enPortal.position.set(8.0, 3.6, -18.96); w.townGroup.add(enPortal);
    w.townColliders.push({ minX: 6.0, maxX: 10.1, minZ: -31.5, maxZ: -19.0 });
  }

  function build3DJeepney(c, s, r) {
    const grp = new THREE.Group();
    const jSh = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 3.0), new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.36, depthWrite: false })); jSh.rotation.x = -Math.PI / 2; jSh.position.set(0.3, 0.03, 0); grp.add(jSh);
    const b = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.85, 2.4), new THREE.MeshLambertMaterial({ color: c })); b.position.set(0, 1.42, 0); grp.add(b);
    const st = new THREE.Mesh(new THREE.BoxGeometry(6.65, 0.34, 2.45), new THREE.MeshLambertMaterial({ color: s })); st.position.set(0, 1.28, 0); grp.add(st);
    const ch = new THREE.MeshLambertMaterial({ color: 0xdee2e6 });
    const h = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.15, 2.1), ch); h.position.set(3.75, 1.05, 0); grp.add(h);
    [-0.45, 0.45].forEach(hz => { const horse = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.14), ch); horse.position.set(4.2, 1.78, hz); grp.add(horse); });
    const rf = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.25, 2.55), ch); rf.position.set(-0.1, 2.45, 0); grp.add(rf);
    // Modern Solar E-Jeepney Roof Upgrade (toggled by Master Plan 'ejeep_fleet'!)
    const solarGrp = new THREE.Group();
    const sPan = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 2.2), new THREE.MeshPhongMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, shininess: 110 }));
    sPan.position.set(-0.1, 2.66, 0);
    const sGlow = new THREE.Mesh(new THREE.BoxGeometry(6.7, 0.16, 2.52), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    sGlow.position.set(0, 1.56, 0);
    solarGrp.add(sPan, sGlow);
    solarGrp.visible = false;
    grp.add(solarGrp);
    w.jeepSolarUpgrades.push(solarGrp);
    const wn = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.72, 2.46), new THREE.MeshLambertMaterial({ color: 0x1b263b })); wn.position.set(-0.3, 1.9, 0); grp.add(wn);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.5), new THREE.MeshBasicMaterial({ map: makeSignTexture(r, '#111', '#ffd166', '#fff') })); sg.position.set(0, 2.22, 1.26); grp.add(sg);
    const fSign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.35), new THREE.MeshBasicMaterial({ map: makeSignTexture(r.split(' ')[0], '#dc2626', '#fff', '#ffd166') }));
    fSign.position.set(3.32, 1.85, 0.35); fSign.rotation.y = Math.PI / 2; grp.add(fSign);
    const samp = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.42, 0.10), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    samp.position.set(3.30, 1.98, -0.1); grp.add(samp); w.sampaguitaGarlands.push(samp);

    const wG = new THREE.CylinderGeometry(0.52, 0.52, 0.34, 12); wG.rotateX(Math.PI / 2);
    const wM = new THREE.MeshLambertMaterial({ color: 0x18181b });
    const hubGeo = new THREE.BoxGeometry(0.75, 0.14, 0.38);
    const jWheels = [];
    [[-2.1, 0.52, 1.2], [-2.1, 0.52, -1.2], [2.3, 0.52, 1.2], [2.3, 0.52, -1.2]].forEach(([x, y, z]) => {
      const wg = new THREE.Group(); wg.position.set(x, y, z);
      wg.add(new THREE.Mesh(wG, wM), new THREE.Mesh(hubGeo, ch));
      grp.add(wg); jWheels.push(wg);
    });
    grp.userData.wheels = jWheels;
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
    [-0.85, 0.85].forEach(tz => { const tl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.34), tlMat); tl.position.set(-3.32, 1.05, tz); grp.add(tl); });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.7, 7.5, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff3bf, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
    beam.rotation.z = Math.PI / 2; beam.position.set(8.2, 1.0, 0); beam.visible = false; grp.add(beam); w.headlightBeams.push(beam);
    return grp;
  }

  function build3DTricycle(c, tNum) {
    const grp = new THREE.Group();
    const p = new THREE.MeshLambertMaterial({ color: c });
    const d = new THREE.MeshLambertMaterial({ color: 0x18181b });
    const ch = new THREE.MeshLambertMaterial({ color: 0xd1d5db });
    const tSh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.4), new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.34, depthWrite: false })); tSh.rotation.x = -Math.PI / 2; tSh.position.set(0, 0.03, 0.1); grp.add(tSh);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 0.36), d); fr.position.set(0, 0.72, -0.65); grp.add(fr);
    const drvT = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.62, 0.40), new THREE.MeshLambertMaterial({ color: 0xfacc15 })); drvT.position.set(-0.18, 1.38, -0.65); grp.add(drvT);
    const drvH = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), new THREE.MeshLambertMaterial({ color: 0xc68642 })); drvH.position.set(-0.12, 1.88, -0.65); grp.add(drvH);
    const tub = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 1.25), d); tub.position.set(0.05, 0.48, 0.55); grp.add(tub);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 1.25), p); nose.position.set(0.72, 0.86, 0.55); grp.add(nose);
    const bw = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.35, 1.25), p); bw.position.set(-0.88, 1.20, 0.55); grp.add(bw);
    const rf = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.14, 2.25), new THREE.MeshLambertMaterial({ color: 0xffd166 })); rf.position.set(-0.05, 2.18, 0.08); grp.add(rf);
    const stGeo = new THREE.CylinderGeometry(0.035, 0.035, 1.45, 6);
    [[-0.95, 1.1], [0.85, 1.1], [-0.95, -0.95], [0.85, -0.95]].forEach(([sx, sz]) => { const s = new THREE.Mesh(stGeo, ch); s.position.set(sx, 1.45, sz); grp.add(s); });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.3), new THREE.MeshBasicMaterial({ map: makeSignTexture(tNum, '#111', '#ffd166', '#fff') })); sg.position.set(1.09, 2.18, 0.55); sg.rotation.y = Math.PI / 2; grp.add(sg);

    const wG = new THREE.CylinderGeometry(0.42, 0.42, 0.22, 12); wG.rotateX(Math.PI / 2);
    const hubGeo = new THREE.BoxGeometry(0.58, 0.10, 0.25);
    const tWheels = [];
    [[0.92, 0.42, -0.65], [-0.82, 0.42, -0.65], [-0.15, 0.42, 1.24]].forEach(([x, y, z]) => {
      const wg = new THREE.Group(); wg.position.set(x, y, z);
      wg.add(new THREE.Mesh(wG, d), new THREE.Mesh(hubGeo, ch));
      grp.add(wg); tWheels.push(wg);
    });
    grp.userData.wheels = tWheels;
    const tTl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.28), new THREE.MeshBasicMaterial({ color: 0xff2a2a })); tTl.position.set(-1.05, 0.95, 0.55); grp.add(tTl);
    const tBeam = new THREE.Mesh(new THREE.ConeGeometry(1.1, 5.0, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff3bf, transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide }));
    tBeam.rotation.z = Math.PI / 2; tBeam.position.set(3.4, 1.0, -0.65); tBeam.visible = false; grp.add(tBeam); w.headlightBeams.push(tBeam);
    return grp;
  }

  function applyPlayerOutfit() {
    const o = OUTFITS[ctx.game.outfit] || OUTFITS.polo;
    if (!w.playerParts.shirtMat) return;
    w.playerParts.shirtMat.color.setHex(o.shirt);
    w.playerParts.pantsMat.color.setHex(o.pants);
    if (w.playerParts.packMat) w.playerParts.packMat.color.setHex(o.pack);
  }

  function syncPlayerAccessories() {
    Object.keys(w.playerAccMeshes).forEach(k => {
      if (w.playerAccMeshes[k]) w.playerAccMeshes[k].visible = !!ctx.playerAccState[k];
    });
  }

  function syncRideMesh() {
    if (!w.bikeMesh || !w.ebikeMesh) return;
    const g = ctx.game;
    const canDrive = (g.sceneMode === 'town' || g.sceneMode === 'baguio');
    const out = canDrive && g.riding;
    w.bikeMesh.visible = out === 'bmx';
    w.ebikeMesh.visible = out === 'ebike';
    if (w.vespaMesh) w.vespaMesh.visible = out === 'vespa';
    if (w.tricycleMesh) w.tricycleMesh.visible = out === 'tricycle';
    if (w.todaSidecarPassenger) {
      w.todaSidecarPassenger.visible = !!(out === 'tricycle' && g.todaShift && g.todaShift.phase === 'dropoff');
    }
    if (w.jeepRideMesh) w.jeepRideMesh.visible = out === 'ownerjeep';

    // Apply selected custom vehicle paint finish!
    const paintDef = VEHICLE_COLORS.find(c => c.id === g.vehiclePaint) || VEHICLE_COLORS[0];
    w.vehiclePaintMats.forEach(m => m.color.setHex(paintDef.hex));

    const hasAnyRide = !!(g.rides.bmx || g.rides.ebike || g.rides.vespa || g.rides.tricycle || g.rides.ownerjeep || g.todaShift);
    const activePref = (g.preferredVehicle && g.rides[g.preferredVehicle]) ? g.preferredVehicle
      : (g.rides.ownerjeep ? 'ownerjeep' : (g.rides.tricycle ? 'tricycle' : (g.rides.vespa ? 'vespa' : (g.rides.ebike ? 'ebike' : 'bmx'))));
    const iconLabels = { ownerjeep: '🚙 JEEP', tricycle: '🛺 TRIKE', vespa: '🛵 VESPA', ebike: '🛵 E-BIKE', bmx: '🚲 BMX' };
    const mobIcons = { ownerjeep: '🚙', tricycle: '🛺', vespa: '🛵', ebike: '🛵', bmx: '🚲' };
    const rBtn = document.getElementById('btn-ride');
    if (rBtn) {
      rBtn.style.display = hasAnyRide ? 'inline-block' : 'none';
      rBtn.textContent = g.riding ? '🚙 GARAGE' : (iconLabels[activePref] || '🚲 RIDE');
    }
    const rMob = document.getElementById('btn-ride-mob');
    if (rMob) {
      rMob.style.display = (hasAnyRide && canDrive) ? 'flex' : 'none';
      rMob.textContent = g.riding ? '🚶' : (mobIcons[activePref] || '🚲');
    }
  }

  function syncBahayRenoMeshes() {
    const g = ctx.game;
    if (!w.renoMeshes.bed) return;
    w.renoMeshes.bed.visible = !!g.homeReno.bed;
    if (w.renoMeshes.banig) w.renoMeshes.banig.visible = !g.homeReno.bed;
    w.renoMeshes.aircon.visible = !!g.homeReno.aircon;
    w.renoMeshes.pc.visible = !!g.homeReno.pc;
    w.renoMeshes.tv.visible = !!g.homeReno.tv;
    const has2nd = !!g.homeReno.secondFloor || !!g.homeReno.thirdFloor;
    if (w.bahaySecondFloorGroup) w.bahaySecondFloorGroup.visible = has2nd;
    if (w.bahayFirstRoof) w.bahayFirstRoof.visible = !has2nd;
    if (w.bahaySecondRoof) w.bahaySecondRoof.visible = has2nd && !g.homeReno.thirdFloor;
    if (w.bahayThirdFloorGroup) w.bahayThirdFloorGroup.visible = !!g.homeReno.thirdFloor;
    if (w.bahayGarageGroup) w.bahayGarageGroup.visible = !!g.homeReno.garage;
    // Sync 6 Placeable 3D Interior Decor Sets inside Bahay #14!
    if (w.bahayDecorGroups && g.homeDecor) {
      Object.entries(w.bahayDecorGroups).forEach(([k, grp]) => { grp.visible = !!g.homeDecor[k]; });
    }
    const count = Object.keys(g.achievements).length;
    w.renoMeshes.trophies.forEach((tr, i) => { tr.visible = i < count; });
  }

  function syncTownUpgrades() {
    const g = ctx.game;
    if (w.plazaGardenGroup) w.plazaGardenGroup.visible = !!g.townProj.garden;
    if (w.proCourtMesh) w.proCourtMesh.material.color.setHex(g.townProj.court ? 0x059669 : 0x1d4ed8);
    if (w.myBizUpgradeGroup) w.myBizUpgradeGroup.visible = g.business.level >= 2;
    if (w.myBizSignMesh) {
      const txt = g.business.level === 0 ? 'FOR RENT · YOUR BIZ' : (g.business.level === 1 ? 'JUN-JUN SIOMAI CART' : (g.business.level === 2 ? 'JUN-JUN MILK TEA' : 'JUN-JUN FRANCHISE HQ'));
      replaceMaterialTexture(w.myBizSignMesh.material, makeSignTexture(txt, '#0f172a', '#ffd166', '#38bdf8'));
    }
    // Sync 5 Visible 3D Town Master Plan Projects!
    const mp = g.masterPlan || {};
    if (w.masterPlanGroups.fiesta_stage) w.masterPlanGroups.fiesta_stage.visible = !!mp.fiesta_stage;
    if (w.masterPlanGroups.food_park) w.masterPlanGroups.food_park.visible = !!mp.food_park;
    if (w.masterPlanGroups.cobble_plaza) w.masterPlanGroups.cobble_plaza.visible = !!mp.cobble_plaza;
    w.jeepSolarUpgrades.forEach(sg => { sg.visible = !!mp.ejeep_fleet; });
    w.welcomeArchGoldMats.forEach(m => m.color.setHex(mp.golden_arch ? 0xf59e0b : 0x1e3a8a));
    if (w.masterPlanGroups.golden_arch) w.masterPlanGroups.golden_arch.visible = !!mp.golden_arch;
    // Sync Multi-City Franchise Branches (Makati CBD + Grand Baguio!)
    if (w.cbdBranchGroup) w.cbdBranchGroup.visible = !!g.business.cbdBranch;
    if (w.cbdBranchLease) w.cbdBranchLease.visible = !g.business.cbdBranch;
    if (w.baguioBranchGroup) w.baguioBranchGroup.visible = !!g.business.baguioBranch;
    if (w.baguioBranchLease) w.baguioBranchLease.visible = !g.business.baguioBranch;
  }

  function syncSceneMode() {
    if (!w.townGroup) return;
    const g = ctx.game;
    w.townGroup.visible = g.sceneMode === 'town';
    w.mallGroup.visible = g.sceneMode === 'mall';
    w.bahayGroup.visible = g.sceneMode === 'bahay';
    w.campusGroup.visible = g.sceneMode === 'campus';
    if (w.cbdGroup) w.cbdGroup.visible = g.sceneMode === 'cbd';
    if (w.baguioGroup) w.baguioGroup.visible = g.sceneMode === 'baguio';
    if (w.churchGroup) w.churchGroup.visible = g.sceneMode === 'church';
    if (w.farmGroup) w.farmGroup.visible = g.sceneMode === 'farm';
    if (w.museumGroup) w.museumGroup.visible = g.sceneMode === 'museum';

    if (g.sceneMode === 'farm' && w.syncFarmMeshes) w.syncFarmMeshes();
    if (g.sceneMode === 'museum' && w.syncMuseumMeshes) w.syncMuseumMeshes();
    if (w.syncPetAccessories) w.syncPetAccessories();

    if (g.sceneMode !== 'town' && g.sceneMode !== 'baguio') {
      g.riding = null;
    }
    syncRideMesh();

    if (g.sceneMode !== 'town') {
      if (w.scene.fog) {
        w.scene.fog.near = ctx.gfxSettings.fog ? (g.sceneMode === 'baguio' ? 78 : (g.sceneMode === 'farm' ? 52 : 45)) : 999;
        w.scene.fog.far = ctx.gfxSettings.fog ? (g.sceneMode === 'baguio' ? 235 : (g.sceneMode === 'farm' ? 148 : 135)) : 1000;
      }
      const hr = (g.timeMin || 1020) / 60;
      const farmSky = (hr >= 16.5 && hr < 19.0) ? 0xe08d58 : (hr >= 19 || hr < 5.5 ? 0x16213e : 0x93c5fd);
      const bagSky = (hr >= 17.0 && hr < 19.2) ? 0x6b3a5b : (hr >= 19.2 || hr < 5.5 ? 0x0b132b : 0x93c5fd);
      const bg = g.sceneMode === 'bahay' ? 0x2c1d18
        : (g.sceneMode === 'church' ? 0x291e14
        : (g.sceneMode === 'museum' ? 0x1e293b
        : (g.sceneMode === 'farm' ? farmSky
        : (g.sceneMode === 'cbd' ? 0x0f172a
        : (g.sceneMode === 'baguio' ? bagSky : 0xdbeafe)))));
      w.scene.background.setHex(bg);
      if (w.scene.fog) w.scene.fog.color.setHex(bg);
    } else if (w.scene.fog) {
      w.scene.fog.near = ctx.gfxSettings.fog ? 88 : 999;
      w.scene.fog.far = ctx.gfxSettings.fog ? 360 : 1000;
    }

    // Snap camera immediately on scene transitions so entering interiors never sweeps across walls!
    if (w.camera && g.started && !ctx.debugCamLock) {
      const p = g.player;
      const isOpen = g.sceneMode === 'town' || g.sceneMode === 'baguio';
      const dist = g.sceneMode === 'farm' ? 16.5 : (!isOpen ? 12.5 : (g.camMode === 0 ? 18 : (g.camMode === 1 ? 24 : 10)));
      const height = g.sceneMode === 'farm' ? 10.5 : (!isOpen ? 7.5 : (g.camMode === 0 ? 10.5 : (g.camMode === 1 ? 18 : 4.8)));
      w.camera.position.set(p.x + Math.sin(g.camAngle) * dist, p.y + height, p.z + Math.cos(g.camAngle) * dist);
      w.camera.lookAt(p.x, p.y + 1.6, p.z);
    }
  }

  function spawnDailyCollectibles() {
    w.collectMeshes.forEach(m => w.townGroup.remove(m));
    w.collectMeshes = [];
    ctx.game.collectibles = [];
    const spots = [
      { x: -70, y: 0.65, z: -16.5, kind: 'kalakal' },
      { x: -22, y: 0.65, z: -16.5, kind: 'coin', val: 15 },
      { x: 26,  y: 0.65, z: -16.5, kind: 'kalakal' },
      { x: 60,  y: 0.65, z: -16.5, kind: 'coin', val: 20 },
      { x: -10, y: 0.65, z: 10,    kind: 'coin', val: 15 },
      { x: 10,  y: 0.65, z: 10,    kind: 'kalakal' },
      { x: -38, y: 0.65, z: 19,    kind: 'coin', val: 15 },
      { x: 35,  y: 0.65, z: 19,    kind: 'kalakal' }
    ];
    if (!w.collectSharedGeo) {
      const cG = new THREE.CylinderGeometry(0.4, 0.4, 0.14, 10); cG.rotateX(Math.PI / 2);
      const bG = new THREE.CylinderGeometry(0.2, 0.24, 0.68, 8);
      w.collectSharedGeo = { coin: cG, kalakal: bG };
      w.collectSharedMat = {
        coin: new THREE.MeshLambertMaterial({ color: 0xffd166, emissive: 0x664400 }),
        kalakal: new THREE.MeshLambertMaterial({ color: 0x38d9a9, emissive: 0x0b4a36 })
      };
    }
    spots.forEach((s, i) => {
      const m = new THREE.Mesh(w.collectSharedGeo[s.kind], w.collectSharedMat[s.kind]);
      m.position.set(s.x, s.y, s.z);
      w.townGroup.add(m);
      w.collectMeshes.push(m);
      ctx.game.collectibles.push({ ...s, id: i, collected: false, mesh: m });
    });
  }

  function resize3D() {
    if (!w.renderer || !w.camera) return;
    const q = QUALITY_PRESETS[ctx.gfxSettings.quality] || QUALITY_PRESETS.medium;
    const dpr = Math.min(window.devicePixelRatio || 1, q.maxDpr);
    w.renderer.setPixelRatio(dpr);
    w.camera.aspect = window.innerWidth / window.innerHeight;
    w.camera.updateProjectionMatrix();
    w.renderer.setSize(window.innerWidth, window.innerHeight);
    if (w.postFX) w.postFX.resize(window.innerWidth, window.innerHeight, dpr);
  }

  function launchFireworkBurst(fx = 0, fy = 16, fz = 10) {
    if (!w.townGroup || !ctx.gfxSettings.vfx || !w.particles || ctx.game.sceneMode !== 'town') return;
    if (ctx.AudioSys) ctx.AudioSys.sfxFirework();
    const cols = [0xffd166, 0xf43f5e, 0x38bdf8, 0x34d399, 0xe879f9, 0xfb923c];
    const col = cols[Math.floor(Math.random() * cols.length)];
    for (let i = 0; i < 26; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const spd = 5 + Math.random() * 7;
      w.particles.spawnFireworkSpark(
        fx, fy, fz,
        Math.sin(ph) * Math.cos(th) * spd,
        Math.cos(ph) * spd + 2.5,
        Math.sin(ph) * Math.sin(th) * spd,
        i % 4 === 0 ? 0xffffff : col,
        1.25 + Math.random() * 0.4
      );
    }
  }

  function triggerFireworksShow(count = 4) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        if (ctx.game.sceneMode === 'town') {
          launchFireworkBurst((Math.random() - 0.5) * 26, 15 + Math.random() * 8, 4 + (Math.random() - 0.5) * 14);
        }
      }, i * 380);
    }
  }

  function init3DScene() {
    w.scene = new THREE.Scene();
    w.scene.background = new THREE.Color(0xea580c);
    w.scene.fog = new THREE.Fog(0xea580c, 88, 360);

    const canvas = document.getElementById('gameCanvas');
    const q = QUALITY_PRESETS[ctx.gfxSettings.quality] || QUALITY_PRESETS.medium;
    // CRITICAL GUARDRAIL: NoToneMapping + preserveDrawingBuffer:true, NO sRGBEncoding!
    w.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    const initDpr = Math.min(window.devicePixelRatio || 1, q.maxDpr);
    w.renderer.setPixelRatio(initDpr);
    w.renderer.toneMapping = THREE.NoToneMapping;
    w.renderer.shadowMap.enabled = !!ctx.gfxSettings.shadows;
    w.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    w.postFX = new StudioPostFX(w.renderer);
    w.postFX.resize(window.innerWidth, window.innerHeight, initDpr);

    w.camera = new THREE.PerspectiveCamera(ctx.gfxSettings.fov, window.innerWidth / window.innerHeight, 0.25, 560);

    w.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x2d4a32, 0.56); w.scene.add(w.hemiLight);
    w.ambientLight = new THREE.AmbientLight(0xffe8cc, 0.16); w.scene.add(w.ambientLight);
    w.sunLight = new THREE.DirectionalLight(0xfff1c9, 1.08);
    w.sunLight.position.set(25, 45, 22);
    w.sunLight.castShadow = true;
    w.sunLight.shadow.mapSize.width = 1024;
    w.sunLight.shadow.mapSize.height = 1024;
    w.sunLight.shadow.bias = -0.0005;
    w.sunLight.shadow.camera.near = 5;
    w.sunLight.shadow.camera.far = 145;
    const sd = 58;
    w.sunLight.shadow.camera.left = -sd; w.sunLight.shadow.camera.right = sd;
    w.sunLight.shadow.camera.top = sd; w.sunLight.shadow.camera.bottom = -sd;
    w.scene.add(w.sunLight, w.sunLight.target);

    // Subtle Rim Backlight (warm golden-hour rim / cool moonlight silhouette!)
    w.rimLight = new THREE.DirectionalLight(0xffb77a, 0.32);
    w.rimLight.position.set(-34, 24, -38);
    w.scene.add(w.rimLight);

    w.townGroup = new THREE.Group();
    w.scene.add(w.townGroup);
    w.particles = new ParticlePools(w.townGroup);

    // Advanced Three.js Procedural Atmospheric Sky Dome ShaderMaterial (Rayleigh gradient + Sun Glow + Twinkling Stars!)
    w.skyShaderMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTopColor: { value: new THREE.Color(0x0284c7) },
        uMidColor: { value: new THREE.Color(0x38bdf8) },
        uBotColor: { value: new THREE.Color(0xdff4ff) },
        uSunDir:   { value: new THREE.Vector3(0.4, 0.4, -0.8).normalize() },
        uTime:     { value: 0.0 },
        uStars:    { value: 0.0 }
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uBotColor;
        uniform vec3 uSunDir;
        uniform float uTime;
        uniform float uStars;
        varying vec3 vWorldDir;
        float hash31(vec3 p) {
          p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        void main() {
          vec3 d = normalize(vWorldDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 col = mix(uBotColor, uMidColor, smoothstep(0.0, 0.34, h));
          col = mix(col, uTopColor, smoothstep(0.28, 0.88, h));
          // Atmospheric Sun Glow Corona
          float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
          col += vec3(1.0, 0.86, 0.58) * pow(sunDot, 16.0) * 0.28 * (1.0 - uStars * 0.85);
          // Procedural Twinkling Starfield at Dusk & Night
          if (uStars > 0.01 && h > 0.08) {
            vec3 cell = floor(d * 145.0);
            float n = hash31(cell);
            if (n > 0.992) {
              float tw = 0.65 + 0.35 * sin(uTime * 3.5 + n * 120.0);
              col += vec3(0.95, 0.97, 1.0) * uStars * tw * smoothstep(0.08, 0.28, h);
            }
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    w.skyDome = new THREE.Mesh(new THREE.SphereGeometry(480, 28, 18), w.skyShaderMat);
    w.townGroup.add(w.skyDome);
    updateSkyDome(17.0, 'sunny', 0);

    w.sunMesh = new THREE.Mesh(new THREE.SphereGeometry(3.2, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffe885, fog: false }));
    w.moonMesh = new THREE.Mesh(new THREE.SphereGeometry(2.5, 12, 10), new THREE.MeshBasicMaterial({ color: 0xf8fafc, fog: false }));
    w.townGroup.add(w.sunMesh, w.moonMesh);

    const hCan = document.createElement('canvas'); hCan.width = 64; hCan.height = 64;
    const hCtx = hCan.getContext('2d'), hGrad = hCtx.createRadialGradient(32, 32, 4, 32, 32, 32);
    hGrad.addColorStop(0, 'rgba(255,244,180,0.85)'); hGrad.addColorStop(0.4, 'rgba(255,190,90,0.35)'); hGrad.addColorStop(1, 'rgba(255,140,60,0)');
    hCtx.fillStyle = hGrad; hCtx.fillRect(0, 0, 64, 64);
    const haloTex = new THREE.CanvasTexture(hCan);
    w.sunHaloSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, fog: false }));
    w.sunHaloSprite.scale.set(28, 28, 1); w.townGroup.add(w.sunHaloSprite);

    const mCan = document.createElement('canvas'); mCan.width = 64; mCan.height = 64;
    const mCtx = mCan.getContext('2d'), mGrad = mCtx.createRadialGradient(32, 32, 4, 32, 32, 32);
    mGrad.addColorStop(0, 'rgba(224,242,254,0.85)'); mGrad.addColorStop(0.45, 'rgba(147,197,253,0.32)'); mGrad.addColorStop(1, 'rgba(99,132,200,0)');
    mCtx.fillStyle = mGrad; mCtx.fillRect(0, 0, 64, 64);
    w.moonHaloSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(mCan), transparent: true, depthWrite: false, fog: false }));
    w.moonHaloSprite.scale.set(22, 22, 1); w.moonHaloSprite.visible = false; w.townGroup.add(w.moonHaloSprite);

    const stPos = new Float32Array(320 * 3);
    for (let i = 0; i < 320; i++) {
      const th = Math.random() * Math.PI * 2, ph = Math.random() * Math.PI * 0.42, r = 210;
      stPos[i * 3] = Math.sin(ph) * Math.cos(th) * r; stPos[i * 3 + 1] = Math.cos(ph) * r; stPos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * r;
    }
    const stGeo = new THREE.BufferGeometry(); stGeo.setAttribute('position', new THREE.BufferAttribute(stPos, 3));
    w.starFieldPoints = new THREE.Points(stGeo, new THREE.PointsMaterial({ color: 0xfef9c3, size: 1.4, transparent: true, opacity: 0.9, fog: false }));
    w.starFieldPoints.visible = false; w.townGroup.add(w.starFieldPoints);

    const dmPos = new Float32Array(90 * 3);
    for (let i = 0; i < 90; i++) { dmPos[i * 3] = (Math.random() - 0.5) * 160; dmPos[i * 3 + 1] = 1.2 + Math.random() * 9; dmPos[i * 3 + 2] = -25 + Math.random() * 95; }
    const dmGeo = new THREE.BufferGeometry(); dmGeo.setAttribute('position', new THREE.BufferAttribute(dmPos, 3));
    w.dustMotes = new THREE.Points(dmGeo, new THREE.PointsMaterial({ color: 0xfde047, size: 0.22, transparent: true, opacity: 0.55 }));
    w.townGroup.add(w.dustMotes);

    for (let i = 0; i < 4; i++) {
      const pl = new THREE.PointLight(0xffd27d, 0, 24, 1.5);
      pl.position.set(0, 7.6, -10);
      w.townGroup.add(pl);
      w.streetPointLights.push(pl);
    }

    // ---------------------------------------------------------------------
    // GROUND, AVENUES, ZERO-Z-FIGHTING PLAZA & CLEAN INTERSECTIONS
    // ---------------------------------------------------------------------
    const baseGrass = new THREE.Mesh(new THREE.PlaneGeometry(880, 720), new THREE.MeshLambertMaterial({ color: 0x355e3b }));
    baseGrass.rotation.x = -Math.PI / 2; baseGrass.position.set(0, -0.06, 48); baseGrass.receiveShadow = true; w.townGroup.add(baseGrass);

    const townSlab = new THREE.Mesh(new THREE.PlaneGeometry(210, 126), new THREE.MeshLambertMaterial({ map: makeTileTex('#77818f', '#606a78', 54, 32) }));
    townSlab.rotation.x = -Math.PI / 2; townSlab.position.set(0, -0.02, 22); townSlab.receiveShadow = true; w.townGroup.add(townSlab);

    // UNIFIED GLOBAL ROAD ELEVATION: ALL asphalt = y 0.080 (above ALL sidewalks y 0.025!), ZERO lip seams!
    w.roadMatRef = new THREE.MeshPhongMaterial({ map: makeRoadTex(false), shininess: 12, specular: 0x111111 });
    const makeVertSegMat = (segLen) => {
      const vt = makeRoadTex(true);
      vt.repeat.set(1, Math.max(1, segLen / 6.4));
      return new THREE.MeshLambertMaterial({ map: vt });
    };
    const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(184, 9.2), w.roadMatRef); mainRoad.rotation.x = -Math.PI / 2; mainRoad.position.set(0, 0.080, -10); w.townGroup.add(mainRoad);
    const southRoad = new THREE.Mesh(new THREE.PlaneGeometry(184, 8.5), w.roadMatRef); southRoad.rotation.x = -Math.PI / 2; southRoad.position.set(0, 0.080, 25); w.townGroup.add(southRoad);
    const deepSouthRoad = new THREE.Mesh(new THREE.PlaneGeometry(184, 8.0), w.roadMatRef); deepSouthRoad.rotation.x = -Math.PI / 2; deepSouthRoad.position.set(0, 0.080, 60); w.townGroup.add(deepSouthRoad);

    // Clean Textured Dark Asphalt Intersection Boxes (y = 0.084 — matches speckled asphalt, zero crossing stripe artifacts!)
    const interTex = makeAsphaltTex();
    interTex.repeat.set(2, 2);
    const interMat = new THREE.MeshLambertMaterial({ map: interTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    [[0, -10, 9.4, 9.4], [0, 25, 9.2, 8.7], [0, 60, 9.2, 8.2],
     [-92, -10, 9.2, 9.4], [-92, 25, 8.4, 8.7], [-92, 60, 8.4, 8.2],
     [92, -10, 9.4, 9.4], [92, 25, 8.8, 8.7], [92, 60, 8.4, 8.2]].forEach(([ix, iz, iw, id]) => {
      const ib = new THREE.Mesh(new THREE.PlaneGeometry(iw, id), interMat);
      ib.rotation.x = -Math.PI / 2; ib.position.set(ix, 0.084, iz); w.townGroup.add(ib);
    });

    // Seamless Cobblestone Promenade Entry (trimmed z = -5.4..-0.2, flush with mainRoad y = 0.08!)
    const plazaEntry = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.084, 5.2), new THREE.MeshLambertMaterial({ map: makeTileTex('#8c7b6b', '#6e5e4f', 6, 3) }));
    plazaEntry.position.set(0, 0.042, -2.8); w.townGroup.add(plazaEntry);

    // Core Vertical Avenues split CLEANLY at Ilog Maligaya Bridge Abutments (ZERO asphalt under water, ZERO overlap with south extensions!)
    const addVertRoadSeg = (ax, width, zStart, zEnd) => {
      const len = zEnd - zStart;
      if (len <= 0.4) return;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(width, len), makeVertSegMat(len));
      m.rotation.x = -Math.PI / 2;
      m.position.set(ax, 0.081, (zStart + zEnd) * 0.5);
      w.townGroup.add(m);
    };
    const czCenter = getRiverCenterZ(0);
    const hwCenter = getRiverHalfWidth(0);
    addVertRoadSeg(0, 8.5, 25, czCenter - hwCenter - 1.15);
    addVertRoadSeg(0, 8.5, czCenter + hwCenter + 1.15, 60);

    [-92, 92].forEach(ax => {
      const czA = getRiverCenterZ(ax);
      const hwA = getRiverHalfWidth(ax);
      addVertRoadSeg(ax, 7.8, -10, czA - hwA - 1.15);
      addVertRoadSeg(ax, 7.8, czA + hwA + 1.15, 60);
    });

    // Typhoon Floodwater Plane (sits cleanly above unified y=0.08 asphalt during typhoons!)
    w.floodWaterMesh = new THREE.Mesh(new THREE.PlaneGeometry(240, 120), new THREE.MeshPhongMaterial({ color: 0x1e3a5f, specular: 0x93c5fd, transparent: true, opacity: 0.24, shininess: 110, depthWrite: false }));
    w.floodWaterMesh.rotation.x = -Math.PI / 2; w.floodWaterMesh.position.set(0, 0.115, 8); w.floodWaterMesh.visible = false; w.townGroup.add(w.floodWaterMesh);

    // Plaza Maligaya Promenade
    const cobbleApron = new THREE.Mesh(new THREE.BoxGeometry(28.5, 0.06, 20.4), new THREE.MeshLambertMaterial({ map: makeTileTex('#8c7b6b', '#6e5e4f', 16, 12) }));
    cobbleApron.position.set(0, 0.03, 10); w.townGroup.add(cobbleApron);
    const sandCurb = new THREE.Mesh(new THREE.BoxGeometry(25.6, 0.11, 17.6), new THREE.MeshLambertMaterial({ color: 0xd6c3a5 }));
    sandCurb.position.set(0, 0.055, 10); w.townGroup.add(sandCurb);
    const plazaGrass = new THREE.Mesh(new THREE.BoxGeometry(24, 0.16, 16), new THREE.MeshLambertMaterial({ map: makePlazaMosaicTex() }));
    plazaGrass.position.set(0, 0.08, 10); w.townGroup.add(plazaGrass);

    // Dr. Jose Rizal Monument
    const rizalGrp = new THREE.Group();
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
    const bronzeMat = new THREE.MeshPhongMaterial({ color: 0x7c5c36, shininess: 60 });
    const rBase1 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.45, 2.8), stoneMat); rBase1.position.y = 0.225;
    const rBase2 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 1.7), stoneMat); rBase2.position.y = 1.2;
    const rPlaque = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.42), new THREE.MeshBasicMaterial({ map: makeSignTexture('DR. JOSE RIZAL', '#451a03', '#ffd166', '#ffd166') })); rPlaque.position.set(0, 1.25, 0.87);
    const rBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.35, 0.42), bronzeMat); rBody.position.y = 2.65;
    const rHead = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.46), bronzeMat); rHead.position.y = 3.55;
    const rBook = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.12), new THREE.MeshLambertMaterial({ color: 0xfef08a })); rBook.position.set(0.36, 2.7, 0.16);
    rizalGrp.add(rBase1, rBase2, rPlaque, rBody, rHead, rBook); rizalGrp.position.set(0, 0.14, 4.2); w.townGroup.add(rizalGrp);
    w.townColliders.push({ minX: -1.6, maxX: 1.6, minZ: 2.6, maxZ: 5.8 });

    // Working 3D Overhead Traffic Lights
    const tlPoleMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const tlBoxMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    [[-5.2, -14.8, 1], [5.2, -5.2, -1]].forEach(([tx, tz, dir]) => {
      const tg = new THREE.Group(); tg.position.set(tx, 0, tz);
      const vp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.2, 8), tlPoleMat); vp.position.y = 3.1; tg.add(vp);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 0.16), tlPoleMat); arm.position.set(dir * 1.6, 5.9, 0); tg.add(arm);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.45, 0.55), tlBoxMat); box.position.set(dir * 2.8, 5.5, 0); tg.add(box);
      const rM = new THREE.MeshBasicMaterial({ color: 0x450a0a }), yM = new THREE.MeshBasicMaterial({ color: 0x422006 }), gM = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      [[0.42, rM], [0, yM], [-0.42, gM]].forEach(([ly, lm]) => {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.62), lm); lens.position.set(dir * 2.8, 5.5 + ly, 0); tg.add(lens);
      });
      w.townGroup.add(tg);
      w.trafficLights.push({ rM, yM, gM });
    });

    // High-Altitude Blinking Manila Airplanes
    [0, 1].forEach(pi => {
      const pg = new THREE.Group();
      const fuse = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.55, 0.65), new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 4.6), new THREE.MeshBasicMaterial({ color: 0xcbd5e1 }));
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.14), new THREE.MeshBasicMaterial({ color: 0x2563eb })); tail.position.set(-1.8, 0.45, 0);
      const stL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), new THREE.MeshBasicMaterial({ color: 0xff2a2a })); stL.position.set(0, 0, -2.35);
      const stR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), new THREE.MeshBasicMaterial({ color: 0x22c55e })); stR.position.set(0, 0, 2.35);
      pg.add(fuse, wing, tail, stL, stR);
      pg.position.set(pi === 0 ? -90 : 80, 48 + pi * 9, pi === 0 ? -38 : 18);
      if (pi === 1) pg.rotation.y = Math.PI;
      w.townGroup.add(pg);
      w.skyPlanes.push({ mesh: pg, stL, stR, dir: pi === 0 ? 1 : -1, speed: 11 + pi * 3 });
    });

    // Plaza Fountain
    const fBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.5, 0.7, 14), new THREE.MeshLambertMaterial({ color: 0xd9d9d9 })); fBase.position.set(0, 0.35, 10); w.townGroup.add(fBase);
    const fWat = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.55, 14), new THREE.MeshLambertMaterial({ color: 0x38bdf8 })); fWat.position.set(0, 0.46, 10); w.townGroup.add(fWat);
    w.townColliders.push({ minX: -3.6, maxX: 3.6, minZ: 6.4, maxZ: 13.6 });
    const dropMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd });
    const dropGeo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
    for (let i = 0; i < 12; i++) {
      const dr = new THREE.Mesh(dropGeo, dropMat);
      dr.userData = { ang: (i / 12) * Math.PI * 2, phase: Math.random() * 2 };
      dr.position.set(0, 2.7, 10);
      w.townGroup.add(dr);
      w.fountainDrops.push(dr);
    }

    w.plazaGardenGroup = new THREE.Group();
    const bedMat = new THREE.MeshLambertMaterial({ color: 0xf43f5e });
    [[-9, 4], [-9, 16], [9, 4], [9, 16]].forEach(([fx, fz]) => {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 2.2), bedMat); bed.position.set(fx, 0.25, fz); w.plazaGardenGroup.add(bed);
    });
    const goldArch = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.25, 8, 18, Math.PI), new THREE.MeshLambertMaterial({ color: 0xffd166 })); goldArch.position.set(0, 0.2, 2.5); w.plazaGardenGroup.add(goldArch);
    w.plazaGardenGroup.visible = false; w.townGroup.add(w.plazaGardenGroup);

    buildElevatedLRT();

    // ---------------------------------------------------------------------
    // GPU-INSTANCED STATIC SCENERY BATCHER (Slashes 1,350+ draw calls -> ~30!)
    // ---------------------------------------------------------------------
    const staticBatch = new InstancedBatcher(w.townGroup);
    const whiteLam = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const darkDoorM = new THREE.MeshLambertMaterial({ color: 0x451a03 });
    const houseWinMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
    w.windowMaterials.push({ mat: houseWinMat, hasGen: false });
    const housePorchBulbMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    w.porchLightMats.push(housePorchBulbMat);
    const houseFenceMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
    const houseTankMat = new THREE.MeshPhongMaterial({ color: 0xcbd5e1, shininess: 70 });
    const wBoxMat = new THREE.MeshLambertMaterial({ color: 0x9a3412 });
    const wFlwMat = new THREE.MeshLambertMaterial({ color: 0xec4899 });
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c4033 });
    const treeShadowMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.22, depthWrite: false });
    const cocoMat = new THREE.MeshLambertMaterial({ color: 0x451a03 });
    const studM = new THREE.MeshBasicMaterial({ color: 0xfbbf24, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const bolMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
    const bolCap = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
    const mtMat = new THREE.MeshLambertMaterial({ color: 0x2d4a5c });
    const curbMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
    const grateMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const cwMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const poleMat = new THREE.MeshLambertMaterial({ color: 0x495057 });
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
    const xArmMat = new THREE.MeshLambertMaterial({ color: 0x5c4033 });
    const hydM = new THREE.MeshLambertMaterial({ color: 0xdc2626 });
    const skyTMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const houseYardMat = new THREE.MeshLambertMaterial({ color: 0x3f8f46 });
    const stoneStepMat = new THREE.MeshLambertMaterial({ color: 0xd6c3a5 });
    const gardenPotMat = new THREE.MeshLambertMaterial({ color: 0x9a3412 });
    const reedMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
    const lampArmMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
    const sharedLampBulbMat = new THREE.MeshBasicMaterial({ color: 0x868e96 });
    w.lampBulbMaterials.push(sharedLampBulbMat);

    staticBatch
      // Playable houses (castShadow = true on body) + Horizon houses (castShadow = false!)
      .define('houseBodyNear', new THREE.BoxGeometry(1, 1, 1), whiteLam, { castShadow: true, receiveShadow: true })
      .define('houseBodyFar',  new THREE.BoxGeometry(1, 1, 1), whiteLam, { castShadow: false, receiveShadow: true })
      .define('housePlinth',   new THREE.BoxGeometry(1, 0.42, 1), bolMat)
      .define('housePilaster', new THREE.BoxGeometry(0.36, 1, 0.36), curbMat)
      .define('houseSteps',    new THREE.BoxGeometry(2.1, 0.24, 0.85), curbMat)
      .define('houseRoof',     new THREE.ConeGeometry(1, 1, 4), whiteLam)
      .define('houseHood',     new THREE.BoxGeometry(1.72, 0.10, 0.56), whiteLam)
      .define('houseBalcFloor',new THREE.BoxGeometry(4.4, 0.16, 1.15), curbMat)
      .define('houseBalcRail', new THREE.BoxGeometry(4.4, 0.72, 0.10), darkDoorM)
      .define('houseAC',       new THREE.BoxGeometry(0.32, 0.52, 0.72), curbMat)
      .define('houseGatePost', new THREE.BoxGeometry(0.42, 1.45, 0.42), curbMat)
      .define('houseDoor',     new THREE.BoxGeometry(1.5, 2.5, 0.14), darkDoorM)
      .define('houseWin',      new THREE.BoxGeometry(1.3, 1.1, 0.12), houseWinMat)
      .define('housePorchCan', new THREE.BoxGeometry(3.4, 0.16, 1.8), whiteLam)
      .define('housePorchPost',new THREE.CylinderGeometry(0.08, 0.08, 2.9, 5), darkDoorM)
      .define('housePorchBulb',new THREE.SphereGeometry(0.14, 6, 6), housePorchBulbMat)
      .define('houseWBox',     new THREE.BoxGeometry(1.4, 0.28, 0.35), wBoxMat)
      .define('houseWFlw',     new THREE.BoxGeometry(1.2, 0.24, 0.28), wFlwMat)
      .define('houseTank',     new THREE.CylinderGeometry(0.45, 0.45, 1.0, 8), houseTankMat)
      .define('houseFence',    new THREE.BoxGeometry(1, 0.9, 0.18), houseFenceMat)
      // Lush Residential Yard & Garden instanced props!
      .define('houseLawn',     new THREE.BoxGeometry(1, 0.05, 1), houseYardMat)
      .define('yardStep',      new THREE.BoxGeometry(1.4, 0.06, 0.65), stoneStepMat)
      .define('yardBush',      new THREE.DodecahedronGeometry(0.52, 0), whiteLam)
      .define('yardPot',       new THREE.CylinderGeometry(0.26, 0.20, 0.38, 6), gardenPotMat)
      .define('yardTreeTrk',   new THREE.CylinderGeometry(0.16, 0.22, 2.2, 6), trunkMat)
      .define('yardTreeTop',   new THREE.DodecahedronGeometry(1.15, 0), whiteLam)
      .define('yardPapag',     new THREE.BoxGeometry(2.0, 0.45, 0.72), xArmMat)
      // Instanced Trees (acacia, mango & palm static parts!)
      .define('treeShadow',    new THREE.CircleGeometry(2.1, 10), treeShadowMat)
      .define('acaciaTrunk',   new THREE.CylinderGeometry(0.36, 0.56, 3.6, 8), trunkMat)
      .define('acaciaBranch',  new THREE.CylinderGeometry(0.14, 0.22, 2.0, 6), trunkMat)
      .define('acaciaCanopy',  new THREE.DodecahedronGeometry(1, 0), whiteLam)
      .define('treeFruit',     new THREE.SphereGeometry(0.22, 6, 6), whiteLam)
      .define('palmTrunk1',    new THREE.CylinderGeometry(0.25, 0.36, 3.4, 7), trunkMat)
      .define('palmTrunk2',    new THREE.CylinderGeometry(0.18, 0.25, 3.4, 7), trunkMat)
      .define('palmCoco',      new THREE.SphereGeometry(0.22, 6, 6), cocoMat)
      // Road furniture, full-town streetlights, creek lanterns, reeds, wildflowers
      .define('roadStud',      new THREE.BoxGeometry(0.28, 0.04, 0.22), studM)
      .define('bollardPost',   new THREE.CylinderGeometry(0.18, 0.22, 0.85, 8), bolMat)
      .define('bollardCap',    new THREE.SphereGeometry(0.20, 6, 6), bolCap)
      .define('mountain',      new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), whiteLam)
      .define('curb',          new THREE.BoxGeometry(1, 0.16, 0.35), curbMat)
      .define('grate',         new THREE.BoxGeometry(1.1, 0.04, 0.55), grateMat)
      .define('crosswalk',     new THREE.BoxGeometry(1.6, 0.03, 0.55), cwMat)
      .define('meralcoPole',   new THREE.BoxGeometry(0.36, 8.4, 0.36), poleMat)
      .define('meralcoTrans',  new THREE.CylinderGeometry(0.42, 0.42, 1.1, 8), poleMat)
      .define('meralcoXArm',   new THREE.BoxGeometry(0.18, 0.18, 1.8), xArmMat)
      .define('meralcoWire',   new THREE.BoxGeometry(1, 0.045, 0.045), wireMat)
      .define('streetLampPost',new THREE.CylinderGeometry(0.14, 0.20, 7.6, 7), poleMat)
      .define('streetLampArm', new THREE.BoxGeometry(1.5, 0.14, 0.14), lampArmMat)
      .define('streetLampBulb',new THREE.BoxGeometry(0.55, 0.22, 0.55), sharedLampBulbMat)
      .define('creekLanPost',  new THREE.CylinderGeometry(0.14, 0.18, 1.35, 6), bolMat)
      .define('creekLanOrb',   new THREE.SphereGeometry(0.24, 7, 7), sharedLampBulbMat)
      .define('creekReed',     new THREE.CylinderGeometry(0.05, 0.08, 1.25, 5), reedMat)
      .define('wildflower',    new THREE.DodecahedronGeometry(0.22, 0), whiteLam)
      .define('hydrant',       new THREE.CylinderGeometry(0.18, 0.22, 0.85, 8), hydM)
      .define('bin',           new THREE.BoxGeometry(0.45, 0.78, 0.45), whiteLam)
      .define('skyTower',      new THREE.BoxGeometry(1, 1, 1), skyTMat);

    const roadIdx = getRoadSpatialIndex();

    // Road Studs strictly inside Core Boulevards (y = 0.104 — skips intersections & never spills onto grass!)
    for (let sx = -84; sx <= 84; sx += 12) {
      if (Math.abs(sx) < 6) continue;
      staticBatch.add('roadStud', [sx, 0.104, -10]);
      staticBatch.add('roadStud', [sx, 0.104, 25]);
      staticBatch.add('roadStud', [sx, 0.104, 60]);
    }

    // Plaza Stone Perimeter Bollards
    [[-12.6, 1.4], [-6, 1.4], [6, 1.4], [12.6, 1.4], [-12.6, 18.6], [-6, 18.6], [6, 18.6], [12.6, 18.6], [-12.6, 10], [12.6, 10]].forEach(([bx, bz]) => {
      staticBatch.add('bollardPost', [bx, 0.425, bz]);
      staticBatch.add('bollardCap',  [bx, 0.88, bz]);
    });

    // 360° Distant Mountain & Rolling Rizal Foothills Panorama (Sierra Madre North -> Antipolo East -> Montalban West!)
    // Seamlessly meets the authentic South Metro Manila Skyline so ZERO blank horizon exists in any direction!
    const mountainArc = [
      // North Sierra Madre & Antipolo Ridge (z = -125..-185, sweeping -280..+280!)
      ...Array.from({ length: 15 }, (_, i) => {
        const mx = -280 + i * 40;
        return { x: mx, z: -145 - (i % 2) * 18, rx: 46 + (i % 3) * 10, ry: 22 + Math.abs(Math.sin(i * 0.85)) * 18, rz: 30, col: 0x2a5146 };
      }),
      ...Array.from({ length: 14 }, (_, i) => {
        const mx = -265 + i * 41;
        return { x: mx, z: -195 - (i % 2) * 22, rx: 58 + (i % 3) * 12, ry: 34 + Math.abs(Math.cos(i * 0.72)) * 24, rz: 36, col: 0x35506b };
      }),
      // East Antipolo / Taytay Rolling Hills (x = +265..+315, z = -120..+155 — curves smoothly into SE Ortigas!)
      ...Array.from({ length: 9 }, (_, i) => {
        const mz = -115 + i * 33;
        return { x: 272 + (i % 2) * 16, z: mz, rx: 32, ry: 18 + Math.abs(Math.sin(i * 0.9 + 0.4)) * 16, rz: 44, col: 0x2f564b };
      }),
      ...Array.from({ length: 8 }, (_, i) => {
        const mz = -105 + i * 36;
        return { x: 312 + (i % 2) * 18, z: mz, rx: 38, ry: 28 + Math.abs(Math.cos(i * 0.8)) * 20, rz: 52, col: 0x3b5670 };
      }),
      // West Montalban / San Mateo Misty Hills (x = -265..-315, z = -120..+155 — curves smoothly into SW Quezon City!)
      ...Array.from({ length: 9 }, (_, i) => {
        const mz = -115 + i * 33;
        return { x: -272 - (i % 2) * 16, z: mz, rx: 32, ry: 18 + Math.abs(Math.cos(i * 0.85)) * 15, rz: 44, col: 0x2e5449 };
      }),
      ...Array.from({ length: 8 }, (_, i) => {
        const mz = -105 + i * 36;
        return { x: -312 - (i % 2) * 18, z: mz, rx: 38, ry: 27 + Math.abs(Math.sin(i * 0.75 + 1.1)) * 19, rz: 52, col: 0x39546e };
      }),
      // Distant Soft South-West & South-East Cavite/Laguna Horizon Hills behind Metro Manila clusters!
      { x: -255, z: 235, rx: 64, ry: 22, rz: 36, col: 0x3b546c },
      { x: -175, z: 268, rx: 72, ry: 26, rz: 40, col: 0x3f5870 },
      { x: 175,  z: 268, rx: 72, ry: 25, rz: 40, col: 0x3f5870 },
      { x: 255,  z: 235, rx: 64, ry: 22, rz: 36, col: 0x3b546c }
    ];
    mountainArc.forEach(m => staticBatch.add('mountain', [m.x, -2.5, m.z], null, [m.rx, m.ry, m.rz], m.col));

    // Clean Raised Core Sidewalk Curbs (y = 0.12 -> cleanly raised above y = 0.08 asphalt, strictly bounded to core blocks!)
    staticBatch.add('curb', [0, 0.12, -14.75], null, [184, 1, 1]);
    [-5.25, 20.6, 29.4, 55.85, 64.15].forEach(cz => {
      [[-46.3, 83.0], [46.3, 83.0]].forEach(([cx, cw]) => {
        staticBatch.add('curb', [cx, 0.12, cz], null, [cw, 1, 1]);
      });
    });

    // Storm Grates & Zebra Crosswalks at ALL 9 Core Intersections (ONLY painted on active outgoing road arms!)
    for (let gx = -84; gx <= 84; gx += 24) {
      staticBatch.add('grate', [gx, 0.102, -14.2]);
      staticBatch.add('grate', [gx, 0.102, 21.1]);
    }
    [
      [-92, -10, true,  true],
      [0,   -10, true,  true],
      [92,  -10, true,  true],
      [-92,  25, false, true],
      [0,    25, true,  true],
      [92,   25, true,  true],
      [-92,  60, false, true],
      [0,    60, true,  true],
      [92,   60, true,  false]
    ].forEach(([ix, iz, hasWest, hasEast]) => {
      for (let s = -2.8; s <= 2.8; s += 1.4) {
        if (hasWest) staticBatch.add('crosswalk', [ix - 5.6, 0.108, iz + s]);
        if (hasEast) staticBatch.add('crosswalk', [ix + 5.6, 0.108, iz + s]);
      }
    });

    // =====================================================================
    // FULL-TOWN ALL-AT-ONCE STREETLAMP NETWORK (Refined Warm Amber Glow — Never Blinding!)
    // =====================================================================
    const coneMat = new THREE.MeshBasicMaterial({ color: 0xffd896, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const gPoolCan = document.createElement('canvas'); gPoolCan.width = 64; gPoolCan.height = 64;
    const gpCtx = gPoolCan.getContext('2d');
    const gpGrad = gpCtx.createRadialGradient(32, 32, 2, 32, 32, 32);
    gpGrad.addColorStop(0, 'rgba(255, 224, 145, 0.34)');
    gpGrad.addColorStop(0.50, 'rgba(255, 194, 95, 0.14)');
    gpGrad.addColorStop(1, 'rgba(255, 170, 60, 0)');
    gpCtx.fillStyle = gpGrad; gpCtx.fillRect(0, 0, 64, 64);
    const groundPoolGeo = new THREE.CircleGeometry(5.6, 14);
    const groundPoolMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gPoolCan), transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
    const mothGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
    const mothMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const coneGeo = new THREE.ConeGeometry(3.6, 7.6, 10, 1, true);
    const flagCols = [0xe63946, 0xffd166, 0x2a9d8f, 0x4dabf7, 0xf77f00];
    const flagGeo = new THREE.ConeGeometry(0.32, 0.65, 3);
    const flagMats = flagCols.map(c => applyWindShader(new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }), 'flag'));
    w.windShaderCount++;
    const haloSpriteMat = new THREE.SpriteMaterial({ map: haloTex, transparent: true, opacity: 0.32, depthWrite: false });
    w.lampConeMat = coneMat;
    w.lampPoolMat = groundPoolMat;
    w.lampHaloMat = haloSpriteMat;
    const cctvGeo = new THREE.SphereGeometry(0.22, 8, 8);
    const cctvMat = new THREE.MeshLambertMaterial({ color: 0x111827 });

    // Helper: EVERY streetlamp illuminates its bulb, halo, volumetric beam, and warm street light pool ALL AT ONCE!
    const addStreetLamp = (lx, lz, armDirX, armDirZ) => {
      staticBatch.add('streetLampPost', [lx, 3.8, lz]);
      const bx = lx + armDirX * 1.1;
      const bz = lz + armDirZ * 1.1;
      const rotY = Math.abs(armDirZ) > 0.5 ? Math.PI / 2 : 0;
      staticBatch.add('streetLampArm',  [lx + armDirX * 0.62, 7.45, lz + armDirZ * 0.62], [0, rotY, 0]);
      staticBatch.add('streetLampBulb', [bx, 7.35, bz]);
      w.allLampPositions.push({ x: bx, z: bz });
      const lHalo = new THREE.Sprite(haloSpriteMat);
      lHalo.scale.set(3.2, 3.2, 1); lHalo.position.set(bx, 7.2, bz); lHalo.visible = false;
      w.townGroup.add(lHalo); w.lampHalos.push(lHalo);
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.set(bx, 3.6, bz); cone.visible = false;
      w.townGroup.add(cone); w.lampCones.push(cone);
      const gPool = new THREE.Mesh(groundPoolGeo, groundPoolMat);
      gPool.rotation.x = -Math.PI / 2; gPool.position.set(bx, 0.108, bz); gPool.visible = false;
      w.townGroup.add(gPool); w.lampGroundPools.push(gPool);
    };

    // 1. Main Blvd Meralco Line (strictly bounded to core boulevard [-86..+86], zero overlap into curved intersections!)
    [-86, -72, -56, -39, -23, -11, 12, 26, 41, 58, 72, 86].forEach((x, idx, arr) => {
      staticBatch.add('meralcoPole', [x, 4.2, -14.8]);
      staticBatch.add('meralcoXArm', [x, 7.95, -14.8]);
      if (idx % 2 === 0) staticBatch.add('meralcoTrans', [x + 0.52, 6.2, -14.8]);
      staticBatch.add('streetLampBulb', [x, 8.2, -13.8]);
      w.allLampPositions.push({ x, z: -13.8 });
      const lHalo = new THREE.Sprite(haloSpriteMat); lHalo.scale.set(3.4, 3.4, 1); lHalo.position.set(x, 8.0, -13.8); lHalo.visible = false; w.townGroup.add(lHalo); w.lampHalos.push(lHalo);
      const cone = new THREE.Mesh(coneGeo, coneMat); cone.position.set(x, 4.0, -13.8); cone.visible = false; w.townGroup.add(cone); w.lampCones.push(cone);
      const gPool = new THREE.Mesh(groundPoolGeo, groundPoolMat); gPool.rotation.x = -Math.PI / 2; gPool.position.set(x, 0.108, -13.8); gPool.visible = false; w.townGroup.add(gPool); w.lampGroundPools.push(gPool);
      if (idx >= 1 && idx <= 10) {
        for (let mi = 0; mi < 2; mi++) {
          const mt = new THREE.Mesh(mothGeo, mothMat); mt.visible = false; w.townGroup.add(mt);
          w.gamugamoMoths.push({ mesh: mt, cx: x, cz: -13.8, ang: Math.random() * 6, rad: 0.7 + Math.random() * 0.6 });
        }
      }
      if (idx === 5 || idx === 6) { const cctv = new THREE.Mesh(cctvGeo, cctvMat); cctv.position.set(x, 6.8, -14.4); w.townGroup.add(cctv); }
      if (idx < arr.length - 1) {
        const nx = arr[idx + 1], span = nx - x;
        [-0.45, 0, 0.45].forEach((oz, si) => {
          const segs = 6;
          for (let s = 0; s < segs; s++) {
            const tm = (s + 0.5) / segs;
            const sag = Math.sin(tm * Math.PI) * (0.42 + si * 0.08);
            staticBatch.add('meralcoWire', [x + tm * span, 7.92 - sag, -14.8 + oz], null, [span / segs + 0.06, 1, 1]);
          }
        });
        if (idx >= 1 && idx <= 9) {
          for (let f = 1; f < 6; f++) {
            const fl = new THREE.Mesh(flagGeo, flagMats[(f + idx) % 5]);
            fl.rotation.x = Math.PI;
            fl.position.set(x + (f / 6) * span, 7.45 - Math.sin((f / 6) * Math.PI) * 0.35, -14.8);
            w.townGroup.add(fl);
            w.banderitaFlags.push(fl);
          }
        }
      }
    });

    // 2. South Blvd Streetlamps (z = 20.4, bounded [-84..+84]) with sagging power line!
    const southLampXs = [-84, -64, -44, -24, -10, 12, 26, 44, 64, 84];
    southLampXs.forEach((sx, si, arr) => {
      addStreetLamp(sx, 20.4, 0, 1, si % 2 === 0);
      if (si < arr.length - 1) {
        const span = arr[si + 1] - sx;
        for (let s = 0; s < 5; s++) {
          const tm = (s + 0.5) / 5;
          staticBatch.add('meralcoWire', [sx + tm * span, 7.15 - Math.sin(tm * Math.PI) * 0.35, 20.4], null, [span / 5 + 0.05, 1, 1]);
        }
      }
    });

    // 3. Deep South Blvd Streetlamps (z = 55.65 — cleanly on south sidewalk strip between river coping <=55.23 & road curb 55.85, skipping footbridges at +-46!)
    const deepLampXs = [-84, -66, -54, -36, -22, -10, 10, 22, 36, 54, 66, 84];
    deepLampXs.forEach((dx, di, arr) => {
      addStreetLamp(dx, 55.65, 0, 1, di % 2 === 0);
      if (di < arr.length - 1) {
        const span = arr[di + 1] - dx;
        for (let s = 0; s < 5; s++) {
          const tm = (s + 0.5) / 5;
          staticBatch.add('meralcoWire', [dx + tm * span, 7.15 - Math.sin(tm * Math.PI) * 0.35, 55.65], null, [span / 5 + 0.05, 1, 1]);
        }
      }
    });

    // 4. West Ave (-87.4), East Ave (+87.4) & Cross Ave (-4.8/+4.8) Streetlamps (clear of bridge abutments!)
    [2, 14, 34, 42, 70, 84].forEach((az, ai) => {
      addStreetLamp(-87.4, az, -1, 0, ai % 2 === 0);
      addStreetLamp(87.4,  az,  1, 0, ai % 2 === 0);
    });
    [34, 42, 68, 82].forEach((cz, ci) => {
      addStreetLamp(ci % 2 === 0 ? -4.8 : 4.8, cz, ci % 2 === 0 ? 1 : -1, 0, true);
    });

    // 5. Maligaya Creek Warm Stone Lantern Bollards & Reeds — DYNAMICALLY anchored ON the stone river coping (ZERO in water or bridges!)
    for (let cx = -84; cx <= 84; cx += 12) {
      const rcz = getRiverCenterZ(cx);
      const rhw = getRiverHalfWidth(cx);
      if (isNearAnyBridge(cx, rcz, 3.8, 4.2)) continue;
      // Place lantern posts cleanly on top of the stone coping wall (y = 0.22)!
      [rcz - (rhw + 0.42), rcz + (rhw + 0.42)].forEach((lz, li) => {
        staticBatch.add('creekLanPost', [cx, 0.88, lz]);
        staticBatch.add('creekLanOrb',  [cx, 1.66, lz]);
        if (li === 0 && Math.abs(cx) % 24 === 0) w.allLampPositions.push({ x: cx, z: lz });
      });
      // Creekside lush reeds along water margin (clear of bridges!)
      const rx1 = cx + 4.2;
      const rx2 = cx - 4.2;
      if (!isNearAnyBridge(rx1, getRiverCenterZ(rx1), 2.8, 3.6)) {
        const cz1 = getRiverCenterZ(rx1), hw1 = getRiverHalfWidth(rx1);
        for (let r = 0; r < 3; r++) staticBatch.add('creekReed', [rx1 + r * 0.42, 0.62, cz1 - (hw1 - 0.16)]);
      }
      if (!isNearAnyBridge(rx2, getRiverCenterZ(rx2), 2.8, 3.6)) {
        const cz2 = getRiverCenterZ(rx2), hw2 = getRiverHalfWidth(rx2);
        for (let r = 0; r < 3; r++) staticBatch.add('creekReed', [rx2 - r * 0.42, 0.62, cz2 + (hw2 - 0.16)]);
      }
      // Colorful flower planter strictly on open north bank promenade (clear of bleachers & bridges!)
      const px = cx + 6;
      const pcz = getRiverCenterZ(px), phw = getRiverHalfWidth(px);
      const pz = pcz - (phw + 1.05);
      if (!isNearAnyBridge(px, pcz, 3.2, 3.8) && (px < -67 || px > -49)) {
        const flC = [0xf43f5e, 0xfacc15, 0xec4899, 0x38bdf8][Math.abs(Math.round(cx / 12)) % 4];
        staticBatch.add('yardPot',  [px, 0.19, pz]);
        staticBatch.add('yardBush', [px, 0.60, pz], null, [0.85, 0.85, 0.85], flC);
      }
    }

    // Scattered Wildflowers along grass edges & residential walkways (STRICT clearance of all roads, bridges & river!)
    const wfCols = [0xfacc15, 0xf472b6, 0xfb7185, 0x38bdf8, 0xfef08a, 0xc084fc];
    for (let i = 0; i < 64; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const wx = side * (98 + (i % 7) * 4.5);
      const wz = -28 + (i % 16) * 7.4;
      if (!roadIdx.isClearOfInfrastructure(wx, wz, 2.2, 2.4)) continue;
      staticBatch.add('wildflower', [wx, 0.18, wz], null, null, wfCols[i % wfCols.length]);
    }

    // Helper: Queue a Grounded Tree into GPU InstancedBatcher (acacia, golden mango, or GPU wind-swaying palm!)
    const palmFrondGeo = new THREE.BoxGeometry(2.7, 0.16, 0.65, 6, 1, 1);
    const palmLeafMat = applyWindShader(new THREE.MeshLambertMaterial({ color: 0x2d6a4f }), 'palm');
    w.windShaderCount++;
    const addInstancedTree = (x, z, type = 'acacia', sway = true) => {
      staticBatch.add('treeShadow', [x, 0.032, z], [-Math.PI / 2, 0, 0]);
      if (type === 'palm') {
        staticBatch.add('palmTrunk1', [x, 1.7, z], [0, 0, 0.08]);
        staticBatch.add('palmTrunk2', [x - 0.24, 4.9, z], [0, 0, 0.04]);
        [0, 2.1, 4.2].forEach(ca => staticBatch.add('palmCoco', [x - 0.34 + Math.cos(ca) * 0.32, 6.23, z + Math.sin(ca) * 0.32]));
        const crown = new THREE.Group();
        crown.position.set(x - 0.34, 6.45, z);
        for (let a = 0; a < 7; a++) {
          const ang = (a / 7) * Math.PI * 2;
          const f = new THREE.Mesh(palmFrondGeo, palmLeafMat);
          f.position.set(Math.cos(ang) * 1.25, 0, Math.sin(ang) * 1.25);
          f.rotation.y = -ang;
          f.rotation.z = -0.26;
          crown.add(f);
        }
        w.townGroup.add(crown);
        if (sway) w.swayPalms.push(crown);
      } else {
        staticBatch.add('acaciaTrunk',  [x, 1.8, z]);
        staticBatch.add('acaciaBranch', [x + 0.6, 3.4, z + 0.2], [0, 0, -0.65]);
        staticBatch.add('acaciaBranch', [x - 0.6, 3.4, z - 0.2], [0, 0, 0.65]);
        const cCols = type === 'mango' ? [0x15803d, 0x166534, 0x22c55e] : [0x2d6a4f, 0x1b4332, 0x40916c];
        [[0, 4.8, 0, 2.1], [-1.3, 4.3, 0.7, 1.5], [1.3, 4.4, -0.6, 1.55], [0.2, 5.5, 0.3, 1.4]].forEach(([cx, cy, cz, cr], ci) => {
          staticBatch.add('acaciaCanopy', [x + cx, cy, z + cz], null, [cr * 1.2, cr * 0.78, cr * 1.2], cCols[ci % 3]);
        });
        if (type === 'mango') {
          [[-1.2, 3.8, 1.1], [1.1, 3.9, 1.0], [0.2, 3.7, -1.3]].forEach(([fx, fy, fz]) => {
            staticBatch.add('treeFruit', [x + fx, fy, z + fz], null, null, 0xfacc15);
          });
        }
      }
    };

    // Lush Tropical Saging (Banana Tree) Clusters with Dynamic GPU Wind-Swaying Leaf Shaders (STRICT road/river/bridge clearance!)
    const bananaStemGeo = new THREE.CylinderGeometry(0.14, 0.22, 2.2, 6);
    const bananaStemMat = new THREE.MeshLambertMaterial({ color: 0x4d7c0f });
    const bananaLeafGeo = new THREE.PlaneGeometry(1.9, 0.72, 6, 2);
    bananaLeafGeo.rotateX(-Math.PI / 2);
    const bananaLeafMat = applyWindShader(new THREE.MeshLambertMaterial({ color: 0x22c55e, side: THREE.DoubleSide }), 'banana');
    w.windShaderCount++;
    [
      [-76.2, -23.5], [-51.0, -23.8], [-37.0, 47.2], [-10.5, 47.2], [18.5, 47.2], [40.0, 47.2],
      [68.0, 47.2], [-103.0, 14.0], [100.5, 14.0], [-72.0, 82.0],
      [-58.0, 82.0], [-14.0, 82.5], [14.0, 82.5], [58.0, 82.0], [72.0, 82.0]
    ].forEach(([bx, bz], bi) => {
      if (!roadIdx.isClearOfInfrastructure(bx, bz, 2.3, 1.8)) return;
      const bg = new THREE.Group();
      bg.position.set(bx, 0, bz);
      const st = new THREE.Mesh(bananaStemGeo, bananaStemMat);
      st.position.y = 1.1;
      bg.add(st);
      const leafCount = 5 + (bi % 2);
      for (let li = 0; li < leafCount; li++) {
        const ang = (li / leafCount) * Math.PI * 2 + bi * 0.4;
        const lf = new THREE.Mesh(bananaLeafGeo, bananaLeafMat);
        lf.position.set(Math.cos(ang) * 0.92, 2.12 + (li % 2) * 0.14, Math.sin(ang) * 0.92);
        lf.rotation.y = -ang;
        lf.rotation.z = -0.18;
        bg.add(lf);
      }
      w.townGroup.add(bg);
    });

    // Lush Tree Canopy Across Every Street, Avenue, Creekbank & Looban (100% VERIFIED clear of roads, bridges & river!)
    [
      // North Blvd & Plaza
      [-79, -17, 'mango'], [-39, -17, 'acacia'], [11.8, -17, 'palm'], [76, -17, 'palm'],
      [-11, 4, 'acacia'], [11, 4, 'acacia'], [67, 32, 'palm'], [85, 32, 'mango'],
      [-85, -17, 'acacia'], [-108, -17, 'palm'], [-124, -17, 'mango'], [85, -17, 'acacia'], [108, -17, 'palm'], [124, -17, 'mango'],
      // West & East Avenues & Looban (zero trees inside south_to_rotonda or west_paseo!)
      [-85, 18, 'palm'], [-102, 18, 'mango'], [-122, 18, 'acacia'],
      [85, 18, 'palm'], [102, 17, 'mango'],
      [-102, 34, 'acacia'], [-124, 44, 'palm'], [100, 34, 'acacia'],
      [-102, 66, 'mango'], [100, 66, 'mango'],
      // Maligaya Creek North Promenade & South Avenue Green Strip (ZERO trees in water, on bridges, or in Deep South Road!)
      [-32, 46.8, 'acacia'], [22, 46.8, 'mango'], [62, 46.8, 'palm'], [82, 46.8, 'acacia'],
      [-84, 67.2, 'acacia'], [-48, 67.2, 'palm'], [32, 67.2, 'mango'], [66, 67.2, 'palm'],
      // Deep South Agri-Market & South Looban Subdivision
      [-114, 68, 'palm'], [-85, 84, 'mango'], [-64, 84, 'acacia'], [-38, 84, 'palm'], [-12, 84, 'mango'],
      [12, 84, 'mango'], [38, 84, 'acacia'], [64, 84, 'palm'], [85, 84, 'mango'], [114, 68, 'acacia'],
      [-118, 86, 'acacia'], [118, 86, 'acacia']
    ].forEach(([x, z, t]) => {
      if (!roadIdx.isClearOfInfrastructure(x, z, 2.0, 2.2)) return;
      addInstancedTree(x, z, t, true);
    });

    // Helper: Queue Cozy Residential House WITH LUSH FILIPINO GARDEN, FENCED YARD, FLOWERS & TREES!
    const yardBloomCols = [0xe11d48, 0xec4899, 0xf97316, 0xfacc15, 0xa855f7];
    const yardLeafCols = [0x15803d, 0x22c55e, 0x4d7c0f];
    let houseCounter = 0;
    const addInstancedHouse = (hx, hz, hw, hh, hd, wallHex, roofHex, faceSouth = true, addCollider = true) => {
      const fd = faceSouth ? 1 : -1;
      const hi = houseCounter++;
      staticBatch.add('housePlinth', [hx, 0.21, hz], null, [hw + 0.45, 1, hd + 0.45]);
      staticBatch.add(addCollider ? 'houseBodyNear' : 'houseBodyFar', [hx, hh / 2, hz], null, [hw, hh, hd], wallHex);
      const rRad = Math.max(hw, hd) * 0.76;
      staticBatch.add('houseRoof', [hx, hh + 1.15, hz], [0, Math.PI / 4, 0], [rRad, 2.3, rRad], roofHex);
      staticBatch.add('houseDoor', [hx, 1.25, hz + fd * (hd / 2 + 0.04)]);
      staticBatch.add('houseSteps', [hx, 0.12, hz + fd * (hd / 2 + 0.45)]);
      [-hw * 0.28, hw * 0.28].forEach(wx => {
        staticBatch.add('houseWin', [hx + wx, hh * 0.50, hz + fd * (hd / 2 + 0.05)]);
        staticBatch.add('houseHood', [hx + wx, hh * 0.50 + 0.68, hz + fd * (hd / 2 + 0.25)], [fd * 0.28, 0, 0], null, roofHex);
      });
      staticBatch.add('housePorchCan', [hx, 2.95, hz + fd * (hd / 2 + 0.85)], null, null, roofHex);
      [-1.4, 1.4].forEach(px => staticBatch.add('housePorchPost', [hx + px, 1.45, hz + fd * (hd / 2 + 1.55)]));
      staticBatch.add('housePorchBulb', [hx, 2.75, hz + fd * (hd / 2 + 0.5)]);
      staticBatch.add('houseWBox', [hx - hw * 0.28, hh * 0.50 - 0.7, hz + fd * (hd / 2 + 0.2)]);
      staticBatch.add('houseWFlw', [hx - hw * 0.28, hh * 0.50 - 0.48, hz + fd * (hd / 2 + 0.2)]);
      staticBatch.add('houseTank', [hx + hw * 0.32, hh + 0.5, hz - fd * (hd * 0.22)]);

      if (addCollider) {
        // Corner concrete pilasters + split AC unit + 2nd-floor balcony on tall Pinoy homes!
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
          staticBatch.add('housePilaster', [hx + sx * (hw / 2 - 0.05), hh / 2, hz + sz * (hd / 2 - 0.05)], null, [1, hh, 1]);
        });
        staticBatch.add('houseAC', [hx + hw / 2 + 0.16, 2.6, hz]);
        if (hh >= 6.4) {
          staticBatch.add('houseBalcFloor', [hx, 3.85, hz + fd * (hd / 2 + 0.58)]);
          staticBatch.add('houseBalcRail',  [hx, 4.28, hz + fd * (hd / 2 + 1.12)]);
          staticBatch.add('houseWin',       [hx, 4.85, hz + fd * (hd / 2 + 0.05)]);
        }

        // Lush Filipino Front & Side Garden Yard (GPU-instanced!)
        const fz = hz + fd * (hd / 2 + 2.5);
        staticBatch.add('houseLawn', [hx, 0.012, hz + fd * 0.7], null, [hw + 3.2, 1, hd + 4.4]);
        // Split front fence with open gate walkway & concrete gate pillars!
        const halfSeg = (hw + 2.8) / 2 - 1.3;
        staticBatch.add('houseFence', [hx - (1.3 + halfSeg / 2), 0.45, fz], null, [halfSeg, 1, 1]);
        staticBatch.add('houseFence', [hx + (1.3 + halfSeg / 2), 0.45, fz], null, [halfSeg, 1, 1]);
        staticBatch.add('houseGatePost', [hx - 1.35, 0.72, fz]);
        staticBatch.add('houseGatePost', [hx + 1.35, 0.72, fz]);
        // Side fences enclosing the garden
        [-hw / 2 - 1.4, hw / 2 + 1.4].forEach(sx => {
          staticBatch.add('houseFence', [hx + sx, 0.45, hz + fd * 0.7], [0, Math.PI / 2, 0], [hd + 3.6, 1, 1]);
        });
        // Stepping stone path to front porch
        staticBatch.add('yardStep', [hx, 0.03, hz + fd * (hd / 2 + 1.85)]);
        staticBatch.add('yardStep', [hx, 0.03, hz + fd * (hd / 2 + 2.75)]);
        // Colorful Gumamela / Bougainvillea / Santan potted hedges flanking gate!
        const bCol1 = yardBloomCols[hi % yardBloomCols.length];
        const bCol2 = yardBloomCols[(hi + 2) % yardBloomCols.length];
        [-hw * 0.36, -hw * 0.18, hw * 0.18, hw * 0.36].forEach((bx, bi) => {
          const pz = hz + fd * (hd / 2 + 1.9);
          staticBatch.add('yardPot',  [hx + bx, 0.19, pz]);
          staticBatch.add('yardBush', [hx + bx, 0.62, pz], null, [0.95, 0.85, 0.95], bi % 2 === 0 ? bCol1 : bCol2);
        });
        // Side-yard Calamansi / Saging garden tree inside each residential yard!
        const tSide = hi % 2 === 0 ? -1 : 1;
        const gtx = hx + tSide * (hw / 2 + 0.6);
        const gtz = hz + fd * (hd / 2 - 0.6);
        staticBatch.add('yardTreeTrk', [gtx, 1.1, gtz]);
        staticBatch.add('yardTreeTop', [gtx, 2.55, gtz], null, [1.1, 0.95, 1.1], yardLeafCols[hi % yardLeafCols.length]);
        staticBatch.add('treeFruit',   [gtx + 0.55, 2.35, gtz + 0.45], null, null, hi % 2 === 0 ? 0xfacc15 : 0x84cc16);
        // Cozy wooden papag bench on opposite side of front porch!
        staticBatch.add('yardPapag',   [hx - tSide * (hw * 0.32), 0.225, hz + fd * (hd / 2 + 1.0)]);

        w.townColliders.push({ minX: hx - hw / 2 - 0.5, maxX: hx + hw / 2 + 0.5, minZ: hz - hd / 2 - 0.5, maxZ: hz + hd / 2 + 0.5 });
      } else {
        staticBatch.add('houseFence', [hx, 0.45, hz + fd * (hd / 2 + 1.8)], null, [hw + 1.0, 1, 1]);
      }
    };

    const housePal = [[0xfef3c7, 0xb91c1c], [0xdbeafe, 0x1d4ed8], [0xdcfce7, 0x15803d], [0xffedd5, 0xc2410c], [0xfce7f3, 0x9d174d], [0xe2e8f0, 0x475569]];
    // West & East Core Looban Residential Subdivisions (clear of West Ave -92, East Ave +92 & curved Rotonda entries!)
    [[-110, 8, false], [-110, 36, false], [-108, 72, false]].forEach(([x, z, fs], i) => addInstancedHouse(x, z, 9.5, 5.4 + (i % 2) * 1.6, 7.5, housePal[i % 6][0], housePal[i % 6][1], fs, true));
    [[106, 6, false], [106, 38, false], [108, 72, false]].forEach(([x, z, fs], i) => addInstancedHouse(x, z, 9.5, 5.6 + (i % 2) * 1.5, 7.5, housePal[(i + 2) % 6][0], housePal[(i + 2) % 6][1], fs, true));
    // South Looban Residential Row behind Agri-Market Strip (z = 87, clear of Avenida Rizal at z=102..116!)
    [-76, -50, -24, 24, 50, 76].forEach((sx, i) => addInstancedHouse(sx, 87, 10.0, 5.5 + (i % 3) * 1.1, 7.6, housePal[(i + 1) % 6][0], housePal[(i + 1) % 6][1], false, true));
    // North Strip Flank Houses (-84 leaves wide room for Bahay's visible Backyard Farm Gate at x=-73.8!)
    [[-85, -23, true], [-103.5, -23, true], [82, -23, true], [102.5, -23, true]].forEach(([x, z, fs], i) => addInstancedHouse(x, z, 9.0, 5.8, 7.2, housePal[(i + 3) % 6][0], housePal[(i + 3) % 6][1], fs, true));

    // Distant Out-of-Bounds Horizon Villages (pushed cleanly outside the 2x expanded city bounds +-225 / z=148!)
    [[-252, -20], [-260, 22], [-252, 68], [-258, 118], [252, -20], [260, 22], [252, 68], [258, 118],
     [-180, 170], [-110, 174], [-40, 172], [40, 172], [110, 174], [180, 170], [-145, -62], [145, -62]
    ].forEach(([dx, dz], di) => {
      addInstancedHouse(dx, dz, 11 + (di % 3) * 3, 6.5 + (di % 3) * 3.5, 9, housePal[di % 6][0], housePal[di % 6][1], dz < 0, false);
      addInstancedTree(dx + 9, dz + 5, di % 2 ? 'palm' : 'acacia', false);
      addInstancedTree(dx - 9, dz - 5, di % 2 ? 'acacia' : 'palm', false);
    });

    // Sidewalk Hydrants & Segregated Basurahan Bins (across North, South & Deep South!)
    [[-54, -15.2], [-10, -15.2], [24, -15.2], [58, -15.2], [-14, 20.2], [20, 20.2], [-64, 65.0], [-12, 65.0], [32, 65.0], [66, 65.0]].forEach(([px, pz], pi) => {
      if (pi % 2 === 0) staticBatch.add('hydrant', [px, 0.425, pz]);
      else {
        staticBatch.add('bin', [px, 0.39, pz], null, null, 0x16a34a);
        staticBatch.add('bin', [px + 0.52, 0.39, pz], null, null, 0x2563eb);
      }
    });

    // Authentic, Proportionate Metro Manila Skyline (Makati CBD · BGC · Ortigas · QC Low-Rise)
    // 3 Distinct Facade Styles (Blue Glass, Warm Granite, Concrete Condo) × Varied Silhouettes at Realistic Heights (22-58m)!
    const makeSkyscraperTex = (nightMode, style = 'glass') => {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 256;
      const g = c.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 0, 256);
      if (nightMode) {
        if (style === 'granite') { grad.addColorStop(0, '#1e202c'); grad.addColorStop(1, '#11131c'); }
        else if (style === 'condo') { grad.addColorStop(0, '#222938'); grad.addColorStop(1, '#141923'); }
        else { grad.addColorStop(0, '#0f1c2e'); grad.addColorStop(1, '#09111f'); }
      } else {
        if (style === 'granite') { grad.addColorStop(0, '#8d877f'); grad.addColorStop(1, '#5c5852'); }
        else if (style === 'condo') { grad.addColorStop(0, '#cbd5e1'); grad.addColorStop(1, '#94a3b8'); }
        else { grad.addColorStop(0, '#5a82a6'); grad.addColorStop(0.5, '#3d5e7a'); grad.addColorStop(1, '#273f54'); }
      }
      g.fillStyle = grad; g.fillRect(0, 0, 128, 256);
      const rows = style === 'condo' ? 22 : 26;
      const cols = style === 'condo' ? 6 : 9;
      const rowH = 248 / rows, colW = 120 / cols;
      for (let row = 0; row < rows; row++) {
        const y = 4 + row * rowH;
        if (style !== 'condo' && (row === 0 || row === Math.floor(rows / 2))) {
          g.fillStyle = nightMode ? '#0b101b' : '#2c3a4b';
          g.fillRect(0, y, 128, rowH * 0.72);
          continue;
        }
        for (let col = 0; col < cols; col++) {
          const x = 4 + col * colW;
          const hash = Math.sin(row * 41.3 + col * 87.1 + style.length * 13.7) * 43758.5453;
          const r = hash - Math.floor(hash);
          if (nightMode) {
            // Natural sparse Manila night windows (NOT blinding yellow checkerboard!)
            if (r > 0.78) g.fillStyle = r > 0.92 ? '#fde68a' : (style === 'glass' ? '#93c5fd' : '#fed7aa');
            else if (r > 0.56) g.fillStyle = '#283447';
            else g.fillStyle = '#0f172a';
          } else {
            if (style === 'condo') g.fillStyle = r > 0.5 ? '#475569' : '#64748b';
            else if (style === 'granite') g.fillStyle = r > 0.5 ? '#3a4c60' : '#4a5d73';
            else g.fillStyle = r > 0.68 ? '#87b7d9' : (r > 0.32 ? '#5982a3' : '#3d5d78');
          }
          g.fillRect(x + 1.5, y + 1.2, colW - 3.2, rowH * 0.62);
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
      return tex;
    };

    const skyMats = {
      glass:   { day: new THREE.MeshLambertMaterial({ map: makeSkyscraperTex(false, 'glass') }),   night: new THREE.MeshBasicMaterial({ map: makeSkyscraperTex(true, 'glass') }) },
      granite: { day: new THREE.MeshLambertMaterial({ map: makeSkyscraperTex(false, 'granite') }), night: new THREE.MeshBasicMaterial({ map: makeSkyscraperTex(true, 'granite') }) },
      condo:   { day: new THREE.MeshLambertMaterial({ map: makeSkyscraperTex(false, 'condo') }),   night: new THREE.MeshBasicMaterial({ map: makeSkyscraperTex(true, 'condo') }) }
    };
    w.skylineDayMat = skyMats.glass.day;
    w.skylineNightMat = skyMats.glass.night;
    const spireMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
    const crownGlassMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const beaconRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const towerBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const towerCylGeo = new THREE.CylinderGeometry(0.54, 0.56, 1, 14);
    const towerTriGeo = new THREE.CylinderGeometry(0.64, 0.68, 1, 3);
    const spireGeo = new THREE.CylinderGeometry(0.12, 0.42, 1, 6);
    const beaconGeo = new THREE.SphereGeometry(0.55, 6, 6);

    // 16 Curated, Proportionate Metro Manila Landmarks across 3 Spaced Clusters (Makati CBD, BGC, Ortigas + QC Low-Rise!)
    const manilaLandmarks = [
      // Far-West Quezon City / Cubao Low-Rise Horizon Wing (bridges smoothly to West Montalban Hills!)
      { x: -232, z: 212, w: 14, h: 20, d: 11, style: 'condo',   shape: 'box' },
      { x: -206, z: 226, w: 13, h: 27, d: 12, style: 'granite', shape: 'stepped', setback: 0.72 },
      // Cluster 1: MAKATI CBD (Ayala Ave — PBCom spire, GT Tower slanted fin, RCBC twin towers, cylindrical condo!)
      { x: -138, z: 234, w: 13, h: 32, d: 12, style: 'condo',   shape: 'cyl' },
      { x: -116, z: 228, w: 15, h: 46, d: 13, style: 'granite', shape: 'slanted', crown: true },        // GT Tower slanted fin
      { x: -92,  z: 242, w: 16, h: 56, d: 14, style: 'glass',   shape: 'stepped', setback: 0.62, spire: 11, crown: true }, // PBCom hero tower
      { x: -68,  z: 232, w: 14, h: 38, d: 12, style: 'granite', shape: 'twin', setback: 0.70 },          // RCBC Plaza twins
      { x: -46,  z: 246, w: 13, h: 25, d: 11, style: 'condo',   shape: 'box' },
      // Open Valley Gap + Low-Rise Pasig / Guadalupe Mid-Rises (breathing room!)
      { x: -12,  z: 252, w: 15, h: 19, d: 12, style: 'condo',   shape: 'box' },
      { x: 14,   z: 248, w: 13, h: 23, d: 11, style: 'granite', shape: 'cyl' },
      // Cluster 2: BGC (Bonifacio Global City — Grand Hyatt chamfered glass crown, Trion prism, modern blue glass!)
      { x: 48,   z: 234, w: 14, h: 36, d: 13, style: 'glass',   shape: 'tri', crown: true },             // Prismatic glass tower
      { x: 74,   z: 242, w: 17, h: 58, d: 15, style: 'glass',   shape: 'stepped', setback: 0.58, spire: 9, crown: true },  // Grand Hyatt BGC
      { x: 100,  z: 230, w: 14, h: 42, d: 12, style: 'condo',   shape: 'twin', setback: 0.74 },          // High Street twin condos
      { x: 124,  z: 244, w: 13, h: 30, d: 12, style: 'glass',   shape: 'slanted' },
      // Cluster 3: ORTIGAS / PASIG East Skyline (bridges smoothly to East Antipolo Hills!)
      { x: 168,  z: 234, w: 15, h: 44, d: 13, style: 'granite', shape: 'stepped', setback: 0.66, spire: 7, crown: true },  // One Shangri-La / Ortigas
      { x: 194,  z: 226, w: 13, h: 32, d: 12, style: 'condo',   shape: 'cyl' },
      { x: 222,  z: 214, w: 14, h: 22, d: 11, style: 'condo',   shape: 'box' }
    ];

    const addManilaTower = (ox, oz, w0, h0, d0, style, shape, setback, spireH, hasCrown, idx) => {
      const mPair = skyMats[style] || skyMats.glass;
      const geo = shape === 'cyl' ? towerCylGeo : (shape === 'tri' ? towerTriGeo : towerBoxGeo);
      const mainH = setback ? h0 * 0.74 : h0;
      staticBatch.add('skyTower', [ox, 3.5, oz], null, [w0 * 1.12, 7, d0 * 1.12]);
      const shaft = new THREE.Mesh(geo, mPair.day);
      shaft.scale.set(w0, mainH, d0);
      shaft.position.set(ox, mainH / 2, oz);
      if (shape === 'tri') shaft.rotation.y = 0.5;
      w.townGroup.add(shaft);
      w.skylineFacadeMeshes.push({ mesh: shaft, dayMat: mPair.day, nightMat: mPair.night });

      let topY = mainH;
      if (shape === 'slanted') {
        const fin = new THREE.Mesh(towerBoxGeo, mPair.day);
        fin.scale.set(w0 * 0.92, h0 * 0.22, d0 * 0.65);
        fin.position.set(ox, mainH + h0 * 0.06, oz);
        fin.rotation.z = idx % 2 === 0 ? 0.30 : -0.30;
        w.townGroup.add(fin);
        w.skylineFacadeMeshes.push({ mesh: fin, dayMat: mPair.day, nightMat: mPair.night });
        topY = mainH + h0 * 0.16;
      } else if (setback) {
        const tierH = h0 * 0.26;
        const tw = w0 * setback, td = d0 * setback;
        const tier = new THREE.Mesh(geo, mPair.day);
        tier.scale.set(tw, tierH, td);
        tier.position.set(ox, mainH + tierH / 2, oz);
        w.townGroup.add(tier);
        w.skylineFacadeMeshes.push({ mesh: tier, dayMat: mPair.day, nightMat: mPair.night });
        topY = mainH + tierH;
      }
      if (hasCrown) {
        const cw = w0 * (setback || 0.78);
        const cr = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.9, d0 * (setback || 0.78)), crownGlassMat);
        cr.position.set(ox, topY + 0.45, oz);
        w.townGroup.add(cr);
        w.skylineWinMats.push(crownGlassMat);
        topY += 0.9;
      }
      if (spireH > 0) {
        const sp = new THREE.Mesh(spireGeo, spireMat);
        sp.scale.set(1, spireH, 1);
        sp.position.set(ox, topY + spireH / 2, oz);
        w.townGroup.add(sp);
        const bc = new THREE.Mesh(beaconGeo, beaconRedMat);
        bc.position.set(ox, topY + spireH + 0.35, oz);
        w.townGroup.add(bc);
        w.skylineBeacons.push({ mesh: bc, phase: idx * 0.85 });
      }
    };

    manilaLandmarks.forEach((t, ti) => {
      if (t.shape === 'twin') {
        addManilaTower(t.x - t.w * 0.44, t.z, t.w * 0.56, t.h, t.d * 0.84, t.style, 'box', t.setback, 0, true, ti);
        addManilaTower(t.x + t.w * 0.44, t.z + 2, t.w * 0.56, t.h * 0.90, t.d * 0.84, t.style, 'box', t.setback, 0, false, ti + 1);
      } else {
        addManilaTower(t.x, t.z, t.w, t.h, t.d, t.style, t.shape, t.setback || 0, t.spire || 0, !!t.crown, ti);
      }
    });

    // Subtle Distant Antipolo / Rizal Hilltop Village Lights twinkling softly on North & East Mountain Ridges at Night!
    const hillLightPositions = [];
    for (let i = 0; i < 65; i++) {
      const ang = -Math.PI * 0.95 + (i / 64) * Math.PI * 1.15; // West -> North -> East mountain arc
      const rad = 165 + (i % 5) * 26;
      const hx = Math.cos(ang) * rad * 1.38;
      const hz = Math.sin(ang) * rad * 0.86 - 18;
      const hy = 6 + (Math.abs(Math.sin(i * 1.7)) * 16);
      hillLightPositions.push(hx, hy, hz);
    }
    const hlGeo = new THREE.BufferGeometry();
    hlGeo.setAttribute('position', new THREE.Float32BufferAttribute(hillLightPositions, 3));
    w.hilltopLightsMat = new THREE.PointsMaterial({ color: 0xfde68a, size: 2.2, transparent: true, opacity: 0.0, sizeAttenuation: true });
    w.hilltopLights = new THREE.Points(hlGeo, w.hilltopLightsMat);
    w.townGroup.add(w.hilltopLights);

    // Bake all static instanced batches in one pass!
    staticBatch.build();

    // ---------------------------------------------------------------------
    // BISTRO STRING LIGHTS, SAMPAYAN, BENCHES, PUDDLES, SUNBEAMS & WILDLIFE
    // ---------------------------------------------------------------------
    const strWireM = new THREE.MeshBasicMaterial({ color: 0x1e293b });
    const ironPostM = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const finialMat = new THREE.MeshLambertMaterial({ color: 0xd97706 });
    const sharedBistroMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    w.bistroBulbs.push(sharedBistroMat);

    [[-10.5, 10.5, 3.2, 4.6], [-10.5, 10.5, 16.8, 4.6], [12, 24, -17.8, 4.2]].forEach(([x1, x2, bz, by]) => {
      const postXs = (x2 - x1) > 16 ? [x1, (x1 + x2) / 2, x2] : [x1, x2];
      postXs.forEach(px => {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.45, 8), ironPostM); base.position.set(px, 0.225, bz); w.townGroup.add(base);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, by + 0.15, 8), ironPostM); post.position.set(px, (by + 0.15) / 2, bz); w.townGroup.add(post);
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), finialMat); finial.position.set(px, by + 0.2, bz); w.townGroup.add(finial);
      });
      const wLine = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, 0.05, 0.05), strWireM); wLine.position.set((x1 + x2) / 2, by, bz); w.townGroup.add(wLine);
      for (let bx = x1 + 1.5; bx < x2 - 0.5; bx += 2.4) {
        const cord = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.03), strWireM); cord.position.set(bx, by - 0.09, bz); w.townGroup.add(cord);
        const bMesh = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 6), sharedBistroMat); bMesh.position.set(bx, by - 0.22, bz); w.townGroup.add(bMesh);
      }
    });

    // Sampayan Laundry Lines (GPU Billowing Cloth Vertex Shaders across Bahay #14 & Looban Yards!)
    const spPoleM = new THREE.MeshLambertMaterial({ color: 0x78350f });
    const clothGeo = new THREE.PlaneGeometry(0.58, 0.78, 5, 6);
    const clothPal = [0xf43f5e, 0x38bdf8, 0xfef08a, 0x34d399, 0xfb923c, 0xc084fc];
    const clothMats = clothPal.map(col => applyWindShader(new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide }), 'cloth'));
    w.windShaderCount++;
    [
      { x: -55.6, z: -19.2, rot: 0 },
      { x: -102.5, z: 3.5,  rot: Math.PI / 2 },
      { x: 100.5,  z: 3.5,  rot: Math.PI / 2 },
      { x: -64.0,  z: 83.2, rot: 0 },
      { x: 64.0,   z: 83.2, rot: 0 }
    ].forEach((ln, li) => {
      const lg = new THREE.Group();
      lg.position.set(ln.x, 0, ln.z);
      lg.rotation.y = ln.rot;
      [-2.0, 2.0].forEach(sx => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 5), spPoleM); p.position.set(sx, 1.3, 0); lg.add(p); });
      const spLine = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.03, 0.03), strWireM); spLine.position.set(0, 2.4, 0); lg.add(spLine);
      for (let ci = 0; ci < 4; ci++) {
        const cl = new THREE.Mesh(clothGeo, clothMats[(ci + li * 2) % clothMats.length]);
        cl.position.set(-1.32 + ci * 0.88, 2.01, 0);
        lg.add(cl);
        w.sampayanClothes.push(cl);
      }
      w.townGroup.add(lg);
    });

    // Papag & Plaza Benches with Sitting Neighbors
    const benchWood = new THREE.MeshLambertMaterial({ color: 0x92400e });
    const benchLeg = new THREE.MeshLambertMaterial({ color: 0x334155 });
    [[-35, -18.2, 0, 0x38bdf8], [-8.5, 10, Math.PI / 2, 0xfb7185], [8.5, 10, -Math.PI / 2, 0xfacc15], [0, 15.8, Math.PI, 0x34d399]].forEach(([bx, bz, rot, sCol]) => {
      const bg = new THREE.Group(); bg.position.set(bx, 0, bz); bg.rotation.y = rot;
      const st = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.75), benchWood); st.position.y = 0.55; bg.add(st);
      const bk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 0.12), benchWood); bk.position.set(0, 0.88, -0.32); bg.add(bk);
      [-0.95, 0.95].forEach(lx => { const lg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.65), benchLeg); lg.position.set(lx, 0.275, 0); bg.add(lg); });
      w.townGroup.add(bg);
      const npc = buildVoxelPerson({ shirt: sCol, pants: 0x1e293b, hair: 0x475569 });
      npc.position.set(bx, -0.18, bz); npc.rotation.y = rot;
      if (npc.userData.limbs) { npc.userData.limbs.legL.rotation.x = -1.1; npc.userData.limbs.legR.rotation.x = -1.1; }
      w.townGroup.add(npc); w.sittingNPCs.push(npc);
    });

    // Reflective Wet-Asphalt Typhoon Puddles (GLSL Fresnel Sky/Neon Reflections + Concentric Raindrop Ripples!)
    w.wetPuddleMat = createWetPuddleMaterial();
    const puddleSpots = [
      // North Blvd (z = -10)
      [-72, -10.5, 2.4], [-54, -9.2, 2.7], [-36, -11.0, 2.5], [-18, -9.4, 2.8], [-2, -10.6, 2.6],
      [14, -9.3, 2.7], [32, -11.1, 2.5], [50, -9.5, 2.8], [68, -10.4, 2.4],
      // Plaza Perimeter & Mid-Town
      [-10, 1.5, 2.2], [10, 1.5, 2.2], [-8, 18.2, 2.4], [8, 18.2, 2.4], [30, 18.0, 2.3],
      // South Road (z = 25)
      [-66, 25.4, 2.5], [-44, 24.4, 2.7], [-24, 25.6, 2.6], [-4, 24.5, 2.9], [16, 25.5, 2.6], [38, 24.4, 2.8], [60, 25.3, 2.5],
      // Deep South Road (z = 60) & Perya / Basketball Court Entrance
      [-56, 59.5, 2.6], [-30, 60.4, 2.8], [-6, 59.4, 2.7], [18, 60.5, 2.6], [44, 59.6, 2.7], [-66, 36.0, 2.3], [0, -2.2, 2.3]
    ];
    const pudGeo = new THREE.PlaneGeometry(1, 1);
    puddleSpots.forEach(([px, pz, rad], pi) => {
      const pd = new THREE.Mesh(pudGeo, w.wetPuddleMat);
      pd.rotation.x = -Math.PI / 2;
      pd.scale.set(rad * 2.4, rad * 1.9, 1);
      pd.position.set(px, 0.095 + (pi % 3) * 0.002, pz);
      pd.visible = false;
      w.townGroup.add(pd);
      w.rainPuddles.push(pd);
    });
    // True golden-hour crepuscular glow now radiates directly from the visible horizon sun disc via StudioPostFX (zero fake floating cones!)
    w.sunBeams = [];

    // Neighborhood Wildlife (Rooster, Butterflies, Fireflies, Sleeping Cat, Maya Birds)
    w.roosterMesh = new THREE.Group();
    const rstBody = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.36, 0.32), new THREE.MeshLambertMaterial({ color: 0xb45309 })); rstBody.position.y = 0.38;
    const rstHead = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.22), new THREE.MeshLambertMaterial({ color: 0xf8fafc })); rstHead.position.set(0.28, 0.62, 0);
    const rstComb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.08), new THREE.MeshLambertMaterial({ color: 0xef4444 })); rstComb.position.set(0.28, 0.78, 0);
    w.roosterMesh.add(rstBody, rstHead, rstComb); w.roosterMesh.position.set(-59, 0, -18.5); w.townGroup.add(w.roosterMesh);

    const wingGeo = new THREE.PlaneGeometry(0.26, 0.22);
    [0xfacc15, 0xf472b6, 0x38bdf8, 0xfb923c, 0xa855f7, 0x4ade80].forEach((bc, bi) => {
      const bg = new THREE.Group();
      const wMat = new THREE.MeshBasicMaterial({ color: bc, side: THREE.DoubleSide });
      const wL = new THREE.Mesh(wingGeo, wMat); wL.position.x = -0.14;
      const wR = new THREE.Mesh(wingGeo, wMat); wR.position.x = 0.14;
      bg.add(wL, wR); bg.position.set(-8 + bi * 3.2, 1.8, 10); w.townGroup.add(bg);
      w.butterflies.push({ grp: bg, wL, wR, ang: bi * 1.1, rad: 3.5 + (bi % 3) * 2.2 });
    });

    const ffBoxGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const ffBoxMat = new THREE.MeshBasicMaterial({ color: 0xd9f99d });
    for (let fi = 0; fi < 10; fi++) {
      const ff = new THREE.Mesh(ffBoxGeo, ffBoxMat); ff.visible = false; w.townGroup.add(ff);
      w.plazaFireflies.push({ mesh: ff, ang: fi * 0.65, rad: 3.6 + (fi % 3) * 1.4 });
    }

    const catGrp = new THREE.Group();
    const cMat = new THREE.MeshLambertMaterial({ color: 0xf97316 });
    const cBody = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.34, 0.42), cMat); cBody.position.y = 0.17;
    const cHead = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.34), cMat); cHead.position.set(0.36, 0.24, 0);
    catGrp.add(cBody, cHead); catGrp.position.set(-43.5, 0, -18.2); w.townGroup.add(catGrp);

    const birdMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
    const birdGeo = new THREE.BoxGeometry(0.24, 0.18, 0.32);
    for (let bi = 0; bi < 6; bi++) {
      const bm = new THREE.Mesh(birdGeo, birdMat);
      const bx = -7 + (bi % 3) * 6.5, bz = 6 + Math.floor(bi / 3) * 7;
      bm.position.set(bx, 0.22, bz); w.townGroup.add(bm);
      w.mayaBirds.push({ mesh: bm, homeX: bx, homeZ: bz, flyY: 0, phase: Math.random() * 6 });
    }

    // Delivery & GPS Beacons
    w.deliveryBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    w.deliveryBeacon.visible = false; w.townGroup.add(w.deliveryBeacon);
    w.gpsBeaconMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 28, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide }));
    w.gpsBeaconMesh.visible = false; w.townGroup.add(w.gpsBeaconMesh);

    // Build all 34 Grounded Town Locations
    LOCATIONS.forEach(buildSophisticatedBuilding);

    // VISIBLE BACKYARD FARM GATE & GARDEN BESIDE BAHAY #14 (Leads into Big 3D Backyard Farm!)
    const fgG = new THREE.Group();
    fgG.position.set(-73.8, 0, -21.5);
    const fgLawn = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.05, 8.2), houseYardMat); fgLawn.position.set(0, 0.025, -1.0); fgG.add(fgLawn);
    const bamM = new THREE.MeshLambertMaterial({ color: 0xca8a04 });
    [[-2.2, 1.5], [2.2, 1.5]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.4, 6), bamM); p.position.set(px, 1.7, pz); fgG.add(p);
    });
    const fgBeam = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.22, 0.22), bamM); fgBeam.position.set(0, 3.45, 1.5); fgG.add(fgBeam);
    const fgSign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 0.72),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('🌾 BUKID FARM GATE', '#14532d', '#fde047', '#fff'), side: THREE.DoubleSide })
    );
    fgSign.position.set(0, 3.92, 1.65); fgG.add(fgSign);
    // Blooming starter veggie beds visible right outside Bahay!
    const gBox = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.55, 2.4), spPoleM); gBox.position.set(0, 0.28, -2.0); fgG.add(gBox);
    const gSoil = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 2.0), darkDoorM); gSoil.position.set(0, 0.58, -2.0); fgG.add(gSoil);
    const gLeafM = new THREE.MeshLambertMaterial({ color: 0x22c55e });
    const gLeafG = new THREE.DodecahedronGeometry(0.42, 0);
    for (let gx = -1.4; gx <= 1.41; gx += 0.92) {
      const pl = new THREE.Mesh(gLeafG, gLeafM);
      pl.position.set(gx, 0.98, -2.0); fgG.add(pl); w.gardenPlantMeshes.push(pl);
    }
    w.townGroup.add(fgG);

    // Mirrored Front-Yard Placeable Decor around Bahay #14 (synced with g.farm.yardDecor!)
    const mkTownDecor = (id) => { const g = new THREE.Group(); g.visible = false; w.townGroup.add(g); w.townYardDecorGroups[id] = g; return g; };
    const tdGum = mkTownDecor('gumamela_pot');
    [[-69.2, -17.6], [-58.8, -17.6]].forEach(([gx, gz]) => {
      const pt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.45, 7), wBoxMat); pt.position.set(gx, 0.225, gz);
      const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), new THREE.MeshLambertMaterial({ color: 0xe11d48 })); fl.position.set(gx, 0.72, gz);
      tdGum.add(pt, fl);
    });
    const tdArch = mkTownDecor('boug_arch');
    const taRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.24, 6, 16, Math.PI), new THREE.MeshLambertMaterial({ color: 0xec4899 }));
    taRing.position.set(-73.8, 3.45, -20.0); tdArch.add(taRing);
    const tdLan = mkTownDecor('capiz_lantern');
    [[-68.2, -17.0], [-59.8, -17.0]].forEach(([lx, lz]) => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 6), darkDoorM); st.position.set(lx, 1.1, lz);
      const gl = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), new THREE.MeshBasicMaterial({ color: 0xfef3c7 })); gl.position.set(lx, 2.35, lz);
      tdLan.add(st, gl);
    });
    const tdPap = mkTownDecor('papag_bench');
    const tpB = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.52, 0.9), bamM); tpB.position.set(-60.2, 0.26, -18.2); tdPap.add(tpB);

    // Glowing Dusk Balut, Penoy & Chicharon Kariton (activates 5:00 PM - 4:00 AM near Plaza!)
    w.balutMesh = new THREE.Group();
    const balCart = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.95, 1.0), new THREE.MeshLambertMaterial({ color: 0x92400e })); balCart.position.y = 0.75; w.balutMesh.add(balCart);
    const balBask = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.55, 8), new THREE.MeshLambertMaterial({ color: 0xfde047 })); balBask.position.set(-0.3, 1.45, 0); w.balutMesh.add(balBask);
    const balBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a })); balBulb.position.set(0.45, 2.25, 0); w.balutMesh.add(balBulb);
    const balSign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.45), new THREE.MeshBasicMaterial({ map: makeSignTexture('BALUT · PENOY · CHICHARON', '#451a03', '#fde047', '#fff'), side: THREE.DoubleSide })); balSign.position.set(0, 1.9, 0.54); w.balutMesh.add(balSign);
    const balVen = buildVoxelPerson({ shirt: 0xfef08a, pants: 0x1e293b, hat: 0x78350f }); balVen.position.set(1.2, 0, 0); w.balutMesh.add(balVen);
    w.balutMesh.position.set(-13.8, 0, 18.8); w.balutMesh.visible = false; w.townGroup.add(w.balutMesh);

    w.peryaBooth = new THREE.Group(); w.peryaBooth.add(new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 1.4), new THREE.MeshLambertMaterial({ color: 0x7c3aed }))); w.peryaBooth.children[0].position.y = 0.5;
    w.peryaBooth.position.set(-10, 0, 15.5); w.peryaBooth.visible = false; w.townGroup.add(w.peryaBooth);

    // Sunday Barangay BAGSAKAN Farmers' Market Festival Booth (Plaza Maligaya!)
    w.bagsakanGroup = new THREE.Group();
    const bgRoof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.25, 3.0), new THREE.MeshLambertMaterial({ color: 0x16a34a })); bgRoof.position.y = 3.1; w.bagsakanGroup.add(bgRoof);
    [[-2.1, -1.3], [2.1, -1.3], [-2.1, 1.3], [2.1, 1.3]].forEach(([bx, bz]) => {
      const bp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.1, 5), bamM); bp.position.set(bx, 1.55, bz); w.bagsakanGroup.add(bp);
    });
    const bgTbl = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.9, 1.2), new THREE.MeshLambertMaterial({ color: 0x92400e })); bgTbl.position.set(0, 0.45, 0.2); w.bagsakanGroup.add(bgTbl);
    [[-1.1, 0xf97316], [0, 0x9333ea], [1.1, 0xef4444]].forEach(([cx, cc]) => {
      const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), new THREE.MeshLambertMaterial({ color: cc })); cr.position.set(cx, 1.15, 0.2); w.bagsakanGroup.add(cr);
    });
    const bgSign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.72), new THREE.MeshBasicMaterial({ map: makeSignTexture('🏆 SUNDAY BAGSAKAN · HARVEST CONTEST', '#14532d', '#fde047', '#fff'), side: THREE.DoubleSide }));
    bgSign.position.set(0, 3.55, 1.55); w.bagsakanGroup.add(bgSign);
    w.bagsakanGroup.position.set(-9.5, 0, 15.6); w.bagsakanGroup.visible = false; w.townGroup.add(w.bagsakanGroup);

    // Basketball Court (18x12) + Bleachers + Floodlights + Kids
    const courtTex = makePixelTexture(128, 84, (g, cw, ch) => {
      g.fillStyle = '#1d4ed8'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#f8fafc'; g.lineWidth = 3; g.strokeRect(4, 4, cw - 8, ch - 8);
      g.beginPath(); g.moveTo(cw / 2, 4); g.lineTo(cw / 2, ch - 4); g.stroke();
      g.beginPath(); g.arc(cw / 2, ch / 2, 13, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#dc2626'; g.fillRect(4, ch / 2 - 14, 22, 28); g.fillRect(cw - 26, ch / 2 - 14, 22, 28);
      g.strokeRect(4, ch / 2 - 14, 22, 28); g.strokeRect(cw - 26, ch / 2 - 14, 22, 28);
      g.beginPath(); g.arc(14, ch / 2, 28, -Math.PI / 2, Math.PI / 2); g.stroke();
      g.beginPath(); g.arc(cw - 14, ch / 2, 28, Math.PI / 2, Math.PI * 1.5); g.stroke();
    });
    w.proCourtMesh = new THREE.Mesh(new THREE.BoxGeometry(18, 0.10, 12), new THREE.MeshLambertMaterial({ map: courtTex }));
    w.proCourtMesh.position.set(-58, 0.05, 39); w.townGroup.add(w.proCourtMesh);
    [-66.5, -49.5].forEach((hx, hi) => {
      const hp = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.4, 0.35), tlPoleMat); hp.position.set(hx, 2.7, 39); w.townGroup.add(hp);
      const bd = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.6, 2.4), new THREE.MeshLambertMaterial({ color: 0xf8fafc })); bd.position.set(hx + (hi === 0 ? 0.35 : -0.35), 4.8, 39); w.townGroup.add(bd);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 6, 12), new THREE.MeshLambertMaterial({ color: 0xf97316 })); rim.rotation.x = Math.PI / 2; rim.position.set(hx + (hi === 0 ? 0.85 : -0.85), 4.35, 39); w.townGroup.add(rim);
    });
    const ovConc = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
    const ovSteel = new THREE.MeshLambertMaterial({ color: 0x1e3a8a });
    for (let st = 0; st < 3; st++) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(15, 0.55, 0.9), ovConc);
      bl.position.set(-58, 0.275 + st * 0.52, 46.2 + st * 0.85); w.townGroup.add(bl);
    }
    w.townColliders.push({ minX: -65.8, maxX: -50.2, minZ: 45.6, maxZ: 48.5 });
    const sharedCourtFloodMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
    w.courtFloodMats.push(sharedCourtFloodMat);
    [[-67.5, 32.5], [-48.5, 32.5]].forEach(([fx, fz]) => {
      const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, 9.5, 6), tlPoleMat); fp.position.set(fx, 4.75, fz); w.townGroup.add(fp);
      const fh = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.65, 0.45), sharedCourtFloodMat); fh.position.set(fx, 9.4, fz + 0.3); w.townGroup.add(fh);
    });

    // Speed Humps, School Zone, Parked Motorcycles
    const humpTex = makePixelTexture(64, 16, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#111827' : '#facc15'; g.fillRect(i * 8, 0, 8, 16); } });
    const humpMat = new THREE.MeshLambertMaterial({ map: humpTex });
    const humpGeo = new THREE.BoxGeometry(1.4, 0.16, 8.2);
    [[42, 25], [-16, 25], [-38, -10]].forEach(([hx, hz]) => { const hm = new THREE.Mesh(humpGeo, humpMat); hm.position.set(hx, 0.14, hz); w.townGroup.add(hm); });
    const szSign = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 1.4), new THREE.MeshBasicMaterial({ map: makeSignTexture('SLOW · SCHOOL ZONE', '#334155', '#facc15', '#facc15') }));
    szSign.rotation.x = -Math.PI / 2; szSign.position.set(48, 0.103, 25); w.townGroup.add(szSign);

    const mcWheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.16, 8).rotateX(Math.PI / 2);
    const mcTireMat = new THREE.MeshLambertMaterial({ color: 0x18181b });
    [[-87, -2], [87, 34], [87, 12], [87, 46], [-48, 66], [34, 66]].forEach(([mx, mz], mi) => {
      const mg = new THREE.Group(); mg.position.set(mx, 0, mz); mg.rotation.y = mi % 2 ? 0.3 : -0.3;
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 0.42), new THREE.MeshLambertMaterial({ color: [0xef4444, 0x2563eb, 0x10b981][mi % 3] })); body.position.y = 0.62; mg.add(body);
      const hb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.35, 0.72), houseFenceMat); hb.position.set(0.55, 1.0, 0); mg.add(hb);
      [-0.5, 0.5].forEach(wx => { const wh = new THREE.Mesh(mcWheelGeo, mcTireMat); wh.position.set(wx, 0.28, 0); mg.add(wh); });
      w.townGroup.add(mg);
    });

    // Pedestrian Overpass Footbridge
    const ovStepGeo = new THREE.BoxGeometry(0.65, 0.35, 1.6);
    [-15.6, -4.4].forEach(pz => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.1, 5.6, 1.1), ovConc); pier.position.set(28, 2.8, pz); w.townGroup.add(pier);
      w.townColliders.push({ minX: 27.3, maxX: 28.7, minZ: pz - 0.7, maxZ: pz + 0.7 });
      for (let st = 0; st < 8; st++) {
        const step = new THREE.Mesh(ovStepGeo, ovConc); step.position.set(28 + 1.1 + st * 0.65, 5.2 - st * 0.68, pz); w.townGroup.add(step);
      }
    });
    const ovDeck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 13.0), ovConc); ovDeck.position.set(28, 5.6, -10); w.townGroup.add(ovDeck);
    [-1.2, 1.2].forEach(rx => { const rl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 13.0), ovSteel); rl.position.set(28 + rx, 6.3, -10); w.townGroup.add(rl); });
    const ovBanner = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 1.05), new THREE.MeshBasicMaterial({ map: makeSignTexture('PEDESTRIAN OVERPASS · GAMITIN ANG TULAY', '#1e3a8a', '#ffd166', '#fff'), side: THREE.DoubleSide }));
    ovBanner.position.set(26.65, 6.3, -10); ovBanner.rotation.y = -Math.PI / 2; w.townGroup.add(ovBanner);

    // Barangay Welcome Arches ("MALIGAYA CROSSING" — upgradable to Golden Welcome Arches!)
    const archBeamMat = new THREE.MeshPhongMaterial({ color: 0x1e3a8a, shininess: 95 });
    w.welcomeArchGoldMats.push(archBeamMat);
    const goldArchDeco = new THREE.Group();
    goldArchDeco.visible = false;
    const goldFinM = new THREE.MeshPhongMaterial({ color: 0xfacc15, emissive: 0x78350f, shininess: 110 });
    [-88, 88].forEach(ax => {
      [-15.5, -4.5].forEach(az => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6.2, 1.2), ovConc); col.position.set(ax, 3.1, az); w.townGroup.add(col);
        w.townColliders.push({ minX: ax - 0.8, maxX: ax + 0.8, minZ: az - 0.8, maxZ: az + 0.8 });
        const fin = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), goldFinM);
        fin.position.set(ax, 7.6, az); goldArchDeco.add(fin);
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, 12.2), archBeamMat); beam.position.set(ax, 6.4, -10); w.townGroup.add(beam);
      const aSign = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 1.1), new THREE.MeshBasicMaterial({ map: makeSignTexture('★ MALIGAYA CROSSING ★', '#b91c1c', '#ffd166', '#fff'), side: THREE.DoubleSide }));
      aSign.position.set(ax + (ax < 0 ? 0.62 : -0.62), 6.4, -10); aSign.rotation.y = ax < 0 ? Math.PI / 2 : -Math.PI / 2; w.townGroup.add(aSign);
      const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), goldFinM);
      crown.position.set(ax, 8.1, -10); goldArchDeco.add(crown);
    });
    w.townGroup.add(goldArchDeco);
    w.masterPlanGroups.golden_arch = goldArchDeco;

    // Roaming Sorbetes Cart & Evening Fishball Kariton
    w.sorbetesCart = new THREE.Group();
    const scBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.95, 0.95), new THREE.MeshLambertMaterial({ color: 0x38bdf8 })); scBox.position.y = 0.78; w.sorbetesCart.add(scBox);
    const scTop = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 1.0), new THREE.MeshLambertMaterial({ color: 0xfacc15 })); scTop.position.y = 1.3; w.sorbetesCart.add(scTop);
    const scPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 5), ovConc); scPole.position.set(0, 1.9, 0); w.sorbetesCart.add(scPole);
    const scUmb = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.45, 8), new THREE.MeshLambertMaterial({ color: 0xf43f5e })); scUmb.position.set(0, 2.7, 0); w.sorbetesCart.add(scUmb);
    [-0.55, 0.55].forEach(wx => { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 10).rotateX(Math.PI / 2), mcTireMat); wh.position.set(wx, 0.32, 0.5); w.sorbetesCart.add(wh); });
    const sorbetero = buildVoxelPerson({ shirt: 0xfef08a, pants: 0x1e3a8a, hat: 0xd97706 }); sorbetero.position.set(-1.1, 0, 0); sorbetero.rotation.y = Math.PI / 2; w.sorbetesCart.add(sorbetero);
    w.sorbetesCart.position.set(-18, 0, 19.6); w.townGroup.add(w.sorbetesCart);

    w.fishballCart = new THREE.Group();
    const fbBody = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.95, 1.0), new THREE.MeshLambertMaterial({ color: 0xd97706 })); fbBody.position.y = 0.78; w.fishballCart.add(fbBody);
    const fbWok = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.25, 0.22, 10), mcTireMat); fbWok.position.set(-0.35, 1.32, 0); w.fishballCart.add(fbWok);
    const fbKwek = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.45), new THREE.MeshLambertMaterial({ color: 0xf97316 })); fbKwek.position.set(0.42, 1.38, 0); w.fishballCart.add(fbKwek);
    const fbPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 5), ovConc); fbPost.position.set(0.75, 1.9, -0.35); w.fishballCart.add(fbPost);
    const fbBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfde047 })); fbBulb.position.set(0.45, 2.5, -0.15); w.fishballCart.add(fbBulb);
    w.fishballCart.position.set(13.8, 0, 16.5); w.townGroup.add(w.fishballCart);

    // Basketball Kids & Bouncing Ball
    const k1 = buildVoxelPerson({ shirt: 0xef4444, pants: 0x1e293b }); k1.position.set(-62, 0, 39); k1.rotation.y = Math.PI / 2; w.townGroup.add(k1);
    const k2 = buildVoxelPerson({ shirt: 0x38bdf8, pants: 0x0f172a }); k2.position.set(-54, 0, 39); k2.rotation.y = -Math.PI / 2; w.townGroup.add(k2);
    w.courtKids.push(k1, k2);
    w.courtBall = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), new THREE.MeshLambertMaterial({ color: 0xf97316 })); w.courtBall.position.set(-58, 1.0, 39); w.townGroup.add(w.courtBall);

    // Maligaya Creek — Advanced Three.js Procedural GLSL Water Shader (ripples, sun/moon sparkles & foam banks!)
    w.waterRippleTex = makeWaterRippleTex();
    w.waterShaderMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0.0 },
        uDeepColor: { value: new THREE.Color(0x0369a1) },
        uShallowColor: { value: new THREE.Color(0x38bdf8) },
        uSpecColor: { value: new THREE.Color(0xfef08a) }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uSpecColor;
        varying vec2 vUv;
        void main() {
          float bankDist = min(vUv.y, 1.0 - vUv.y);
          float w1 = sin(vUv.x * 165.0 + uTime * 2.6 + sin(vUv.y * 14.0)) * 0.5 + 0.5;
          float w2 = sin(vUv.x * 92.0 - uTime * 1.9 + vUv.y * 18.0) * 0.5 + 0.5;
          float wave = w1 * 0.55 + w2 * 0.45;
          vec3 col = mix(uDeepColor, uShallowColor, smoothstep(0.0, 0.35, bankDist) * 0.5 + wave * 0.45);
          // Sparkling sun/moon water glints
          float glint = pow(max(0.0, sin(vUv.x * 230.0 + uTime * 3.8) * sin(vUv.y * 28.0 - uTime * 2.2)), 6.0);
          col += uSpecColor * glint * 0.72;
          // Soft rippling foam along both stone embankments
          float foam = smoothstep(0.11, 0.0, bankDist + sin(vUv.x * 80.0 + uTime * 2.0) * 0.02);
          col = mix(col, vec3(0.92, 0.98, 1.0), foam * 0.65);
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    w.buildVoxelPerson = buildVoxelPerson;
    w.buildCleanGableRoof = buildCleanGableRoof;
    buildCurvedRiverAndBridges(w, w.waterShaderMat);
    buildCityExpansion(w);
    buildAmbientTownRoutines(w);

    // Zippy Turquoise Creek Dragonflies ("Tutubi" — catchable with Bug Net!)
    const dfWingM = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide });
    for (let di = 0; di < 6; di++) {
      const df = new THREE.Group();
      const bd = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.08, 0.45), new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }));
      const wg = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.16), dfWingM); wg.rotation.x = -Math.PI / 2; wg.position.y = 0.05;
      df.add(bd, wg);
      const bx = -45 + di * 18;
      df.position.set(bx, 1.35, 51.5);
      w.townGroup.add(df);
      w.creekDragonflies.push({ mesh: df, homeX: bx, phase: di * 1.1 });
    }

    // Live 3D TODA Passenger Beacon + Waving Waiting Passenger NPC!
    const tBeacGrp = new THREE.Group();
    const tBeamMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide });
    const tBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 18, 12, 1, true), tBeamMat);
    tBeam.position.y = 9.0;
    const tRing = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.2, 20), new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
    tRing.rotation.x = -Math.PI / 2; tRing.position.y = 0.115;
    tBeacGrp.add(tBeam, tRing);
    tBeacGrp.userData.beamMat = tBeamMat;
    tBeacGrp.visible = false;
    w.todaBeacon = tBeacGrp;
    w.townGroup.add(tBeacGrp);

    w.todaPickupNpc = buildVoxelPerson({ shirt: 0xf472b6, pants: 0x1e293b, hat: 0xfde047 });
    w.todaPickupNpc.visible = false;
    w.townGroup.add(w.todaPickupNpc);

    // 6 Spinning Glowing 3D Eco-Patrol Cleanup Hotspots (for Physical Barangay Eco-Patrol Shift!)
    w.ecoPatrolMeshes = [];
    const ecoGeo = new THREE.OctahedronGeometry(0.65, 0);
    const ecoRingGeo = new THREE.RingGeometry(0.85, 1.25, 14);
    for (let ei = 0; ei < 6; ei++) {
      const eg = new THREE.Group();
      const gem = new THREE.Mesh(ecoGeo, new THREE.MeshBasicMaterial({ color: 0x4ade80 })); gem.position.y = 1.25;
      const er = new THREE.Mesh(ecoRingGeo, new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })); er.rotation.x = -Math.PI / 2; er.position.y = 0.115;
      eg.add(gem, er); eg.visible = false;
      w.townGroup.add(eg);
      w.ecoPatrolMeshes.push(eg);
    }

    // 4 Waving Neighbor Patients + Glowing Medical Cross (+) Beacons for Physical Barangay Medical Mission Patrol!
    w.medMissionMeshes = [];
    const medCrossMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    const medRingMat = new THREE.MeshBasicMaterial({ color: 0x38d9a9, side: THREE.DoubleSide, transparent: true, opacity: 0.88 });
    const medBeamMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide });
    const medShirtCols = [0x38bdf8, 0xfb923c, 0xc084fc, 0x4ade80];
    for (let mi = 0; mi < 4; mi++) {
      const mg = new THREE.Group();
      const patNpc = buildVoxelPerson({ shirt: medShirtCols[mi], pants: 0x334155, hair: mi % 2 === 0 ? 0xcbd5e1 : 0x1e293b });
      const crossGrp = new THREE.Group();
      const cV = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.86, 0.22), medCrossMat);
      const cH = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.26, 0.22), medCrossMat);
      crossGrp.add(cV, cH);
      crossGrp.position.y = 3.1;
      const mRing = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.65, 18), medRingMat);
      mRing.rotation.x = -Math.PI / 2; mRing.position.y = 0.115;
      const mBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.0, 12, 10, 1, true), medBeamMat);
      mBeam.position.y = 6.0;
      mg.add(patNpc, crossGrp, mRing, mBeam);
      mg.userData = { npc: patNpc, cross: crossGrp };
      mg.visible = false;
      w.townGroup.add(mg);
      w.medMissionMeshes.push(mg);
    }

    // Patintero Chalk Grid painted on quiet Deep South street (x = -68, z = 67)
    const patTex = makePixelTexture(64, 96, (g) => {
      g.strokeStyle = 'rgba(248,250,252,0.85)'; g.lineWidth = 3;
      g.strokeRect(6, 6, 52, 84);
      g.beginPath(); g.moveTo(32, 6); g.lineTo(32, 90);
      g.moveTo(6, 34); g.lineTo(58, 34); g.moveTo(6, 62); g.lineTo(58, 62); g.stroke();
    });
    const patGrid = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 6.2), new THREE.MeshBasicMaterial({ map: patTex, transparent: true, opacity: 0.72, depthWrite: false }));
    patGrid.rotation.x = -Math.PI / 2; patGrid.position.set(-68, 0.095, 67.2); w.townGroup.add(patGrid);

    // Living Neighborhood NPCs: Sweeping Walis Tingting Neighbor & Plant-Watering Tita!
    [
      { x: -99, z: 12, shirt: 0xec4899, pants: 0x334155, toolColor: 0xca8a04, kind: 'sweep' },
      { x: 99,  z: 12, shirt: 0x22c55e, pants: 0x1e293b, toolColor: 0x38bdf8, kind: 'water' }
    ].forEach((ln, li) => {
      const npc = buildVoxelPerson({ shirt: ln.shirt, pants: ln.pants });
      npc.position.set(ln.x, 0, ln.z);
      const prop = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.35, 0.12), new THREE.MeshLambertMaterial({ color: ln.toolColor }));
      prop.position.set(0.45, 0.85, 0.35); prop.rotation.x = 0.45;
      npc.add(prop);
      w.townGroup.add(npc);
      w.livingActionNpcs.push({ mesh: npc, prop, kind: ln.kind, phase: li * 2.1 });
    });

    // 4 Cute Free-Range Looban Native Hens pecking near residential fences!
    const henBodyM = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });
    const henCombM = new THREE.MeshLambertMaterial({ color: 0xef4444 });
    [[-104, 14], [100, 14], [-82, 82], [68, 82]].forEach(([hx, hz], hi) => {
      const hg = new THREE.Group();
      const hb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.30), henBodyM); hb.position.y = 0.32;
      const hh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.20), henBodyM); hh.position.set(0.26, 0.52, 0);
      const hc = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.10, 0.06), henCombM); hc.position.set(0.26, 0.66, 0);
      hg.add(hb, hh, hc); hg.position.set(hx, 0, hz); w.townGroup.add(hg);
      w.loobanHens.push({ mesh: hg, homeX: hx, homeZ: hz, phase: hi * 1.7 });
    });

    // Fiesta Tarpaulin & Street Signs
    [-5.0, 5.0].forEach(tx => { const tp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 5.4, 6), ovConc); tp.position.set(tx, 2.7, -3.2); w.townGroup.add(tp); });
    const tarp = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.2), new THREE.MeshBasicMaterial({ map: makeSignTexture('★ FIESTA SA MALIGAYA · LIGA 2026 ★', '#dc2626', '#ffd166', '#fff'), side: THREE.DoubleSide }));
    tarp.position.set(0, 4.8, -3.2); w.townGroup.add(tarp);
    [[-12.5, -15.2, 'KALYE MALIGAYA'], [6.5, 19.6, 'PLAZA AVE']].forEach(([px, pz, txt]) => {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.0, 5), ovConc); sp.position.set(px, 1.5, pz); w.townGroup.add(sp);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.45), new THREE.MeshBasicMaterial({ map: makeSignTexture(txt, '#15803d', '#fff', '#fff'), side: THREE.DoubleSide }));
      pl.position.set(px, 2.85, pz + 0.10); w.townGroup.add(pl);
    });

    // Post-Rain Tropical Rainbow
    w.rainbowGroup = new THREE.Group();
    [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x38bdf8, 0x6366f1, 0xa855f7].forEach((rc, ri) => {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(68 - ri * 1.4, 0.72, 6, 36, Math.PI), new THREE.MeshBasicMaterial({ color: rc, transparent: true, opacity: 0.34, depthWrite: false, fog: false }));
      w.rainbowGroup.add(arc);
    });
    w.rainbowGroup.position.set(0, 4, -85); w.rainbowGroup.visible = false; w.townGroup.add(w.rainbowGroup);

    // Tanod Outpost & Waiting Shed (SPATIAL FIX: Waiting Shed cleanly behind curb at z = -3.8 + colliders!)
    const outG = new THREE.Group(); outG.position.set(-12.5, 0, -2.2);
    const outB = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 2.6), new THREE.MeshLambertMaterial({ color: 0x1d4ed8 })); outB.position.y = 1.4; outG.add(outB);
    const outR = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.35, 3.2), new THREE.MeshLambertMaterial({ color: 0xfacc15 })); outR.position.y = 2.95; outG.add(outR);
    const outS = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.55), new THREE.MeshBasicMaterial({ map: makeSignTexture('TANOD OUTPOST', '#0f172a', '#ffd166', '#38bdf8') })); outS.position.set(0, 2.3, 1.34); outG.add(outS);
    w.townGroup.add(outG);
    w.townColliders.push({ minX: -14.3, maxX: -10.7, minZ: -3.7, maxZ: -0.7 });

    const wsG = new THREE.Group(); wsG.position.set(22, 0, -3.8);
    const wsRoof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 2.2), new THREE.MeshLambertMaterial({ color: 0x0284c7 })); wsRoof.position.y = 3.0; wsG.add(wsRoof);
    [[-2.5, 0.8], [2.5, 0.8], [-2.5, -0.8], [2.5, -0.8]].forEach(([wx, wz]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.0, 5), ovConc); p.position.set(wx, 1.5, wz); wsG.add(p); });
    const wsBench = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 0.72), benchWood); wsBench.position.set(0, 0.55, 0.4); wsG.add(wsBench);
    const wsSign = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.55), new THREE.MeshBasicMaterial({ map: makeSignTexture('WAITING SHED · KAPITAN TIAGO', '#1e3a8a', '#ffd166', '#fff') })); wsSign.position.set(0, 3.25, -1.12); wsSign.rotation.y = Math.PI; wsG.add(wsSign);
    const wsNpc = buildVoxelPerson({ shirt: 0xf472b6, pants: 0x334155 }); wsNpc.position.set(0.6, -0.18, 0.4); wsNpc.rotation.y = Math.PI;
    if (wsNpc.userData.limbs) { wsNpc.userData.limbs.legL.rotation.x = -1.1; wsNpc.userData.limbs.legR.rotation.x = -1.1; }
    wsG.add(wsNpc); w.townGroup.add(wsG);
    w.townColliders.push({ minX: 19.2, maxX: 24.8, minZ: -4.8, maxZ: -2.7 });

    // Piso-WiFi, Karinderya TV, Cooler & Crate
    const pwBox = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.55, 0.55), ovSteel); pwBox.position.set(-25.8, 0.775, -18.4); w.townGroup.add(pwBox);
    const pwLed = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.52), new THREE.MeshBasicMaterial({ map: makeSignTexture('PISO WIFI', '#0284c7', '#fff', '#4ade80') })); pwLed.position.set(-25.8, 1.15, -18.11); w.townGroup.add(pwLed);
    w.karinTvMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const kTv = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.14), w.karinTvMat); kTv.position.set(14.5, 2.6, -18.7); w.townGroup.add(kTv);
    const cooler = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 0.65), new THREE.MeshLambertMaterial({ color: 0xef4444 })); cooler.position.set(-27.5, 0.325, -18.4); w.townGroup.add(cooler);
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.52, 0.55), new THREE.MeshLambertMaterial({ color: 0xfacc15 })); crate.position.set(-28.6, 0.26, -18.4); w.townGroup.add(crate);

    // Clouds with Ground Shadows
    const clMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.84 });
    const shMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.10, depthWrite: false });
    const clGeo = new THREE.BoxGeometry(7, 1.8, 4);
    const clShGeo = new THREE.CircleGeometry(4.5, 10);
    for (let i = 0; i < 12; i++) {
      const cg = new THREE.Group();
      cg.add(new THREE.Mesh(clGeo, clMat));
      const sh = new THREE.Mesh(clShGeo, shMat); sh.rotation.x = -Math.PI / 2; sh.position.y = -(27 + (i % 3) * 3) + 0.05; cg.add(sh);
      cg.position.set(-90 + i * 16, 27 + (i % 3) * 3, -24 + (i % 4) * 18); w.townGroup.add(cg);
      w.cloudMeshes.push({ mesh: cg, shadow: sh, speed: 0.8 + (i % 3) * 0.35 });
    }

    // Street Signs
    [[-6, -15.2, 'BAWAL TUMAWID'], [6, 20.4, 'TODA TERMINAL']].forEach(([sx, sz, txt]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6), poleMat); post.position.set(sx, 1.4, sz); w.townGroup.add(post);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshBasicMaterial({ map: makeSignTexture(txt, '#dc2626', '#fff', '#ffd166'), side: THREE.DoubleSide }));
      pl.position.set(sx, 2.6, sz + 0.10); w.townGroup.add(pl);
    });

    // Vehicles
    const j1 = build3DJeepney(0xe63946, 0xffd166, 'CUBAO - QUIAPO'); j1.position.set(-45, 0, -12.0); w.townGroup.add(j1); w.jeepMeshes.push({ mesh: j1, dir: 1, speed: 9.8, name: 'Sarao Jeepney' });
    const j2 = build3DJeepney(0x1d7874, 0xf4a261, 'FAIRVIEW - PHILCOA'); j2.position.set(35, 0, -8.0); j2.rotation.y = Math.PI; w.townGroup.add(j2); w.jeepMeshes.push({ mesh: j2, dir: -1, speed: 9.0, name: 'Sarao Jeepney' });
    const t1 = build3DTricycle(0x2563eb, 'TODA #08'); t1.position.set(-18, 0, 23.2); w.townGroup.add(t1); w.trikeMeshes.push({ mesh: t1, dir: 1, speed: 7.4, name: 'TODA Tricycle #08' });
    const t2 = build3DTricycle(0xe63946, 'TODA #14'); t2.position.set(28, 0, 26.8); t2.rotation.y = Math.PI; w.townGroup.add(t2); w.trikeMeshes.push({ mesh: t2, dir: -1, speed: 6.8, name: 'TODA Tricycle #14' });

    // Player, Key NPCs, Pets & Bulletin Board
    w.playerMesh = buildVoxelPerson({ isPlayer: true, pack: 0xe63946 }); w.scene.add(w.playerMesh);
    w.maritesMesh = buildVoxelPerson({ shirt: 0xf06595, pants: 0x3b82f6, hair: 0x1f2937 }); w.maritesMesh.position.set(-25.5, 0, -17.0); w.townGroup.add(w.maritesMesh);
    w.tahoMesh = buildVoxelPerson({ shirt: 0xf8f9fa, pants: 0x364fc7, hat: 0xe63946 }); w.townGroup.add(w.tahoMesh);
    w.tanodMesh = buildVoxelPerson({ shirt: 0x1d4ed8, pants: 0x1e293b, hat: 0x1d4ed8 }); w.townGroup.add(w.tanodMesh);

    w.aspinMesh = new THREE.Group();
    const dMat = new THREE.MeshLambertMaterial({ color: 0xd4a373 });
    const dB = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.48, 0.48), dMat); dB.position.y = 0.56; w.aspinMesh.add(dB);
    const dH = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.44), dMat); dH.position.set(0.62, 0.82, 0); w.aspinMesh.add(dH);
    const dLegGeo = new THREE.BoxGeometry(0.16, 0.36, 0.16);
    [[-0.36, -0.16], [-0.36, 0.16], [0.36, -0.16], [0.36, 0.16]].forEach(([lx, lz]) => { const l = new THREE.Mesh(dLegGeo, dMat); l.position.set(lx, 0.18, lz); w.aspinMesh.add(l); });
    w.aspinTail = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.12), dMat); w.aspinTail.position.set(-0.68, 0.72, 0); w.aspinMesh.add(w.aspinTail);
    w.townGroup.add(w.aspinMesh);

    w.muningMesh = new THREE.Group();
    const mB = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.36, 0.36), cMat); mB.position.y = 0.36; w.muningMesh.add(mB);
    const mH = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.34), cMat); mH.position.set(0.42, 0.56, 0); w.muningMesh.add(mH);
    w.muningMesh.position.set(-42, 0, 68); w.muningMesh.visible = false; w.townGroup.add(w.muningMesh);

    const bbG = new THREE.Group(); bbG.position.set(w.bulletinBoardPos.x, 0, w.bulletinBoardPos.z);
    [-1.1, 1.1].forEach(bx => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 6), trunkMat); p.position.set(bx, 1.4, 0); bbG.add(p); });
    const bbFr = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 0.16), spPoleM); bbFr.position.set(0, 2.2, 0); bbG.add(bbFr);
    const bbFace = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 1.35), new THREE.MeshBasicMaterial({ map: makeSignTexture('BARANGAY SIDE QUESTS', '#fef3c7', '#7c2d12', '#b45309'), side: THREE.DoubleSide })); bbFace.position.set(0, 2.2, 0.1); bbG.add(bbFace);
    w.townGroup.add(bbG);

    // 12 Walking Crowd NPCs with Rain Umbrellas
    const umbPoleGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.4, 5);
    const umbConeGeo = new THREE.ConeGeometry(1.0, 0.4, 7);
    const uCols = [0xef4444, 0x3b82f6, 0xfacc15, 0xec4899].map(c => new THREE.MeshLambertMaterial({ color: c }));
    [
      { shirt: 0x38d9a9, pants: 0x334155, x: -38, z: -16, minX: -66, maxX: -12, axis: 'x', speed: 2.1 },
      { shirt: 0xfacc15, pants: 0x1e293b, x: 26,  z: -16, minX: 10,  maxX: 68,  axis: 'x', speed: 2.4 },
      { shirt: 0xfb7185, pants: 0x475569, x: -10, z: 3,   minX: -40, maxX: 40,  axis: 'x', speed: 1.9 },
      { shirt: 0x60a5fa, pants: 0x1f2937, x: 14,  z: 19.5,minX: -40, maxX: 56,  axis: 'x', speed: 2.2 },
      { shirt: 0xa855f7, pants: 0x1e293b, x: -80, z: -16, minX: -115,maxX: -55, axis: 'x', speed: 2.0 },
      { shirt: 0xf97316, pants: 0x334155, x: 82,  z: -16, minX: 55,  maxX: 115, axis: 'x', speed: 2.3 },
      { shirt: 0x22c55e, pants: 0x1f2937, x: -45, z: 29.8, minX: -82, maxX: -8,  axis: 'x', speed: 1.8 },
      { shirt: 0xec4899, pants: 0x475569, x: 38,  z: 31,  minX: 8,   maxX: 82,  axis: 'x', speed: 2.1 },
      { shirt: 0xfde047, pants: 0x1e3a8a, x: -30, z: 65,  minX: -78, maxX: 78,  axis: 'x', speed: 2.2 },
      { shirt: 0x38bdf8, pants: 0x0f172a, x: 42,  z: 65,  minX: -78, maxX: 78,  axis: 'x', speed: 1.9 },
      { shirt: 0xef4444, pants: 0x334155, x: -16, z: 19.5,minX: -72, maxX: 20,  axis: 'x', speed: 2.0 },
      { shirt: 0x34d399, pants: 0x1e293b, x: 52,  z: 19.5,minX: 15,  maxX: 88,  axis: 'x', speed: 2.3 }
    ].forEach((sp, i) => {
      const m = buildVoxelPerson({ shirt: sp.shirt, pants: sp.pants });
      m.position.set(sp.x, 0, sp.z);
      const uGrp = new THREE.Group();
      const up = new THREE.Mesh(umbPoleGeo, tlPoleMat); up.position.set(0.35, 2.0, 0);
      const uc = new THREE.Mesh(umbConeGeo, uCols[i % 4]); uc.position.set(0.25, 2.75, 0);
      uGrp.add(up, uc); uGrp.visible = false; m.add(uGrp);
      w.townGroup.add(m);
      w.crowdNPCs.push({ ...sp, mesh: m, umb: uGrp, dir: i % 2 ? 1 : -1, phase: Math.random() * 6 });
    });

    // Rain & Firefly Points
    const rainPos = new Float32Array(600 * 3);
    for (let i = 0; i < 600; i++) { rainPos[i * 3] = (Math.random() - 0.5) * 75; rainPos[i * 3 + 1] = Math.random() * 26; rainPos[i * 3 + 2] = (Math.random() - 0.5) * 55; }
    const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    w.rainPoints = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xa5d8ff, size: 0.25, transparent: true, opacity: 0.75 }));
    w.rainPoints.visible = false; w.townGroup.add(w.rainPoints);

    const ffPos = new Float32Array(70 * 3);
    for (let i = 0; i < 70; i++) { ffPos[i * 3] = (Math.random() - 0.5) * 150; ffPos[i * 3 + 1] = 1.2 + Math.random() * 4; ffPos[i * 3 + 2] = -24 + Math.random() * 70; }
    const ffGeo = new THREE.BufferGeometry(); ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    w.fireflyPoints = new THREE.Points(ffGeo, new THREE.PointsMaterial({ color: 0xc0ff72, size: 0.30, transparent: true, opacity: 0.9 }));
    w.fireflyPoints.visible = false; w.townGroup.add(w.fireflyPoints);

    // =====================================================================
    // TOWN MASTER PLAN 3D MEGA-PROJECTS (Unlocked as Barangay Captain!)
    // =====================================================================
    // 1. Barangay Fiesta OPM Concert Stage (North Plaza Edge, clear of fountain!)
    const stageG = new THREE.Group();
    stageG.position.set(0, 0, -0.8);
    const stDeck = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.0, 3.6), new THREE.MeshLambertMaterial({ color: 0x1e293b })); stDeck.position.y = 0.5; stageG.add(stDeck);
    const stBack = new THREE.Mesh(new THREE.BoxGeometry(8.8, 4.6, 0.35), new THREE.MeshLambertMaterial({ color: 0x0f172a })); stBack.position.set(0, 2.8, -1.65); stageG.add(stBack);
    const stRoof = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.28, 4.0), new THREE.MeshLambertMaterial({ color: 0xdc2626 })); stRoof.position.set(0, 5.2, 0); stageG.add(stRoof);
    [[-4.2, 1.6], [4.2, 1.6]].forEach(([sx, sz]) => {
      const tr = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.4, 0.28), ovConc); tr.position.set(sx, 2.9, sz); stageG.add(tr);
      const spk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.9), new THREE.MeshLambertMaterial({ color: 0x111827 })); spk.position.set(sx * 0.82, 1.9, 0.2); stageG.add(spk);
    });
    const stBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 1.3),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('🎤 MALIGAYA FIESTA OPM STAGE', '#7c2d12', '#fde047', '#f43f5e') })
    );
    stBanner.position.set(0, 3.8, -1.42); stageG.add(stBanner);
    [0xf43f5e, 0x38bdf8, 0xfacc15, 0x22c55e, 0xa855f7].forEach((lc, li) => {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), new THREE.MeshBasicMaterial({ color: lc }));
      bulb.position.set(-3.2 + li * 1.6, 4.95, 1.7); stageG.add(bulb);
    });
    stageG.visible = false;
    w.townGroup.add(stageG);
    w.masterPlanGroups.fiesta_stage = stageG;

    // 2. Maligaya Night Food Park Gazebo & String-Lit Stalls (West of Plaza!)
    const fpG = new THREE.Group();
    fpG.position.set(-20.2, 0, 0.5);
    const fpPad = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.12, 5.4), new THREE.MeshLambertMaterial({ color: 0xd6c3a5 })); fpPad.position.y = 0.06; fpG.add(fpPad);
    const fpRoof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.0, 4), new THREE.MeshLambertMaterial({ color: 0xea580c })); fpRoof.rotation.y = Math.PI / 4; fpRoof.position.y = 4.4; fpG.add(fpRoof);
    [[-3.4, -2.0], [3.4, -2.0], [-3.4, 2.0], [3.4, 2.0]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.5, 6), benchWood); p.position.set(px, 1.75, pz); fpG.add(p);
    });
    const fpSign = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 0.85),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('🏮 MALIGAYA NIGHT FOOD PARK', '#9a3412', '#fef08a', '#fb923c'), side: THREE.DoubleSide })
    );
    fpSign.position.set(0, 3.45, 2.25); fpG.add(fpSign);
    [-1.8, 1.8].forEach(tx => {
      const tb = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 1.2), benchWood); tb.position.set(tx, 0.45, 0); fpG.add(tb);
      const lb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a })); lb.position.set(tx, 3.1, 0); fpG.add(lb);
    });
    fpG.visible = false;
    w.townGroup.add(fpG);
    w.masterPlanGroups.food_park = fpG;

    // 3. Heritage Cobblestone Plaza Floral Urns & Golden Park Lanterns
    const cobG = new THREE.Group();
    const urnM = new THREE.MeshPhongMaterial({ color: 0xf59e0b, shininess: 95 });
    const urnFlM = new THREE.MeshLambertMaterial({ color: 0xf43f5e });
    [[-10.2, 4.2], [10.2, 4.2], [-10.2, 15.8], [10.2, 15.8]].forEach(([ux, uz]) => {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.52, 1.15, 8), urnM); base.position.set(ux, 0.575, uz); cobG.add(base);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), urnFlM); bush.position.set(ux, 1.45, uz); cobG.add(bush);
    });
    cobG.visible = false;
    w.townGroup.add(cobG);
    w.masterPlanGroups.cobble_plaza = cobG;

    // =====================================================================
    // SEASONAL FESTIVAL EFFECTS: SKY LANTERNS & PANAGBENGA FLOWER PETALS!
    // =====================================================================
    const lantGeo = new THREE.CylinderGeometry(0.45, 0.32, 0.95, 7);
    const lantMat = new THREE.MeshBasicMaterial({ color: 0xfdba74, transparent: true, opacity: 0.88 });
    for (let li = 0; li < 20; li++) {
      const lt = new THREE.Mesh(lantGeo, lantMat);
      const lx = -58 + (li % 10) * 13 + (li % 3) * 2;
      const lz = -16 + Math.floor(li / 10) * 36;
      const ly = 5 + (li % 5) * 4.2;
      lt.position.set(lx, ly, lz);
      lt.visible = false;
      w.townGroup.add(lt);
      w.skyLanterns.push({ mesh: lt, bx: lx, bz: lz, speed: 1.4 + (li % 4) * 0.45, phase: li * 0.9 });
    }

    const petalGeo = new THREE.PlaneGeometry(0.32, 0.24);
    const petalCols = [0xf472b6, 0xfacc15, 0xfb7185, 0xc084fc, 0x38bdf8];
    for (let pi = 0; pi < 36; pi++) {
      const pt = new THREE.Mesh(petalGeo, new THREE.MeshBasicMaterial({ color: petalCols[pi % 5], side: THREE.DoubleSide }));
      pt.position.set(-70 + (pi % 12) * 13, 3 + (pi % 6) * 2.5, -18 + Math.floor(pi / 12) * 28);
      pt.visible = false;
      w.townGroup.add(pt);
      w.festivalPetals.push({ mesh: pt, phase: pi * 0.7, speed: 1.6 + (pi % 3) * 0.5 });
    }

    buildAllInteriors(w);

    // =====================================================================
    // DAILY GLOWING STAR-CRACK DIG SPOTS (Animal Crossing Shovel Fossils!)
    // =====================================================================
    const digTemplates = [
      { id: 'dig_t1', scene: 'town', x: -78, z: -15.5 },
      { id: 'dig_t2', scene: 'town', x: -24, z: 46.2 },
      { id: 'dig_t3', scene: 'town', x: 24,  z: 46.2 },
      { id: 'dig_t4', scene: 'town', x: -82, z: 66.5 },
      { id: 'dig_t5', scene: 'town', x: 78,  z: 22.0 },
      { id: 'dig_f1', scene: 'farm', x: -16, z: 12.5 },
      { id: 'dig_f2', scene: 'farm', x: 15,  z: -8.5 },
      { id: 'dig_b1', scene: 'baguio', x: -18, z: 16 },
      { id: 'dig_b2', scene: 'baguio', x: 16,  z: -34 },
      { id: 'dig_b3', scene: 'baguio', x: 38,  z: 28 }
    ];
    const digMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const digRingMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.65, side: THREE.DoubleSide });
    digTemplates.forEach(dt => {
      const dg = new THREE.Group();
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.20), digMat); s1.position.y = 0.05;
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.06, 0.95), digMat); s2.position.y = 0.05;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.78, 12), digRingMat);
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04;
      const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), digMat); spark.position.y = 0.68;
      dg.add(s1, s2, ring, spark);
      dg.position.set(dt.x, 0, dt.z);
      const targetParent = dt.scene === 'farm' ? w.farmGroup : (dt.scene === 'baguio' ? w.baguioGroup : w.townGroup);
      if (targetParent) targetParent.add(dg);
      w.digSpotMeshes.push({ ...dt, mesh: dg, spark });
    });

    w.spawnDailyDigSpots = () => {
      const dug = (ctx.game && ctx.game.digSpotsDug) || {};
      w.digSpotMeshes.forEach(ds => { ds.mesh.visible = !dug[ds.id]; });
    };

    // =====================================================================
    // 3D PET ACCESSORIES (Bandana, Tiny Buri Hat & Golden Bowtie!)
    // Attached cleanly to Bantay & Muning in BOTH Town AND Backyard Farm!
    // =====================================================================
    const attachPetAccessories = (petMesh, isCat) => {
      if (!petMesh) return;
      const hx = isCat ? 0.42 : 0.62;
      const hy = isCat ? 0.56 : 0.82;
      const sc = isCat ? 0.78 : 1.0;

      const bandana = new THREE.Mesh(new THREE.BoxGeometry(0.24 * sc, 0.22 * sc, 0.52 * sc), new THREE.MeshLambertMaterial({ color: 0xdc2626 }));
      bandana.position.set(hx - 0.16 * sc, hy - 0.18 * sc, 0);
      bandana.visible = false;

      const hatG = new THREE.Group();
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36 * sc, 0.40 * sc, 0.05, 8), new THREE.MeshLambertMaterial({ color: 0xe6c280 }));
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.22 * sc, 0.20 * sc, 8), new THREE.MeshLambertMaterial({ color: 0xd4a359 })); crown.position.y = 0.11 * sc;
      hatG.add(brim, crown);
      hatG.position.set(hx, hy + 0.26 * sc, 0);
      hatG.visible = false;

      const bow = new THREE.Mesh(new THREE.BoxGeometry(0.14 * sc, 0.16 * sc, 0.42 * sc), new THREE.MeshPhongMaterial({ color: 0xfacc15, shininess: 95 }));
      bow.position.set(hx + 0.08 * sc, hy - 0.22 * sc, 0);
      bow.visible = false;

      petMesh.add(bandana, hatG, bow);
      w.petAccGroups.push({ bandana, mini_buri: hatG, gold_bow: bow });
    };
    attachPetAccessories(w.aspinMesh, false);
    attachPetAccessories(w.muningMesh, true);
    attachPetAccessories(w.farmBantay, false);
    attachPetAccessories(w.farmMuning, true);

    w.syncPetAccessories = () => {
      const act = ctx.game ? ctx.game.activePetAcc : null;
      w.petAccGroups.forEach(pg => {
        pg.bandana.visible = act === 'bandana';
        pg.mini_buri.visible = act === 'mini_buri';
        pg.gold_bow.visible = act === 'gold_bow';
      });
    };

    resize3D();
  }

  Object.assign(w, {
    init3DScene,
    updateSkyDome,
    applyPlayerOutfit,
    syncPlayerAccessories,
    syncRideMesh,
    syncBahayRenoMeshes,
    syncTownUpgrades,
    syncSceneMode,
    spawnDailyCollectibles,
    resize3D,
    launchFireworkBurst,
    triggerFireworksShow
  });

  return w;
}
