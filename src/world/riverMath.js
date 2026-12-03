// =========================================================================
// ORGANIC CURVED RIVER (ILOG MALIGAYA), BRIDGES & CURVED ROAD SPLINE MATH
// Shared by 3D World Builder, Player/Vehicle Water Physics, and GPS Maps!
// =========================================================================

// 7 Solid Bridges spanning curved Ilog Maligaya (vehicles & pedestrians cross dry!)
export const RIVER_BRIDGES = [
  { name: 'West Riverside Bridge', x: -148, halfW: 5.2, vehicle: true },
  { name: 'West Ave Bridge',       x: -92,  halfW: 5.0, vehicle: true },
  { name: 'West Footbridge',       x: -46,  halfW: 2.8, vehicle: false },
  { name: 'Central Plaza Bridge',  x: 0,    halfW: 5.4, vehicle: true },
  { name: 'East Footbridge',       x: 46,   halfW: 2.8, vehicle: false },
  { name: 'East Ave Bridge',       x: 92,   halfW: 5.0, vehicle: true },
  { name: 'East Rotonda Bridge',   x: 152,  halfW: 5.4, vehicle: true }
];

/**
 * Smooth meandering centerline Z of Ilog Maligaya for any world X (-240..+240).
 * Keeps clear of core South Strip (z~36..44) and Deep South (z~60..76), while
 * sweeping organically through West Riverside & East Rotonda districts!
 */
export function getRiverCenterZ(x) {
  const coreWave = Math.sin(x * 0.030) * 3.1 + Math.cos(x * 0.017) * 1.1;
  // Extra dramatic scenic bend outside core town (|x| > 78)
  const outerT = Math.max(0, (Math.abs(x) - 78) / 140);
  const outerBend = outerT * outerT * Math.sin(x * 0.024) * 16.5;
  return 51.4 + coreWave + outerBend;
}

/**
 * Organic half-width of Ilog Maligaya at world X (narrower ~2.7m, wider bends ~4.1m).
 */
export function getRiverHalfWidth(x) {
  const outerWiden = Math.min(1.1, Math.max(0, (Math.abs(x) - 85) / 120));
  return 2.95 + Math.sin(x * 0.045 + 1.1) * 0.45 + outerWiden;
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
      const rhw = getRiverHalfWidth(br.x);
      if (Math.abs(z - rz) <= rhw + 2.6) return true;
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
  // Smooth parabolic riverbed profile (shallow banks, knee/waist deep center)
  const norm = 1 - dist / hw;
  return Math.min(1, Math.sqrt(norm) * 1.05);
}

// Key Organic Curved Road Waypoints (shared between 3D mesh extrusion & Minimap/GPS Map!)
export const ROTONDA_CENTER = { x: 138, z: 12, radius: 16.5 };

export const CURVED_ROAD_SPLINES = [
  // 1. North Blvd -> Curves smoothly into East Maligaya Rotonda
  {
    id: 'north_to_rotonda',
    width: 8.4,
    pts: [
      [88, -10], [108, -10], [122, -6], [131, 0], [136, 4]
    ]
  },
  // 2. South Road -> Curves northeast into East Maligaya Rotonda
  {
    id: 'south_to_rotonda',
    width: 8.0,
    pts: [
      [88, 25], [108, 25], [121, 22], [130, 18]
    ]
  },
  // 3. Kalye Mabini (Northeast Curved Commercial Road out of Rotonda!)
  {
    id: 'kalye_mabini',
    width: 7.6,
    pts: [
      [152, 8], [168, 2], [184, -8], [202, -12], [216, -6]
    ]
  },
  // 4. East Riverside Bypass (Rotonda -> Curved Southeast across East Rotonda Bridge -> South Scenic Blvd!)
  {
    id: 'east_bypass',
    width: 8.2,
    pts: [
      [142, 27], [148, 40], [152, 55], [154, 72], [164, 92], [184, 108], [204, 118]
    ]
  },
  // 5. Avenida Rizal (Grand Curved South Scenic Boulevard sweeping across expanded South City!)
  {
    id: 'avenida_rizal',
    width: 8.4,
    pts: [
      [-198, 104], [-168, 114], [-134, 110], [-92, 102], [-48, 108], [0, 116],
      [48, 108], [92, 102], [134, 108], [166, 116], [198, 112]
    ]
  },
  // 6. West Paseo del Rio (North Blvd -> Curves West around Acacia Park -> Crosses West Bridge -> Avenida Rizal!)
  {
    id: 'west_paseo',
    width: 8.2,
    pts: [
      [-88, -10], [-114, -10], [-136, -4], [-152, 10], [-156, 28], [-148, 52],
      [-146, 72], [-154, 92], [-168, 114]
    ]
  },
  // 7. West Sunset Spur (Curves out to West Subdivision Cul-de-Sac!)
  {
    id: 'west_subdivision',
    width: 7.2,
    pts: [
      [-154, 18], [-174, 16], [-194, 24], [-208, 38], [-204, 62], [-188, 80], [-162, 88]
    ]
  },
  // 8. Central South Connector (Deep South Road -> Avenida Rizal)
  {
    id: 'central_south_link',
    width: 7.6,
    pts: [
      [0, 60], [0, 82], [0, 116]
    ]
  },
  // 9. West & East Ave extensions down to Avenida Rizal
  {
    id: 'west_ave_ext',
    width: 7.4,
    pts: [
      [-92, 60], [-92, 82], [-92, 102]
    ]
  },
  {
    id: 'east_ave_ext',
    width: 7.4,
    pts: [
      [92, 60], [92, 82], [92, 102]
    ]
  }
];
