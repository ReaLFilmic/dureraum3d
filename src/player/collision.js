/**
 * 2D Spatial Hash Grid (cellSize = 16m) 기반 충돌 판정 및 다층 바닥 높이 보간 시스템
 * window.WORLD_COLLIDERS 전역 배열 인터페이스를 그대로 사용·최적화합니다.
 */

if (!Array.isArray(window.WORLD_COLLIDERS)) {
  window.WORLD_COLLIDERS = [];
}

export const CELL_SIZE = 16;
const grid = new Map();
const floorSurfaces = [];   // Elevated walkable decks/ramps/stairs
const indoorZones = [];     // Smooth indoor ambiance zones

function cellKey(cx, cz) {
  return `${cx},${cz}`;
}

/**
 * 지형 기본 높이 함수 (공원 언덕, 강변 호안, 평탄 광장)
 * terrain.js와 controller.js가 공통으로 참조해 시각 지형과 물리가 완벽히 일치합니다.
 */
export function getTerrainHeight(x, z) {
  // 중심 영화의전당 대지, 광장, 도로, 주차장은 평탄하게 0m
  if (z > -82 && z < 160 && x > -150 && x < 160) {
    return 0;
  }
  // 수영강 수로 (호안 아래 내려가며 물밑으로 완만히 하강)
  if (z < -118 && z > -242) {
    return -2.4;
  }
  // APEC 나루공원 완만한 잔디 언덕 (-118 ~ -82)
  if (z <= -82 && z >= -118) {
    const t = (-82 - z) / 36; // 0(광장) -> 1(강변)
    // 유리 파빌리온 카페 부지(-86 ~ -44)는 평탄
    if (x > -90 && x < -42) {
      return Math.max(0, (1 - Math.abs(t - 0.5) * 2) * 0.35);
    }
    // 휴먼브리지 진입 경사로 부근은 평탄
    if (x > -114 && x < -84) {
      return Math.sin(t * Math.PI) * 0.35;
    }
    const mound =
      Math.sin((x + 30) * 0.045) * 1.15 +
      Math.cos((x - 45) * 0.032) * 0.9 +
      1.15;
    const blend = Math.sin(t * Math.PI);
    return Math.max(0, mound * blend * 0.85);
  }
  // 반대편 강 건너 공원/호안
  if (z <= -242 && z > -278) {
    const t = (-242 - z) / 36;
    return Math.sin(t * Math.PI) * 0.9;
  }
  return 0;
}

export function registerBoxCollider(cx, cz, hx, hz, minY = 0, maxY = 10, rot = 0, tag = 'wall') {
  const c = { type: 'box', cx, cz, hx, hz, minY, maxY, rot, tag, active: true };
  window.WORLD_COLLIDERS.push(c);
  return c;
}

export function registerCylinderCollider(cx, cz, r, minY = 0, maxY = 10, tag = 'pillar') {
  const c = { type: 'cyl', cx, cz, r, minY, maxY, tag, active: true };
  window.WORLD_COLLIDERS.push(c);
  return c;
}

/**
 * 다층 바닥(브리지, 야외극장 계단, 휴먼브리지 데크 등) 등록
 * fn(x, z) -> number | null
 */
export function registerFloorSurface(name, bounds, heightFn, materialType = 'stone') {
  floorSurfaces.push({ name, bounds, heightFn, materialType });
}

export function registerIndoorZone(name, testFn, level = 1.0) {
  indoorZones.push({ name, testFn, level });
}

export function getIndoorFactor(x, y, z) {
  let factor = 0;
  for (let i = 0; i < indoorZones.length; i++) {
    const zObj = indoorZones[i];
    if (zObj.testFn(x, y, z)) {
      if (zObj.level > factor) factor = zObj.level;
    }
  }
  return factor;
}

export function rebuildSpatialGrid() {
  grid.clear();
  for (let i = 0; i < window.WORLD_COLLIDERS.length; i++) {
    const col = window.WORLD_COLLIDERS[i];
    let rx, rz;
    if (col.type === 'cyl') {
      rx = col.r;
      rz = col.r;
    } else {
      const ca = Math.abs(Math.cos(col.rot || 0));
      const sa = Math.abs(Math.sin(col.rot || 0));
      rx = col.hx * ca + col.hz * sa;
      rz = col.hx * sa + col.hz * ca;
    }
    const minCX = Math.floor((col.cx - rx) / CELL_SIZE);
    const maxCX = Math.floor((col.cx + rx) / CELL_SIZE);
    const minCZ = Math.floor((col.cz - rz) / CELL_SIZE);
    const maxCZ = Math.floor((col.cz + rz) / CELL_SIZE);
    for (let cx = minCX; cx <= maxCX; cx++) {
      for (let cz = minCZ; cz <= maxCZ; cz++) {
        const k = cellKey(cx, cz);
        let bucket = grid.get(k);
        if (!bucket) {
          bucket = [];
          grid.set(k, bucket);
        }
        bucket.push(col);
      }
    }
  }
  return window.WORLD_COLLIDERS.length;
}

