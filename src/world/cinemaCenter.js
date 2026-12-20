import * as THREE from 'three';
import { WORLD_CONFIG } from '../data/tourSpots.js';
import {
  registerBoxCollider,
  registerCylinderCollider,
  registerFloorSurface,
} from '../player/collision.js';

/**
 * 부산 영화의전당 핵심 해체주의 건축물 모듈
 * 첨부 사진 1~8의 조형·비례·재질 충실 구현:
 * - 더블콘 (DOUBLE CONE): 경사 유리/콘크리트 기단, 간판, 비대칭 은빛 링, 대각선 격자 강재 트러스 드럼
 * - 빅루프 (Big Roof): 162.5m × 60.8m, 85m 캔틸레버, 중앙 원형 채광 오목부, 날카로운 은빛 쐐기 엣지,
 *   세로 슬릿 루버/창문, 텐션 케이블, 분리된 bigRoofLedMesh + 격자 프레임 그리드
 * - 스몰루프 (Small Roof): 110m × 65.8m, 골판형 금속 지붕 + 초대형 BIFF 레터링, 글레이징 채광 척추,
 *   삼각/다이아몬드 스페이스프레임 트러스 + 분리된 smallRoofLedMesh
 * - 시네마운틴 (Cine Mountain, 9층): 현무암 캔틸레버 상부 박스, 경사 유리 커튼월, 돌출 백색 계단/발코니 박스
 * - 비프힐 (BIFF Hill, 4층): 사선 현무암 매스, 전면 경사 유리벽, 영화의전당 리본 로고, 백색 사선 기둥
 * - 스파이럴 브리지 & 공중 구름다리: 더블콘 회전 곡선 데크, 다크 브론즈/실버 패널, 유리 난간, 보행 가능 바닥
 */

