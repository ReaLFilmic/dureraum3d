import * as THREE from 'three';
import { registerBoxCollider, registerCylinderCollider } from '../player/collision.js';

/**
 * 두레라움 광장 프롭 디테일:
 * - 사진 5: 컬러풀 3D 입체 BIFF 조형물 (B=레드, I=오렌지/옐로우, F=그린, F=블루)
 * - 사진 5: 야간 무지개 그라데이션 발광 큐브 조형물
 * - 디자인 벤치, 볼라드, 영화제 안내 키오스크/배너 깃발, 소나무 화분(지지대 포함)
 * - 전면 대형 주차장의 한국형 승용차·투어버스 로우폴리 InstancedMesh (사진 1)
 */

function makeLetterMesh(char, colorHex, sideHex) {
  const g = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = colorHex;
  ctx.font = '900 235px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(char, 128, 138);

  // 입체 슬래브 블록 (경사지게 배치해 사진 5의 역동적 3D 로우폴리 BIFF 조형물 재현)
  const blockGeo = new THREE.BoxGeometry(2.6, 0.9, 3.6);
  const blockMat = new THREE.MeshStandardMaterial({ color: sideHex, roughness: 0.35, metalness: 0.12 });
  const frontMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.28, metalness: 0.15 });

  // 간단한 입체 알파벳 조형 조합 (선명한 3D 형태!)
  if (char === 'B') {
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.0, 3.6), blockMat);
    stem.position.set(-0.85, 0, 0);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 0.85), frontMat);
    topBar.position.set(-0.1, 0, -1.35);
    const midBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.0, 0.8), frontMat);
    midBar.position.set(-0.15, 0, 0);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.0, 0.85), frontMat);
    botBar.position.set(-0.08, 0, 1.35);
    const rTop = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 1.35), frontMat);
    rTop.position.set(0.7, 0, -0.7);
    const rBot = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.0, 1.35), frontMat);
    rBot.position.set(0.76, 0, 0.7);
    g.add(stem, topBar, midBar, botBar, rTop, rBot);
  } else if (char === 'I') {
    const stem = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.0, 3.6), frontMat);
    const capT = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.0, 0.65), blockMat);
    capT.position.z = -1.45;
    const capB = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.0, 0.65), blockMat);
    capB.position.z = 1.45;
    g.add(stem, capT, capB);
  } else {
    // 'F'
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.0, 3.6), blockMat);
    stem.position.set(-0.78, 0, 0);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.0, 0.88), frontMat);
    topBar.position.set(0.0, 0, -1.36);
    const midBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 0.8), frontMat);
    midBar.position.set(-0.22, 0, -0.05);
    g.add(stem, topBar, midBar);
  }

  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

