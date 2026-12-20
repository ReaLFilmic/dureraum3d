import * as THREE from 'three';
import { WORLD_CONFIG } from '../data/tourSpots.js';
import { registerBoxCollider, registerFloorSurface } from '../player/collision.js';

/**
 * 야외극장 (루프씨어터 / BIFF Theatre — 사진 7 구도 완벽 재현!)
 * - 거대한 검은 현무암 모노리스 월 + 정중앙 가로 24m × 세로 13m (1.85:1) 대형 스크린
 * - 좌우 세로형 대형 LED 미디어 사이니지 2기
 * - 완만하게 경사진 다크 그레이 객석 InstancedMesh (4,000석 규모 밀도 + 중앙/좌우 통로 계단 보행 가능)
 * - 60m 맞은편 부근 영사 부스 & 볼류메트릭 라이트 콘
 */

export function createOutdoorTheater(scene, textures) {
  const group = new THREE.Group();
  group.name = 'outdoorTheater';

  const cfg = WORLD_CONFIG.outdoorTheater;

  // 1) 거대한 검은 현무암 스크린 월
  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.basalt.map,
    color: '#2d3138',
    bumpMap: textures.basalt.bumpMap,
    bumpScale: 0.08,
    roughness: 0.88,
  });
  const monolith = new THREE.Mesh(new THREE.BoxGeometry(44, 24.5, 2.8), wallMat);
  monolith.position.set(cfg.screenX, 12.25, cfg.screenZ - 1.5);
  monolith.castShadow = true;
  monolith.receiveShadow = true;
  group.add(monolith);
  registerBoxCollider(cfg.screenX, cfg.screenZ - 1.5, 22, 1.5, 0, 24.5, 0, 'screenMonolith');

  // 2) 가로 24m × 세로 13m 대형 야외 스크린 (1.85:1 exact)
  const screenBorder = new THREE.Mesh(
    new THREE.BoxGeometry(cfg.screenW + 0.8, cfg.screenH + 0.8, 0.3),
    new THREE.MeshStandardMaterial({ color: '#0d1015', roughness: 0.6 })
  );
  screenBorder.position.set(cfg.screenX, cfg.screenY, cfg.screenZ);
  group.add(screenBorder);

  const outdoorScreenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(cfg.screenW, cfg.screenH),
    new THREE.MeshBasicMaterial({ color: '#dce6f5' })
  );
  outdoorScreenMesh.name = 'outdoorScreenMesh';
  outdoorScreenMesh.position.set(cfg.screenX, cfg.screenY, cfg.screenZ + 0.18);
  group.add(outdoorScreenMesh);

  // 3) 좌우 세로형 대형 LED 미디어 사이니지 2기 (사진 7 시안/블루 발광!)
  const makeBanner = (tex, x) => {
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: '#ffffff',
      emissiveIntensity: 0.95,
      roughness: 0.25,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 12.4), mat);
    m.position.set(x, cfg.screenY - 0.3, cfg.screenZ + 0.16);
    group.add(m);
    return mat;
  };
  const bMatL = makeBanner(textures.signs.bannerLeft, cfg.screenX - 17.5);
  const bMatR = makeBanner(textures.signs.bannerRight, cfg.screenX + 17.5);

  // 4) 경사진 객석 단(Tiered Concrete Slab) + 다크 그레이 객석 InstancedMesh
  const tierStartZ = 0;   // 앞쪽 무대/광장 경계 (y = 0)
  const tierEndZ = 28;    // 뒷쪽 상단 통로 (y = 4.2m)
  const tierWidth = 34;
  const rows = 28;
  const rowDepth = (tierEndZ - tierStartZ) / rows;
  const rowHeight = 4.2 / rows;

  const tierMat = new THREE.MeshStandardMaterial({ color: '#3b4048', roughness: 0.92 });
  const seatMat = new THREE.MeshStandardMaterial({ color: '#272c34', roughness: 0.72, metalness: 0.15 });
  const seatGeo = new THREE.BoxGeometry(0.56, 0.78, 0.52);

  // 계단형 콘크리트 베이스
  const slabGeo = new THREE.BoxGeometry(tierWidth, 4.2, tierEndZ - tierStartZ);
  // 쐐기 모양 생성을 위해 vertex 수정
  const sp = slabGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const y = sp.getY(i);
    const z = sp.getZ(i);
    if (y > 0) {
      const t = (z + (tierEndZ - tierStartZ) / 2) / (tierEndZ - tierStartZ);
      sp.setY(i, t * 4.2 - 2.1);
    }
  }
  slabGeo.computeVertexNormals();
  const tierSlab = new THREE.Mesh(slabGeo, tierMat);
  tierSlab.position.set(cfg.screenX, 2.1, (tierStartZ + tierEndZ) * 0.5);
  tierSlab.receiveShadow = true;
  group.add(tierSlab);

  // 통로 3줄(좌/중/우) 제외하고 객석 좌석 빽빽하게 배치
  const seatTransforms = [];
  for (let r = 0; r < rows; r++) {
    const z = tierStartZ + r * rowDepth + rowDepth * 0.5;
    const y = (r + 1) * rowHeight + 0.35;
    for (let sx = -tierWidth / 2 + 0.7; sx <= tierWidth / 2 - 0.7; sx += 0.72) {
      // 중앙 및 좌우 보행 계단 통로 확보
      if (Math.abs(sx) < 1.3 || Math.abs(Math.abs(sx) - 10.5) < 1.0) continue;
      seatTransforms.push([cfg.screenX + sx, y, z]);
    }
  }
  const seatInst = new THREE.InstancedMesh(seatGeo, seatMat, seatTransforms.length);
  seatInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  seatTransforms.forEach(([x, y, z], i) => {
    dummy.position.set(x, y, z);
    dummy.updateMatrix();
    seatInst.setMatrixAt(i, dummy.matrix);
  });
  seatInst.instanceMatrix.needsUpdate = true;
  group.add(seatInst);

  // 야외극장 경사 계단 보행 표면 등록 (실제로 객석 통로를 걸어 오르내릴 수 있음!)
  registerFloorSurface(
    'outdoorTheaterTiers',
    {
      minX: cfg.screenX - tierWidth / 2 - 0.4,
      maxX: cfg.screenX + tierWidth / 2 + 0.4,
      minZ: tierStartZ - 0.5,
      maxZ: tierEndZ + 0.8,
    },
    (x, z) => {
      const t = (z - tierStartZ) / (tierEndZ - tierStartZ);
      if (t < 0 || t > 1.0) return null;
      return t * 4.2 + 0.04;
    },
    'stone'
  );

  // 5) 스크린 맞은편 영사 부스 (거리 약 59m: z = +31.8) + 은은한 볼류메트릭 라이트 콘
  const boothZ = cfg.screenZ + 59.5; // ≈ 32.3
  const boothGroup = new THREE.Group();
  boothGroup.position.set(cfg.screenX, 4.2, boothZ);
  const boothBody = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 3.2, 3.8),
    new THREE.MeshStandardMaterial({ color: '#262b33', metalness: 0.55, roughness: 0.4 })
  );
  boothBody.position.y = 1.6;
  boothBody.castShadow = true;
  const boothWin = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 1.0),
    new THREE.MeshBasicMaterial({ color: '#c4e4ff' })
  );
  boothWin.position.set(0, 2.0, -1.92);
  boothWin.rotation.y = Math.PI;
  boothGroup.add(boothBody, boothWin);
  group.add(boothGroup);
  registerBoxCollider(cfg.screenX, boothZ, 2.7, 2.0, 3.5, 8, 0, 'projectionBooth');

  // 볼류메트릭 영사 라이트 콘
  const beamGeo = new THREE.ConeGeometry(13.5, 58, 24, 1, true);
  beamGeo.rotateX(-Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#c9e6ff',
    transparent: true,
    opacity: 0.045,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const lightBeam = new THREE.Mesh(beamGeo, beamMat);
  lightBeam.position.set(cfg.screenX, 8.8, (boothZ + cfg.screenZ) * 0.5 + 1.0);
  lightBeam.lookAt(cfg.screenX, cfg.screenY, cfg.screenZ);
  group.add(lightBeam);

  // 인터랙티브 콘솔 포인트(영사 부스 앞 E키!)
  const consolePos = new THREE.Vector3(cfg.screenX, 4.2, boothZ - 3.0);

  scene.add(group);

  function setTimeOfDay(mode) {
    const bInt = mode === 'night' ? 1.45 : mode === 'dusk' ? 1.15 : 0.42;
    bMatL.emissiveIntensity = bInt;
    bMatR.emissiveIntensity = bInt;
    beamMat.opacity = mode === 'night' ? 0.075 : mode === 'dusk' ? 0.04 : 0.012;
  }

  return {
    group,
    outdoorScreenMesh,
    lightBeam,
    consolePos,
    seatInst,
    seatCount: seatTransforms.length,
    setTimeOfDay,
  };
}
