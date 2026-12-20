import * as THREE from 'three';
import { getTerrainHeight } from '../player/collision.js';
import { WORLD_CONFIG } from '../data/tourSpots.js';

/**
 * 도심 생동감 & AI NPC:
 * - 두레라움 광장·APEC 나루공원·수영강 휴먼브리지를 거니는 관람객/시민 NPC (32명)
 * - 수영강 유람선/요트 3척 (수면 항적 파티클 포함)
 * - 전면 도로(수영강변대로)를 주행하는 차량들 (야간 헤드라이트·테일라이트 발광)
 * - 상공을 선회하는 부산 갈매기 무리 (InstancedMesh 날갯짓 애니메이션)
 */

function seeded(seed) {
  let s = seed % 2147483647;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

export function createLivingWorld(scene, humanBridgeCurve) {
  const group = new THREE.Group();
  group.name = 'livingWorld';
  const rnd = seeded(777);

  // =========================================================================
  // 1) 관람객/시민 NPC (32명 — 팔/다리 보행 스윙 + 카메라 근접 시 정지)
  // =========================================================================
  const npcs = [];
  const palette = ['#e11d48', '#2563eb', '#16a34a', '#d97706', '#7c3aed', '#334155', '#e2e8f0', '#0284c7'];
  const skinMat = new THREE.MeshStandardMaterial({ color: '#f1c7a5', roughness: 0.75 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });

  const routes = [
    // 두레라움 광장 순환
    [[-64, 18], [-32, 34], [-10, 12], [-22, -26], [-62, -16]],
    // BIFF 조형물 ↔ 더블콘 산책
    [[-52, 24], [-34, 8], [-12, 4], [-16, 32]],
    // APEC 나루공원 산책로
    [[-82, -96], [-40, -100], [18, -94], [66, -102], [110, -96]],
    // 야외극장 앞 광장
    [[8, -12], [28, -4], [40, -12], [18, -22]],
  ];

  const npcGroup = new THREE.Group();
  for (let i = 0; i < 32; i++) {
    const g = new THREE.Group();
    const jacketMat = new THREE.MeshStandardMaterial({ color: palette[i % palette.length], roughness: 0.75 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), jacketMat);
    torso.position.y = 1.08;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), skinMat);
    head.position.y = 1.54;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.12), jacketMat);
    armL.position.set(-0.28, 1.05, 0);
    const armR = armL.clone();
    armR.position.x = 0.28;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.62, 0.15), pantsMat);
    legL.position.set(-0.11, 0.42, 0);
    const legR = legL.clone();
    legR.position.x = 0.11;
    g.add(torso, head, armL, armR, legL, legR);

    const onBridge = i >= 26 && humanBridgeCurve;
    if (onBridge) {
      npcs.push({
        group: g, armL, armR, legL, legR,
        bridgeMode: true,
        t: rnd(),
        dir: i % 2 === 0 ? 1 : -1,
        speed: 0.008 + rnd() * 0.005,
        phase: rnd() * Math.PI * 2,
      });
    } else {
      const route = routes[i % routes.length];
      const wpIdx = i % route.length;
      const [sx, sz] = route[wpIdx];
      g.position.set(sx + (rnd() - 0.5) * 6, getTerrainHeight(sx, sz), sz + (rnd() - 0.5) * 6);
      npcs.push({
        group: g, armL, armR, legL, legR,
        bridgeMode: false,
        route,
        wp: (wpIdx + 1) % route.length,
        speed: 1.25 + rnd() * 0.85,
        phase: rnd() * Math.PI * 2,
      });
    }
    npcGroup.add(g);
  }
  group.add(npcGroup);

  // =========================================================================
  // 2) 수영강 유람선 / 요트 3척 + 수면 항적 파티클
  // =========================================================================
  const boats = [];
  const boatMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35, metalness: 0.2 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.2, metalness: 0.5 });
  for (let i = 0; i < 3; i++) {
    const bg = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(11 + i * 2, 1.4, 3.6), boatMat);
    hull.position.y = 0.6;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.6, 2.7), cabinMat);
    cabin.position.set(-0.6, 1.9, 0);
    const wake = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 4.2),
      new THREE.MeshBasicMaterial({ color: '#e2f1ff', transparent: true, opacity: 0.32, depthWrite: false })
    );
    wake.rotation.x = -Math.PI / 2;
    wake.position.set(-14, 0.08, 0);
    bg.add(hull, cabin, wake);
    const zPos = -152 - i * 32;
    bg.position.set(-220 + i * 160, WORLD_CONFIG.river.waterY, zPos);
    bg.rotation.y = i % 2 === 0 ? 0 : Math.PI;
    group.add(bg);
    boats.push({ group: bg, dir: i % 2 === 0 ? 1 : -1, speed: 5.5 + i * 1.4, wake });
  }

  // =========================================================================
  // 3) 전면 도로(수영강변대로) 주행 차량들 (야간 헤드/테일라이트 발광!)
  // =========================================================================
  const cars = [];
  const carPalette = ['#f8fafc', '#1e293b', '#94a3b8', '#b91c1c', '#1d4ed8', '#eab308'];
  const headMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
  const tailMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
  const lightMeshes = [];

  for (let i = 0; i < 12; i++) {
    const cg = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.85, 1.95),
      new THREE.MeshStandardMaterial({ color: carPalette[i % carPalette.length], roughness: 0.3, metalness: 0.5 })
    );
    body.position.y = 0.65;
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.62, 1.72),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.15, metalness: 0.7 })
    );
    top.position.set(-0.2, 1.32, 0);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 1.5), headMat);
    hl.position.set(2.22, 0.65, 0);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 1.5), tailMat);
    tl.position.set(-2.22, 0.65, 0);
    lightMeshes.push(hl, tl);
    cg.add(body, top, hl, tl);

    const lane = i % 2 === 0 ? 1 : -1;
    cg.position.set(-240 + (i / 12) * 480, 0.05, WORLD_CONFIG.roadZ + (lane > 0 ? 4.8 : -4.8));
    cg.rotation.y = lane > 0 ? 0 : Math.PI;
    group.add(cg);
    cars.push({ group: cg, dir: lane, speed: 12 + rnd() * 7 });
  }

  // =========================================================================
  // 4) 상공 부산 갈매기 무리 (InstancedMesh 날갯짓)
  // =========================================================================
  const gullCount = 18;
  const gullGeo = new THREE.BufferGeometry();
  const gv = new Float32Array([
    0, 0, -0.35,   -1.05, 0.18, 0.2,   0, 0, 0.28,
    0, 0, -0.35,    0, 0, 0.28,        1.05, 0.18, 0.2,
  ]);
  gullGeo.setAttribute('position', new THREE.BufferAttribute(gv, 3));
  gullGeo.computeVertexNormals();
  const gullMat = new THREE.MeshBasicMaterial({ color: '#f8fafc', side: THREE.DoubleSide });
  const gulls = new THREE.InstancedMesh(gullGeo, gullMat, gullCount);
  const gullData = Array.from({ length: gullCount }, (_, i) => ({
    cx: -70 + rnd() * 110,
    cz: -135 + rnd() * 70,
    r: 18 + rnd() * 34,
    y: 34 + rnd() * 26,
    speed: 0.22 + rnd() * 0.22,
    phase: i * 1.1,
  }));
  const dummy = new THREE.Object3D();
  group.add(gulls);

  scene.add(group);

  function setTimeOfDay(mode) {
    const showLights = mode !== 'day';
    for (const lm of lightMeshes) lm.visible = showLights;
    gullMat.color.set(mode === 'night' ? '#8fa7c4' : '#f8fafc');
  }
  setTimeOfDay('day');

  function update(elapsed, dt, playerPos) {
    // 1) NPC 이동 + 거리 컬링(180m 이상 숨김)
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      const distPlayer = n.group.position.distanceTo(playerPos);
      n.group.visible = distPlayer < 185;
      if (!n.group.visible) continue;

      const pauseNear = distPlayer < 3.6;
      if (!pauseNear) {
        if (n.bridgeMode) {
          n.t += n.dir * n.speed * dt;
          if (n.t > 0.96 || n.t < 0.04) n.dir *= -1;
          n.t = Math.max(0.04, Math.min(0.96, n.t));
          const p = humanBridgeCurve.getPoint(n.t);
          const tan = humanBridgeCurve.getTangent(n.t);
          n.group.position.set(p.x, p.y + 0.42, p.z);
          n.group.rotation.y = Math.atan2(tan.x * n.dir, tan.z * n.dir);
        } else {
          const [tx, tz] = n.route[n.wp];
          const dx = tx - n.group.position.x;
          const dz = tz - n.group.position.z;
          const d = Math.hypot(dx, dz);
          if (d < 1.2) {
            n.wp = (n.wp + 1) % n.route.length;
          } else {
            n.group.position.x += (dx / d) * n.speed * dt;
            n.group.position.z += (dz / d) * n.speed * dt;
            n.group.position.y = getTerrainHeight(n.group.position.x, n.group.position.z);
            n.group.rotation.y = Math.atan2(dx, dz);
          }
        }
        const sw = Math.sin(elapsed * 6.0 + n.phase) * 0.45;
        n.armL.rotation.x = sw; n.armR.rotation.x = -sw;
        n.legL.rotation.x = -sw; n.legR.rotation.x = sw;
      } else {
        n.armL.rotation.x *= 0.9; n.armR.rotation.x *= 0.9;
        n.legL.rotation.x *= 0.9; n.legR.rotation.x *= 0.9;
      }
    }

    // 2) 수영강 보트
    for (const b of boats) {
      b.group.position.x += b.dir * b.speed * dt;
      if (b.group.position.x > 340) b.group.position.x = -340;
      if (b.group.position.x < -340) b.group.position.x = 340;
      b.group.position.y = WORLD_CONFIG.river.waterY + Math.sin(elapsed * 1.8 + b.speed) * 0.08;
      b.wake.material.opacity = 0.22 + Math.sin(elapsed * 4 + b.speed) * 0.08;
    }

    // 3) 전면 도로 차량
    for (const c of cars) {
      c.group.position.x += c.dir * c.speed * dt;
      if (c.group.position.x > 260) c.group.position.x = -260;
      if (c.group.position.x < -260) c.group.position.x = 260;
    }

    // 4) 상공 갈매기 무리
    for (let i = 0; i < gullCount; i++) {
      const g = gullData[i];
      const ang = elapsed * g.speed + g.phase;
      const gx = g.cx + Math.cos(ang) * g.r;
      const gz = g.cz + Math.sin(ang) * g.r;
      const gy = g.y + Math.sin(elapsed * 1.6 + g.phase) * 1.6;
      dummy.position.set(gx, gy, gz);
      dummy.rotation.set(0, -ang, Math.sin(elapsed * 7.5 + g.phase) * 0.28);
      dummy.scale.set(1.2, 0.8 + Math.sin(elapsed * 7.5 + g.phase) * 0.45, 1.2);
      dummy.updateMatrix();
      gulls.setMatrixAt(i, dummy.matrix);
    }
    gulls.instanceMatrix.needsUpdate = true;
  }

  return { group, setTimeOfDay, update };
}
