// =========================================================================
// ORGANIC CURVED RIVER (ILOG MALIGAYA), 8 ALIGNED BRIDGES & CURVED ROAD MATH
// Single Source of Truth for 3D World Builder, Water Physics, Clearance & GPS!
// =========================================================================

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Smooth meandering centerline Z of Ilog Maligaya for any world X (-240..+240).
 * - Inside core town (|x| <= 96): stays strictly centered in the dedicated
 *   creek corridor (z = 51.25..52.15), leaving clean dry walkways on BOTH banks
 *   (clear of Perya/Bleachers/Shops <= 48.35 AND Deep South Road curb >= 55.85!).
 * - Outside core town (|x| > 96): sweeps gracefully through West Riverside,
 *   West Sunset, and East Rotonda districts!
 */
export function getRiverCenterZ(x) {
  const ax = Math.abs(x);
  const outer = smoothstep(96, 138, ax);
  const coreWave = Math.sin(x * 0.035) * 0.44;
  const outerWave = outer * Math.sin((ax - 96) * 0.032) * 6.5 * Math.sign(x || 1);
  return 51.72 + coreWave + outerWave;
}

/**
 * Organic half-width of Ilog Maligaya at world X.
 * - Core town (|x| <= 96): 2.08..2.42m (coping outer edge <= 3.05m from center!)
 * - Scenic outer curves (|x| > 96): widens gracefully up to ~3.3m!
 */
export function getRiverHalfWidth(x) {
  const outer = smoothstep(96, 145, Math.abs(x));
  return 2.24 + Math.sin(x * 0.042 + 0.8) * 0.16 + outer * 0.92;
}

/**
 * Signed distance from river water edge (positive = dry land distance from water).
 */
export function getRiverClearance(x, z) {
  return Math.abs(z - getRiverCenterZ(x)) - getRiverHalfWidth(x);
}

// 8 Mathematically Aligned Bridges spanning Ilog Maligaya (ALL crossing roads run straight N-S across their bridge!)
// roadHalfW = exact incoming asphalt half-width; halfW = total bridge deck half-width (asphalt + raised sidewalks!)
export const RIVER_BRIDGES = [
  { name: 'West Sunset Bridge',    x: -204, roadHalfW: 3.70, halfW: 4.55, vehicle: true,  splineId: 'west_subdivision' },
  { name: 'West Riverside Bridge', x: -150, roadHalfW: 4.30, halfW: 5.15, vehicle: true,  splineId: 'west_paseo' },
  { name: 'West Ave Bridge',       x: -92,  roadHalfW: 3.90, halfW: 4.75, vehicle: true,  splineId: null },
  { name: 'West Footbridge',       x: -46,  roadHalfW: 1.75, halfW: 2.15, vehicle: false, splineId: null },
  { name: 'Central Plaza Bridge',  x: 0,    roadHalfW: 4.25, halfW: 5.10, vehicle: true,  splineId: null },
  { name: 'East Footbridge',       x: 46,   roadHalfW: 1.75, halfW: 2.15, vehicle: false, splineId: null },
  { name: 'East Ave Bridge',       x: 92,   roadHalfW: 3.90, halfW: 4.75, vehicle: true,  splineId: null },
  { name: 'East Rotonda Bridge',   x: 152,  roadHalfW: 4.10, halfW: 4.95, vehicle: true,  splineId: 'east_bypass' }
];

/**
 * Exact half-length (along Z) of each bridge deck from river centerline.
 * Footbridges inside core town stop strictly north of Deep South Road curb (z = 55.85)!
 */
export function getBridgeHalfSpanZ(br) {
  const rhw = getRiverHalfWidth(br.x);
  if (!br.vehicle) return rhw + 0.95; // Core footbridges (~3.2m half-span -> z = 48.5..54.9, well clear of Deep South Road!)
  return Math.abs(br.x) <= 96 ? (rhw + 1.45) : (rhw + 1.85);
}

/**
 * True if (x, z) lies safely on top of any river bridge deck.
 */
export function isOnRiverBridge(x, z, requireVehicle = false) {
  for (let i = 0; i < RIVER_BRIDGES.length; i++) {
    const br = RIVER_BRIDGES[i];
    if (requireVehicle && !br.vehicle) continue;
    if (Math.abs(x - br.x) <= br.halfW) {
      const rz = getRiverCenterZ(br.x);
      const halfSpan = getBridgeHalfSpanZ(br) + 1.25;
      if (Math.abs(z - rz) <= halfSpan) return true;
    }
  }
  return false;
}

