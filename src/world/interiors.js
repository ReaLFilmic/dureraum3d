import * as THREE from 'three';
import { WORLD_CONFIG } from '../data/tourSpots.js';
import { registerBoxCollider, registerIndoorZone } from '../player/collision.js';

/**
 * 실내 진입 가능 공간 구현:
 * - 자동 슬라이딩 유리문 (플레이어 접근 시 부드럽게 열림)
 * - 더블콘 1F 카페 & 홍보관 (원형 테이블, 카운터, 건축 축소모형, 홍보 패널, 1F ↔ 3F 스파이럴 브리지 엘리베이터 E)
 * - 시네마운틴 로비 (노출 콘크리트, 에스컬레이터, 티켓 박스, 영화 포스터 라이트박스,
 *   하늘연극장 841석 / 중극장 413석 / 소극장 212석 포이어 및 존 활성화 내부)
 * - 비프힐 로비 & 영화전문자료실·시네마테크 (컬러 블록 DVD/도서 서가, 열람 테이블, 인디플러스 32석 입구)
 */

function makeDoorSign(title, sub, accent = '#38bdf8') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 12, 128);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 42px "Noto Sans KR", sans-serif';
  ctx.fillText(title, 30, 58);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 22px "Arial", "Noto Sans KR", sans-serif';
  ctx.fillText(sub, 30, 98);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createInteriors(scene, textures) {
  const group = new THREE.Group();
  group.name = 'interiors';

  const slidingDoors = []; // { left, right, center, open: 0, baseX }
  const zoneGroups = {};   // 성능 최적화: 실내 진입 시에만 내부 조명/세부 메쉬 활성화
  const dc = WORLD_CONFIG.doubleCone;

  const concMat = new THREE.MeshStandardMaterial({
    map: textures.concrete.map,
    bumpMap: textures.concrete.bumpMap,
    bumpScale: 0.03,
    roughness: 0.85,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#7a563b', roughness: 0.72 });
  const floorTileMat = new THREE.MeshStandardMaterial({ color: '#393e46', roughness: 0.45, metalness: 0.12 });
  const doorGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#a3d1f0', roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.44,
  });

  function addSlidingDoor(x, y, z, width = 5.2, height = 3.4, rotY = 0) {
    const dg = new THREE.Group();
    dg.position.set(x, y, z);
    dg.rotation.y = rotY;
    const panelW = width * 0.5;
    const left = new THREE.Mesh(new THREE.BoxGeometry(panelW, height, 0.1), doorGlassMat);
    left.position.set(-panelW * 0.5, height * 0.5, 0);
    const right = new THREE.Mesh(new THREE.BoxGeometry(panelW, height, 0.1), doorGlassMat);
    right.position.set(panelW * 0.5, height * 0.5, 0);
    dg.add(left, right);
    group.add(dg);
    slidingDoors.push({
      left, right,
      worldPos: new THREE.Vector3(x, y, z),
      halfW: panelW * 0.5,
      slideDist: panelW * 0.88,
      open: 0,
    });
  }

  // =========================================================================
  // 1) 더블콘 1F 카페 & 홍보관 + 엘리베이터 (1F ↔ 3F 스파이럴 브리지)
  // =========================================================================
  const dcInterior = new THREE.Group();
  dcInterior.position.set(dc.x, 0.04, dc.z);

  const dcFloor = new THREE.Mesh(new THREE.CircleGeometry(11.4, 28), floorTileMat);
  dcFloor.rotation.x = -Math.PI / 2;
  dcFloor.receiveShadow = true;
  dcInterior.add(dcFloor);

  // 따뜻한 실내 포인트 조명
  const dcLight = new THREE.PointLight('#ffdca4', 18, 22, 1.4);
  dcLight.position.set(0, 4.8, 1.5);
  dcInterior.add(dcLight);

  // 카페 카운터 (좌측 곡선 안쪽)
  const counter = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.05, 1.3), woodMat);
  counter.position.set(-4.8, 0.52, -1.8);
  counter.rotation.y = 0.45;
  counter.castShadow = true;
  dcInterior.add(counter);
  registerBoxCollider(dc.x - 4.8, dc.z - 1.8, 2.8, 0.7, 0, 1.2, 0.45, 'dcCounter');

  // 원형 카페 테이블 & 의자
  const tableMat = new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.35 });
  const chairMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.65 });
  for (const [tx, tz] of [[4.2, 1.8], [5.8, -1.8], [2.8, -4.6], [-3.2, 3.8]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.25, 0.75, 8), new THREE.MeshStandardMaterial({ color: '#1f2937' }));
    leg.position.set(tx, 0.37, tz);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.08, 14), tableMat);
    top.position.set(tx, 0.76, tz);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.46, 0.45), chairMat);
    ch.position.set(tx + 0.85, 0.23, tz);
    dcInterior.add(leg, top, ch);
  }

  // 영화의전당 축소 모형 전시대 (홍보관 중앙!)
  const ped = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.8), concMat);
  ped.position.set(0.2, 0.45, 4.4);
  const miniRoof = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.14, 0.8),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.8, roughness: 0.25 })
  );
  miniRoof.position.set(0.0, 1.35, 4.4);
  const miniCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.18, 0.42, 12),
    new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.5, roughness: 0.3 })
  );
  miniCone.position.set(0.3, 1.1, 4.4);
  dcInterior.add(ped, miniRoof, miniCone);

  // 홍보 패널 라이트박스
  const promoPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 2.0),
    new THREE.MeshStandardMaterial({ map: textures.signs.poster1, emissiveMap: textures.signs.poster1, emissive: '#fff', emissiveIntensity: 0.45 })
  );
  promoPanel.position.set(-2.6, 2.2, -5.8);
  promoPanel.rotation.y = 0.2;
  dcInterior.add(promoPanel);

  // 엘리베이터 문 사인 (1F ↔ 3F 브리지 이동)
  const elevDoor = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 2.6, 0.18),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.8, roughness: 0.28 })
  );
  elevDoor.position.set(0, 1.3, -1.05);
  const elevSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.6),
    new THREE.MeshBasicMaterial({ map: makeDoorSign('엘리베이터', '1F ↔ 3F 스파이럴 브리지', '#f59e0b') })
  );
  elevSign.position.set(0, 3.05, -0.95);
  dcInterior.add(elevDoor, elevSign);

  addSlidingDoor(dc.x, 0, dc.z + 10.6, 5.4, 3.4, 0);
  group.add(dcInterior);

  registerIndoorZone('doubleCone1F', (x, y, z) => Math.hypot(x - dc.x, z - dc.z) < 10.8 && y < 6.4, 0.85);

  // =========================================================================
  // 2) 시네마운틴 로비 & 상영관 포이어 (하늘연극장 / 중극장 / 소극장)
  // =========================================================================
  const cmInterior = new THREE.Group();
  const cmFloor = new THREE.Mesh(new THREE.PlaneGeometry(66, 48), floorTileMat);
  cmFloor.rotation.x = -Math.PI / 2;
  cmFloor.position.set(50, 0.04, -52);
  cmFloor.receiveShadow = true;
  cmInterior.add(cmFloor);

  // 천장 슬래브 (실내감 강화)
  const cmCeil = new THREE.Mesh(new THREE.BoxGeometry(66, 0.8, 48), concMat);
  cmCeil.position.set(50, 11.8, -52);
  cmInterior.add(cmCeil);

  // 에스컬레이터 조형
  const escMat = new THREE.MeshStandardMaterial({ color: '#5b6472', metalness: 0.72, roughness: 0.35 });
  for (const ex of [32, 34.4]) {
    const esc = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 18), escMat);
    esc.position.set(ex, 4.4, -48);
    esc.rotation.x = -0.45;
    cmInterior.add(esc);
  }

  // 티켓 박스 카운터
  const ticketBox = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.15, 1.6), new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.4 }));
  ticketBox.position.set(48, 0.57, -64);
  const ticketTop = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.16, 1.8), new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#d97706', emissiveIntensity: 0.35 }));
  ticketTop.position.set(48, 1.2, -64);
  cmInterior.add(ticketBox, ticketTop);
  registerBoxCollider(48, -64, 4.3, 0.9, 0, 1.4, 0, 'ticketBox');

  // 영화 포스터 라이트박스 복도
  const pKeys = ['poster1', 'poster2', 'poster3'];
  for (let i = 0; i < 3; i++) {
    const pt = textures.signs[pKeys[i]];
    const pm = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 3.8),
      new THREE.MeshStandardMaterial({ map: pt, emissiveMap: pt, emissive: '#fff', emissiveIntensity: 0.55 })
    );
    pm.position.set(18.0, 2.8, -42 - i * 8);
    pm.rotation.y = Math.PI / 2;
    cmInterior.add(pm);
  }

  // 상영관 3개 입구 포털 (하늘연극장 841석, 중극장 413석, 소극장 212석)
  const hallDefs = [
    { id: 'haneulyeon', title: '하늘연극장', sub: '841석 다목적 공연장', z: -40, accent: '#e53935' },
    { id: 'jungTheater', title: '중극장', sub: '413석 시네마스코프', z: -53, accent: '#38bdf8' },
    { id: 'soTheater', title: '소극장', sub: '212석 예술영화관', z: -66, accent: '#a855f7' },
  ];
  for (const h of hallDefs) {
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.4),
      new THREE.MeshBasicMaterial({ map: makeDoorSign(h.title, h.sub, h.accent) })
    );
    sign.position.set(78, 4.2, h.z);
    sign.rotation.y = -Math.PI / 2;
    cmInterior.add(sign);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.2, 4.4), woodMat);
    door.position.set(80, 1.6, h.z);
    cmInterior.add(door);
  }

  // 존 활성화(실내 진입 시에만 조명/디테일 ON) 그룹: 시네마운틴 로비 & 하늘연극장 무대 힌트
  const cmLightsGroup = new THREE.Group();
  const l1 = new THREE.PointLight('#ffe8c4', 22, 34, 1.3);
  l1.position.set(48, 8.2, -52);
  const l2 = new THREE.PointLight('#93c5fd', 14, 24, 1.4);
  l2.position.set(68, 7.5, -42);
  const screenPreview = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 4.6),
    new THREE.MeshBasicMaterial({ color: '#1e3a5f' })
  );
  screenPreview.position.set(74, 3.2, -53);
  screenPreview.rotation.y = -Math.PI / 2;
  cmLightsGroup.add(l1, l2, screenPreview);
  cmLightsGroup.visible = false;
  zoneGroups.cineMountain = cmLightsGroup;
  cmInterior.add(cmLightsGroup);

  addSlidingDoor(48, 0, -76.5, 6.2, 3.8, 0);
  group.add(cmInterior);

  registerIndoorZone('cineMountain', (x, y, z) => x > 17.5 && x < 82.5 && z < -29.5 && z > -76.2 && y < 12.2, 1.0);

  // =========================================================================
  // 3) 비프힐 로비 & 영화전문자료실·시네마테크·인디플러스(32석)
  // =========================================================================
  const bhInterior = new THREE.Group();
  const bhFloor = new THREE.Mesh(new THREE.PlaneGeometry(54, 40), new THREE.MeshStandardMaterial({ color: '#45413e', roughness: 0.65 }));
  bhFloor.rotation.x = -Math.PI / 2;
  bhFloor.position.set(69, 0.04, 35);
  bhFloor.receiveShadow = true;
  bhInterior.add(bhFloor);

  const bhCeil = new THREE.Mesh(new THREE.BoxGeometry(54, 0.6, 40), concMat);
  bhCeil.position.set(69, 10.5, 35);
  bhInterior.add(bhCeil);

  // 컬러 블록 영화 도서·DVD 아카이브 서가
  const bookColors = ['#e11d48', '#2563eb', '#f59e0b', '#10b981', '#8b5cf6', '#f4f4f5'];
  for (let row = 0; row < 4; row++) {
    const sx = 54 + row * 9;
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.8, 9.5), woodMat);
    shelf.position.set(sx, 1.4, 26);
    shelf.castShadow = true;
    bhInterior.add(shelf);
    // 컬러 블록 DVD/책 줄
    for (let lv = 0; lv < 3; lv++) {
      for (let k = -3.8; k <= 3.8; k += 1.9) {
        const block = new THREE.Mesh(
          new THREE.BoxGeometry(0.98, 0.42, 1.4),
          new THREE.MeshStandardMaterial({ color: bookColors[(row + lv + Math.abs(Math.round(k))) % bookColors.length], roughness: 0.6 })
        );
        block.position.set(sx, 0.8 + lv * 0.72, 26 + k);
        bhInterior.add(block);
      }
    }
    registerBoxCollider(sx, 26, 0.6, 4.9, 0, 3.0, 0, 'archiveShelf');
  }

  // 열람 테이블 & 의자
  for (const tx of [56, 72]) {
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.12, 1.8), woodMat);
    tbl.position.set(tx, 0.78, 42);
    const legs = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.75, 1.2), new THREE.MeshStandardMaterial({ color: '#1f2937' }));
    legs.position.set(tx, 0.37, 42);
    bhInterior.add(tbl, legs);
    registerBoxCollider(tx, 42, 2.5, 0.9, 0, 1.0, 0, 'readingTable');
  }

  // 인디플러스 (32석) 입구 & 자료실 사인
  const indieSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 1.45),
    new THREE.MeshBasicMaterial({ map: makeDoorSign('인디플러스 · 시네마테크', '32석 독립영화전용관 • 영화전문자료실', '#22c55e') })
  );
  indieSign.position.set(95, 4.0, 34);
  indieSign.rotation.y = -Math.PI / 2;
  bhInterior.add(indieSign);

  const bhLightsGroup = new THREE.Group();
  const bhL = new THREE.PointLight('#fff0d2', 20, 32, 1.3);
  bhL.position.set(68, 7.6, 34);
  bhLightsGroup.add(bhL);
  bhLightsGroup.visible = false;
  zoneGroups.biffHill = bhLightsGroup;
  bhInterior.add(bhLightsGroup);

  addSlidingDoor(66, 0, 54.8, 6.4, 3.6, 0);
  group.add(bhInterior);

  registerIndoorZone('biffHill', (x, y, z) => x > 42 && x < 96.5 && z > 15.5 && z < 54.2 && y < 11.2, 0.95);

  scene.add(group);

  // 인터랙션 좌표 (더블콘 엘리베이터)
  const elev1F = new THREE.Vector3(dc.x, 0.2, dc.z + 1.0);
  const elev3F = new THREE.Vector3(-27, 9.4, 16.5); // 스파이럴 브리지 전면 데크(sbPoints[1]) 정중앙 연결

  function update(dt, playerPos) {
    // 자동 슬라이딩 유리문 애니메이션
    for (const d of slidingDoors) {
      const dist = playerPos.distanceTo(d.worldPos);
      const target = dist < 7.5 ? 1 : 0;
      d.open += (target - d.open) * Math.min(1, dt * 6);
      d.left.position.x = -d.halfW - d.open * d.slideDist;
      d.right.position.x = d.halfW + d.open * d.slideDist;
    }

    // 성능 최적화: 실내 진입 시에만 세부 포인트 라이트 활성화
    const inCM = playerPos.x > 16 && playerPos.x < 85 && playerPos.z < -27 && playerPos.z > -79;
    if (zoneGroups.cineMountain) zoneGroups.cineMountain.visible = inCM;
    const inBH = playerPos.x > 40 && playerPos.x < 98 && playerPos.z > 13 && playerPos.z < 58;
    if (zoneGroups.biffHill) zoneGroups.biffHill.visible = inBH;
  }

  return {
    group,
    elev1F,
    elev3F,
    update,
  };
}
