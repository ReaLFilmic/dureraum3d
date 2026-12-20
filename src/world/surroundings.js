import * as THREE from 'three';
import {
  getTerrainHeight,
  registerBoxCollider,
  registerCylinderCollider,
  registerFloorSurface,
} from '../player/collision.js';

/**
 * 주변 환경 & 스카이라인:
 * - 수영강 휴먼브리지 (길이 250m 곡선형 보행 전용교, 실제 횡단 데크 콜라이더 포함)
 * - APEC 나루공원 소나무 군락 (InstancedMesh) & 강변 유리 파빌리온 카페 (사진 8)
 * - 센텀시티 초고층 스카이라인 (사선 다이아몬드 외골조 다이아그리드 타워 포함!)
 * - 건너편 도로변 "kofic" 중층 오피스 빌딩 (사진 5)
 * - 최외곽 배산·황령산 FBM 노이즈 능선 실루엣 (반경 ~1.2km)
 */

function seeded(seed) {
  let s = seed % 2147483647;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

function hash2(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm(x, z) {
  let val = 0, amp = 0.5, freq = 1;
  for (let i = 0; i < 4; i++) {
    val += amp * valueNoise(x * freq, z * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return val;
}

export function createSurroundings(scene, textures) {
  const group = new THREE.Group();
  group.name = 'surroundings';
  const rnd = seeded(12345);
  const nightEmissiveMats = [];

  // =========================================================================
  // 1) 수영강 휴먼브리지 (길이 250m 곡선형 보행 전용 다리)
  // =========================================================================
  const hbPoints = [];
  const bridgeZStart = -66;
  const bridgeZEnd = -308; // 직선 242m + 곡선 횡변위 -> 총 연장 약 250m!
  const samples = 48;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const z = bridgeZStart + (bridgeZEnd - bridgeZStart) * t;
    const x = -96 - t * 20 + Math.sin(t * Math.PI) * 14;
    // 중앙부에서 수면 위 +7.4m까지 완만하게 상승하는 아치형 종단면
    const y = Math.sin(t * Math.PI) * 7.6 + 0.12;
    hbPoints.push(new THREE.Vector3(x, y, z));
  }
  const hbCurve = new THREE.CatmullRomCurve3(hbPoints);
  const bridgeLength = hbCurve.getLength(); // ~250m
  group.userData.humanBridgeLength = bridgeLength;

  const deckWidth = 5.4;
  const deckGeo = buildRibbonGeometry(hbCurve, 96, deckWidth, 0.72);
  const hbDeckMat = new THREE.MeshStandardMaterial({
    map: textures.aluminum.map,
    color: '#dce4ec',
    metalness: 0.45,
    roughness: 0.42,
  });
  const hbDeck = new THREE.Mesh(deckGeo, hbDeckMat);
  hbDeck.castShadow = true;
  hbDeck.receiveShadow = true;
  group.add(hbDeck);

  // 보행면 상단 논슬립 데크 띠
  const walkSurfaceGeo = buildRibbonGeometry(hbCurve, 96, deckWidth - 0.5, 0.08, 0.38);
  const walkSurface = new THREE.Mesh(
    walkSurfaceGeo,
    new THREE.MeshStandardMaterial({ color: '#9c8374', roughness: 0.88 })
  );
  walkSurface.receiveShadow = true;
  group.add(walkSurface);

  // 다리 난간 (좌/우 튜브 + 유리)
  const railMat = new THREE.MeshStandardMaterial({ color: '#eef4fa', metalness: 0.55, roughness: 0.32 });
  for (const side of [-1, 1]) {
    const rPts = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48;
      const p = hbCurve.getPoint(t);
      const tan = hbCurve.getTangent(t);
      const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
      rPts.push(p.clone().addScaledVector(right, side * (deckWidth * 0.48)).add(new THREE.Vector3(0, 1.48, 0)));
    }
    const rCurve = new THREE.CatmullRomCurve3(rPts);
    const rail = new THREE.Mesh(new THREE.TubeGeometry(rCurve, 72, 0.07, 6, false), railMat);
    group.add(rail);
  }

  // 화이트 교각 + 중앙 조형 아치 (사진 1 배경 흰 보행교 실루엣)
  const pierMat = new THREE.MeshStandardMaterial({ color: '#e6ecf2', roughness: 0.48, metalness: 0.2 });
  for (const t of [0.22, 0.38, 0.5, 0.62, 0.78]) {
    const p = hbCurve.getPoint(t);
    const h = p.y + 3.2;
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.0, h, 10), pierMat);
    pier.position.set(p.x, p.y - h / 2 - 0.15, p.z);
    pier.castShadow = true;
    group.add(pier);
  }

  // 아치 리브 + 행어 케이블
  const archPts = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const t = 0.28 + u * 0.44;
    const p = hbCurve.getPoint(t);
    archPts.push(new THREE.Vector3(p.x + 2.8, p.y + Math.sin(u * Math.PI) * 18, p.z));
  }
  const archCurve = new THREE.CatmullRomCurve3(archPts);
  const archMesh = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 40, 0.55, 8, false), pierMat);
  archMesh.castShadow = true;
  group.add(archMesh);

  const cableMat = new THREE.MeshStandardMaterial({ color: '#dde6f0', metalness: 0.7, roughness: 0.3 });
  for (let i = 2; i < 23; i += 2) {
    const u = i / 24;
    const t = 0.28 + u * 0.44;
    const a = archCurve.getPoint(u);
    const b = hbCurve.getPoint(t);
    const dir = new THREE.Vector3().subVectors(a, b);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, dir.length(), 4), cableMat);
    cable.position.copy(b).addScaledVector(dir, 0.5);
    cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    group.add(cable);
  }

  // 휴먼브리지 횡단 보행 바닥 등록 (실제 x, z -> 높이 보간)
  const hbLookup = [];
  for (let i = 0; i <= 120; i++) {
    hbLookup.push(hbCurve.getPoint(i / 120));
  }
  registerFloorSurface(
    'humanBridge',
    { minX: -124, maxX: -82, minZ: -312, maxZ: -63 },
    (x, z) => {
      if (z > -64 || z < -310) return null;
      const t = (z - bridgeZStart) / (bridgeZEnd - bridgeZStart);
      if (t < -0.02 || t > 1.02) return null;
      const idx = Math.max(0, Math.min(hbLookup.length - 1, Math.round(t * (hbLookup.length - 1))));
      const p = hbLookup[idx];
      if (Math.abs(x - p.x) <= deckWidth * 0.56) {
        return p.y + 0.42;
      }
      return null;
    },
    'metal'
  );

  // =========================================================================
  // 2) APEC 나루공원 강변 유리 파빌리온 카페 (사진 8 하단 우측)
  // =========================================================================
  const cafeGroup = new THREE.Group();
  cafeGroup.position.set(-64, 0, -115);
  const deckBase = new THREE.Mesh(
    new THREE.BoxGeometry(28, 1.4, 15),
    new THREE.MeshStandardMaterial({ color: '#8f7258', roughness: 0.85 })
  );
  deckBase.position.set(0, 0.1, -1.5);
  deckBase.receiveShadow = true;
  cafeGroup.add(deckBase);

  const cafeGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#4c758f',
    metalness: 0.18,
    roughness: 0.08,
    transparent: true,
    opacity: 0.62,
    emissive: '#ffcf86',
    emissiveIntensity: 0.12,
  });
  nightEmissiveMats.push({ mat: cafeGlassMat, day: 0.12, dusk: 0.65, night: 1.05 });
  const cafeBox = new THREE.Mesh(new THREE.BoxGeometry(22, 6.2, 11.5), cafeGlassMat);
  cafeBox.position.set(0, 3.9, 0);
  cafeGroup.add(cafeBox);

  // 카페 다크 플랫 루프 + 멀리언 프레임
  const darkSteel = new THREE.MeshStandardMaterial({ color: '#2b323b', metalness: 0.6, roughness: 0.4 });
  const cafeRoof = new THREE.Mesh(new THREE.BoxGeometry(25, 0.75, 14), darkSteel);
  cafeRoof.position.set(0, 7.25, -0.5);
  cafeRoof.castShadow = true;
  cafeGroup.add(cafeRoof);
  for (let mx = -10.5; mx <= 10.5; mx += 3.5) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.18, 6.2, 11.7), darkSteel);
    mullion.position.set(mx, 3.9, 0);
    cafeGroup.add(mullion);
  }
  // 내부 따뜻한 조명 테이블 힌트
  const cafeCore = new THREE.Mesh(
    new THREE.BoxGeometry(10, 3.5, 5),
    new THREE.MeshStandardMaterial({ color: '#3b332e', emissive: '#ffbe6b', emissiveIntensity: 0.4 })
  );
  cafeCore.position.set(2, 2.5, 0);
  cafeGroup.add(cafeCore);
  group.add(cafeGroup);
  registerBoxCollider(-64, -115, 11.5, 6.0, 0, 8, 0, 'pavilionCafe');

  // =========================================================================
  // 3) APEC 나루공원 소나무 군락 (InstancedMesh)
  // =========================================================================
  const treePositions = [];
  for (let i = 0; i < 120; i++) {
    const tx = -175 + rnd() * 345;
    const tz = -114 + rnd() * 28;
    // 휴먼브리지·유리파빌리온·광장 개방 시야 비우기
    if (tx > -110 && tx < -84) continue;
    if (tx > -82 && tx < -46 && tz < -102) continue;
    treePositions.push({ x: tx, z: tz, y: getTerrainHeight(tx, tz), s: 0.8 + rnd() * 0.7 });
  }
  // 전면 가로수 & 강 건너 공원 나무도 추가
  for (let x = -110; x <= 115; x += 14) {
    if (x > -24 && x < 24) continue;
    treePositions.push({ x, z: 60.5, y: 0, s: 0.72 + rnd() * 0.25 });
  }
  for (let i = 0; i < 70; i++) {
    treePositions.push({ x: -240 + rnd() * 480, z: -248 - rnd() * 55, y: 0, s: 1.0 + rnd() * 0.85 });
  }

  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 4.4, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4d37', roughness: 0.94 });
  const canopyGeo = new THREE.DodecahedronGeometry(2.3, 0);
  canopyGeo.scale(1.18, 0.58, 1.18);
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#355c31', roughness: 0.9 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
  const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treePositions.length * 2);
  trunks.castShadow = true;
  canopies.castShadow = true;

  const dummy = new THREE.Object3D();
  treePositions.forEach((tp, idx) => {
    dummy.position.set(tp.x, tp.y + 2.1 * tp.s, tp.z);
    dummy.rotation.set((rnd() - 0.5) * 0.14, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.14);
    dummy.scale.setScalar(tp.s);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tp.x, tp.y + 4.3 * tp.s, tp.z);
    dummy.scale.set(tp.s * 1.15, tp.s * 0.82, tp.s * 1.15);
    dummy.updateMatrix();
    canopies.setMatrixAt(idx * 2, dummy.matrix);

    dummy.position.set(tp.x + (rnd() - 0.5) * 1.6, tp.y + 5.1 * tp.s, tp.z + (rnd() - 0.5) * 1.6);
    dummy.scale.set(tp.s * 0.78, tp.s * 0.65, tp.s * 0.78);
    dummy.updateMatrix();
    canopies.setMatrixAt(idx * 2 + 1, dummy.matrix);
  });
  trunks.instanceMatrix.needsUpdate = true;
  canopies.instanceMatrix.needsUpdate = true;
  group.add(trunks, canopies);

  // =========================================================================
  // 4) "kofic" 영화진흥위원회 중층 오피스 빌딩 (사진 5 좌측 배경)
  // =========================================================================
  const koficGroup = new THREE.Group();
  koficGroup.position.set(-148, 0, -24);
  const koficMat = new THREE.MeshStandardMaterial({
    color: '#d8dfe7',
    map: textures.curtainWall.map,
    emissive: '#ffffff',
    emissiveMap: textures.curtainWall.emissiveMap,
    emissiveIntensity: 0.15,
    roughness: 0.35,
    metalness: 0.35,
  });
  nightEmissiveMats.push({ mat: koficMat, day: 0.08, dusk: 0.5, night: 0.9 });
  const koficBody = new THREE.Mesh(new THREE.BoxGeometry(36, 34, 48), koficMat);
  koficBody.position.y = 17;
  koficGroup.add(koficBody);

  // kofic 옥상/외벽 간판
  const koficSignMat = new THREE.MeshBasicMaterial({ map: textures.signs.kofic, transparent: true });
  const koficSign = new THREE.Mesh(new THREE.PlaneGeometry(24, 6), koficSignMat);
  koficSign.position.set(18.2, 29.5, 4);
  koficSign.rotation.y = Math.PI / 2;
  koficGroup.add(koficSign);
  const koficSignFront = new THREE.Mesh(new THREE.PlaneGeometry(20, 5), koficSignMat);
  koficSignFront.position.set(0, 29.5, 24.2);
  koficGroup.add(koficSignFront);
  group.add(koficGroup);

  // =========================================================================
  // 5) 센텀시티 다이아그리드(사선 다이아몬드 외골조) 초고층 유리 타워 (사진 8!)
  // =========================================================================
  const diagridTower = new THREE.Group();
  diagridTower.position.set(152, 0, 12);
  const dgCoreMat = new THREE.MeshStandardMaterial({
    color: '#385c7e',
    map: textures.curtainWall.map,
    emissive: '#ffdca4',
    emissiveMap: textures.curtainWall.emissiveMap,
    emissiveIntensity: 0.12,
    metalness: 0.65,
    roughness: 0.2,
  });
  nightEmissiveMats.push({ mat: dgCoreMat, day: 0.08, dusk: 0.55, night: 1.0 });
  const dgBody = new THREE.Mesh(new THREE.BoxGeometry(46, 138, 34), dgCoreMat);
  dgBody.position.y = 69;
  diagridTower.add(dgBody);

  // 사선 다이아몬드 외골조 브레이싱 (Wireframe-like Crisp Grid)
  const dgFrameGeo = new THREE.BoxGeometry(47.2, 138.4, 35.2, 4, 12, 3);
  const dgEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(dgFrameGeo),
    new THREE.LineBasicMaterial({ color: '#d8e6f5', transparent: true, opacity: 0.55 })
  );
  dgEdges.position.y = 69;
  diagridTower.add(dgEdges);

  // 사선 X 트러스 스트럿 생성
  const strutMat = new THREE.MeshStandardMaterial({ color: '#c8d6e6', metalness: 0.6, roughness: 0.3 });
  const addDiagFace = (faceZ, rotY) => {
    const fg = new THREE.Group();
    fg.rotation.y = rotY;
    const w = 46, h = 138, rows = 9, cols = 4;
    const dx = w / cols, dy = h / rows;
    const len = Math.hypot(dx, dy);
    const barGeo = new THREE.BoxGeometry(0.45, len, 0.45);
    const inst = new THREE.InstancedMesh(barGeo, strutMat, rows * cols * 2);
    const d = new THREE.Object3D();
    let k = 0;
    const ang = Math.atan2(dx, dy);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = -w / 2 + (c + 0.5) * dx;
        const cy = (r + 0.5) * dy;
        for (const sgn of [-1, 1]) {
          d.position.set(cx, cy, faceZ);
          d.rotation.set(0, 0, sgn * ang);
          d.updateMatrix();
          inst.setMatrixAt(k++, d.matrix);
        }
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    fg.add(inst);
    diagridTower.add(fg);
  };
  addDiagFace(17.4, 0);
  addDiagFace(-17.4, 0);
  group.add(diagridTower);

  // =========================================================================
  // 6) 원경 센텀시티 초고층 스카이라인 & 아파트 군락 (반경 1.2km)
  // =========================================================================
  const aptMat = new THREE.MeshStandardMaterial({
    color: '#dfd6c6',
    roughness: 0.78,
    emissive: '#ffd59c',
    emissiveMap: textures.curtainWall.emissiveMap,
    emissiveIntensity: 0.08,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#51708d',
    map: textures.curtainWall.map,
    emissive: '#c4dcff',
    emissiveMap: textures.curtainWall.emissiveMap,
    emissiveIntensity: 0.12,
    metalness: 0.58,
    roughness: 0.25,
  });
  nightEmissiveMats.push(
    { mat: aptMat, day: 0.02, dusk: 0.45, night: 0.85 },
    { mat: glassMat, day: 0.08, dusk: 0.55, night: 0.95 }
  );

  const cityDefs = [
    // 동쪽/남동쪽 센텀시티 아파트 군락 (사진 1 배경 베이지 초고층)
    { x: 165, z: 165, w: 28, h: 145, d: 22, apt: true },
    { x: 205, z: 145, w: 26, h: 158, d: 22, apt: true },
    { x: 245, z: 175, w: 28, h: 140, d: 22, apt: true },
    { x: 185, z: 215, w: 30, h: 125, d: 24, apt: true },
    { x: 270, z: 92, w: 34, h: 172, d: 30, apt: false },
    { x: 255, z: -20, w: 36, h: 128, d: 30, apt: false },
    { x: 195, z: -78, w: 32, h: 88, d: 26, apt: false },
    { x: 240, z: -135, w: 28, h: 98, d: 24, apt: true },
    // 서쪽/전면 오피스
    { x: -195, z: 14, w: 42, h: 64, d: 34, apt: false },
    { x: -230, z: 96, w: 36, h: 96, d: 30, apt: false },
    { x: -185, z: 175, w: 34, h: 112, d: 28, apt: true },
    { x: -92, z: 210, w: 42, h: 72, d: 30, apt: false },
    // 수영강 건너편 아파트 단지 스카이라인 (사진 1 북서/서쪽 배경)
    { x: -280, z: -380, w: 24, h: 92, d: 16, apt: true },
    { x: -245, z: -395, w: 24, h: 108, d: 16, apt: true },
    { x: -205, z: -388, w: 24, h: 84, d: 16, apt: true },
    { x: -140, z: -410, w: 26, h: 96, d: 18, apt: true },
    { x: -85, z: -425, w: 26, h: 110, d: 18, apt: true },
    { x: -20, z: -420, w: 26, h: 95, d: 18, apt: true },
    { x: 55, z: -410, w: 28, h: 104, d: 18, apt: true },
    { x: 120, z: -395, w: 28, h: 118, d: 18, apt: true },
    { x: 195, z: -380, w: 30, h: 88, d: 20, apt: true },
    // 동쪽 초고층 마린/센텀 원경 클러스터
    { x: 350, z: 180, w: 40, h: 190, d: 34, apt: false },
    { x: 385, z: 40, w: 36, h: 155, d: 32, apt: false },
    { x: 340, z: -180, w: 34, h: 138, d: 28, apt: true },
    { x: -340, z: -260, w: 32, h: 84, d: 26, apt: true },
    { x: -390, z: -100, w: 36, h: 78, d: 28, apt: false },
  ];
  // 추가 배경 빌딩 링 (반경 450~820m)
  for (let i = 0; i < 42; i++) {
    const ang = (i / 42) * Math.PI * 2;
    const dist = 460 + rnd() * 290;
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist - 80;
    if (z < -110 && z > -265) continue;
    cityDefs.push({
      x, z,
      w: 22 + rnd() * 22,
      d: 18 + rnd() * 18,
      h: 45 + rnd() * 90,
      apt: rnd() > 0.45,
    });
  }

  for (const b of cityDefs) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(b.w, b.h, b.d),
      b.apt ? aptMat : glassMat
    );
    m.position.set(b.x, b.h / 2 - 0.5, b.z);
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    group.add(m);
  }

  // 건설 타워크레인 디테일 (사진 1 우측 / 사진 8 좌측 노란 크레인!)
  const craneMat = new THREE.MeshStandardMaterial({ color: '#d89b28', roughness: 0.55, metalness: 0.4 });
  const crane = new THREE.Group();
  crane.position.set(175, 0, -45);
  const mast = new THREE.Mesh(new THREE.BoxGeometry(2.2, 92, 2.2), craneMat);
  mast.position.y = 46;
  const jib = new THREE.Mesh(new THREE.BoxGeometry(46, 1.8, 1.8), craneMat);
  jib.position.set(14, 92, 0);
  crane.add(mast, jib);
  group.add(crane);

  // =========================================================================
  // 7) 최외곽 배산·황령산 FBM 노이즈 산악 실루엣 (반경 ~1.1km)
  // =========================================================================
  const mtnGeo = new THREE.PlaneGeometry(2400, 2400, 110, 110);
  mtnGeo.rotateX(-Math.PI / 2);
  const mp = mtnGeo.attributes.position;
  for (let i = 0; i < mp.count; i++) {
    const x = mp.getX(i);
    const z = mp.getZ(i);
    const dist = Math.hypot(x, z + 60);
    if (dist < 620) {
      mp.setY(i, -12);
    } else {
      const ramp = Math.min(1, (dist - 620) / 340);
      const n = fbm(x * 0.0022 + 4.1, z * 0.0022 - 2.3);
      const ridge = Math.pow(n, 1.35) * 320 * ramp;
      // 배산(남서)·황령산(북동) 두 주봉 강조
      const peak1 = Math.exp(-Math.pow(Math.hypot(x - 520, z - 660) / 340, 2)) * 210;
      const peak2 = Math.exp(-Math.pow(Math.hypot(x + 480, z + 760) / 360, 2)) * 185;
      mp.setY(i, -8 + ridge + peak1 + peak2);
    }
  }
  mtnGeo.computeVertexNormals();
  const mtnMat = new THREE.MeshStandardMaterial({
    color: '#465e4c',
    roughness: 0.98,
    metalness: 0.0,
  });
  const mountains = new THREE.Mesh(mtnGeo, mtnMat);
  mountains.matrixAutoUpdate = false;
  mountains.updateMatrix();
  group.add(mountains);

  scene.add(group);

  function setTimeOfDay(mode) {
    for (const item of nightEmissiveMats) {
      item.mat.emissiveIntensity = item[mode] ?? item.day;
    }
    mtnMat.color.set(mode === 'day' ? '#4a644e' : mode === 'dusk' ? '#3a3444' : '#16202e');
  }

  return { group, setTimeOfDay, humanBridgeCurve: hbCurve };
}

