import * as THREE from 'three';
import { WORLD_CONFIG } from '../data/tourSpots.js';
import {
  registerBoxCollider,
  registerCylinderCollider,
  registerFloorSurface,
} from '../player/collision.js';

/**
 * 부산 영화의전당 핵심 해체주의 건축물 모듈 (v2 — 레퍼런스 3D 건축 모듈 충실 반영)
 * - 모든 석재·패널·유리 메쉬에 월드 미터 스케일 UV(1:1 벽돌·패널 비례) 적용
 * - 빅루프 (162.5m × 60.8m, 85m 캔틸레버): 웨더링 상판 + 원형 채광구(더블콘 정중앙 일치!)
 *   + 직사각형 설비 채광 슬롯 + 매트 다크 그래파이트 복합 패널 파시아 & 곡면 소핏
 * - 더블콘 (DOUBLE CONE): 역원뿔 반사 유리 기단 + 경사 노출콘크리트 포털 날개벽
 *   + "더블콘 / DOUBLE CONE", "영화의전당라이브러리 / THE LIBRARY" 화이트 입체 사인
 *   + 비대칭 다크 그래파이트 패널 칼라 링 + 빅루프 채광구를 관통하는 개방형 쌍곡면 강재 다이아그리드 격자
 * - 스몰루프 (Small Roof): 이중 곡률 스윕형 지붕 + 상단 다크 슬레이트 "BIFF" 레터링
 *   + 다크 그래파이트 소핏 + 사선 백색 V형 지지 기둥 + 빅루프 경계 유리 트러스 채광 스파인
 * - 시네마운틴 (9F): 정밀 1:2 현무암 애슐러 캔틸레버 매스 + 수평 슬릿 창 + 중간층 유리 포이어
 *   + 외부 사선 노출콘크리트 계단 + 우측 각진 코너 "영화의전당" 컬러 리본 & "시네마운틴" 사인
 * - 비프힐 (4F): 시그니처 쐐기형(삼각 경사 램프) 현무암 매스 + 전면 블루 수직 LED 배너
 *   + "BUSAN International Film Festival", "비프힐 BIFFHILL", "GRAMMA", 포스터 보드, 루버 환기구, 방향 사인
 * - 스파이럴 브리지 & 공중 구름다리: 다크 그래파이트 패널 데크 + 유리/메탈 난간 + 행어 V-케이블
 */

