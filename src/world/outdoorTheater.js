import * as THREE from 'three';
import { WORLD_CONFIG } from '../data/tourSpots.js';
import { registerBoxCollider, registerFloorSurface } from '../player/collision.js';

/**
 * 야외극장 (루프씨어터 / BIFF Theatre — v2 레퍼런스 야외극장·소품 키트 완벽 반영)
 * - 1:2 정밀 현무암 애슐러 모노리스 월 + 정중앙 24m × 13m 대형 스크린 (기본 매트 화이트!)
 * - 좌우 비대칭 매트 블랙 LED/디스플레이 패널 2기 (좌: 협폭, 우: 광폭 — 야간/상영 시 발광)
 * - 상부 흑철 리깅 트러스 바 + 2개 곡선형 행잉 라인어레이 스피커 클러스터
 * - 스크린 하단 좌우 "CAUTION 스크린 훼손주의" 경고 사인 2매
 * - 입체형 L-프로파일 그레이 스타디움 객석 InstancedMesh (좌판 + 등받이 + 측면 프레임)
 * - 보행 통로 양측 4단 수평 백색 금속 난간
 * - 천공 "BIFF 2022 27th BUSAN International Film Festival" 포토월, 깃발 랙, 실외기, 라바콘
 */

function setBoxWorldUV(geo, w, h, d, tileW = 8.0, tileH = 8.0) {
  const uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let face = 0; face < 6; face++) {
    const [fw, fh] = dims[face];
    for (let v = 0; v < 4; v++) {
      const idx = face * 4 + v;
      uv.setXY(idx, uv.getX(idx) * (fw / tileW), uv.getY(idx) * (fh / tileH));
    }
  }
  uv.needsUpdate = true;
  return geo;
}