function buildRibbonGeometry(curve, segments, width, thickness, yOffset = 0) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();
    const hw = width * 0.5;
    const ht = thickness * 0.5;

    const pTL = p.clone().addScaledVector(right, -hw).add(new THREE.Vector3(0, ht + yOffset, 0));
    const pTR = p.clone().addScaledVector(right, hw).add(new THREE.Vector3(0, ht + yOffset, 0));
    const pBR = p.clone().addScaledVector(right, hw).add(new THREE.Vector3(0, -ht + yOffset, 0));
    const pBL = p.clone().addScaledVector(right, -hw).add(new THREE.Vector3(0, -ht + yOffset, 0));

    for (const v of [pTL, pTR, pBR, pBL]) positions.push(v.x, v.y, v.z);
    uvs.push(t * 24, 0, t * 24, 1, t * 24, 1, t * 24, 0);

    if (i < segments) {
      const base = i * 4;
      const next = base + 4;
      // Top
      indices.push(base, next, base + 1, base + 1, next, next + 1);
      // Right
      indices.push(base + 1, next + 1, base + 2, base + 2, next + 1, next + 2);
      // Bottom
      indices.push(base + 2, next + 2, base + 3, base + 3, next + 2, next + 3);
      // Left
      indices.push(base + 3, next + 3, base, base, next + 3, next);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
