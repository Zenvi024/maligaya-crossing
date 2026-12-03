// =========================================================================
// DYNAMIC GPU WIND-SWAYING VERTEX SHADERS (Three.js r128 onBeforeCompile)
// Animates palm fronds, tropical banana leaves, sampayan laundry lines,
// fiesta banderitas & Benguet pine canopies with real wind gusts on the GPU!
// =========================================================================

export const windUniforms = {
  uWindTime:     { value: 0.0 },
  uWindStrength: { value: 0.72 },
  uWindDir:      { value: new THREE.Vector2(0.86, 0.51) }
};

export function updateWindUniforms(tNow, weather = 'sunny', sceneMode = 'town') {
  windUniforms.uWindTime.value = tNow;
  let target = 0.72;
  if (weather === 'typhoon') target = 2.65;
  else if (weather === 'rain') target = 1.48;
  else if (sceneMode === 'baguio') target = 1.05;
  else if (sceneMode === 'farm') target = 0.88;
  // Smooth gust modulation so foliage breathes naturally
  const gust = 1.0 + Math.sin(tNow * 0.47) * 0.24 + Math.sin(tNow * 1.13) * 0.12;
  windUniforms.uWindStrength.value = target * gust;
}

/**
 * Injects GPU vertex wind displacement into any MeshLambertMaterial or MeshPhongMaterial
 * while preserving Three.js r128 shadows, fog, vertex lighting, and GPU Instancing!
 *
 * @param {THREE.Material} material
 * @param {'palm'|'banana'|'cloth'|'pine'|'flag'} mode
 */
export function applyWindShader(material, mode = 'palm') {
  if (!material || material.userData._windMode) return material;
  material.userData._windMode = mode;
  material.customProgramCacheKey = () => 'maligaya_wind_' + mode;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniforms.uWindTime;
    shader.uniforms.uWindStrength = windUniforms.uWindStrength;
    shader.uniforms.uWindDir = windUniforms.uWindDir;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
      uniform float uWindTime;
      uniform float uWindStrength;
      uniform vec2 uWindDir;`
    );

    let dispCode = '';
    if (mode === 'palm') {
      // Palm frond BoxGeometry(2.7, 0.16, 0.65, 6, 1, 1) pinned at stem x = -1.35
      dispCode = `
        #include <begin_vertex>
        {
          float stemT = clamp((position.x + 1.35) / 2.7, 0.0, 1.0);
          float bend = stemT * stemT;
          vec3 wRef = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float ph = wRef.x * 0.21 + wRef.z * 0.19 + position.x * 1.15;
          float wave = sin(uWindTime * 2.4 + ph) * 0.20 + sin(uWindTime * 5.2 + ph * 1.8) * 0.06;
          float flutter = cos(uWindTime * 4.1 + position.z * 5.0 + ph) * 0.055;
          transformed.y += (wave - 0.12 * bend) * bend * uWindStrength;
          transformed.z += (flutter + sin(uWindTime * 1.9 + ph) * 0.14) * bend * uWindStrength;
        }
      `;
    } else if (mode === 'banana') {
      // Broad tropical Saging banana leaf PlaneGeometry(1.9, 0.72, 6, 2) pinned at x = -0.95
      dispCode = `
        #include <begin_vertex>
        {
          float leafT = clamp((position.x + 0.95) / 1.9, 0.0, 1.0);
          float flex = leafT * leafT;
          vec3 wRef = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float ph = wRef.x * 0.35 + wRef.z * 0.29 + position.x * 1.8;
          float ripple = sin(uWindTime * 2.8 + ph + position.y * 3.5) * 0.16;
          float arch = -flex * 0.28;
          transformed.y += arch + ripple * flex * uWindStrength;
          transformed.z += cos(uWindTime * 2.3 + ph) * 0.14 * flex * uWindStrength;
        }
      `;
    } else if (mode === 'cloth') {
      // Sampayan laundry sheet PlaneGeometry(0.58, 0.78, 5, 6) pinned along top edge (y = +0.39)
      dispCode = `
        #include <begin_vertex>
        {
          float hang = clamp((0.39 - position.y) / 0.78, 0.0, 1.0);
          float flex = pow(hang, 1.35);
          vec3 wRef = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float ph = wRef.x * 0.75 + wRef.z * 0.55 + position.x * 4.2 + position.y * 3.2;
          float billow = sin(uWindTime * 3.4 + ph) * 0.19 + sin(uWindTime * 6.8 + ph * 1.6) * 0.055;
          float snap = cos(uWindTime * 2.6 + ph * 0.9) * 0.08;
          transformed.z += (billow + 0.12 * uWindStrength * 0.55) * flex * min(uWindStrength, 2.2);
          transformed.x += snap * flex * min(uWindStrength, 2.0);
        }
      `;
    } else if (mode === 'pine') {
      // Instanced Benguet pine cones (USE_INSTANCING aware!) pinned near base of cone
      dispCode = `
        #include <begin_vertex>
        {
          float hT = clamp((position.y + 2.6) / 5.2, 0.0, 1.0);
          float flex = hT * hT;
          #ifdef USE_INSTANCING
            vec2 treeXZ = instanceMatrix[3].xz;
          #else
            vec2 treeXZ = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz;
          #endif
          float ph = treeXZ.x * 0.13 + treeXZ.y * 0.17;
          float swayX = sin(uWindTime * 1.65 + ph) * 0.18 + sin(uWindTime * 3.3 + ph * 1.7) * 0.05;
          float swayZ = cos(uWindTime * 1.45 + ph * 1.2) * 0.14;
          transformed.x += swayX * flex * uWindStrength * uWindDir.x;
          transformed.z += swayZ * flex * uWindStrength * uWindDir.y;
        }
      `;
    } else {
      // Fiesta banderita pennant fluttering from string top
      dispCode = `
        #include <begin_vertex>
        {
          float hang = clamp((0.18 - position.y) / 0.42, 0.0, 1.0);
          vec3 wRef = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float ph = wRef.x * 0.55 + wRef.z * 0.45;
          transformed.z += sin(uWindTime * 5.2 + ph) * 0.13 * hang * min(uWindStrength, 2.2);
          transformed.x += cos(uWindTime * 4.4 + ph) * 0.07 * hang * min(uWindStrength, 2.2);
        }
      `;
    }

    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', dispCode);
  };

  material.needsUpdate = true;
  return material;
}