// 좌판 + 등받이 + 좌우 프레임이 결합된 단일 BufferGeometry (InstancedMesh 1회 드로우콜!)
function createContouredSeatGeo() {
  const parts = [];
  const pushBox = (sx, sy, sz, tx, ty, tz, rx = 0) => {
    const g = new THREE.BoxGeometry(sx, sy, sz);
    if (rx !== 0) g.rotateX(rx);
    g.translate(tx, ty, tz);
    parts.push(g.toNonIndexed());
    g.dispose();
  };
  // 좌판
  pushBox(0.52, 0.08, 0.44, 0, 0.42, 0.02);
  // 약간 뒤로 젖혀진 등받이
  pushBox(0.52, 0.48, 0.08, 0, 0.67, 0.22, 0.14);
  // 지지 다리 겸 측면 팔걸이 프레임
  pushBox(0.06, 0.44, 0.08, -0.24, 0.22, 0.06);
  pushBox(0.06, 0.44, 0.08, 0.24, 0.22, 0.06);

  let totalVerts = 0;
  for (const p of parts) totalVerts += p.attributes.position.count;
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  let off = 0;
  for (const p of parts) {
    positions.set(p.attributes.position.array, off);
    normals.set(p.attributes.normal.array, off);
    off += p.attributes.position.array.length;
    p.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return merged;
}

export function createOutdoorTheater(scene, textures) {
  const group = new THREE.Group();
  group.name = 'outdoorTheater';

  const cfg = WORLD_CONFIG.outdoorTheater;

  // 1) 정밀 현무암 모노리스 스크린 월 (월드 미터 스케일 UV!)
  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.basalt.map,
    bumpMap: textures.basalt.bumpMap,
    bumpScale: 0.09,
    roughnessMap: textures.basalt.roughnessMap,
    roughness: 0.88,
    metalness: 0.05,
  });
  const monolith = new THREE.Mesh(
    setBoxWorldUV(new THREE.BoxGeometry(46, 25.0, 2.8), 46, 25.0, 2.8, 8, 8),
    wallMat
  );
  monolith.position.set(cfg.screenX, 12.5, cfg.screenZ - 1.5);
  monolith.castShadow = true;
  monolith.receiveShadow = true;
  group.add(monolith);
  registerBoxCollider(cfg.screenX, cfg.screenZ - 1.5, 23, 1.5, 0, 25.0, 0, 'screenMonolith');

  // 2) 가로 24m × 세로 13m 대형 스크린 (1.85:1, 기본 깨끗한 매트 화이트 프로젝션 텍스처)
  const screenBorder = new THREE.Mesh(
    new THREE.BoxGeometry(cfg.screenW + 0.9, cfg.screenH + 0.9, 0.34),
    new THREE.MeshStandardMaterial({ color: '#17191c', roughness: 0.65, metalness: 0.3 })
  );
  screenBorder.position.set(cfg.screenX, cfg.screenY, cfg.screenZ);
  group.add(screenBorder);

  const outdoorScreenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(cfg.screenW, cfg.screenH),
    new THREE.MeshBasicMaterial({ color: '#f0f1f3' })
  );
  outdoorScreenMesh.name = 'outdoorScreenMesh';
  outdoorScreenMesh.position.set(cfg.screenX, cfg.screenY, cfg.screenZ + 0.2);
  group.add(outdoorScreenMesh);

  // 3) 좌우 비대칭 매트 블랙 LED/디스플레이 패널 2기 (레퍼런스 야외극장 사진 그대로!)
  const makeBanner = (tex, x, w, h) => {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.35, h + 0.35, 0.28),
      new THREE.MeshStandardMaterial({ color: '#121316', roughness: 0.5, metalness: 0.4 })
    );
    frame.position.set(x, cfg.screenY - 0.1, cfg.screenZ + 0.04);
    group.add(frame);

    const mat = new THREE.MeshStandardMaterial({
      color: '#1b1d20',
      map: tex,
      emissiveMap: tex,
      emissive: '#ffffff',
      emissiveIntensity: 0.0, // 주간/건축 원본 모드는 딥 블랙 매트 패널
      roughness: 0.35,
      metalness: 0.25,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, cfg.screenY - 0.1, cfg.screenZ + 0.2);
    group.add(m);
    return mat;
  };
  const bMatL = makeBanner(textures.signs.bannerLeft, cfg.screenX - 15.2, 3.0, 12.2);
  const bMatR = makeBanner(textures.signs.bannerRight, cfg.screenX + 17.6, 6.8, 12.8);

  // 4) 상부 흑철 리깅 트러스 바 + 2개 곡선형 라인어레이 스피커 클러스터 (소품 키트!)
  const trussBarMat = new THREE.MeshStandardMaterial({ color: '#1d1f22', metalness: 0.72, roughness: 0.42 });
  const trussBar = new THREE.Mesh(new THREE.BoxGeometry(34, 0.45, 0.45), trussBarMat);
  trussBar.position.set(cfg.screenX, cfg.screenY + 7.6, cfg.screenZ + 0.9);
  group.add(trussBar);

  for (const sx of [cfg.screenX - 10.8, cfg.screenX + 10.8]) {
    const cluster = new THREE.Group();
    cluster.position.set(sx, cfg.screenY + 7.1, cfg.screenZ + 0.9);
    // 수직 행거
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6), trussBarMat);
    rod.position.y = 0.2;
    cluster.add(rod);
    // 6단 곡선형 라인어레이 스피커 박스
    for (let k = 0; k < 6; k++) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.36, 0.65), trussBarMat);
      box.position.set(0, -0.35 - k * 0.38, Math.sin(k * 0.22) * -0.18);
      box.rotation.x = k * 0.09;
      cluster.add(box);
    }
    group.add(cluster);
  }

  // 5) 스크린 하단 좌우 "CAUTION 스크린 훼손주의" 경고 사인 2매
  const cautionMat = new THREE.MeshBasicMaterial({ map: textures.signs.cautionSign });
  for (const cx of [cfg.screenX - 9.8, cfg.screenX + 9.8]) {
    const cs = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), cautionMat);
    cs.position.set(cx, 2.2, cfg.screenZ + 0.16);
    group.add(cs);
  }

  // 6) 경사진 객석 단(Tiered Concrete Slab) + 입체 그레이 스타디움 객석 InstancedMesh
  const tierStartZ = 0;
  const tierEndZ = 28;
  const tierWidth = 34;
  const rows = 28;
  const rowDepth = (tierEndZ - tierStartZ) / rows;
  const rowHeight = 4.2 / rows;

  const tierMat = new THREE.MeshStandardMaterial({
    map: textures.darkTilePlaza.map,
    bumpMap: textures.darkTilePlaza.bumpMap,
    bumpScale: 0.03,
    roughness: 0.88,
  });
  const slabGeo = new THREE.BoxGeometry(tierWidth, 4.2, tierEndZ - tierStartZ);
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

  // 입체 L-프로파일 그레이 시트 (햇빛 쪽이 선명하게 밝은 그레이로 떨어지도록!)
  const seatGeo = createContouredSeatGeo();
  const seatMat = new THREE.MeshStandardMaterial({ color: '#5b5f63', roughness: 0.72, metalness: 0.12 });
  const seatTransforms = [];
  for (let r = 0; r < rows; r++) {
    const z = tierStartZ + r * rowDepth + rowDepth * 0.52;
    const y = (r + 0.6) * rowHeight;
    for (let sx = -tierWidth / 2 + 0.8; sx <= tierWidth / 2 - 0.8; sx += 0.72) {
      if (Math.abs(sx) < 1.35 || Math.abs(Math.abs(sx) - 10.5) < 1.05) continue;
      seatTransforms.push([cfg.screenX + sx, y, z]);
    }
  }
  const seatInst = new THREE.InstancedMesh(seatGeo, seatMat, seatTransforms.length);
  seatInst.castShadow = true;
  seatInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  seatTransforms.forEach(([x, y, z], i) => {
    dummy.position.set(x, y, z);
    dummy.updateMatrix();
    seatInst.setMatrixAt(i, dummy.matrix);
  });
  seatInst.instanceMatrix.needsUpdate = true;
  group.add(seatInst);

  // 7) 백색 4단 수평 금속 난간 (레퍼런스 야외극장 사진 시그니처!)
  const whiteRailMat = new THREE.MeshStandardMaterial({ color: '#eceef0', roughness: 0.44, metalness: 0.25 });
  function addWhiteRailing(x0, y0, z0, x1, y1, z1, railH = 1.15) {
    const p0 = new THREE.Vector3(x0, y0, z0);
    const p1 = new THREE.Vector3(x1, y1, z1);
    const len = p0.distanceTo(p1);
    const dir = new THREE.Vector3().subVectors(p1, p0).normalize();
    // 4단 수평 바
    for (const h of [0.28, 0.56, 0.84, railH]) {
      const a = p0.clone().add(new THREE.Vector3(0, h, 0));
      const b = p1.clone().add(new THREE.Vector3(0, h, 0));
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(h === railH ? 0.04 : 0.025, h === railH ? 0.04 : 0.025, len, 6),
        whiteRailMat
      );
      bar.position.copy(a).addScaledVector(b.clone().sub(a), 0.5);
      bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      bar.castShadow = true;
      group.add(bar);
    }
    // 수직 지주 포스트 (약 2.4m 간격)
    const posts = Math.max(2, Math.round(len / 2.4));
    for (let i = 0; i <= posts; i++) {
      const pp = p0.clone().lerp(p1, i / posts);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, railH, 6), whiteRailMat);
      post.position.set(pp.x, pp.y + railH * 0.5, pp.z);
      post.castShadow = true;
      group.add(post);
    }
  }
  // 좌/우 외곽 경사 난간 + 중앙 통로 양측 경사 난간 + 전방/후방 가드레일
  addWhiteRailing(cfg.screenX - 16.9, 0, tierStartZ, cfg.screenX - 16.9, 4.2, tierEndZ);
  addWhiteRailing(cfg.screenX + 16.9, 0, tierStartZ, cfg.screenX + 16.9, 4.2, tierEndZ);
  addWhiteRailing(cfg.screenX - 1.25, 0, tierStartZ + 1, cfg.screenX - 1.25, 4.2, tierEndZ - 0.4, 0.96);
  addWhiteRailing(cfg.screenX + 1.25, 0, tierStartZ + 1, cfg.screenX + 1.25, 4.2, tierEndZ - 0.4, 0.96);
  // 좌측 광장 경계 수평 백색 안전 난간 (레퍼런스 야외극장 사진 전경 느낌!)
  addWhiteRailing(cfg.screenX - 24, 0, -2.5, cfg.screenX - 17, 0, -2.5);
  addWhiteRailing(cfg.screenX - 24, 0, -2.5, cfg.screenX - 24, 0, -18.5);

  // 8) 소품 키트: BIFF 2022 27th 천공 포토월, 깃발 랙, 실외기 박스, 라바콘
  const photoWall = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 3.2, 0.35),
    new THREE.MeshStandardMaterial({ map: textures.signs.biffPhotoWall, roughness: 0.65, metalness: 0.25 })
  );
  photoWall.position.set(8.2, 1.6, -21.0);
  photoWall.rotation.y = 0.28;
  photoWall.castShadow = true;
  group.add(photoWall);
  registerBoxCollider(8.2, -21.0, 4.8, 0.3, 0, 3.2, 0.28, 'biffPhotoWall');

  // 슬림 깃대 랙 (사이니지 키트!)
  const poleMat = new THREE.MeshStandardMaterial({ color: '#d0d5da', metalness: 0.6, roughness: 0.35 });
  const rackBase = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.25, 0.6), whiteRailMat);
  rackBase.position.set(4.5, 0.12, -26.5);
  group.add(rackBase);
  for (let i = 0; i < 6; i++) {
    const px = 1.0 + i * 1.4;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 6.2, 6), poleMat);
    pole.position.set(px, 3.1, -26.5);
    group.add(pole);
  }

  // 라바콘 2개 & 에어컨 실외기 박스
  const coneMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.55 });
  for (const [cx, cz] of [[cfg.screenX - 18.8, -25.4], [cfg.screenX - 19.8, -24.6]]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 8), coneMat);
    cone.position.set(cx, 0.32, cz);
    group.add(cone);
  }
  const hvacMat = new THREE.MeshStandardMaterial({ color: '#cfd3d7', roughness: 0.6, metalness: 0.2 });
  for (let i = 0; i < 2; i++) {
    const ac = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 0.6), hvacMat);
    ac.position.set(cfg.screenX + 21.8, 0.7, -24.5 + i * 1.6);
    group.add(ac);
  }

  // 야외극장 경사 계단 보행 표면 등록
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

  // 9) 영사 부스 (거리 약 59m) + 볼류메트릭 라이트 콘
  const boothZ = cfg.screenZ + 59.5;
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

  const beamGeo = new THREE.ConeGeometry(13.5, 58, 24, 1, true);
  beamGeo.rotateX(-Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#c9e6ff',
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const lightBeam = new THREE.Mesh(beamGeo, beamMat);
  lightBeam.position.set(cfg.screenX, 8.8, (boothZ + cfg.screenZ) * 0.5 + 1.0);
  lightBeam.lookAt(cfg.screenX, cfg.screenY, cfg.screenZ);
  group.add(lightBeam);

  const consolePos = new THREE.Vector3(cfg.screenX, 4.2, boothZ - 3.0);

  scene.add(group);

  function setTimeOfDay(mode) {
    // 주간에는 매트 블랙 패널 그대로(레퍼런스 일치!), 노을/야간에 은은한 발광 활성화
    const bInt = mode === 'night' ? 1.25 : mode === 'dusk' ? 0.65 : 0.0;
    bMatL.emissiveIntensity = bInt;
    bMatR.emissiveIntensity = bInt;
    bMatL.color.set(mode === 'day' ? '#141619' : '#1b2838');
    bMatR.color.set(mode === 'day' ? '#141619' : '#1b2838');
    beamMat.opacity = mode === 'night' ? 0.068 : mode === 'dusk' ? 0.032 : 0.0;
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