/**
 * True if (x, z) is on or within clearance padding of any bridge.
 */
export function isNearAnyBridge(x, z, padX = 2.6, padZ = 2.8) {
  for (let i = 0; i < RIVER_BRIDGES.length; i++) {
    const br = RIVER_BRIDGES[i];
    const rz = getRiverCenterZ(br.x);
    const halfSpan = getBridgeHalfSpanZ(br);
    if (Math.abs(x - br.x) <= br.halfW + padX && Math.abs(z - rz) <= halfSpan + padZ) {
      return true;
    }
  }
  return false;
}

/**
 * Returns normalized river depth [0..1] at world (x, z):
 *   0 = dry land or safely on a bridge
 *   0.01..1.0 = wading depth (deepest near center of river)
 */
export function getRiverWaterDepth(x, z, forVehicle = false) {
  if (isOnRiverBridge(x, z, forVehicle)) return 0;
  const cz = getRiverCenterZ(x);
  const hw = getRiverHalfWidth(x);
  const dist = Math.abs(z - cz);
  if (dist >= hw) return 0;
  const norm = 1 - dist / hw;
  return Math.min(1, Math.sqrt(norm) * 1.05);
}

/**
 * Smooth ground elevation Y when walking/driving over any of the 8 bridges.
 * Returns 0 on flat terrain, smoothly ramping up approach aprons to 0.26m (road deck)
 * or 0.30m (footbridge / bridge sidewalk).
 */
export function getBridgeSurfaceY(x, z) {
  for (let i = 0; i < RIVER_BRIDGES.length; i++) {
    const br = RIVER_BRIDGES[i];
    const ax = Math.abs(x - br.x);
    if (ax > br.halfW) continue;
    const rz = getRiverCenterZ(br.x);
    const halfSpan = getBridgeHalfSpanZ(br);
    const rampLen = br.vehicle ? 1.55 : 0.55;
    const az = Math.abs(z - rz);
    if (az > halfSpan + rampLen) continue;
    const topY = br.vehicle ? (ax > br.roadHalfW ? 0.34 : 0.26) : 0.29;
    if (az <= halfSpan) return topY;
    const f = 1 - (az - halfSpan) / rampLen;
    return 0.08 + (topY - 0.08) * Math.max(0, Math.min(1, f));
  }
  return 0;
}

// =========================================================================
// UNIFIED ROAD NETWORK GRAPH (CORE STRAIGHT + CURVED SPLINES + ROTONDA)
// =========================================================================

// East Maligaya Rotonda (asphalt ring r=10.2..18.8, outer sidewalk r=18.8..20.4)
export const ROTONDA_CENTER = {
  x: 138,
  z: 12,
  innerR: 10.2,
  radius: 14.5,
  outerR: 18.8,
  sidewalkR: 20.5
};

// Core Straight Town Roads (used for exact clearance queries & minimap sync!)
export const CORE_STRAIGHT_ROADS = [
  { id: 'core_main',       x0: -92, z0: -10, x1: 92,  z1: -10, width: 9.2 },
  { id: 'core_south',      x0: -92, z0: 25,  x1: 92,  z1: 25,  width: 8.5 },
  { id: 'core_deep_south', x0: -92, z0: 60,  x1: 92,  z1: 60,  width: 8.0 },
  { id: 'core_cross',      x0: 0,   z0: 25,  x1: 0,   z1: 60,  width: 8.5 },
  { id: 'core_west_ave',   x0: -92, z0: -10, x1: -92, z1: 60,  width: 7.8 },
  { id: 'core_east_ave',   x0: 92,  z0: -10, x1: 92,  z1: 60,  width: 7.8 }
];

// Clean Rounded Cul-de-Sac Turnarounds at dead-end boulevard tips (NO white intersection circles!)
export const CUL_DE_SACS = [
  { id: 'mabini_end',   x: 214,  z: -4,  roadR: 5.8, swR: 7.4, islandR: 2.2 },
  { id: 'rizal_west',   x: -202, z: 104, roadR: 6.0, swR: 7.6, islandR: 2.3 },
  { id: 'rizal_east',   x: 202,  z: 108, roadR: 6.0, swR: 7.6, islandR: 2.3 }
];

