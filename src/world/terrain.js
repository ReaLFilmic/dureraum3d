import * as THREE from 'three';
import { getTerrainHeight } from '../player/collision.js';
import { WORLD_CONFIG } from '../data/tourSpots.js';

/**
 * 월드 지형:
 * - 500m x 500m 코어 지형 + 1.2km 외곽 확장 지반
 * - 두레라움 광장 화강석 포장, 전면 도로(수영강변대로), 대형 지상주차장
 * - 수영강(GLSL 반사/물결 셰이더) 및 강변 석재 호안
 * - APEC 나루공원 잔디 언덕 및 산책로 경사로
 */

export function createTerrain(scene, textures) {
  const group = new THREE.Group();
  group.name = 'terrain';

  // 1) 광역 기본 지반 (원경 2.6km x 2.6km, 강변보다 살짝 아래로 베이스)
  const baseGround = new THREE.Mesh(
    new THREE.PlaneGeometry(2600, 2600),
    new THREE.MeshStandardMaterial({ color: '#6b7562', roughness: 0.96, metalness: 0.0 })
  );
  baseGround.rotation.x = -Math.PI / 2;
  baseGround.position.y = -2.6;
  baseGround.receiveShadow = true;
  baseGround.matrixAutoUpdate = false;
  baseGround.updateMatrix();
  group.add(baseGround);

  // 2) 중심부 평탄 대지 (광장 + 도시 블록 배경, z > -82)
  const northLand = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 260),
    new THREE.MeshStandardMaterial({ color: '#8f918d', roughness: 0.92 })
  );
  northLand.rotation.x = -Math.PI / 2;
  northLand.position.set(0, -0.08, 48);
  northLand.receiveShadow = true;
  group.add(northLand);

  // 3) 두레라움 광장 화강석 포장 (영화의전당 전체 하부)
  textures.granite.map.repeat.set(22, 16);
  textures.granite.bumpMap.repeat.set(22, 16);
  textures.granite.roughnessMap.repeat.set(22, 16);
  const plazaMat = new THREE.MeshStandardMaterial({
    map: textures.granite.map,
    bumpMap: textures.granite.bumpMap,
    bumpScale: 0.03,
    roughnessMap: textures.granite.roughnessMap,
    roughness: 0.84,
    metalness: 0.06,
  });
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(250, 146), plazaMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(-10, 0.0, -9);
  plaza.receiveShadow = true;
  group.add(plaza);

  // 전면 인도 / 보행자 광장 띠 (화강석 붉은/베이지 포인트 패턴)
  const curbRed = new THREE.Mesh(
    new THREE.BoxGeometry(250, 0.14, 4.2),
    new THREE.MeshStandardMaterial({ color: '#a57c73', roughness: 0.88 })
  );
  curbRed.position.set(-10, 0.02, 62.2);
  curbRed.receiveShadow = true;
  group.add(curbRed);

  // 4) 전면 도로 (수영강변대로 / 센텀중앙로)
  textures.road.map.repeat.set(16, 1);
  textures.road.roughnessMap.repeat.set(16, 1);
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.road.map,
    roughnessMap: textures.road.roughnessMap,
    roughness: 0.85,
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(520, 22), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.01, WORLD_CONFIG.roadZ);
  road.receiveShadow = true;
  group.add(road);

  // 영화의전당 좌측(-X) 측면 강변 도로 (사진 1, 2)
  const sideRoadTex = textures.road.map.clone();
  sideRoadTex.needsUpdate = true;
  sideRoadTex.repeat.set(10, 1);
  const sideRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 175),
    new THREE.MeshStandardMaterial({
      map: sideRoadTex,
      roughness: 0.86,
    })
  );
  sideRoad.rotation.x = -Math.PI / 2;
  sideRoad.rotation.z = Math.PI / 2;
  // Planes rotate cleanly with geometry swapped:
  sideRoad.geometry.dispose();
  sideRoad.geometry = new THREE.PlaneGeometry(175, 16);
  sideRoad.rotation.set(-Math.PI / 2, 0, Math.PI / 2 - 0.14);
  sideRoad.position.set(-124, 0.02, -4);
  sideRoad.receiveShadow = true;
  group.add(sideRoad);

  // 5) 대형 지상주차장 (+Z 전면, 사진 1)
  textures.parking.map.repeat.set(8, 2);
  const parking = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 48),
    new THREE.MeshStandardMaterial({ map: textures.parking.map, roughness: 0.88 })
  );
  parking.rotation.x = -Math.PI / 2;
  parking.position.set(10, 0.015, WORLD_CONFIG.parkingZ);
  parking.receiveShadow = true;
  group.add(parking);

  // 주차장 외곽 화단 띠
  const planterMat = new THREE.MeshStandardMaterial({ color: '#586d42', roughness: 0.96 });
  for (let x = -90; x <= 110; x += 50) {
    const island = new THREE.Mesh(new THREE.BoxGeometry(28, 0.28, 2.2), planterMat);
    island.position.set(x, 0.14, 134);
    island.receiveShadow = true;
    group.add(island);
  }

  // 6) APEC 나루공원 잔디 언덕 (-82 ~ -118)
  const parkW = 420;
  const parkD = 42;
  const parkGeo = new THREE.PlaneGeometry(parkW, parkD, 90, 14);
  parkGeo.rotateX(-Math.PI / 2);
  const posAttr = parkGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const wx = posAttr.getX(i);
    const wz = posAttr.getZ(i) - 101;
    posAttr.setY(i, getTerrainHeight(wx, wz));
  }
  parkGeo.computeVertexNormals();
  const parkMat = new THREE.MeshStandardMaterial({
    map: textures.grass.map,
    color: '#7da162',
    roughness: 0.94,
  });
  const parkMesh = new THREE.Mesh(parkGeo, parkMat);
  parkMesh.position.set(0, 0, -101);
  parkMesh.receiveShadow = true;
  group.add(parkMesh);

  // 곡선형 공원 산책로 리본 (사진 8 핑크베이지 산책로)
  const pathPoints = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const x = -170 + t * 340;
    const z = -98 + Math.sin(t * Math.PI * 3.1) * 9;
    const y = getTerrainHeight(x, z) + 0.08;
    pathPoints.push(new THREE.Vector3(x, y, z));
  }
  const pathCurve = new THREE.CatmullRomCurve3(pathPoints);
  const pathGeo = new THREE.TubeGeometry(pathCurve, 120, 2.2, 4, false);
  pathGeo.scale(1, 0.045, 1);
  const pathMesh = new THREE.Mesh(
    pathGeo,
    new THREE.MeshStandardMaterial({ color: '#c9a693', roughness: 0.9 })
  );
  pathMesh.position.y = 0.02;
  pathMesh.receiveShadow = true;
  group.add(pathMesh);

  // 강변 석재 호안 (북측·남측)
  const embMat = new THREE.MeshStandardMaterial({ color: '#83878c', roughness: 0.9 });
  const northEmb = new THREE.Mesh(new THREE.BoxGeometry(1000, 3.2, 4), embMat);
  northEmb.position.set(0, -1.1, WORLD_CONFIG.river.northEdgeZ - 1.5);
  northEmb.receiveShadow = true;
  group.add(northEmb);

  const southEmb = new THREE.Mesh(new THREE.BoxGeometry(1000, 3.2, 4), embMat);
  southEmb.position.set(0, -1.1, WORLD_CONFIG.river.southEdgeZ + 1.5);
  southEmb.receiveShadow = true;
  group.add(southEmb);

  // 강변 안전 난간 (휴먼브리지 진입부 x=-112~-84 제외)
  const railMat = new THREE.MeshStandardMaterial({ color: '#45505e', metalness: 0.6, roughness: 0.45 });
  const railLeft = new THREE.Mesh(new THREE.BoxGeometry(140, 0.08, 0.08), railMat);
  railLeft.position.set(-184, 1.0, WORLD_CONFIG.river.northEdgeZ + 0.5);
  group.add(railLeft);
  const railRight = new THREE.Mesh(new THREE.BoxGeometry(280, 0.08, 0.08), railMat);
  railRight.position.set(56, 1.0, WORLD_CONFIG.river.northEdgeZ + 0.5);
  group.add(railRight);

  // 강 건너편 남측 공원/대지 (z < -242)
  const southLand = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 620),
    new THREE.MeshStandardMaterial({ color: '#6b7e5c', roughness: 0.96 })
  );
  southLand.rotation.x = -Math.PI / 2;
  southLand.position.set(0, 0.0, -552);
  southLand.receiveShadow = true;
  group.add(southLand);

  // 휴먼브리지 반대편 착지 광장 (-X, -Z)
  const southLanding = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90),
    new THREE.MeshStandardMaterial({ map: textures.granite.map, roughness: 0.86 })
  );
  southLanding.rotation.x = -Math.PI / 2;
  southLanding.position.set(-116, 0.03, -290);
  southLanding.receiveShadow = true;
  group.add(southLanding);

  // 7) 수영강 GLSL 반사 수면 셰이더
  const waterUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.46, 0.56, 0.68).normalize() },
    uSunColor: { value: new THREE.Color('#fff4db') },
    uSkyColor: { value: new THREE.Color('#72a8d8') },
    uDeepColor: { value: new THREE.Color('#13334c') },
    uFogColor: { value: new THREE.Color('#c8dff2') },
    uFogDensity: { value: 0.00085 },
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vWave;
      void main() {
        vec3 p = position;
        float w = sin(p.x * 0.09 + uTime * 1.15) * 0.08 + cos(p.y * 0.14 - uTime * 0.9) * 0.06;
        p.z += w;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        vWave = w;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyColor;
      uniform vec3 uDeepColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;
      varying float vWave;

      float waveHeight(vec2 p) {
        float h = 0.0;
        h += sin(p.x * 0.24 + uTime * 1.3 + cos(p.y * 0.19) * 2.0) * 0.35;
        h += sin(p.y * 0.37 - uTime * 1.05 + p.x * 0.08) * 0.25;
        h += cos((p.x + p.y) * 0.52 + uTime * 1.8) * 0.12;
        h += sin((p.x * 1.1 - p.y * 0.85) - uTime * 2.1) * 0.07;
        return h;
      }

      void main() {
        vec2 uv = vWorldPos.xz;
        float eps = 0.35;
        float hL = waveHeight(uv - vec2(eps, 0.0));
        float hR = waveHeight(uv + vec2(eps, 0.0));
        float hD = waveHeight(uv - vec2(0.0, eps));
        float hU = waveHeight(uv + vec2(0.0, eps));
        vec3 n = normalize(vec3(hL - hR, 2.2, hD - hU));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.6);
        fresnel = clamp(0.14 + fresnel * 0.86, 0.0, 1.0);

        vec3 base = mix(uDeepColor, uSkyColor, fresnel * 0.82);

        // 태양/가로등 스페큘러 반사
        vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(dot(n, halfVec), 0.0), 96.0);
        base += uSunColor * spec * 1.15;

        // 강변 얕은 가장자리 은은한 림
        float edgeDist = min(abs(vWorldPos.z + 118.0), abs(vWorldPos.z + 242.0));
        base += vec3(0.12, 0.16, 0.18) * (1.0 - smoothstep(0.0, 4.5, edgeDist)) * 0.45;

        // FogExp2 일치
        float dist = length(cameraPosition - vWorldPos);
        float fogF = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        base = mix(base, uFogColor, clamp(fogF, 0.0, 1.0));

        gl_FragColor = vec4(base, 1.0);
      }
    `,
  });

  const waterGeo = new THREE.PlaneGeometry(1800, 128, 96, 16);
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, WORLD_CONFIG.river.waterY, -180);
  group.add(waterMesh);

  scene.add(group);

  function syncWithSky(skySystem, mode, preset) {
    waterUniforms.uSunDir.value.copy(preset.sunDir);
    waterUniforms.uSunColor.value.copy(preset.sunColor);
    waterUniforms.uFogColor.value.copy(preset.fogColor);
    waterUniforms.uFogDensity.value = preset.fogDensity;
    if (mode === 'day') {
      waterUniforms.uSkyColor.value.set('#6aa4d6');
      waterUniforms.uDeepColor.value.set('#143c59');
    } else if (mode === 'dusk') {
      waterUniforms.uSkyColor.value.set('#d9805d');
      waterUniforms.uDeepColor.value.set('#1f2642');
    } else {
      waterUniforms.uSkyColor.value.set('#1a3358');
      waterUniforms.uDeepColor.value.set('#081322');
    }
  }

  return {
    group,
    waterUniforms,
    syncWithSky,
    update: (elapsed) => {
      waterUniforms.uTime.value = elapsed;
    },
  };
}