// BoxGeometry 각 면에 월드 미터 기준 균일 UV 스케일 부여 (벽돌/패널 늘어남 방지!)
function setBoxWorldUV(geo, w, h, d, tileW = 8.0, tileH = 8.0) {
  const uv = geo.attributes.uv;
  const dims = [
    [d, h], // +X
    [d, h], // -X
    [w, d], // +Y
    [w, d], // -Y
    [w, h], // +Z
    [w, h], // -Z
  ];
  for (let face = 0; face < 6; face++) {
    const [fw, fh] = dims[face];
    const su = Math.max(0.25, fw / tileW);
    const sv = Math.max(0.25, fh / tileH);
    for (let v = 0; v < 4; v++) {
      const idx = face * 4 + v;
      uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

// ExtrudeGeometry(웨지 등)의 각 정점에 월드 좌표 기반 수평 정밀 UV 투영
function setExtrudeWorldUV(geo, tileW = 8.0, tileH = 8.0) {
  geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    if (ny >= nx && ny >= nz) {
      uv.setXY(i, x / tileW, z / tileH);
    } else if (nx >= nz) {
      uv.setXY(i, z / tileW, y / tileH);
    } else {
      uv.setXY(i, x / tileW, y / tileH);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

export function createCinemaCenter(scene, textures) {
  const group = new THREE.Group();
  group.name = 'busanCinemaCenter';

  const br = WORLD_CONFIG.bigRoof;
  const sr = WORLD_CONFIG.smallRoof;
  const dc = WORLD_CONFIG.doubleCone;

  // =========================================================================
  // 공통 PBR 머티리얼 (레퍼런스 톤·질감 정밀 조율)
  // =========================================================================
  const basaltMat = new THREE.MeshStandardMaterial({
    map: textures.basalt.map,
    bumpMap: textures.basalt.bumpMap,
    bumpScale: 0.09,
    roughnessMap: textures.basalt.roughnessMap,
    roughness: 0.88,
    metalness: 0.05,
  });

  // 약간 더 묵직한 톤의 상부 캔틸레버 현무암 (텍스처 자체 톤 보존, 과암전 방지!)
  const basaltUpperMat = new THREE.MeshStandardMaterial({
    map: textures.basalt.map,
    color: '#d4d6d8',
    bumpMap: textures.basalt.bumpMap,
    bumpScale: 0.09,
    roughnessMap: textures.basalt.roughnessMap,
    roughness: 0.90,
    metalness: 0.05,
  });

  // 빅루프·스몰루프·스파이럴 브리지 엣지 및 칼라: 매트-새틴 다크 그래파이트 패널
  const fasciaMat = new THREE.MeshStandardMaterial({
    map: textures.roofFascia.map,
    bumpMap: textures.roofFascia.bumpMap,
    bumpScale: 0.04,
    roughnessMap: textures.roofFascia.roughnessMap,
    metalnessMap: textures.roofFascia.metalnessMap,
    metalness: 0.42,
    roughness: 0.62,
    side: THREE.DoubleSide,
  });

  // 빅루프 상판 웨더링 라이트 그레이 패널
  const roofTopMat = new THREE.MeshStandardMaterial({
    map: textures.roofTop.map,
    bumpMap: textures.roofTop.bumpMap,
    bumpScale: 0.05,
    roughnessMap: textures.roofTop.roughnessMap,
    roughness: 0.78,
    metalness: 0.22,
    side: THREE.DoubleSide,
  });

  const trimAlumMat = new THREE.MeshStandardMaterial({
    map: textures.aluminum.map,
    bumpMap: textures.aluminum.bumpMap,
    bumpScale: 0.03,
    roughnessMap: textures.aluminum.roughnessMap,
    metalnessMap: textures.aluminum.metalnessMap,
    metalness: 0.62,
    roughness: 0.38,
    side: THREE.DoubleSide,
  });

  const concreteMat = new THREE.MeshStandardMaterial({
    map: textures.concrete.map,
    bumpMap: textures.concrete.bumpMap,
    bumpScale: 0.04,
    roughness: 0.86,
  });

  const whiteStructMat = new THREE.MeshStandardMaterial({
    color: '#e5e7ea',
    roughness: 0.48,
    metalness: 0.16,
  });

  const curtainMat = new THREE.MeshPhysicalMaterial({
    map: textures.curtainWall.map,
    emissive: '#ffd59c',
    emissiveMap: textures.curtainWall.emissiveMap,
    emissiveIntensity: 0.08,
    roughnessMap: textures.curtainWall.roughnessMap,
    metalness: 0.55,
    roughness: 0.12,
    transparent: true,
    opacity: 0.90,
  });

  const glassClearMat = new THREE.MeshPhysicalMaterial({
    color: '#88adc4',
    metalness: 0.18,
    roughness: 0.06,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
  });

  // 더블콘 다이아그리드 & 구조 강재: 차콜-스틸 은은한 광택
  const diagridSteelMat = new THREE.MeshStandardMaterial({
    color: '#cdd2d7',
    metalness: 0.55,
    roughness: 0.34,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: '#34383d',
    metalness: 0.62,
    roughness: 0.36,
  });

  const cableMat = new THREE.MeshStandardMaterial({
    color: '#cfd5dc',
    metalness: 0.72,
    roughness: 0.28,
  });

  const louverMat = new THREE.MeshStandardMaterial({
    color: '#303338',
    roughness: 0.75,
    metalness: 0.35,
  });

  const nightMats = [
    { mat: curtainMat, day: 0.06, dusk: 0.48, night: 0.92 },
  ];

  // =========================================================================
  // 1) 빅루프 (BIG ROOF) — 162.5m × 60.8m, 더블콘 정중앙 원형 채광구 + 직사각형 슬롯
  // =========================================================================
  const bigRoofGroup = new THREE.Group();
  bigRoofGroup.name = 'bigRoof';

  const brLen = br.maxX - br.minX; // 162.5m
  const brWid = br.maxZ - br.minZ; // 60.8m
  const brCX = (br.minX + br.maxX) * 0.5;
  const brCZ = (br.minZ + br.maxZ) * 0.5;

  // 상단 평면: 더블콘 정중앙 원형 채광구 + 좌측 직사각형 설비 채광 슬롯 (조감·키트 레퍼런스!)
  const topShape = new THREE.Shape();
  topShape.moveTo(br.minX, br.minZ);
  topShape.lineTo(br.maxX, br.minZ);
  topShape.lineTo(br.maxX, br.maxZ);
  topShape.lineTo(br.minX, br.maxZ);
  topShape.closePath();

  const hole = new THREE.Path();
  hole.absarc(dc.x, dc.z, br.skylightRadius, 0, Math.PI * 2, true);
  topShape.holes.push(hole);

  // 빅루프 좌측의 직사각형 개구부/채광 슬롯 (x: -74..-58, z: -22..-5)
  const rectSlot = new THREE.Path();
  rectSlot.moveTo(-74, -22);
  rectSlot.lineTo(-58, -22);
  rectSlot.lineTo(-58, -5);
  rectSlot.lineTo(-74, -5);
  rectSlot.closePath();
  topShape.holes.push(rectSlot);

  const topDeckGeo = new THREE.ShapeGeometry(topShape, 48);
  const posT = topDeckGeo.attributes.position;
  const uvT = topDeckGeo.attributes.uv;
  for (let i = 0; i < posT.count; i++) {
    const sx = posT.getX(i);
    const sz = posT.getY(i);
    posT.setXYZ(i, sx, br.topY, sz);
    uvT.setXY(i, (sx - br.minX) / 24, (sz - br.minZ) / 24);
  }
  topDeckGeo.computeVertexNormals();
  const topDeck = new THREE.Mesh(topDeckGeo, roofTopMat);
  topDeck.castShadow = true;
  topDeck.receiveShadow = true;
  bigRoofGroup.add(topDeck);

  // 직사각형 슬롯 테두리 내벽 & 반투명 스카이라이트
  const slotWalls = [
    [-66, -22, 16.4, 3.0, 0.5],
    [-66, -5, 16.4, 3.0, 0.5],
    [-74, -13.5, 0.5, 3.0, 17.4],
    [-58, -13.5, 0.5, 3.0, 17.4],
  ];
  for (const [sx, sz, sw, sh, sd] of slotWalls) {
    const wMesh = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), fasciaMat);
    wMesh.position.set(sx, br.topY - sh * 0.5, sz);
    bigRoofGroup.add(wMesh);
  }
  const slotGlass = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 16.6), glassClearMat);
  slotGlass.rotation.x = -Math.PI / 2;
  slotGlass.position.set(-66, br.topY - 2.2, -13.5);
  bigRoofGroup.add(slotGlass);

  // 하부 곡면(underside) 높이 함수 — 더블콘 주변이 우아하게 솟아/내려가며 엣지로 테이퍼
  function getBigRoofBottomY(x, z) {
    const dx = (x - dc.x) / 68;
    const dz = (z - dc.z) / 34;
    const r = Math.min(1.5, Math.hypot(dx, dz));
    const funnel = Math.pow(Math.min(1, r / 1.15), 0.72);
    const prowLift = x < dc.x ? Math.pow(Math.min(1, (dc.x - x) / 85), 1.35) * 3.4 : 0;
    return 14.8 + funnel * 8.4 + prowLift;
  }

  // 빅루프 하부 소핏/LED 메쉬 (bigRoofLedMesh — 정중앙 원형 채광구 오프닝 정확히 천공!)
  const ledSegX = 72, ledSegZ = 32;
  const ledGeo = new THREE.PlaneGeometry(brLen - 0.5, brWid - 0.5, ledSegX, ledSegZ);
  const lp = ledGeo.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const lx = brCX + lp.getX(i);
    const lz = brCZ + lp.getY(i);
    const ly = getBigRoofBottomY(lx, lz);
    lp.setXYZ(i, lx, ly, lz);
  }
  // 원형 채광구 내부(r < 14.8m) 삼각형 제외 — 하늘과 다이아그리드가 시원하게 뚫려 보임!
  const oldIdx = ledGeo.getIndex().array;
  const filteredIdx = [];
  for (let i = 0; i < oldIdx.length; i += 3) {
    const a = oldIdx[i], b = oldIdx[i + 1], c = oldIdx[i + 2];
    const cx = (lp.getX(a) + lp.getX(b) + lp.getX(c)) / 3;
    const cz = (lp.getZ(a) + lp.getZ(b) + lp.getZ(c)) / 3;
    if (Math.hypot(cx - dc.x, cz - dc.z) < br.skylightRadius - 1.1) continue;
    filteredIdx.push(a, b, c);
  }
  ledGeo.setIndex(filteredIdx);
  ledGeo.computeVertexNormals();
  const bigRoofLedMesh = new THREE.Mesh(ledGeo, fasciaMat.clone());
  bigRoofLedMesh.name = 'bigRoofLedMesh';
  bigRoofLedMesh.receiveShadow = true;
  bigRoofGroup.add(bigRoofLedMesh);

  // 원형 채광 웰(Well) 경사 내벽 & 상단 화이트/알루미늄 개구부 링 (더블콘 하부 시점 핵심!)
  const wellOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(br.skylightRadius, br.skylightRadius - 2.6, 6.2, 48, 1, true),
    fasciaMat
  );
  wellOuter.position.set(dc.x, br.topY - 3.1, dc.z);
  bigRoofGroup.add(wellOuter);

  const wellUpperRim = new THREE.Mesh(
    new THREE.TorusGeometry(br.skylightRadius, 0.42, 12, 48),
    whiteStructMat
  );
  wellUpperRim.rotation.x = Math.PI / 2;
  wellUpperRim.position.set(dc.x, br.topY - 0.15, dc.z);
  bigRoofGroup.add(wellUpperRim);

  // 하부 소핏의 원형 오프닝 마감 링 (부드러운 그래파이트 베벨 립)
  const wellBottomCollar = new THREE.Mesh(
    new THREE.TorusGeometry(br.skylightRadius - 1.1, 0.85, 14, 48),
    fasciaMat
  );
  wellBottomCollar.rotation.x = Math.PI / 2;
  wellBottomCollar.position.set(dc.x, 19.3, dc.z);
  bigRoofGroup.add(wellBottomCollar);

  // 빅루프 하부 소핏 패널 그리드 이음 리브 (원형 홀 외부만 표시)
  const ribLines = [];
  for (let i = 0; i <= 18; i++) {
    const fx = br.minX + 0.5 + (i / 18) * (brLen - 1);
    for (let j = 0; j < 20; j++) {
      const z0 = br.minZ + 0.5 + (j / 20) * (brWid - 1);
      const z1 = br.minZ + 0.5 + ((j + 1) / 20) * (brWid - 1);
      if (Math.hypot(fx - dc.x, (z0 + z1) * 0.5 - dc.z) < br.skylightRadius - 0.4) continue;
      ribLines.push(fx, getBigRoofBottomY(fx, z0) - 0.08, z0, fx, getBigRoofBottomY(fx, z1) - 0.08, z1);
    }
  }
  for (let j = 0; j <= 8; j++) {
    const fz = br.minZ + 0.5 + (j / 8) * (brWid - 1);
    for (let i = 0; i < 34; i++) {
      const x0 = br.minX + 0.5 + (i / 34) * (brLen - 1);
      const x1 = br.minX + 0.5 + ((i + 1) / 34) * (brLen - 1);
      if (Math.hypot((x0 + x1) * 0.5 - dc.x, fz - dc.z) < br.skylightRadius - 0.4) continue;
      ribLines.push(x0, getBigRoofBottomY(x0, fz) - 0.08, fz, x1, getBigRoofBottomY(x1, fz) - 0.08, fz);
    }
  }
  const ribGeo = new THREE.BufferGeometry();
  ribGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribLines, 3));
  bigRoofGroup.add(new THREE.LineSegments(
    ribGeo,
    new THREE.LineBasicMaterial({ color: '#1b1d20', transparent: true, opacity: 0.55 })
  ));

  // 빅루프 외곽 테이퍼드 다크 그래파이트 패널 파시아 4면 + 상단/하단 날카로운 금속 코핑
  function addRoofFascia(x0, z0, x1, z1, segs = 32) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      const botY = getBigRoofBottomY(x, z);
      pos.push(x, br.topY, z);
      pos.push(x, botY, z);
      uv.push((t * len) / 8.0, (br.topY - botY) / 4.5, (t * len) / 8.0, 0);
      if (i < segs) {
        const b = i * 2;
        idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, fasciaMat);
    m.castShadow = true;
    m.receiveShadow = true;
    bigRoofGroup.add(m);

    // 상단 코핑 트림 엣지
    const cLen = Math.hypot(x1 - x0, z1 - z0);
    const ang = Math.atan2(z1 - z0, x1 - x0);
    const coping = new THREE.Mesh(new THREE.BoxGeometry(cLen, 0.36, 0.48), trimAlumMat);
    coping.position.set((x0 + x1) * 0.5, br.topY + 0.08, (z0 + z1) * 0.5);
    coping.rotation.y = -ang;
    bigRoofGroup.add(coping);
  }
  addRoofFascia(br.minX, br.maxZ, br.maxX, br.maxZ);
  addRoofFascia(br.maxX, br.minZ, br.minX, br.minZ);
  addRoofFascia(br.minX, br.minZ, br.minX, br.maxZ, 16);
  addRoofFascia(br.maxX, br.maxZ, br.maxX, br.minZ, 16);

  // 전면 쐐기부 세로 슬릿 창문 & 측면 루버 벤트
  const slitMat = new THREE.MeshStandardMaterial({
    color: '#101820', emissive: '#6aa4db', emissiveIntensity: 0.14, metalness: 0.72, roughness: 0.18,
  });
  for (const sx of [-78, -62, -46]) {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(10.0, 1.15, 0.4), slitMat);
    slit.position.set(sx, 25.0, br.maxZ + 0.12);
    bigRoofGroup.add(slit);
  }
  for (const sz of [-18, 2]) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.35, 3.8), louverMat);
    vent.position.set(br.minX - 0.12, 26.5, sz);
    bigRoofGroup.add(vent);
  }

  group.add(bigRoofGroup);

  // =========================================================================
  // 2) 더블콘 (DOUBLE CONE) — 레퍼런스 하부 시점 정밀 재현!
  //    역원뿔 반사 유리 기단 + 콘크리트 경사 포털 날개벽 + 더블콘/라이브러리 화이트 사인
  //    + 비대칭 다크 그래파이트 칼라 + 빅루프 채광구를 관통하는 개방형 쌍곡면 강재 다이아그리드
  // =========================================================================
  const dcGroup = new THREE.Group();
  dcGroup.position.set(dc.x, 0, dc.z);
  dcGroup.name = 'doubleCone';

  // 하부 경사 반사 유리 기단 (출입구 +Z 방향 개방)
  const baseH = 6.2;
  const baseGlassMat = new THREE.MeshPhysicalMaterial({
    map: textures.curtainWall.map,
    color: '#5a6e7e',
    roughness: 0.10,
    metalness: 0.45,
    transparent: true,
    opacity: 0.78,
    emissive: '#ffd59c',
    emissiveIntensity: 0.10,
    side: THREE.DoubleSide,
  });
  textures.curtainWall.map.repeat.set(1, 1);
  const baseGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(9.6, dc.baseR, baseH, 32, 1, true, 0.36, Math.PI * 2 - 0.72),
    baseGlassMat
  );
  // 기단 유리 멀리언 반복 조정 (클론)
  const bgMap = textures.curtainWall.map.clone();
  bgMap.needsUpdate = true;
  bgMap.repeat.set(6, 1.2);
  baseGlassMat.map = bgMap;
  baseGlass.position.y = baseH / 2;
  dcGroup.add(baseGlass);
  nightMats.push({ mat: baseGlassMat, day: 0.08, dusk: 0.55, night: 0.98 });

  // 기단 외부 방사형 다크 강재 리브 (16개)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    if (Math.abs(Math.sin(a)) < 0.36 && Math.cos(a) > 0.65) continue;
    const pBot = new THREE.Vector3(Math.sin(a) * (dc.baseR + 0.06), 0, Math.cos(a) * (dc.baseR + 0.06));
    const pTop = new THREE.Vector3(Math.sin(a) * 9.65, baseH, Math.cos(a) * 9.65);
    const dir = new THREE.Vector3().subVectors(pTop, pBot);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.28, dir.length(), 0.44), darkSteelMat);
    rib.position.copy(pBot).addScaledVector(dir, 0.5);
    rib.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    rib.castShadow = true;
    dcGroup.add(rib);
  }

  // 경사 노출 콘크리트 출입구 날개벽(Cheek Walls) & 포털 캐노피 프레임
  const portalTop = new THREE.Mesh(
    setBoxWorldUV(new THREE.BoxGeometry(10.8, 1.15, 2.8), 10.8, 1.15, 2.8, 5, 5),
    concreteMat
  );
  portalTop.position.set(0, 4.75, 10.6);
  portalTop.castShadow = true;
  dcGroup.add(portalTop);

  for (const sx of [-5.2, 5.2]) {
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.lineTo(3.4, 0);
    wingShape.lineTo(1.2, 5.4);
    wingShape.lineTo(0, 5.4);
    wingShape.closePath();
    const wingGeo = setExtrudeWorldUV(
      new THREE.ExtrudeGeometry(wingShape, { depth: 0.72, bevelEnabled: false }),
      5, 5
    );
    const wing = new THREE.Mesh(wingGeo, concreteMat);
    wing.rotation.y = Math.PI / 2;
    wing.position.set(sx - 0.36, 0, 12.6);
    wing.castShadow = true;
    dcGroup.add(wing);
  }

  // 화이트 입체 사인: "더블콘 DOUBLE CONE" (좌측 유리벽), "영화의전당라이브러리 THE LIBRARY" (출입구 상단)
  const dcSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.75),
    new THREE.MeshBasicMaterial({ map: textures.signs.doubleCone, transparent: true })
  );
  dcSign.position.set(-7.2, 4.1, 8.8);
  dcSign.rotation.y = -0.66;
  dcGroup.add(dcSign);

  const libSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.5),
    new THREE.MeshBasicMaterial({ map: textures.signs.theLibrary, transparent: true })
  );
  libSign.position.set(0, 4.82, 12.06);
  dcGroup.add(libSign);

  const dcLogoR = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 1.15),
    new THREE.MeshBasicMaterial({ map: textures.signs.cinemaLogo, transparent: true })
  );
  dcLogoR.position.set(7.4, 4.0, 8.7);
  dcLogoR.rotation.y = 0.66;
  dcGroup.add(dcLogoR);

  // 기단 중간 비대칭 다크 그래파이트 복합 패널 칼라(Wrapping Fascia Collar) 2단
  const collarMat = fasciaMat.clone();
  const cMap = textures.roofFascia.map.clone();
  cMap.needsUpdate = true;
  cMap.repeat.set(9, 1.1);
  collarMat.map = cMap;

  const ring1 = new THREE.Mesh(new THREE.CylinderGeometry(16.6, 13.6, 2.4, 40, 1, true), collarMat);
  ring1.position.set(-0.6, 7.3, 0.4);
  ring1.castShadow = true;
  ring1.receiveShadow = true;
  dcGroup.add(ring1);

  const ring1Bot = new THREE.Mesh(new THREE.RingGeometry(9.4, 13.6, 40), fasciaMat);
  ring1Bot.rotation.x = Math.PI / 2;
  ring1Bot.position.set(-0.6, 6.1, 0.4);
  dcGroup.add(ring1Bot);

  const ring2 = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 14.8, 1.85, 40, 1, true), collarMat);
  ring2.position.set(1.0, 9.0, -0.7);
  ring2.castShadow = true;
  dcGroup.add(ring2);

  // 칼라 상하 얇은 알루미늄 코핑 림
  for (const [ry, rr] of [[6.1, 13.65], [8.5, 16.65], [9.9, 15.25]]) {
    const rTrim = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.14, 8, 40), trimAlumMat);
    rTrim.rotation.x = Math.PI / 2;
    rTrim.position.set(ry < 8.6 ? -0.6 : 1.0, ry, ry < 8.6 ? 0.4 : -0.7);
    dcGroup.add(rTrim);
  }

  // ★ 핵심 시그니처: 빅루프 원형 채광구까지 관통하는 개방형 쌍곡면 강재 다이아그리드 격자!
  const diagY0 = 8.8;
  const diagY1 = 27.2; // 빅루프 상판 개구부까지 쭉 뻗음!
  const diagH = diagY1 - diagY0;
  function diagRadiusAt(t) {
    // 하부 10.6m -> 허리 8.6m -> 빅루프 채광구 15.2m로 드라마틱하게 펼쳐지는 쌍곡면(Hyperboloid)!
    const w = t - 0.30;
    return 8.6 + Math.pow(Math.abs(w), 1.55) * 14.6 + (t > 0.30 ? t * 2.2 : 0.4);
  }

  const nStruts = 24;
  const twist = 0.68; // rad
  const segsY = 6;
  for (let i = 0; i < nStruts; i++) {
    const baseAngle = (i / nStruts) * Math.PI * 2;
    for (const dirSign of [-1, 1]) {
      for (let s = 0; s < segsY; s++) {
        const t0 = s / segsY;
        const t1 = (s + 1) / segsY;
        const a0 = baseAngle + dirSign * twist * t0;
        const a1 = baseAngle + dirSign * twist * t1;
        const r0 = diagRadiusAt(t0);
        const r1 = diagRadiusAt(t1);
        const p0 = new THREE.Vector3(Math.sin(a0) * r0, diagY0 + t0 * diagH, Math.cos(a0) * r0);
        const p1 = new THREE.Vector3(Math.sin(a1) * r1, diagY0 + t1 * diagH, Math.cos(a1) * r1);
        const dVec = new THREE.Vector3().subVectors(p1, p0);
        const strut = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, dVec.length() + 0.08, 0.34),
          s >= 4 ? diagridSteelMat : darkSteelMat
        );
        strut.position.copy(p0).addScaledVector(dVec, 0.5);
        strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dVec.clone().normalize());
        strut.castShadow = true;
        dcGroup.add(strut);
      }
    }
  }

  // 다이아그리드 수평 결속 강재 링 후프 4단
  for (const t of [0.22, 0.46, 0.70, 0.94]) {
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(diagRadiusAt(t), 0.24, 8, 40),
      t > 0.65 ? whiteStructMat : darkSteelMat
    );
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = diagY0 + t * diagH;
    dcGroup.add(hoop);
  }

  // 내부 하부 코어 유리 (y = 6.2 ~ 13.5m까지만 유지해 상부 하늘 개방감 극대화!)
  const innerCoreGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(8.5, 9.2, 6.8, 28, 1, true),
    curtainMat
  );
  innerCoreGlass.position.y = 10.1;
  dcGroup.add(innerCoreGlass);

  // 슬림한 중앙 승강기 코어 샤프트 (채광구 시야 방해를 최소화하도록 후면 오프셋)
  const dcShaft = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.2, 13.5, 16), concreteMat);
  dcShaft.position.set(0, 6.75, -3.8);
  dcGroup.add(dcShaft);
  registerCylinderCollider(dc.x, dc.z - 3.8, 2.3, 0, 14, 'dcShaft');

  // 더블콘 기단 외벽 콜라이더 — 정면 출입구(+Z) 약 7.8m 넓게 개방
  const dcCols = 16;
  for (let i = 0; i < dcCols; i++) {
    const a = (i / dcCols) * Math.PI * 2;
    if (Math.abs(Math.sin(a)) < 0.34 && Math.cos(a) > 0.70) continue;
    registerCylinderCollider(
      dc.x + Math.sin(a) * 12.1,
      dc.z + Math.cos(a) * 12.1,
      1.6,
      0,
      6.4,
      'doubleConeWall'
    );
  }

  group.add(dcGroup);

  // =========================================================================
  // 3) 스몰루프 (SMALL ROOF) — 이중 곡률 스윕 지붕 + 초대형 BIFF + 사선 V형 백색 기둥
  // =========================================================================
  const srGroup = new THREE.Group();
  srGroup.name = 'smallRoof';

  const srW = sr.maxX - sr.minX; // 68m
  const srL = sr.maxZ - sr.minZ; // 110m
  const srCX = (sr.minX + sr.maxX) * 0.5;
  const srCZ = (sr.minZ + sr.maxZ) * 0.5;

  // 부드러운 아치형 곡률 함수 (시네마운틴 상부에서 비프힐 쪽으로 유려하게 처지며 내려옴)
  function getSmallRoofY(x, z) {
    const vz = (z - sr.minZ) / srL; // 0(후면 시네마운틴) -> 1(전면 비프힐)
    const ux = (x - sr.minX) / srW; // 0(서측) -> 1(동측)
    const baseSlope = sr.rearY + (sr.frontY - sr.rearY) * vz;
    const archCamber = Math.sin(vz * Math.PI) * 2.2;
    const sideTwist = (ux - 0.5) * -1.4 * Math.sin(vz * Math.PI * 0.85);
    return baseSlope + archCamber + sideTwist;
  }
  function getSmallRoofThick(x, z) {
    const vz = (z - sr.minZ) / srL;
    return 1.35 + Math.sin(vz * Math.PI) * 0.95;
  }

  const segSX = 24, segSZ = 36;
  // 상판 곡면 (BIFF 태양광/다크 타일 레터링)
  const srTopGeo = new THREE.PlaneGeometry(srW, srL, segSX, segSZ);
  const stp = srTopGeo.attributes.position;
  for (let i = 0; i < stp.count; i++) {
    const lx = srCX + stp.getX(i);
    // PlaneGeometry +Y maps to -Z(rear/high end -> BIFF 상단 배치)
    const lz = srCZ - stp.getY(i);
    stp.setXYZ(i, lx, getSmallRoofY(lx, lz), lz);
  }
  srTopGeo.computeVertexNormals();
  const srTopMat = new THREE.MeshStandardMaterial({
    map: textures.smallRoofBiff.map,
    bumpMap: textures.smallRoofBiff.bumpMap,
    bumpScale: 0.08,
    roughnessMap: textures.smallRoofBiff.roughnessMap,
    metalness: 0.36,
    roughness: 0.62,
    side: THREE.DoubleSide,
  });
  const srTop = new THREE.Mesh(srTopGeo, srTopMat);
  srTop.castShadow = true;
  srTop.receiveShadow = true;
  srGroup.add(srTop);

  // 하판 곡면 (smallRoofLedMesh — 기본은 다크 그래파이트 소핏, L 키로 LED 투과 모드!)
  const srBotGeo = new THREE.PlaneGeometry(srW - 0.4, srL - 0.4, segSX, segSZ);
  const sbp = srBotGeo.attributes.position;
  for (let i = 0; i < sbp.count; i++) {
    const lx = srCX + sbp.getX(i);
    const lz = srCZ - sbp.getY(i);
    sbp.setXYZ(i, lx, getSmallRoofY(lx, lz) - getSmallRoofThick(lx, lz), lz);
  }
  srBotGeo.computeVertexNormals();
  const smallRoofLedMesh = new THREE.Mesh(srBotGeo, fasciaMat.clone());
  smallRoofLedMesh.name = 'smallRoofLedMesh';
  smallRoofLedMesh.receiveShadow = true;
  srGroup.add(smallRoofLedMesh);

  // 스몰루프 4면 테이퍼드 다크 그래파이트 파시아 엣지 + 코핑
  function addSmallFascia(x0, z0, x1, z1, segs = 28) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      const ty = getSmallRoofY(x, z);
      const by = ty - getSmallRoofThick(x, z);
      pos.push(x, ty, z, x, by, z);
      uv.push((t * len) / 8.0, 1.0, (t * len) / 8.0, 0.0);
      if (i < segs) {
        const b = i * 2;
        idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, fasciaMat);
    m.castShadow = true;
    m.receiveShadow = true;
    srGroup.add(m);
  }
  addSmallFascia(sr.minX, sr.minZ, sr.minX, sr.maxZ);
  addSmallFascia(sr.maxX, sr.maxZ, sr.maxX, sr.minZ);
  addSmallFascia(sr.minX, sr.maxZ, sr.maxX, sr.maxZ, 20);
  addSmallFascia(sr.maxX, sr.minZ, sr.minX, sr.minZ, 20);

  // 하부 스페이스프레임 다이아몬드 트러스 (가늘고 정밀한 다크 그레이 철골)
  const sfVerts = [];
  const sfCols = 10, sfRows = 16;
  const srPt = (u, v, dy) => {
    const x = sr.minX + u * srW;
    const z = sr.minZ + v * srL;
    return [x, getSmallRoofY(x, z) - getSmallRoofThick(x, z) + dy, z];
  };
  for (let r = 0; r <= sfRows; r++) {
    for (let c = 0; c <= sfCols; c++) {
      const u = c / sfCols, v = r / sfRows;
      const pT = srPt(u, v, -0.05);
      const pB = srPt(u, v, -1.05);
      if (c < sfCols) {
        const pRB = srPt((c + 1) / sfCols, v, -1.05);
        sfVerts.push(...pB, ...pRB, ...pT, ...pRB);
      }
      if (r < sfRows) {
        const pDB = srPt(u, (r + 1) / sfRows, -1.05);
        sfVerts.push(...pB, ...pDB, ...pT, ...pDB);
      }
      if (c < sfCols && r < sfRows) {
        const pDiag = srPt((c + 1) / sfCols, (r + 1) / sfRows, -1.05);
        sfVerts.push(...pB, ...pDiag, ...pT, ...pDiag);
      }
    }
  }
  const sfGeo = new THREE.BufferGeometry();
  sfGeo.setAttribute('position', new THREE.Float32BufferAttribute(sfVerts, 3));
  const spaceFrame = new THREE.LineSegments(
    sfGeo,
    new THREE.LineBasicMaterial({ color: '#1b1d21', transparent: true, opacity: 0.72 })
  );
  srGroup.add(spaceFrame);

  // 빅루프·스몰루프 경계 유리 채광 스파인(Glazed Seam Truss Gallery)
  const seamGroup = new THREE.Group();
  const seamGlass = new THREE.Mesh(new THREE.BoxGeometry(3.8, 5.4, 88), curtainMat);
  seamGlass.position.set(sr.minX + 1.4, 30.8, -2);
  seamGlass.rotation.x = 0.21;
  seamGroup.add(seamGlass);
  const seamCap = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.55, 89), fasciaMat);
  seamCap.position.set(sr.minX + 1.4, 33.6, -2);
  seamCap.rotation.x = 0.21;
  seamGroup.add(seamCap);
  srGroup.add(seamGroup);

  // 백색 사선 V형 지지 기둥 (정면 레퍼런스: 비프힐 상단~스몰루프 하부를 지지하는 V-스트럿!)
  const struts = [
    [[26, 12.2, 46], [19, getSmallRoofY(19, 52) - 1.2, 52]],
    [[26, 12.2, 46], [33, getSmallRoofY(33, 52) - 1.2, 52]],
    [[64, 15.2, 46], [56, getSmallRoofY(56, 52) - 1.2, 52]],
    [[64, 15.2, 46], [72, getSmallRoofY(72, 52) - 1.2, 52]],
    [[48, 12.0, 24], [42, getSmallRoofY(42, 22) - 1.4, 22]],
    [[48, 12.0, 24], [54, getSmallRoofY(54, 22) - 1.4, 22]],
    [[74, 16.0, -8], [74, getSmallRoofY(74, -8) - 1.4, -8]],
  ];
  for (const [p0a, p1a] of struts) {
    const p0 = new THREE.Vector3(...p0a), p1 = new THREE.Vector3(...p1a);
    const dir = new THREE.Vector3().subVectors(p1, p0);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, dir.length(), 10), whiteStructMat);
    col.position.copy(p0).addScaledVector(dir, 0.5);
    col.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    col.castShadow = true;
    srGroup.add(col);
  }
  group.add(srGroup);

  // =========================================================================
  // 4) 시네마운틴 (CINE MOUNTAIN, 9층) — 레퍼런스 캔틸레버 매스·슬릿창·사선 계단·로고
  // =========================================================================
  const cmGroup = new THREE.Group();
  cmGroup.name = 'cineMountain';

  // 상부 거대 현무암 캔틸레버 박스 매스 (y = 24.5m ~ 42.5m)
  const topBox = new THREE.Mesh(
    setBoxWorldUV(new THREE.BoxGeometry(74, 18, 46), 74, 18, 46, 8, 8),
    basaltUpperMat
  );
  topBox.position.set(52, 33.5, -53);
  topBox.castShadow = true;
  topBox.receiveShadow = true;
  cmGroup.add(topBox);

  // 상부 루프탑 파라펫 & 설비 펜트하우스
  const parapet = new THREE.Mesh(
    setBoxWorldUV(new THREE.BoxGeometry(58, 3.2, 30), 58, 3.2, 30, 8, 8),
    fasciaMat
  );
  parapet.position.set(54, 44.0, -55);
  cmGroup.add(parapet);

  // 수평 리본 슬릿 창문 (전면 +Z, 동측 +X, 후면 -Z)
  for (const wy of [28.2, 33.2, 38.0]) {
    const slitF = new THREE.Mesh(new THREE.BoxGeometry(52, 1.35, 0.45), slitMat);
    slitF.position.set(50, wy, -29.85);
    cmGroup.add(slitF);
    const slitS = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, 32), slitMat);
    slitS.position.set(89.15, wy, -53);
    cmGroup.add(slitS);
    const slitB = new THREE.Mesh(new THREE.BoxGeometry(44, 1.25, 0.45), slitMat);
    slitB.position.set(54, wy, -76.15);
    cmGroup.add(slitB);
  }

  // 우측 각진 코너 "영화의전당" 컬러 리본 & "시네마운틴 Cinemountain" 간판
  const cmLogo = new THREE.Mesh(
    new THREE.PlaneGeometry(17.5, 4.1),
    new THREE.MeshBasicMaterial({ map: textures.signs.cinemaLogo, transparent: true })
  );
  cmLogo.position.set(76, 36.8, -29.6);
  cmGroup.add(cmLogo);

  const cmNameSign = new THREE.Mesh(
    new THREE.PlaneGeometry(14.0, 3.1),
    new THREE.MeshBasicMaterial({ map: textures.signs.cinemountainSign, transparent: true })
  );
  cmNameSign.position.set(89.4, 29.0, -48);
  cmNameSign.rotation.y = Math.PI / 2;
  cmGroup.add(cmNameSign);

  // 중간층 유리 커튼월 로비 갤러리 (y = 13m ~ 24.5m)
  const midLobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(62, 12.2, 38), curtainMat);
  midLobbyGlass.position.set(50, 18.8, -53);
  cmGroup.add(midLobbyGlass);

  // 외부 사선 계단 (야외극장 스크린 우측 상단~캔틸레버 하부 공간 연결!)
  const extStairGroup = new THREE.Group();
  const sRun = new THREE.Mesh(
    setBoxWorldUV(new THREE.BoxGeometry(16, 1.1, 2.8), 16, 1.1, 2.8, 5, 5),
    concreteMat
  );
  sRun.position.set(58, 17.5, -31.5);
  sRun.rotation.z = 0.56;
  const sRail = new THREE.Mesh(new THREE.BoxGeometry(16, 1.05, 0.14), glassClearMat);
  sRail.position.set(58, 18.6, -30.2);
  sRail.rotation.z = 0.56;
  extStairGroup.add(sRun, sRail);
  cmGroup.add(extStairGroup);

  // 하부 경사진 현무암 버팀벽 (후면)
  const bLeft = new THREE.Mesh(
    setBoxWorldUV(new THREE.BoxGeometry(18, 18, 42), 18, 18, 42, 8, 8),
    basaltMat
  );
  bLeft.position.set(76, 8.8, -51);
  bLeft.rotation.x = 0.24;
  bLeft.castShadow = true;
  cmGroup.add(bLeft);

  // 하부 사다리꼴 경사 유리 커튼월 (후면 -Z)
  const slopeGlass = new THREE.Mesh(new THREE.PlaneGeometry(54, 18.5), curtainMat);
  slopeGlass.position.set(47, 7.6, -71);
  slopeGlass.rotation.set(Math.PI * 0.16, Math.PI, 0);
  cmGroup.add(slopeGlass);

  // 후면 백색 조형 돌출 계단/발코니 박스
  const stairBox = new THREE.Group();
  const sbMain = new THREE.Mesh(new THREE.BoxGeometry(14, 4.2, 12), whiteStructMat);
  sbMain.position.set(34, 19.2, -73);
  const sbArm = new THREE.Mesh(new THREE.BoxGeometry(16, 2.8, 5), whiteStructMat);
  sbArm.position.set(25, 16.5, -75);
  sbArm.rotation.z = 0.36;
  stairBox.add(sbMain, sbArm);
  cmGroup.add(stairBox);

  // 시네마운틴 지상부 외벽 (출입구 -Z x=44..52 개방)
  const cmWalls = [
    [16.8, -53, 0.9, 25, 0, 26],
    [83.2, -53, 0.9, 25, 0, 26],
    [30, -76.5, 14, 0.9, 0, 16],
    [68, -76.5, 16, 0.9, 0, 16],
    [66, -28.8, 17, 0.9, 0, 26],
  ];
  for (const [cx, cz, hx, hz, minY, maxY] of cmWalls) {
    const w = hx * 2, h = maxY - minY, d = hz * 2;
    const wall = new THREE.Mesh(setBoxWorldUV(new THREE.BoxGeometry(w, h, d), w, h, d, 8, 8), basaltMat);
    wall.position.set(cx, (minY + maxY) * 0.5, cz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    cmGroup.add(wall);
    registerBoxCollider(cx, cz, hx, hz, minY, maxY, 0, 'cineMountainWall');
  }
  group.add(cmGroup);

  // =========================================================================
  // 5) 비프힐 (BIFF HILL, 4층) — 시그니처 삼각/사다리꼴 쐐기 램프 매스 (정면/조감 레퍼런스!)
  // =========================================================================
  const bhGroup = new THREE.Group();
  bhGroup.name = 'biffHill';

  // 좌측/전면(-X/+Z)에서 높아지고 야외극장 쪽으로 낮아지는 iconic 현무암 쐐기 볼륨
  const bhShape = new THREE.Shape();
  bhShape.moveTo(0, 0);        // x=34 (야외극장 쪽 바닥)
  bhShape.lineTo(14, 0);
  bhShape.lineTo(14, 16.2);    // 전면 상단 코너
  bhShape.lineTo(3.5, 10.2);   // 완만한 사선 경사면
  bhShape.closePath();
  const bhWedgeGeo = setExtrudeWorldUV(
    new THREE.ExtrudeGeometry(bhShape, { depth: 44, bevelEnabled: false }),
    8, 8
  );
  const bhWedge = new THREE.Mesh(bhWedgeGeo, basaltMat);
  bhWedge.position.set(24, 0, 12);
  bhWedge.castShadow = true;
  bhWedge.receiveShadow = true;
  bhGroup.add(bhWedge);
  registerBoxCollider(34, 34, 6.2, 22, 0, 16.2, 0, 'biffHillWedge');

  // 비프힐 본체 사선 슬래브 지붕 (남측 +Z 높음 16.4m -> 북측 야외극장 쪽 11.2m 완만한 경사)
  const bhRoofSlab = new THREE.Mesh(
    setBoxWorldUV(new THREE.BoxGeometry(62, 1.8, 46), 62, 1.8, 46, 8, 8),
    roofTopMat
  );
  bhRoofSlab.position.set(67, 14.2, 34);
  bhRoofSlab.rotation.x = 0.11;
  bhRoofSlab.castShadow = true;
  bhRoofSlab.receiveShadow = true;
  bhGroup.add(bhRoofSlab);

  // 비프힐 서측(+Z 바라볼 때 왼쪽 코너) 블루 수직 LED 배너 컬럼
  const blueBanner = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 13.8, 0.35),
    new THREE.MeshStandardMaterial({
      map: textures.signs.verticalBlueBanner,
      emissiveMap: textures.signs.verticalBlueBanner,
      emissive: '#38bdf8',
      emissiveIntensity: 0.42,
      roughness: 0.25,
    })
  );
  blueBanner.position.set(39.4, 7.6, 56.25);
  bhGroup.add(blueBanner);

  // 비프힐 정면 현무암 벽 위 건축 사인들 (사이니지 키트·정면 레퍼런스 완벽 일치!)
  const biffFest = new THREE.Mesh(
    new THREE.PlaneGeometry(13.2, 3.7),
    new THREE.MeshBasicMaterial({ map: textures.signs.biffFestivalSign, transparent: true })
  );
  biffFest.position.set(49.5, 11.8, 56.1);
  bhGroup.add(biffFest);

  const bhSign = new THREE.Mesh(
    new THREE.PlaneGeometry(11.0, 2.9),
    new THREE.MeshBasicMaterial({ map: textures.signs.biffHillSign, transparent: true })
  );
  bhSign.position.set(66.5, 12.6, 56.1);
  bhGroup.add(bhSign);

  const gramma = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 1.9),
    new THREE.MeshBasicMaterial({ map: textures.signs.grammaSign, transparent: true })
  );
  gramma.position.set(82.0, 12.1, 56.1);
  bhGroup.add(gramma);

  const posterBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(10.5, 2.6),
    new THREE.MeshStandardMaterial({
      map: textures.signs.posterBoard,
      emissiveMap: textures.signs.posterBoard,
      emissive: '#ffffff',
      emissiveIntensity: 0.18,
      roughness: 0.35,
    })
  );
  posterBoard.position.set(83.0, 5.2, 55.6);
  bhGroup.add(posterBoard);

  // 루버 환기 밴드 & 방향 사인 ("↑ 하늘연극장 / → 영화관")
  const louverBand = new THREE.Mesh(new THREE.BoxGeometry(10.2, 1.8, 0.3), louverMat);
  louverBand.position.set(83.0, 8.6, 55.7);
  bhGroup.add(louverBand);

  const dirSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.6),
    new THREE.MeshBasicMaterial({ map: textures.signs.directionSign })
  );
  dirSign.position.set(38.1, 2.9, 56.15);
  bhGroup.add(dirSign);

  // 영화의전당 전면 좌측 벽 로고
  const logoSign = new THREE.Mesh(
    new THREE.PlaneGeometry(14.5, 3.4),
    new THREE.MeshBasicMaterial({ map: textures.signs.cinemaLogo, transparent: true })
  );
  logoSign.position.set(27.0, 8.2, 56.15);
  bhGroup.add(logoSign);

  // 전면 경사 유리 커튼월 (출입구 x=62..70 개방)
  const bhGlassL = new THREE.Mesh(new THREE.BoxGeometry(16, 11.4, 0.6), curtainMat);
  bhGlassL.position.set(54, 5.7, 54.6);
  bhGlassL.rotation.x = -0.10;
  bhGroup.add(bhGlassL);
  const bhGlassR = new THREE.Mesh(new THREE.BoxGeometry(24, 11.4, 0.6), curtainMat);
  bhGlassR.position.set(84, 5.7, 54.6);
  bhGlassR.rotation.x = -0.10;
  bhGroup.add(bhGlassR);
  const bhGlassTop = new THREE.Mesh(new THREE.BoxGeometry(8.5, 7.6, 0.6), curtainMat);
  bhGlassTop.position.set(66, 8.2, 55.0);
  bhGroup.add(bhGlassTop);

  // 비프힐 동측/북측 현무암 벽 (월드 스케일 UV)
  const bhWalls = [
    [97.2, 34, 0.9, 22, 0, 15.2],
    [68, 12.8, 30, 0.9, 0, 12.4],
    [54, 54.8, 8.2, 0.9, 0, 14],
    [84, 54.8, 12.2, 0.9, 0, 14],
  ];
  for (const [cx, cz, hx, hz, minY, maxY] of bhWalls) {
    if (cz <= 50) {
      const w = hx * 2, h = maxY - minY, d = hz * 2;
      const m = new THREE.Mesh(setBoxWorldUV(new THREE.BoxGeometry(w, h, d), w, h, d, 8, 8), basaltMat);
      m.position.set(cx, (minY + maxY) * 0.5, cz);
      m.castShadow = true;
      bhGroup.add(m);
    }
    registerBoxCollider(cx, cz, hx, hz, minY, maxY, 0, 'biffHillWall');
  }
  group.add(bhGroup);

  // =========================================================================
  // 6) 스파이럴 브리지 & 공중 구름다리 (다크 그래파이트 패널 데크 + 유리 난간 + V-케이블!)
  // =========================================================================
  const sbGroup = new THREE.Group();
  sbGroup.name = 'spiralBridge';

  const sbPoints = [
    new THREE.Vector3(-42, 8.6, 12),
    new THREE.Vector3(-27, 9.2, 16.5),
    new THREE.Vector3(-9, 9.8, 9.5),
    new THREE.Vector3(6, 10.4, -5),
    new THREE.Vector3(14, 11.2, -26),
  ];
  const sbLoopPoints = [
    new THREE.Vector3(-42, 8.6, 12),
    new THREE.Vector3(-48, 9.0, -4),
    new THREE.Vector3(-39, 9.6, -21),
    new THREE.Vector3(-20, 10.1, -24),
    new THREE.Vector3(14, 11.2, -26),
  ];
  const skyBridgePts = [
    new THREE.Vector3(-12, 9.7, 10),
    new THREE.Vector3(4, 10.0, 22),
    new THREE.Vector3(24, 10.4, 30),
    new THREE.Vector3(44, 10.6, 26),
  ];

  function buildBridgeDeck(pts, registerKey) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const width = 4.6;
    const thick = 1.65;
    const segs = 48;

    const pos = [], uvs = [], idx = [];
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = curve.getPoint(t);
      const tan = curve.getTangent(t);
      const right = new THREE.Vector3().crossVectors(tan, up).normalize();
      const hw = width * 0.5;

      const tl = p.clone().addScaledVector(right, -hw);
      const tr = p.clone().addScaledVector(right, hw);
      const bl = tl.clone().add(new THREE.Vector3(0, -thick, 0));
      const brP = tr.clone().add(new THREE.Vector3(0, -thick, 0));

      for (const v of [tl, tr, brP, bl]) pos.push(v.x, v.y, v.z);
      uvs.push(t * 10, 0, t * 10, 1, t * 10, 1, t * 10, 0);
      if (i < segs) {
        const b = i * 4, n = b + 4;
        idx.push(b, n, b + 1, b + 1, n, n + 1);           // 상판
        idx.push(b + 1, n + 1, b + 2, b + 2, n + 1, n + 2); // 우측 파시아
        idx.push(b + 2, n + 2, b + 3, b + 3, n + 2, n + 3); // 하판 소핏
        idx.push(b + 3, n + 3, b, b, n + 3, n);           // 좌측 파시아
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const deck = new THREE.Mesh(geo, fasciaMat);
    deck.castShadow = true;
    deck.receiveShadow = true;
    sbGroup.add(deck);

    // 난간 (상부 화이트 핸드레일 + 중단 바 + 반투명 유리 패러핏)
    for (const side of [-1, 1]) {
      const rpTop = [];
      const rpMid = [];
      for (let i = 0; i <= 28; i++) {
        const p = curve.getPoint(i / 28);
        const tan = curve.getTangent(i / 28);
        const right = new THREE.Vector3().crossVectors(tan, up).normalize();
        const base = p.clone().addScaledVector(right, side * (width * 0.48));
        rpTop.push(base.clone().add(new THREE.Vector3(0, 1.18, 0)));
        rpMid.push(base.clone().add(new THREE.Vector3(0, 0.58, 0)));
      }
      sbGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rpTop), 36, 0.06, 6, false), whiteStructMat));
      sbGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rpMid), 36, 0.035, 6, false), trimAlumMat));
    }

    // 빅루프/스몰루프 하부까지 연결되는 사선 V형 현수 텐션 케이블!
    for (let i = 4; i < segs - 2; i += 6) {
      const t = i / segs;
      const p = curve.getPoint(t);
      const topY = p.x < 11 ? getBigRoofBottomY(p.x, p.z) : getSmallRoofY(p.x, p.z) - 1.8;
      for (const offset of [-1.8, 1.8]) {
        const anchorTop = new THREE.Vector3(p.x + offset, topY, p.z + (i % 2 === 0 ? -0.9 : 0.9));
        const anchorBot = new THREE.Vector3(p.x, p.y - 0.8, p.z);
        const dir = new THREE.Vector3().subVectors(anchorTop, anchorBot);
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, dir.length(), 4), cableMat);
        rod.position.copy(anchorBot).addScaledVector(dir, 0.5);
        rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
        sbGroup.add(rod);
      }
    }

    // 보행 가능 바닥 등록
    const ptsLookup = [];
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (let i = 0; i <= 80; i++) {
      const p = curve.getPoint(i / 80);
      ptsLookup.push(p);
      minX = Math.min(minX, p.x - 3.5); maxX = Math.max(maxX, p.x + 3.5);
      minZ = Math.min(minZ, p.z - 3.5); maxZ = Math.max(maxZ, p.z + 3.5);
    }
    registerFloorSurface(
      registerKey,
      { minX, maxX, minZ, maxZ },
      (x, z) => {
        let bestD = 999, bestY = null;
        for (let i = 0; i < ptsLookup.length; i++) {
          const p = ptsLookup[i];
          const d = Math.hypot(x - p.x, z - p.z);
          if (d < 2.8 && d < bestD) {
            bestD = d;
            bestY = p.y;
          }
        }
        return bestY;
      },
      'metal'
    );
    return curve;
  }

  buildBridgeDeck(sbPoints, 'spiralMain');
  buildBridgeDeck(sbLoopPoints, 'spiralBack');
  buildBridgeDeck(skyBridgePts, 'skyBridge');

  group.add(sbGroup);
  scene.add(group);

  function setTimeOfDay(mode) {
    for (const item of nightMats) {
      item.mat.emissiveIntensity = item[mode] ?? item.day;
    }
    slitMat.emissiveIntensity = mode === 'night' ? 1.15 : mode === 'dusk' ? 0.58 : 0.14;
    blueBanner.material.emissiveIntensity = mode === 'night' ? 1.1 : mode === 'dusk' ? 0.72 : 0.35;
    posterBoard.material.emissiveIntensity = mode === 'night' ? 0.65 : mode === 'dusk' ? 0.38 : 0.16;
  }

  return {
    group,
    bigRoofLedMesh,
    smallRoofLedMesh,
    fasciaMat,
    getBigRoofBottomY,
    getSmallRoofY,
    setTimeOfDay,
  };
}