// Every Road Spline:
// - Starts/ends cleanly at exact shared intersection vertices or Rotonda ring centerline (r=14.5)
// - Widths match connecting core roads seamlessly
// - River-crossing splines run DEAD STRAIGHT North-South over their exact bridge X!
export const CURVED_ROAD_SPLINES = [
  // 1. North Blvd -> Curves smoothly into East Maligaya Rotonda NW (r=14.5 at [128.5, 1.8])
  {
    id: 'north_to_rotonda',
    width: 9.2,
    pts: [
      [92, -10], [103, -10], [115, -8.2], [123.5, -3.4], [128.5, 1.8]
    ]
  },
  // 2. South Road -> Curves smoothly into East Maligaya Rotonda SW (r=14.5 at [126.2, 20.4])
  {
    id: 'south_to_rotonda',
    width: 8.5,
    pts: [
      [92, 25], [104, 25], [115, 24.0], [122, 22.0], [126.2, 20.4]
    ]
  },
  // 3. Kalye Mabini (Northeast Commercial Avenue out of Rotonda East [152.0, 9.2] -> Cul-de-Sac!)
  {
    id: 'kalye_mabini',
    width: 7.8,
    pts: [
      [152.0, 9.2], [164, 5.0], [178, -3.0], [195, -7.5], [214, -4.0]
    ]
  },
  // 4. East Riverside Bypass (Rotonda South [141.0, 26.2] -> Straight N-S across East Rotonda Bridge x=152 -> Clean T-Junction into Avenida Rizal [164, 112]!)
  {
    id: 'east_bypass',
    width: 8.2,
    pts: [
      [141.0, 26.2], [146.5, 36], [151.4, 45.5], [152.0, 51.5], [152.0, 57.7], [152.0, 64.5],
      [153.2, 76], [158.0, 91], [163.5, 103.5], [164.0, 112.0]
    ]
  },
  // 5. Avenida Rizal (Grand Curved South Scenic Boulevard connecting ALL South avenues cleanly!)
  {
    id: 'avenida_rizal',
    width: 8.4,
    pts: [
      [-202, 104], [-168, 112], [-132, 108], [-92, 102], [-46, 108], [0, 114],
      [46, 108], [92, 102], [130, 108], [164, 112], [202, 108]
    ]
  },
  // 6. West Paseo del Rio (Main Blvd West -> Acacia Park -> Straight N-S across West Riverside Bridge x=-150 -> Clean T-Junction into Avenida Rizal [-168, 112]!)
  {
    id: 'west_paseo',
    width: 8.6,
    pts: [
      [-92, -10], [-104, -10], [-122, -8.2], [-138, -2.0], [-148, 10.0], [-151.6, 22.0],
      [-150.2, 36.0], [-150.0, 41.0], [-150.0, 45.7], [-150.0, 52.0],
      [-150.2, 72.0], [-152.0, 86.0], [-160.0, 102.0], [-168.0, 112.0]
    ]
  },
  // 7. West Sunset Subdivision Loop (T-Junction at [-151.6, 22] -> Straight N-S across West Sunset Bridge x=-204 -> Clean T-Junction back onto West Paseo [-152, 86]!)
  {
    id: 'west_subdivision',
    width: 7.4,
    pts: [
      [-151.6, 22.0], [-168, 18.0], [-186, 20.0], [-199, 30.0],
      [-204.0, 44.0], [-204.0, 53.4], [-204.0, 64.0],
      [-198, 78.0], [-182, 86.0], [-166, 87.5], [-152.0, 86.0]
    ]
  },
  // 8. Central South Connector (Deep South Road [0, 60] -> Clean T-Junction into Avenida Rizal [0, 114])
  {
    id: 'central_south_link',
    width: 8.5,
    pts: [
      [0, 60], [0, 86], [0, 114]
    ]
  },
  // 9. West Ave South Extension (Deep South Road [-92, 60] -> Clean T-Junction into Avenida Rizal [-92, 102])
  {
    id: 'west_ave_ext',
    width: 7.8,
    pts: [
      [-92, 60], [-92, 81], [-92, 102]
    ]
  },
  // 10. East Ave South Extension (Deep South Road [92, 60] -> Clean T-Junction into Avenida Rizal [92, 102])
  {
    id: 'east_ave_ext',
    width: 7.8,
    pts: [
      [92, 60], [92, 81], [92, 102]
    ]
  }
];