export function createCinemaCenter(scene, textures) {
  const group = new THREE.Group();
  group.name = 'busanCinemaCenter';

  const br = WORLD_CONFIG.bigRoof;
  const sr = WORLD_CONFIG.smallRoof;
  const dc = WORLD_CONFIG.doubleCone;
  const cm = WORLD_CONFIG.cineMountain;
  const bh = WORLD_CONFIG.biffHill;

  // 공통 PBR 머티리얼
  const basaltMat = new THREE.MeshStandardMaterial({
    map: textures.basalt.map.clone(),
    bumpMap: textures.basalt.bumpMap.clone(),
    bumpScale: 0.08,
    roughnessMap: textures.basalt.roughnessMap.clone(),
    roughness: 0.86,
    metalness: 0.08,
  });
  basaltMat.map.repeat.set(4, 3);
  basaltMat.bumpMap.repeat.set(4, 3);
  basaltMat.roughnessMap.repeat.set(4, 3);

  const basaltDarkMat = basaltMat.clone();
  basaltDarkMat.color.set('#3d4248');

  const alumMat = new THREE.MeshStandardMaterial({
    map: textures.aluminum.map.clone(),
    bumpMap: textures.aluminum.bumpMap.clone(),
    bumpScale: 0.04,
    roughnessMap: textures.aluminum.roughnessMap.clone(),
    metalnessMap: textures.aluminum.metalnessMap.clone(),
    metalness: 0.82,
    roughness: 0.28,
    side: THREE.DoubleSide,
  });
  alumMat.map.repeat.set(8, 3);
  alumMat.bumpMap.repeat.set(8, 3);
  alumMat.roughnessMap.repeat.set(8, 3);
  alumMat.metalnessMap.repeat.set(8, 3);

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: '#46413e',
    metalness: 0.68,
    roughness: 0.36,
  });

  const concreteMat = new THREE.MeshStandardMaterial({
    map: textures.concrete.map.clone(),
    bumpMap: textures.concrete.bumpMap.clone(),
    bumpScale: 0.04,
    roughness: 0.88,
  });
  concreteMat.map.repeat.set(3, 2);
  concreteMat.bumpMap.repeat.set(3, 2);

  const curtainMat = new THREE.MeshPhysicalMaterial({
    map: textures.curtainWall.map.clone(),
    emissive: '#ffd59c',
    emissiveMap: textures.curtainWall.emissiveMap.clone(),
    emissiveIntensity: 0.14,
    roughnessMap: textures.curtainWall.roughnessMap.clone(),
    metalness: 0.45,
    roughness: 0.14,
    transparent: true,
    opacity: 0.88,
  });
  curtainMat.map.repeat.set(4, 2);
  curtainMat.emissiveMap.repeat.set(4, 2);

  const glassClearMat = new THREE.MeshPhysicalMaterial({
    color: '#9ec5df',
    metalness: 0.1,
    roughness: 0.06,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
  });

  const trussMat = new THREE.MeshStandardMaterial({
    color: '#7a8391',
    metalness: 0.78,
    roughness: 0.32,
  });

  const cableMat = new THREE.MeshStandardMaterial({
    color: '#dce4ee',
    metalness: 0.82,
    roughness: 0.25,
  });

  const nightMats = [
    { mat: curtainMat, day: 0.12, dusk: 0.55, night: 0.95 },
  ];

  // =========================================================================
  // 1) 빅루프 (BIG ROOF) — 162.5m × 60.8m, 더블콘 기준 -X 방향 85m 캔틸레버
  // =========================================================================
  const bigRoofGroup = new THREE.Group();
  bigRoofGroup.name = 'bigRoof';

  const brLen = br.maxX - br.minX; // 162.5m
  const brWid = br.maxZ - br.minZ; // 60.8m
  const brCX = (br.minX + br.maxX) * 0.5;
  const brCZ = (br.minZ + br.maxZ) * 0.5;

  // 상단 평면 (중앙 원형 채광 오목 개구부 포함 — 사진 1!)
  const topShape = new THREE.Shape();
  topShape.moveTo(br.minX, br.minZ);
  topShape.lineTo(br.maxX, br.minZ);
  topShape.lineTo(br.maxX, br.maxZ);
  topShape.lineTo(br.minX, br.maxZ);
  topShape.closePath();

  const hole = new THREE.Path();
  hole.absarc(br.skylightX, br.skylightZ, br.skylightRadius, 0, Math.PI * 2, true);
  topShape.holes.push(hole);

  const topDeckGeo = new THREE.ShapeGeometry(topShape, 40);
  // ShapeGeometry sits in XY -> rotateX(-PI/2) puts shape Y into -Z, so negate Z carefully
  // Easier: build manually with exact XZ transform
  const posT = topDeckGeo.attributes.position;
  for (let i = 0; i < posT.count; i++) {
    const sx = posT.getX(i);
    const sz = posT.getY(i);
    posT.setXYZ(i, sx, br.topY, sz);
  }
  topDeckGeo.computeVertexNormals();
  const topDeck = new THREE.Mesh(topDeckGeo, alumMat);
  topDeck.castShadow = true;
  topDeck.receiveShadow = true;
  bigRoofGroup.add(topDeck);

  // 원형 오목 채광 웰(Well) 벽 + 채광 유리 바닥 (사진 1 빅루프 상단 구멍!)
  const wellWall = new THREE.Mesh(
    new THREE.CylinderGeometry(br.skylightRadius, br.skylightRadius - 2.6, 3.8, 40, 1, true),
    alumMat
  );
  wellWall.position.set(br.skylightX, br.topY - 1.9, br.skylightZ);
  bigRoofGroup.add(wellWall);

  const skylightGlass = new THREE.Mesh(
    new THREE.CircleGeometry(br.skylightRadius - 2.5, 40),
    new THREE.MeshPhysicalMaterial({
      color: '#6d9ec0', metalness: 0.25, roughness: 0.12, transparent: true, opacity: 0.72, side: THREE.DoubleSide,
    })
  );
  skylightGlass.rotation.x = -Math.PI / 2;
  skylightGlass.position.set(br.skylightX, br.topY - 3.6, br.skylightZ);
  bigRoofGroup.add(skylightGlass);

  // 하부 곡면(underside) 높이 함수 — 더블콘 목부분(14.8m)에서 외곽 엣지(25.2m)로 유선형 상승!
  function getBigRoofBottomY(x, z) {
    const dx = (x - dc.x) / 68;
    const dz = (z - dc.z) / 34;
    const r = Math.min(1.5, Math.hypot(dx, dz));
    const funnel = Math.pow(Math.min(1, r / 1.15), 0.72);
    // -X 끝단은 더 날카롭고 드라마틱하게 치솟음 (사진 2!)
    const prowLift = x < dc.x ? Math.pow(Math.min(1, (dc.x - x) / 85), 1.4) * 3.8 : 0;
    return 14.2 + funnel * 8.6 + prowLift;
  }

  // 빅루프 LED 미디어 패널 메쉬 (bigRoofLedMesh — 4단계 셰이더 바인딩용 별도 UV 메쉬!)
  const ledSegX = 64, ledSegZ = 28;
  const ledGeo = new THREE.PlaneGeometry(brLen - 0.6, brWid - 0.6, ledSegX, ledSegZ);
  const lp = ledGeo.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const lx = brCX + lp.getX(i);
    const lz = brCZ + lp.getY(i);
    const ly = getBigRoofBottomY(lx, lz);
    lp.setXYZ(i, lx, ly, lz);
  }
  ledGeo.computeVertexNormals();
  // Flip winding so underside faces DOWN (-Y) nicely (DoubleSide also enabled by LED shader)
  const bigRoofLedMesh = new THREE.Mesh(
    ledGeo,
    new THREE.MeshStandardMaterial({ color: '#1b3554', side: THREE.DoubleSide })
  );
  bigRoofLedMesh.name = 'bigRoofLedMesh';
  bigRoofGroup.add(bigRoofLedMesh);

  // LED 하부 격자 구조 프레임 리브 (사진 5 해바라기 천장의 어두운 격자 그리드!)
  const ribLines = [];
  for (let i = 0; i <= 16; i++) {
    const fx = br.minX + 0.5 + (i / 16) * (brLen - 1);
    for (let j = 0; j < 18; j++) {
      const z0 = br.minZ + 0.5 + (j / 18) * (brWid - 1);
      const z1 = br.minZ + 0.5 + ((j + 1) / 18) * (brWid - 1);
      ribLines.push(fx, getBigRoofBottomY(fx, z0) - 0.08, z0, fx, getBigRoofBottomY(fx, z1) - 0.08, z1);
    }
  }
  for (let j = 0; j <= 8; j++) {
    const fz = br.minZ + 0.5 + (j / 8) * (brWid - 1);
    for (let i = 0; i < 32; i++) {
      const x0 = br.minX + 0.5 + (i / 32) * (brLen - 1);
      const x1 = br.minX + 0.5 + ((i + 1) / 32) * (brLen - 1);
      ribLines.push(x0, getBigRoofBottomY(x0, fz) - 0.08, fz, x1, getBigRoofBottomY(x1, fz) - 0.08, fz);
    }
  }
  const ribGeo = new THREE.BufferGeometry();
  ribGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribLines, 3));
  const ribMesh = new THREE.LineSegments(
    ribGeo,
    new THREE.LineBasicMaterial({ color: '#1b2029', transparent: true, opacity: 0.72 })
  );
  bigRoofGroup.add(ribMesh);

  // 빅루프 외곽 테이퍼드 은빛 알루미늄 사선 쐐기 엣지(Fascia) 4면 (사진 2 날카로운 엣지!)
  function addRoofFascia(x0, z0, x1, z1, segs = 28) {
    const pos = [];
    const uv = [];
    const idx = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      const botY = getBigRoofBottomY(x, z);
      // 엣지가 살짝 바깥으로 기울어지는 쐐기 조형
      pos.push(x, br.topY, z);
      pos.push(x, botY, z);
      uv.push(t * 10, 1, t * 10, 0);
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
    const m = new THREE.Mesh(g, alumMat);
    m.castShadow = true;
    m.receiveShadow = true;
    bigRoofGroup.add(m);
  }
  addRoofFascia(br.minX, br.maxZ, br.maxX, br.maxZ); // 전면 (+Z)
  addRoofFascia(br.maxX, br.minZ, br.minX, br.minZ); // 후면 (-Z)
  addRoofFascia(br.minX, br.minZ, br.minX, br.maxZ, 14); // 서측 끝단 (-X 캔틸레버 팁!)
  addRoofFascia(br.maxX, br.maxZ, br.maxX, br.minZ, 14); // 동측 (+X)

  // 사진 2 디테일: 전면 쐐기부에 세로 슬릿 창문 & 측면 루버 밴드
  const slitMat = new THREE.MeshStandardMaterial({
    color: '#101d2b', emissive: '#6aa4db', emissiveIntensity: 0.25, metalness: 0.8, roughness: 0.15,
  });
  for (const sx of [-78, -62]) {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.3, 0.4), slitMat);
    slit.position.set(sx, 25.0, br.maxZ + 0.12);
    bigRoofGroup.add(slit);
  }
  for (const sz of [-18, 2]) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.4, 3.6), slitMat);
    vent.position.set(br.minX - 0.12, 26.6, sz);
    bigRoofGroup.add(vent);
  }

  group.add(bigRoofGroup);

  // =========================================================================
  // 2) 더블콘 (DOUBLE CONE) — 빅루프 단일 지지 코어 (사진 3 충실 재현!)
  // =========================================================================
  const dcGroup = new THREE.Group();
  dcGroup.position.set(dc.x, 0, dc.z);
  dcGroup.name = 'doubleCone';

  // 하부 경사진 유리/콘크리트 원뿔대 기단 (출입구 개방형: 280도 세그먼트로 분리해 안으로 걸어 입장!)
  const baseH = 6.2;
  const baseGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(9.6, dc.baseR, baseH, 24, 1, true, 0.34, Math.PI * 2 - 0.68),
    new THREE.MeshPhysicalMaterial({
      color: '#4f7087', roughness: 0.1, metalness: 0.28, transparent: true, opacity: 0.56,
      emissive: '#ffcf86', emissiveIntensity: 0.22, side: THREE.DoubleSide,
    })
  );
  baseGlass.position.y = baseH / 2;
  dcGroup.add(baseGlass);
  nightMats.push({ mat: baseGlass.material, day: 0.16, dusk: 0.65, night: 1.05 });

  // 기단 콘크리트 경사 버팀 갈비(Mullion/Ribs) + 출입구 캐노피 프레임
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    // 정면 출입구(a ≈ 0, +Z 방향)는 넓게 비움
    if (Math.abs(Math.sin(a)) < 0.34 && Math.cos(a) > 0.6) continue;
    const pBot = new THREE.Vector3(Math.sin(a) * dc.baseR, 0, Math.cos(a) * dc.baseR);
    const pTop = new THREE.Vector3(Math.sin(a) * 9.6, baseH, Math.cos(a) * 9.6);
    const dir = new THREE.Vector3().subVectors(pTop, pBot);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.65, dir.length(), 0.72), concreteMat);
    rib.position.copy(pBot).addScaledVector(dir, 0.5);
    rib.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    rib.castShadow = true;
    dcGroup.add(rib);
  }

  // 정면 출입구 좌우 콘크리트 포털 + "더블콘 DOUBLE CONE" 화이트 입체 간판!
  const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.4, 2.2), concreteMat);
  doorFrameTop.position.set(0, 4.9, 10.6);
  dcGroup.add(doorFrameTop);
  for (const sx of [-4.4, 4.4]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 5.4, 2.2), concreteMat);
    jamb.position.set(sx, 2.7, 11.2);
    jamb.rotation.x = -0.3;
    jamb.castShadow = true;
    dcGroup.add(jamb);
  }
  const dcSign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 2.1),
    new THREE.MeshBasicMaterial({ map: textures.signs.doubleCone, transparent: true })
  );
  dcSign.position.set(-0.2, 5.05, 11.75);
  dcGroup.add(dcSign);

  // 중간부: 비대칭으로 겹쳐진 은빛 브러시드 알루미늄 링 (사진 3!)
  const ring1 = new THREE.Mesh(new THREE.CylinderGeometry(16.8, 13.8, 2.2, 32, 1, true), alumMat);
  ring1.position.set(-0.6, 7.6, 0.5);
  ring1.castShadow = true;
  dcGroup.add(ring1);

  const ring1Bot = new THREE.Mesh(new THREE.RingGeometry(9.2, 13.8, 32), alumMat);
  ring1Bot.rotation.x = Math.PI / 2;
  ring1Bot.position.set(-0.6, 6.5, 0.5);
  dcGroup.add(ring1Bot);

  const ring2 = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 14.5, 1.9, 32, 1, true), alumMat);
  ring2.position.set(1.2, 9.2, -0.8);
  ring2.castShadow = true;
  dcGroup.add(ring2);

  // 노출 대각선 격자형 강재 트러스 드럼 (Lattice Truss Drum — 사진 3 하이라이트!)
  const drumH = 6.2;
  const drumY0 = 8.4;
  const drumR0 = 10.6;
  const drumR1 = 13.4;
  const nStruts = 20;
  for (let i = 0; i < nStruts; i++) {
    const a0 = (i / nStruts) * Math.PI * 2;
    const a1 = ((i + 1.8) / nStruts) * Math.PI * 2;
    const a2 = ((i - 1.8) / nStruts) * Math.PI * 2;
    for (const targetA of [a1, a2]) {
      const p0 = new THREE.Vector3(Math.sin(a0) * drumR0, drumY0, Math.cos(a0) * drumR0);
      const p1 = new THREE.Vector3(Math.sin(targetA) * drumR1, drumY0 + drumH, Math.cos(targetA) * drumR1);
      const dir = new THREE.Vector3().subVectors(p1, p0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, dir.length(), 0.32), trussMat);
      bar.position.copy(p0).addScaledVector(dir, 0.5);
      bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      dcGroup.add(bar);
    }
  }
  // 내부 코어 유리벽 (트러스 드럼 안쪽)
  const coreGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(10.0, 9.0, drumH, 24, 1, true),
    curtainMat
  );
  coreGlass.position.y = drumY0 + drumH / 2;
  dcGroup.add(coreGlass);

  // 상단 원뿔형 곡면 확장(Throat) — 빅루프 하부 곡면과 유기적으로 융합
  const throat = new THREE.Mesh(
    new THREE.CylinderGeometry(24.5, 12.6, 5.2, 32, 1, true),
    alumMat
  );
  throat.position.y = 14.5 + 1.2;
  throat.castShadow = true;
  dcGroup.add(throat);

  // 더블콘 중앙 원통 코어(엘리베이터/구조축)
  const dcShaft = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 16, 16), concreteMat);
  dcShaft.position.set(0, 8, -3.5);
  dcGroup.add(dcShaft);
  registerCylinderCollider(dc.x, dc.z - 3.5, 2.5, 0, 16, 'dcShaft');

  // 더블콘 기단 외벽 충돌체 — 출입구(+Z) 약 7.2m 넓이를 열어 자연스럽게 입장!
  const dcCols = 14;
  for (let i = 0; i < dcCols; i++) {
    const a = (i / dcCols) * Math.PI * 2;
    if (Math.abs(Math.sin(a)) < 0.32 && Math.cos(a) > 0.72) continue;
    registerCylinderCollider(
      dc.x + Math.sin(a) * 11.4,
      dc.z + Math.cos(a) * 11.4,
      1.6,
      0,
      6.4,
      'doubleConeWall'
    );
  }

  group.add(dcGroup);

  // =========================================================================
  // 3) 스몰루프 (SMALL ROOF) — 110m × 65.8m + 초대형 BIFF + 스페이스프레임 트러스
  // =========================================================================
  const srGroup = new THREE.Group();
  srGroup.name = 'smallRoof';

  const srW = sr.maxX - sr.minX; // 65.8m
  const srL = sr.maxZ - sr.minZ; // 110m
  const srCX = (sr.minX + sr.maxX) * 0.5;
  const srCZ = (sr.minZ + sr.maxZ) * 0.5;
  const srSlopeAngle = Math.atan2(sr.rearY - sr.frontY, srL); // ~0.206 rad (~11.8 deg)
  const srHypot = Math.hypot(srL, sr.rearY - sr.frontY);

  const srTopMat = new THREE.MeshStandardMaterial({
    map: textures.smallRoofBiff.map,
    bumpMap: textures.smallRoofBiff.bumpMap,
    bumpScale: 0.08,
    roughnessMap: textures.smallRoofBiff.roughnessMap,
    metalness: 0.55,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });

  const srCenterY = (sr.rearY + sr.frontY) * 0.5;
  const srTop = new THREE.Mesh(new THREE.PlaneGeometry(srW, srHypot), srTopMat);
  srTop.position.set(srCX, srCenterY + 0.9, srCZ);
  srTop.rotation.set(-Math.PI / 2 + srSlopeAngle, 0, 0);
  srTop.castShadow = true;
  srTop.receiveShadow = true;
  srGroup.add(srTop);

  // 스몰루프 하단 반투명 폴리카보네이트 LED/백라이트 패널 (smallRoofLedMesh — 사진 6!)
  const srLedGeo = new THREE.PlaneGeometry(srW - 0.6, srHypot - 0.6, 20, 28);
  const smallRoofLedMesh = new THREE.Mesh(
    srLedGeo,
    new THREE.MeshStandardMaterial({ color: '#4c386e', side: THREE.DoubleSide })
  );
  smallRoofLedMesh.name = 'smallRoofLedMesh';
  smallRoofLedMesh.position.set(srCX, srCenterY - 0.9, srCZ);
  smallRoofLedMesh.rotation.set(Math.PI / 2 + srSlopeAngle, 0, 0);
  srGroup.add(smallRoofLedMesh);

  // 삼각/다이아몬드 강재 스페이스프레임 트러스 (사진 6 핵심 디테일!)
  const sfVerts = [];
  const sfCols = 10, sfRows = 16;
  const srPoint = (u, v, dy) => {
    const x = sr.minX + u * srW;
    const z = sr.minZ + v * srL;
    const y = sr.rearY + (sr.frontY - sr.rearY) * v + dy;
    return [x, y, z];
  };
  for (let r = 0; r <= sfRows; r++) {
    for (let c = 0; c <= sfCols; c++) {
      const u = c / sfCols, v = r / sfRows;
      const pTop = srPoint(u, v, -0.95);
      const pBot = srPoint(u, v, -2.55);
      if (c < sfCols) {
        const pRightB = srPoint((c + 1) / sfCols, v, -2.55);
        sfVerts.push(...pBot, ...pRightB);
        sfVerts.push(...pTop, ...pRightB);
      }
      if (r < sfRows) {
        const pDownB = srPoint(u, (r + 1) / sfRows, -2.55);
        sfVerts.push(...pBot, ...pDownB);
        sfVerts.push(...pTop, ...pDownB);
      }
      if (c < sfCols && r < sfRows) {
        const pDiag = srPoint((c + 1) / sfCols, (r + 1) / sfRows, -2.55);
        sfVerts.push(...pBot, ...pDiag);
        sfVerts.push(...pTop, ...pDiag);
      }
    }
  }
  const sfGeo = new THREE.BufferGeometry();
  sfGeo.setAttribute('position', new THREE.Float32BufferAttribute(sfVerts, 3));
  const spaceFrame = new THREE.LineSegments(
    sfGeo,
    new THREE.LineBasicMaterial({ color: '#1b1d24', transparent: true, opacity: 0.9 })
  );
  srGroup.add(spaceFrame);

  // 스몰루프 전면/측면 테두리 알루미늄 엣지 프레임
  const srRimMat = alumMat.clone();
  for (const sideX of [sr.minX, sr.maxX]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, srHypot), srRimMat);
    beam.position.set(sideX, srCenterY, srCZ);
    beam.rotation.x = srSlopeAngle;
    beam.castShadow = true;
    srGroup.add(beam);
  }
  const frontFascia = new THREE.Mesh(new THREE.BoxGeometry(srW + 1, 2.0, 0.9), srRimMat);
  frontFascia.position.set(srCX, sr.frontY, sr.maxZ);
  srGroup.add(frontFascia);
  const rearFascia = new THREE.Mesh(new THREE.BoxGeometry(srW + 1, 2.0, 0.9), srRimMat);
  rearFascia.position.set(srCX, sr.rearY, sr.minZ);
  srGroup.add(rearFascia);

  // 빅루프·스몰루프 사이 경계 채광 글레이징 스파인(Skylight Seam Strip — 사진 1 중앙 유리 띠!)
  const seamGlass = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 6.2, srL * 0.85),
    glassClearMat
  );
  seamGlass.position.set(sr.minX + 1.2, 30.5, -2);
  seamGlass.rotation.x = srSlopeAngle * 0.65;
  srGroup.add(seamGlass);

  // 스몰루프 백색 사선 지지 기둥 (사진 1 비프힐 위쪽 백색 대각 스트럿!)
  const strutWhite = new THREE.MeshStandardMaterial({ color: '#e6edf4', metalness: 0.45, roughness: 0.35 });
  const struts = [
    [[26, 15.5, 42], [18, 22.8, 48]],
    [[64, 15.5, 42], [72, 22.2, 48]],
    [[44, 16.5, 22], [44, 24.5, 22]],
    [[72, 16.5, -10], [72, 32.0, -10]],
  ];
  for (const [p0a, p1a] of struts) {
    const p0 = new THREE.Vector3(...p0a), p1 = new THREE.Vector3(...p1a);
    const dir = new THREE.Vector3().subVectors(p1, p0);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, dir.length(), 8), strutWhite);
    col.position.copy(p0).addScaledVector(dir, 0.5);
    col.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    col.castShadow = true;
    srGroup.add(col);
  }
  group.add(srGroup);

  // =========================================================================
  // 4) 시네마운틴 (CINE MOUNTAIN, 지상 9층 — 사진 4 후면 구도 충실 반영!)
  // =========================================================================
  const cmGroup = new THREE.Group();
  cmGroup.name = 'cineMountain';

  // 상부 거대한 어두운 현무암 캔틸레버 박스 매스 (y = 26m ~ 43m)
  const topBox = new THREE.Mesh(new THREE.BoxGeometry(74, 17, 46), basaltDarkMat);
  topBox.position.set(52, 34.5, -53);
  topBox.castShadow = true;
  topBox.receiveShadow = true;
  cmGroup.add(topBox);

  // 하부 양쪽 경사진 현무암 버팀벽 (사진 4 좌측 버팀벽)
  const buttressGeo = new THREE.BoxGeometry(18, 18, 42);
  const bLeft = new THREE.Mesh(buttressGeo, basaltMat);
  bLeft.position.set(76, 8.8, -51);
  bLeft.rotation.x = 0.24;
  bLeft.castShadow = true;
  cmGroup.add(bLeft);

  // 하부 사다리꼴 경사 청회색 유리 커튼월 (후면 -Z facing!)
  const slopeGlass = new THREE.Mesh(new THREE.PlaneGeometry(54, 18.5), curtainMat);
  slopeGlass.position.set(47, 7.6, -71);
  slopeGlass.rotation.set(Math.PI * 0.16, Math.PI, 0);
  cmGroup.add(slopeGlass);

  // 중간층 투명 유리 로비 커튼월 (14m ~ 26m)
  const midLobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(62, 13, 38), curtainMat);
  midLobbyGlass.position.set(50, 19.5, -53);
  cmGroup.add(midLobbyGlass);

  // 백색 조형 돌출 계단/발코니 박스 (사진 4 유리벽 중앙에서 튀어나온 백색 오브제!)
  const whiteBoxMat = new THREE.MeshStandardMaterial({ color: '#eef2f6', roughness: 0.42, metalness: 0.18 });
  const stairBox = new THREE.Group();
  const sbMain = new THREE.Mesh(new THREE.BoxGeometry(14, 4.2, 12), whiteBoxMat);
  sbMain.position.set(34, 19.2, -73);
  stairBox.add(sbMain);
  const sbArm = new THREE.Mesh(new THREE.BoxGeometry(16, 2.8, 5), whiteBoxMat);
  sbArm.position.set(25, 16.5, -75);
  sbArm.rotation.z = 0.36;
  stairBox.add(sbArm);
  cmGroup.add(stairBox);

  // 시네마운틴 지상부 외벽 (로비 출입구 +Z/-Z 개방형 -> interiors.js가 내부 홀 채움!)
  const cmWalls = [
    // 서측 벽 (x=16)
    [16.8, -53, 0.9, 25, 0, 26],
    // 동측 벽 (x=84)
    [83.2, -53, 0.9, 25, 0, 26],
    // 후면 벽 좌/우 분리 (-Z 출입구 x=44..52 개방)
    [30, -76.5, 14, 0.9, 0, 16],
    [68, -76.5, 16, 0.9, 0, 16],
    // 전면(야외극장 배면 월 쪽은 outdoorTheater.js에서 24m 스크린 월로 연결, 좌우 분리)
    [66, -28.8, 17, 0.9, 0, 26],
  ];
  for (const [cx, cz, hx, hz, minY, maxY] of cmWalls) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, maxY - minY, hz * 2), basaltMat);
    wall.position.set(cx, (minY + maxY) * 0.5, cz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    cmGroup.add(wall);
    registerBoxCollider(cx, cz, hx, hz, minY, maxY, 0, 'cineMountainWall');
  }
  group.add(cmGroup);

  // =========================================================================
  // 5) 비프힐 (BIFF HILL, 지상 4층 — 사진 1 전면 우측 사선 매스!)
  // =========================================================================
  const bhGroup = new THREE.Group();
  bhGroup.name = 'biffHill';

  // 지붕 상판 & 좌/우 사선 현무암 매스
  const bhTop = new THREE.Mesh(new THREE.BoxGeometry(58, 2.2, 42), basaltMat);
  bhTop.position.set(69, 15.8, 35);
  bhTop.castShadow = true;
  bhGroup.add(bhTop);

  // 좌측 삼각 사선 램프 벽 (사진 1 영화의전당 로고가 붙은 현무암 벽!)
  const slopeShape = new THREE.Shape();
  slopeShape.moveTo(0, 0);
  slopeShape.lineTo(24, 0);
  slopeShape.lineTo(24, 15.5);
  slopeShape.lineTo(14, 15.5);
  slopeShape.closePath();
  const wedgeGeo = new THREE.ExtrudeGeometry(slopeShape, { depth: 42, bevelEnabled: false });
  const bhWedge = new THREE.Mesh(wedgeGeo, basaltMat);
  bhWedge.position.set(22, 0, 14);
  bhWedge.castShadow = true;
  bhWedge.receiveShadow = true;
  bhGroup.add(bhWedge);
  registerBoxCollider(36, 35, 10, 21, 0, 16, 0, 'biffHillWedge');

  // "영화의전당" 화이트 로고 + 컬러풀 리본 엠블럼 (사진 1 정면 좌측 벽!)
  const logoSign = new THREE.Mesh(
    new THREE.PlaneGeometry(16.5, 4.0),
    new THREE.MeshBasicMaterial({ map: textures.signs.cinemaLogo, transparent: true })
  );
  logoSign.position.set(37.5, 12.2, 56.25);
  bhGroup.add(logoSign);

  // 전면 경사 유리 커튼월 (출입구 x=62..70 개방)
  const bhGlassL = new THREE.Mesh(new THREE.BoxGeometry(16, 13.8, 0.6), curtainMat);
  bhGlassL.position.set(54, 6.9, 54.6);
  bhGlassL.rotation.x = -0.14;
  bhGroup.add(bhGlassL);
  const bhGlassR = new THREE.Mesh(new THREE.BoxGeometry(24, 13.8, 0.6), curtainMat);
  bhGlassR.position.set(84, 6.9, 54.6);
  bhGlassR.rotation.x = -0.14;
  bhGroup.add(bhGlassR);
  // 중앙 상단 유리 리본(문 위)
  const bhGlassTop = new THREE.Mesh(new THREE.BoxGeometry(8.5, 9.2, 0.6), curtainMat);
  bhGlassTop.position.set(66, 9.8, 55.2);
  bhGroup.add(bhGlassTop);

  // 비프힐 동측·북측 외벽 콜라이더 (정면 출입문 개방)
  const bhWalls = [
    [97.2, 35, 0.9, 21, 0, 16],
    [70, 14.8, 28, 0.9, 0, 16],
    [54, 54.8, 8.2, 0.9, 0, 14],
    [84, 54.8, 12.2, 0.9, 0, 14],
  ];
  for (const [cx, cz, hx, hz, minY, maxY] of bhWalls) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, maxY - minY, hz * 2), basaltMat);
    w.position.set(cx, (minY + maxY) * 0.5, cz);
    w.castShadow = true;
    if (cz > 50) continue; // 전면 유리벽과 겹치지 않게 콜라이더만 등록
    bhGroup.add(w);
  }
  for (const [cx, cz, hx, hz, minY, maxY] of bhWalls) {
    registerBoxCollider(cx, cz, hx, hz, minY, maxY, 0, 'biffHillWall');
  }
  group.add(bhGroup);

  // =========================================================================
  // 6) 스파이럴 브리지 & 공중 구름다리 (사진 3, 6!)
  // =========================================================================
  const sbGroup = new THREE.Group();
  sbGroup.name = 'spiralBridge';

  // 더블콘을 휘감아 시네마운틴 & 비프힐 쪽으로 연결되는 곡선 슬래브
  const sbPoints = [
    new THREE.Vector3(-42, 8.6, 12),   // 서측 곡선 전망부
    new THREE.Vector3(-27, 9.2, 16.5), // 전면 곡선(사진 3)
    new THREE.Vector3(-9, 9.8, 9.5),   // 동측 접근부
    new THREE.Vector3(6, 10.4, -5),    // 야외극장 좌측 가장자리 통과 (스크린 시야 확보!)
    new THREE.Vector3(14, 11.2, -26),  // 시네마운틴 상층 진입 포털
  ];
  const sbLoopPoints = [
    new THREE.Vector3(-42, 8.6, 12),
    new THREE.Vector3(-48, 9.0, -4),
    new THREE.Vector3(-39, 9.6, -21),
    new THREE.Vector3(-20, 10.1, -24),
    new THREE.Vector3(14, 11.2, -26),
  ];

  // 남측 스카이브리지 (사진 6: 스몰루프 트러스 하부에서 비프힐 쪽으로 우아하게 뻗은 다리)
  const skyBridgePts = [
    new THREE.Vector3(-12, 9.7, 10),
    new THREE.Vector3(4, 10.0, 22),
    new THREE.Vector3(24, 10.4, 30),
    new THREE.Vector3(44, 10.6, 26),
  ];

  function buildBridgeDeck(pts, registerKey) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const width = 4.6;
    const thick = 1.6;
    const segs = 44;

    const pos = [], uvs = [], idx = [];
    const soffitPos = [], soffitUv = [], soffitIdx = [];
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
      uvs.push(t * 14, 0, t * 14, 1, t * 14, 1, t * 14, 0);
      if (i < segs) {
        const b = i * 4, n = b + 4;
        idx.push(b, n, b + 1, b + 1, n, n + 1); // Top walkway
        idx.push(b + 1, n + 1, b + 2, b + 2, n + 1, n + 2); // Right parapet
        idx.push(b + 3, n + 3, b, b, n + 3, n); // Left parapet
      }

      // 하부 실버/크림 소핏 (사진 3!)
      soffitPos.push(brP.x, brP.y - 0.02, brP.z, bl.x, bl.y - 0.02, bl.z);
      soffitUv.push(t * 12, 0, t * 12, 1);
      if (i < segs) {
        const s = i * 2;
        soffitIdx.push(s, s + 2, s + 1, s + 1, s + 2, s + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const deck = new THREE.Mesh(geo, bronzeMat);
    deck.castShadow = true;
    deck.receiveShadow = true;
    sbGroup.add(deck);

    // 실버 외피 패널 띠(사진 6!)
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.Float32BufferAttribute(soffitPos, 3));
    sGeo.setAttribute('uv', new THREE.Float32BufferAttribute(soffitUv, 2));
    sGeo.setIndex(soffitIdx);
    sGeo.computeVertexNormals();
    sbGroup.add(new THREE.Mesh(sGeo, alumMat));

    // 투명 유리 난간
    for (const side of [-1, 1]) {
      const rp = [];
      for (let i = 0; i <= 24; i++) {
        const p = curve.getPoint(i / 24);
        const tan = curve.getTangent(i / 24);
        const right = new THREE.Vector3().crossVectors(tan, up).normalize();
        rp.push(p.clone().addScaledVector(right, side * (width * 0.48)).add(new THREE.Vector3(0, 1.15, 0)));
      }
      const rCurve = new THREE.CatmullRomCurve3(rp);
      sbGroup.add(new THREE.Mesh(new THREE.TubeGeometry(rCurve, 36, 0.06, 6, false), alumMat));
    }

    // 텐션 케이블(행어 로드) — 빅루프/스몰루프 하부까지 수직/사선으로 직결 (사진 2, 3, 6!)
    for (let i = 3; i < segs - 2; i += 6) {
      const t = i / segs;
      const p = curve.getPoint(t);
      const topY = p.x < 12 ? getBigRoofBottomY(p.x, p.z) : 25.0;
      const anchorTop = new THREE.Vector3(p.x + (i % 2 === 0 ? -0.8 : 0.8), topY, p.z);
      const anchorBot = new THREE.Vector3(p.x, p.y - 0.6, p.z);
      const dir = new THREE.Vector3().subVectors(anchorTop, anchorBot);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, dir.length(), 4), cableMat);
      rod.position.copy(anchorBot).addScaledVector(dir, 0.5);
      rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      sbGroup.add(rod);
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
    slitMat.emissiveIntensity = mode === 'night' ? 1.15 : mode === 'dusk' ? 0.65 : 0.2;
  }

  return {
    group,
    bigRoofLedMesh,
    smallRoofLedMesh,
    getBigRoofBottomY,
    setTimeOfDay,
  };
}