export function createPlaza(scene) {
  const group = new THREE.Group();
  group.name = 'plazaProps';

  // 1) 컬러풀 3D 입체 "BIFF" 조형물 (사진 5!)
  const biffGroup = new THREE.Group();
  biffGroup.position.set(-40, 0.65, 19);
  biffGroup.rotation.y = 0.25;

  const letters = [
    { ch: 'B', x: -4.4, col: '#e53935', side: '#f36a5a' },
    { ch: 'I', x: -1.4, col: '#f59e0b', side: '#facc15' },
    { ch: 'F', x: 1.2,  col: '#4caf50', side: '#84cc16' },
    { ch: 'F', x: 4.1,  col: '#2196f3', side: '#38bdf8' },
  ];
  for (const item of letters) {
    const m = makeLetterMesh(item.ch, item.col, item.side);
    m.position.set(item.x, 0.45, 0);
    m.rotation.x = 0.68; // 경사진 포토존 조형 각도
    m.scale.setScalar(0.95);
    biffGroup.add(m);
  }
  group.add(biffGroup);
  registerBoxCollider(-40, 19, 5.8, 1.9, 0, 2.5, 0.25, 'biffSculpture');

  // 2) 발광 무지개 그라데이션 큐브 조형물 (사진 5 좌측 광장 경계!)
  const cubeMats = [];
  const cubePos = [
    [-76, 36], [-66, 36], [-56, 36], [-86, 36],
    [-98, 22], [-98, 10],
  ];
  const cubeGradCanvas = document.createElement('canvas');
  cubeGradCanvas.width = 128; cubeGradCanvas.height = 128;
  const cg = cubeGradCanvas.getContext('2d');
  const grad = cg.createLinearGradient(0, 0, 128, 128);
  grad.addColorStop(0, '#ff3d77');
  grad.addColorStop(0.5, '#ffbe0b');
  grad.addColorStop(1, '#38bdf8');
  cg.fillStyle = grad;
  cg.fillRect(0, 0, 128, 128);
  const cubeTex = new THREE.CanvasTexture(cubeGradCanvas);
  cubeTex.colorSpace = THREE.SRGBColorSpace;

  for (const [cx, cz] of cubePos) {
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.55, 1.2, 8),
      new THREE.MeshStandardMaterial({ color: '#333b46', roughness: 0.6 })
    );
    ped.position.set(cx, 0.6, cz);
    const mat = new THREE.MeshStandardMaterial({
      map: cubeTex,
      emissiveMap: cubeTex,
      emissive: '#ffffff',
      emissiveIntensity: 0.45,
      roughness: 0.2,
    });
    cubeMats.push(mat);
    const cube = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.75, 1.75), mat);
    cube.position.set(cx, 2.3, cz);
    cube.rotation.set(0.55, Math.PI / 4, 0.35);
    cube.castShadow = true;
    group.add(ped, cube);
    registerCylinderCollider(cx, cz, 0.75, 0, 3.2, 'glowCube');
  }

  // 3) 디자인 벤치 & 볼라드
  const benchMat = new THREE.MeshStandardMaterial({ color: '#a58c6f', roughness: 0.8 });
  const legMat = new THREE.MeshStandardMaterial({ color: '#2b3038', metalness: 0.7, roughness: 0.4 });
  const benchCoords = [
    [-58, 8], [-48, 2], [-68, -6], [-18, 26], [2, 32], [-6, -26],
  ];
  for (const [bx, bz] of benchCoords) {
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.75), benchMat);
    top.position.set(bx, 0.48, bz);
    top.castShadow = true;
    top.receiveShadow = true;
    const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 0.65), legMat);
    l1.position.set(bx - 1.2, 0.22, bz);
    const l2 = l1.clone();
    l2.position.x = bx + 1.2;
    group.add(top, l1, l2);
    registerBoxCollider(bx, bz, 1.6, 0.45, 0, 0.7, 0, 'bench');
  }

  // 도로변 볼라드 (InstancedMesh)
  const bollardGeo = new THREE.CylinderGeometry(0.12, 0.14, 0.88, 8);
  const bollardMat = new THREE.MeshStandardMaterial({ color: '#6b7280', metalness: 0.6, roughness: 0.35 });
  const bollardCount = 44;
  const bollards = new THREE.InstancedMesh(bollardGeo, bollardMat, bollardCount);
  const d = new THREE.Object3D();
  for (let i = 0; i < bollardCount; i++) {
    d.position.set(-108 + i * 5.0, 0.44, 62.6);
    d.updateMatrix();
    bollards.setMatrixAt(i, d.matrix);
  }
  bollards.instanceMatrix.needsUpdate = true;
  group.add(bollards);

  // 4) 영화제 배너 깃발 & 안내 키오스크
  const poleMat = new THREE.MeshStandardMaterial({ color: '#b4bcc7', metalness: 0.7, roughness: 0.3 });
  const flagColors = ['#e53935', '#f59e0b', '#0ea5e9', '#8b5cf6'];
  for (let i = 0; i < 8; i++) {
    const fx = -74 + i * 16;
    const fz = 54;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6.2, 6), poleMat);
    pole.position.set(fx, 3.1, fz);
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 3.2),
      new THREE.MeshStandardMaterial({ color: flagColors[i % 4], side: THREE.DoubleSide, roughness: 0.65 })
    );
    flag.position.set(fx + 0.6, 4.1, fz);
    group.add(pole, flag);
  }

  // 안내 키오스크
  const kioskMat = new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0.6, roughness: 0.35 });
  const kioskScreenMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
  for (const [kx, kz] of [[-12, 42], [44, 58]]) {
    const k = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.25), kioskMat);
    k.position.set(kx, 1.1, kz);
    k.castShadow = true;
    const ks = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.4), kioskScreenMat);
    ks.position.set(kx, 1.25, kz + 0.14);
    group.add(k, ks);
  }

  // 5) 소나무 화분 군락 (사진 1 좌측 광장 소나무 군락 + 나무 지지대!)
  const pineMound = new THREE.Mesh(
    new THREE.CylinderGeometry(8.5, 11.5, 0.9, 14),
    new THREE.MeshStandardMaterial({ color: '#5b6f45', roughness: 0.96 })
  );
  pineMound.position.set(-76, 0.45, 44);
  pineMound.receiveShadow = true;
  group.add(pineMound);

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4933', roughness: 0.95 });
  const needleMat = new THREE.MeshStandardMaterial({ color: '#335931', roughness: 0.9 });
  const stakeMat = new THREE.MeshStandardMaterial({ color: '#a6825b', roughness: 0.9 });
  const plazaPines = [[-79, 43], [-74, 46], [-72, 41], [-80, 46]];
  for (const [px, pz] of plazaPines) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 4.6, 6), trunkMat);
    t.position.set(px, 2.9, pz);
    t.castShadow = true;
    const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 0), needleMat);
    c1.scale.set(1.2, 0.55, 1.2);
    c1.position.set(px, 5.2, pz);
    c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 0), needleMat);
    c2.scale.set(1.15, 0.55, 1.15);
    c2.position.set(px + 0.9, 4.5, pz - 0.6);
    group.add(t, c1, c2);
    // 지지대 목재(사진 2 삼각 지지목 디테일)
    for (let s = 0; s < 3; s++) {
      const a = (s / 3) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 4), stakeMat);
      st.position.set(px + Math.sin(a) * 0.65, 1.6, pz + Math.cos(a) * 0.65);
      st.rotation.z = Math.sin(a) * 0.35;
      st.rotation.x = -Math.cos(a) * 0.35;
      group.add(st);
    }
  }

  // 6) 광장·도로 가로등 (야간 발광 램프)
  const lampHeadMat = new THREE.MeshBasicMaterial({ color: '#ffefc2' });
  const lampCoords = [];
  for (let x = -100; x <= 110; x += 28) {
    lampCoords.push([x, 60], [x, 86], [x, 128]);
  }
  const lampPoleGeo = new THREE.CylinderGeometry(0.1, 0.16, 8.2, 6);
  const lampPoles = new THREE.InstancedMesh(lampPoleGeo, legMat, lampCoords.length);
  const lampHeads = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.22, 0.5), lampHeadMat, lampCoords.length);
  lampCoords.forEach(([lx, lz], i) => {
    d.position.set(lx, 4.1, lz);
    d.rotation.set(0, 0, 0);
    d.scale.setScalar(1);
    d.updateMatrix();
    lampPoles.setMatrixAt(i, d.matrix);
    d.position.set(lx, 8.2, lz);
    d.updateMatrix();
    lampHeads.setMatrixAt(i, d.matrix);
  });
  lampPoles.instanceMatrix.needsUpdate = true;
  lampHeads.instanceMatrix.needsUpdate = true;
  group.add(lampPoles, lampHeads);

  // 7) 전면 대형 지상주차장 주차 차량 & 투어버스 (InstancedMesh, 사진 1!)
  const carColors = ['#f1f5f9', '#1f2937', '#9ca3af', '#475569', '#dc2626', '#2563eb'];
  const carSlots = [];
  for (let row = 0; row < 2; row++) {
    const rz = row === 0 ? 96 : 119;
    for (let x = -94; x <= 112; x += 7.2) {
      // 일부 빈 주차칸 유지
      if ((Math.abs(x * 7 + row * 13) % 10) < 3) continue;
      carSlots.push({ x, z: rz, col: carColors[Math.floor(Math.abs(x * 3 + row * 5)) % carColors.length] });
    }
  }
  const carBodyGeo = new THREE.BoxGeometry(2.0, 0.9, 4.5);
  const carTopGeo = new THREE.BoxGeometry(1.75, 0.65, 2.3);
  const carMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.45 });
  const carBodies = new THREE.InstancedMesh(carBodyGeo, carMat, carSlots.length);
  const carTops = new THREE.InstancedMesh(carTopGeo, new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.18, metalness: 0.7 }), carSlots.length);
  carBodies.castShadow = true;
  const tmpColor = new THREE.Color();
  carSlots.forEach((s, i) => {
    d.position.set(s.x, 0.65, s.z);
    d.rotation.set(0, 0, 0);
    d.scale.setScalar(1);
    d.updateMatrix();
    carBodies.setMatrixAt(i, d.matrix);
    carBodies.setColorAt(i, tmpColor.set(s.col));
    d.position.set(s.x, 1.38, s.z - 0.15);
    d.updateMatrix();
    carTops.setMatrixAt(i, d.matrix);
  });
  carBodies.instanceMatrix.needsUpdate = true;
  carBodies.instanceColor.needsUpdate = true;
  carTops.instanceMatrix.needsUpdate = true;
  group.add(carBodies, carTops);

  // 사진 1 빨강/흰색 투어버스
  const busGroup = new THREE.Group();
  busGroup.position.set(78, 0, 88.5);
  const busBody = new THREE.Mesh(
    new THREE.BoxGeometry(11.6, 3.1, 2.55),
    new THREE.MeshStandardMaterial({ color: '#f4f6f8', roughness: 0.32, metalness: 0.25 })
  );
  busBody.position.y = 1.9;
  busBody.castShadow = true;
  const busStripe = new THREE.Mesh(
    new THREE.BoxGeometry(11.65, 0.75, 2.6),
    new THREE.MeshStandardMaterial({ color: '#e53935', roughness: 0.4 })
  );
  busStripe.position.y = 1.25;
  const busWin = new THREE.Mesh(
    new THREE.BoxGeometry(10.8, 1.1, 2.62),
    new THREE.MeshStandardMaterial({ color: '#182433', roughness: 0.1, metalness: 0.7 })
  );
  busWin.position.y = 2.5;
  busGroup.add(busBody, busStripe, busWin);
  group.add(busGroup);

  scene.add(group);

  let cubeBaseIntensity = 0.35;
  function setTimeOfDay(mode) {
    cubeBaseIntensity = mode === 'night' ? 1.55 : mode === 'dusk' ? 1.05 : 0.35;
    for (const m of cubeMats) m.emissiveIntensity = cubeBaseIntensity;
    lampHeadMat.color.set(mode === 'day' ? '#e6e8ec' : '#ffefc2');
  }

  function update(elapsed) {
    for (let i = 0; i < cubeMats.length; i++) {
      cubeMats[i].emissiveIntensity = cubeBaseIntensity * (0.9 + Math.sin(elapsed * 1.4 + i * 0.7) * 0.14);
    }
  }

  return { group, setTimeOfDay, update, biffGroup };
}