// All Intersection & T-Junction Centers (used to suppress crossing yellow dashes & place crosswalks!)
export const JUNCTION_NODES = [
  // 9 Core Intersections
  { x: -92, z: -10, r: 7.0 }, { x: 0, z: -10, r: 7.0 }, { x: 92, z: -10, r: 7.0 },
  { x: -92, z: 25,  r: 6.8 }, { x: 0, z: 25,  r: 6.8 }, { x: 92, z: 25,  r: 6.8 },
  { x: -92, z: 60,  r: 6.8 }, { x: 0, z: 60,  r: 6.8 }, { x: 92, z: 60,  r: 6.8 },
  // 7 Curved T-Junctions
  { x: -168,  z: 112, r: 8.2 },
  { x: -92,   z: 102, r: 7.8 },
  { x: 0,     z: 114, r: 8.0 },
  { x: 92,    z: 102, r: 7.8 },
  { x: 164,   z: 112, r: 8.2 },
  { x: -151.6, z: 22, r: 7.8 },
  { x: -152,  z: 86,  r: 7.8 },
  // 4 Rotonda Entry Nodes
  { x: 128.5, z: 1.8,  r: 6.5 },
  { x: 126.2, z: 20.4, r: 6.5 },
  { x: 152.0, z: 9.2,  r: 6.5 },
  { x: 141.0, z: 26.2, r: 6.5 }
];

// =========================================================================
// SHARED DENSE ROAD SPATIAL INDEX (~1.2m RESOLUTION ACROSS ENTIRE 2× CITY!)
// Used by BOTH town.js & cityExpansion.js so ZERO trees, lamps, sheds,
// benches, houses, or banana plants can EVER overlap ANY road or sidewalk!
// =========================================================================

let _cachedSpatialIndex = null;

function distPointToSeg2D(px, pz, x0, z0, x1, z1) {
  const dx = x1 - x0, dz = z1 - z0;
  const lenSq = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - x0) * dx + (pz - z0) * dz) / lenSq));
  return Math.hypot(px - (x0 + t * dx), pz - (z0 + t * dz));
}