export function getSurfaceInfo(x, z, currentY) {
  let bestY = getTerrainHeight(x, z);
  let material = z < -82 && z > -118 ? 'grass' : 'stone';

  for (let i = 0; i < floorSurfaces.length; i++) {
    const s = floorSurfaces[i];
    const b = s.bounds;
    if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) continue;
    const h = s.heightFn(x, z);
    if (h === null || h === undefined) continue;
    // 플레이어가 현재 표면 높이보다 1.45m 이상 아래에 있다면(다리 밑 보행) 위에 스냅하지 않음
    if (currentY >= h - 1.45 && h > bestY) {
      bestY = h;
      material = s.materialType;
    }
  }

  return { height: bestY, material };
}

export function getGroundHeight(x, z, currentY = 0) {
  return getSurfaceInfo(x, z, currentY).height;
}

/**
 * Spatial Hash Grid 기반 슬라이딩 충돌 해결
 * 반환: 조정된 { x, z }
 */
export function resolveCollisions(x, z, playerY, radius = 0.48, playerHeight = 1.72) {
  // 월드 플레이 가능 반경 클램프
  const LIMIT = 242;
  let px = Math.max(-LIMIT, Math.min(LIMIT, x));
  const inBridgeLand = x > -136 && x < -78;
  let pz = Math.max(inBridgeLand ? -314 : -256, Math.min(148, z));

  // 휴먼브리지 위가 아니라면 수영강 입수 방지
  const onBridge = pz < -100 && pz > -264 && px > -126 && px < -82 && playerY > 0.8;
  if (!onBridge && pz < -116.5 && pz > -145 && playerY < 1.8) {
    pz = -116.5;
  } else if (!onBridge && pz > -243.5 && pz < -220 && playerY < 1.8) {
    pz = -243.5;
  }

  const pMinY = playerY + 0.15;
  const pMaxY = playerY + playerHeight;

  const minCX = Math.floor((px - radius) / CELL_SIZE);
  const maxCX = Math.floor((px + radius) / CELL_SIZE);
  const minCZ = Math.floor((pz - radius) / CELL_SIZE);
  const maxCZ = Math.floor((pz + radius) / CELL_SIZE);

  // 2회 반복으로 코너 끼임 방지
  for (let pass = 0; pass < 2; pass++) {
    const visited = new Set();
    for (let cx = minCX; cx <= maxCX; cx++) {
      for (let cz = minCZ; cz <= maxCZ; cz++) {
        const bucket = grid.get(cellKey(cx, cz));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const col = bucket[i];
          if (!col.active || visited.has(col)) continue;
          visited.add(col);
          if (pMaxY <= col.minY || pMinY >= col.maxY) continue;

          if (col.type === 'cyl') {
            const dx = px - col.cx;
            const dz = pz - col.cz;
            const distSq = dx * dx + dz * dz;
            const minDist = col.r + radius;
            if (distSq < minDist * minDist) {
              const dist = Math.sqrt(distSq) || 0.0001;
              const push = minDist - dist;
              px += (dx / dist) * push;
              pz += (dz / dist) * push;
            }
          } else {
            // OBB 로컬 좌표 변환
            const rot = col.rot || 0;
            const cosR = Math.cos(-rot);
            const sinR = Math.sin(-rot);
            const dx = px - col.cx;
            const dz = pz - col.cz;
            const lx = dx * cosR - dz * sinR;
            const lz = dx * sinR + dz * cosR;

            const clampX = Math.max(-col.hx, Math.min(col.hx, lx));
            const clampZ = Math.max(-col.hz, Math.min(col.hz, lz));
            let ex = lx - clampX;
            let ez = lz - clampZ;
            const dSq = ex * ex + ez * ez;

            if (dSq < radius * radius) {
              if (dSq < 1e-6) {
                // 박스 내부 진입 시 가장 가까운 면으로 밀어냄
                const ox = col.hx - Math.abs(lx);
                const oz = col.hz - Math.abs(lz);
                if (ox < oz) {
                  ex = (lx >= 0 ? 1 : -1) * (ox + radius);
                  ez = 0;
                } else {
                  ex = 0;
                  ez = (lz >= 0 ? 1 : -1) * (oz + radius);
                }
              } else {
                const d = Math.sqrt(dSq);
                const push = radius - d;
                ex = (ex / d) * push;
                ez = (ez / d) * push;
              }
              const cosF = Math.cos(rot);
              const sinF = Math.sin(rot);
              px += ex * cosF - ez * sinF;
              pz += ex * sinF + ez * cosF;
            }
          }
        }
      }
    }
  }

  return { x: px, z: pz };
}