export function getRoadSpatialIndex() {
  if (_cachedSpatialIndex) return _cachedSpatialIndex;

  const splineCurves = {};
  const denseSegments = []; // Each entry: { id, x0, z0, x1, z1, halfW }

  // 1. Add all 6 Core Straight Roads as exact line segments
  CORE_STRAIGHT_ROADS.forEach(sr => {
    denseSegments.push({ id: sr.id, x0: sr.x0, z0: sr.z0, x1: sr.x1, z1: sr.z1, halfW: sr.width * 0.5 });
  });

  // 2. Sample every curved spline at ~1.2m precision using THREE.CatmullRomCurve3 (or linear fallback)
  const hasThree = typeof THREE !== 'undefined' && typeof THREE.CatmullRomCurve3 === 'function';
  CURVED_ROAD_SPLINES.forEach(sp => {
    const hw = sp.width * 0.5;
    if (hasThree) {
      const vecs = sp.pts.map(([x, z]) => new THREE.Vector3(x, 0, z));
      const curve = new THREE.CatmullRomCurve3(vecs);
      const len = curve.getLength();
      const steps = Math.max(24, Math.ceil(len / 1.25));
      splineCurves[sp.id] = { id: sp.id, curve, width: sp.width, length: len };
      let prev = curve.getPoint(0);
      for (let i = 1; i <= steps; i++) {
        const cur = curve.getPoint(i / steps);
        denseSegments.push({ id: sp.id, x0: prev.x, z0: prev.z, x1: cur.x, z1: cur.z, halfW: hw });
        prev = cur;
      }
    } else {
      for (let i = 0; i < sp.pts.length - 1; i++) {
        denseSegments.push({
          id: sp.id,
          x0: sp.pts[i][0], z0: sp.pts[i][1],
          x1: sp.pts[i + 1][0], z1: sp.pts[i + 1][1],
          halfW: hw
        });
      }
    }
  });

  /**
   * Returns exact minimum distance from (x, z) to the asphalt edge of ANY road,
   * Rotonda ring, or cul-de-sac turnaround.
   *   distToEdge <= 0     -> ON ROAD ASPHALT!
   *   distToEdge <= 1.6   -> ON SIDEWALK!
   *   distToEdge >  2.5   -> SAFELY CLEAR OF SIDEWALK!
   */
  const getMinRoadClearance = (x, z, excludeId = null) => {
    let minEdge = Infinity;
    let nearestId = null;

    // Straight & Curved Spline Segments (exact point-to-segment distance!)
    for (let i = 0; i < denseSegments.length; i++) {
      const seg = denseSegments[i];
      if (excludeId && seg.id === excludeId) continue;
      // Fast AABB pre-filter
      const minX = seg.x0 < seg.x1 ? seg.x0 : seg.x1;
      const maxX = seg.x0 > seg.x1 ? seg.x0 : seg.x1;
      const minZ = seg.z0 < seg.z1 ? seg.z0 : seg.z1;
      const maxZ = seg.z0 > seg.z1 ? seg.z0 : seg.z1;
      const bound = seg.halfW + (minEdge < 18 ? minEdge : 18);
      if (x < minX - bound || x > maxX + bound || z < minZ - bound || z > maxZ + bound) continue;

      const d = distPointToSeg2D(x, z, seg.x0, seg.z0, seg.x1, seg.z1) - seg.halfW;
      if (d < minEdge) {
        minEdge = d;
        nearestId = seg.id;
      }
    }

    // East Maligaya Rotonda Asphalt Ring (r = 10.2..18.8)
    if (excludeId !== 'rotonda') {
      const rDist = Math.hypot(x - ROTONDA_CENTER.x, z - ROTONDA_CENTER.z);
      let rotEdge;
      if (rDist < ROTONDA_CENTER.innerR) rotEdge = ROTONDA_CENTER.innerR - rDist;
      else if (rDist > ROTONDA_CENTER.outerR) rotEdge = rDist - ROTONDA_CENTER.outerR;
      else rotEdge = -Math.min(rDist - ROTONDA_CENTER.innerR, ROTONDA_CENTER.outerR - rDist);
      if (rotEdge < minEdge) {
        minEdge = rotEdge;
        nearestId = 'rotonda';
      }
    }

    // Cul-de-Sac Turnaround Asphalt Pads
    for (let i = 0; i < CUL_DE_SACS.length; i++) {
      const cs = CUL_DE_SACS[i];
      if (excludeId === cs.id) continue;
      const d = Math.hypot(x - cs.x, z - cs.z) - cs.roadR;
      if (d < minEdge) {
        minEdge = d;
        nearestId = cs.id;
      }
    }

    return { distToEdge: minEdge, nearestId };
  };

  /**
   * True if (x, z) is inside any intersection / junction box or inside the Rotonda ring.
   */
  const isNearJunction = (x, z, extraPad = 0) => {
    for (let i = 0; i < JUNCTION_NODES.length; i++) {
      const j = JUNCTION_NODES[i];
      if (Math.hypot(x - j.x, z - j.z) <= j.r + extraPad) return true;
    }
    if (Math.hypot(x - ROTONDA_CENTER.x, z - ROTONDA_CENTER.z) <= ROTONDA_CENTER.outerR + 1.4 + extraPad) {
      return true;
    }
    return false;
  };

  /**
   * Strict foliage/prop clearance helper: verifies a point is clear of ALL roads,
   * sidewalks, Rotonda island/ring, river water/coping, and all 8 bridges!
   */
  const isClearOfInfrastructure = (x, z, roadEdgePad = 3.0, riverEdgePad = 3.2) => {
    if (Math.hypot(x - ROTONDA_CENTER.x, z - ROTONDA_CENTER.z) < ROTONDA_CENTER.sidewalkR + roadEdgePad) return false;
    if (getRiverClearance(x, z) < riverEdgePad) return false;
    if (isNearAnyBridge(x, z, roadEdgePad + 1.2, roadEdgePad + 1.2)) return false;
    if (getMinRoadClearance(x, z).distToEdge < roadEdgePad) return false;
    return true;
  };

  _cachedSpatialIndex = {
    splineCurves,
    denseSegments,
    getMinRoadClearance,
    isNearJunction,
    isClearOfInfrastructure
  };
  return _cachedSpatialIndex;
}
