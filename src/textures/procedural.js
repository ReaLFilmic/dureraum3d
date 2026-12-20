import * as THREE from 'three';

/**
 * 외부 이미지 의존성 없는 100% 절차적 PBR 텍스처 생성기 (<canvas> 512~1024px)
 * - 현무암(Basalt) 석재 클래딩
 * - 브러시드 알루미늄/아연 금속 패널 (빅루프·스파이럴 브리지)
 * - 골판형 금속 지붕 + 초대형 BIFF 태양광/타일 레터링 (사진 1)
 * - 두레라움 광장 화강석 포장 타일
 * - 노출 콘크리트 (거푸집 핀홀, 판재 이음새)
 * - 경사 유리 커튼월 + 야간 emissiveMap
 * - 각종 시그니처 간판/사인지 (더블콘 DOUBLE CONE, 영화의전당, kofic, 포스터)
 */

function seeded(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTex(canvas, { repeatX = 1, repeatY = 1, srgb = false, wrap = THREE.RepeatWrapping, maxAniso = 4 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createBasaltPBR() {
  const size = 512;
  const col = makeCanvas(size, size);
  const bump = makeCanvas(size, size);
  const rough = makeCanvas(size, size);
  const cCtx = col.getContext('2d');
  const bCtx = bump.getContext('2d');
  const rCtx = rough.getContext('2d');
  const rnd = seeded(101);

  cCtx.fillStyle = '#4e535a';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d2d2d2';
  rCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const rh = size / rows;
  const cw = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset;
      const y = r * rh;
      const tone = 72 + Math.floor(rnd() * 28);
      const warm = Math.floor(rnd() * 6);
      cCtx.fillStyle = `rgb(${tone + warm}, ${tone + 2 + warm * 0.5}, ${tone + 7})`;
      cCtx.fillRect(x + 2, y + 2, cw - 4, rh - 4);

      const bv = 128 + Math.floor((rnd() - 0.5) * 44);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 2, y + 2, cw - 4, rh - 4);

      const rv = 185 + Math.floor(rnd() * 45);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x + 2, y + 2, cw - 4, rh - 4);

      // 수직 줄눈 강조
      cCtx.strokeStyle = 'rgba(22,25,30,0.68)';
      cCtx.lineWidth = 2.5;
      cCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
      bCtx.strokeStyle = '#303030';
      bCtx.lineWidth = 3;
      bCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
    }
  }

  // 미세한 다공성 현무암 노이즈 + 웨더링 줄무늬
  for (let i = 0; i < 6500; i++) {
    const px = rnd() * size;
    const py = rnd() * size;
    const s = 1 + rnd() * 2.2;
    const dark = rnd() > 0.45;
    cCtx.fillStyle = dark ? 'rgba(18,20,24,0.28)' : 'rgba(165,172,180,0.16)';
    cCtx.fillRect(px, py, s, s);
    bCtx.fillStyle = dark ? 'rgba(40,40,40,0.35)' : 'rgba(210,210,210,0.22)';
    bCtx.fillRect(px, py, s, s);
  }
  for (let i = 0; i < 40; i++) {
    const px = rnd() * size;
    const grad = cCtx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, 'rgba(20,22,26,0.14)');
    grad.addColorStop(0.5, 'rgba(20,22,26,0.02)');
    grad.addColorStop(1, 'rgba(20,22,26,0.1)');
    cCtx.fillStyle = grad;
    cCtx.fillRect(px, 0, 4 + rnd() * 8, size);
  }

  return {
    map: finalizeTex(col, { srgb: true }),
    bumpMap: finalizeTex(bump),
    roughnessMap: finalizeTex(rough),
  };
}

export function createBrushedAluminumPBR() {
  const size = 512;
  const col = makeCanvas(size, size);
  const bump = makeCanvas(size, size);
  const rough = makeCanvas(size, size);
  const metal = makeCanvas(size, size);
  const cCtx = col.getContext('2d');
  const bCtx = bump.getContext('2d');
  const rCtx = rough.getContext('2d');
  const mCtx = metal.getContext('2d');
  const rnd = seeded(202);

  cCtx.fillStyle = '#c4cbd4';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#5c5c5c';
  rCtx.fillRect(0, 0, size, size);
  mCtx.fillStyle = '#e0e0e0';
  mCtx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 4;
  const rh = size / rows;
  const cw = size / cols;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const y = r * rh;
      const v = 186 + Math.floor((rnd() - 0.5) * 20);
      cCtx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 10})`;
      cCtx.fillRect(x + 2, y + 2, cw - 4, rh - 4);

      const rv = 72 + Math.floor(rnd() * 34);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x + 2, y + 2, cw - 4, rh - 4);

      // 미세 헤어라인 브러싱
      for (let i = 0; i < 42; i++) {
        const ly = y + 3 + rnd() * (rh - 6);
        cCtx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(90,100,115,0.09)';
        cCtx.fillRect(x + 2, ly, cw - 4, 1);
      }

      // 패널 이음새
      cCtx.strokeStyle = 'rgba(52,60,72,0.52)';
      cCtx.lineWidth = 2;
      cCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
      bCtx.strokeStyle = '#2b2b2b';
      bCtx.lineWidth = 2.5;
      bCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
      mCtx.strokeStyle = '#555555';
      mCtx.lineWidth = 2;
      mCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);

      // 리벳 힌트
      cCtx.fillStyle = 'rgba(65,75,88,0.45)';
      const pad = 7;
      for (const [rx, ry] of [[x + pad, y + pad], [x + cw - pad, y + pad], [x + pad, y + rh - pad], [x + cw - pad, y + rh - pad]]) {
        cCtx.beginPath(); cCtx.arc(rx, ry, 1.5, 0, Math.PI * 2); cCtx.fill();
      }
    }
  }

  return {
    map: finalizeTex(col, { srgb: true }),
    bumpMap: finalizeTex(bump),
    roughnessMap: finalizeTex(rough),
    metalnessMap: finalizeTex(metal),
  };
}

/**
 * 스몰루프 상단 경사 골판형 금속 지붕 + 초대형 BIFF 태양광 모듈 레터링 (사진 1 정면 조감)
 */
export function createSmallRoofBiffPBR() {
  const w = 1024, h = 1024;
  const col = makeCanvas(w, h);
  const bump = makeCanvas(w, h);
  const rough = makeCanvas(w, h);
  const cCtx = col.getContext('2d');
  const bCtx = bump.getContext('2d');
  const rCtx = rough.getContext('2d');
  const rnd = seeded(303);

  cCtx.fillStyle = '#9aa1aa';
  cCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#787878';
  rCtx.fillRect(0, 0, w, h);

  // 세로 방향 골판형 금속 리브
  for (let x = 0; x < w; x += 6) {
    const shade = (x / 6) % 2 === 0 ? 18 : -16;
    cCtx.fillStyle = `rgb(${152 + shade}, ${158 + shade}, ${167 + shade})`;
    cCtx.fillRect(x, 0, 3, h);
    bCtx.fillStyle = shade > 0 ? '#bcbcbc' : '#4a4a4a';
    bCtx.fillRect(x, 0, 3, h);
  }
  // 가로 패널 이음새
  for (let y = 0; y < h; y += 64) {
    cCtx.fillStyle = 'rgba(55,62,72,0.34)';
    cCtx.fillRect(0, y, w, 2);
    bCtx.fillStyle = '#303030';
    bCtx.fillRect(0, y, w, 2);
  }
  // 미세 오염
  for (let i = 0; i < 400; i++) {
    cCtx.fillStyle = `rgba(60,65,75,${(rnd() * 0.08).toFixed(3)})`;
    cCtx.fillRect(rnd() * w, rnd() * h, 14 + rnd() * 28, 30 + rnd() * 120);
  }

  // 상단에 짙은 회남색 타일/태양광 모듈로 형성된 초대형 "BIFF" 레터링
  const maskCanvas = makeCanvas(w, h);
  const mCtx = maskCanvas.getContext('2d');
  mCtx.fillStyle = '#000';
  mCtx.fillRect(0, 0, w, h);
  mCtx.fillStyle = '#fff';
  mCtx.font = '900 265px "Arial Black", Impact, sans-serif';
  mCtx.textAlign = 'center';
  mCtx.textBaseline = 'middle';
  mCtx.save();
  mCtx.translate(w / 2, 235);
  mCtx.scale(1.18, 0.78);
  mCtx.fillText('BIFF', 0, 0);
  mCtx.restore();

  const img = mCtx.getImageData(0, 0, w, h).data;
  const tileSize = 8;
  for (let y = 80; y < 390; y += tileSize) {
    for (let x = 40; x < w - 40; x += tileSize) {
      const idx = ((y + 3) * w + (x + 3)) * 4;
      if (img[idx] > 128) {
        const tv = 42 + Math.floor(rnd() * 18);
        cCtx.fillStyle = `rgb(${tv}, ${tv + 7}, ${tv + 18})`;
        cCtx.fillRect(x, y, tileSize - 1, tileSize - 1);
        rCtx.fillStyle = '#383838';
        rCtx.fillRect(x, y, tileSize - 1, tileSize - 1);
        bCtx.fillStyle = '#cfcfcf';
        bCtx.fillRect(x, y, tileSize - 1, tileSize - 1);
      }
    }
  }

  return {
    map: finalizeTex(col, { srgb: true, wrap: THREE.ClampToEdgeWrapping }),
    bumpMap: finalizeTex(bump, { wrap: THREE.ClampToEdgeWrapping }),
    roughnessMap: finalizeTex(rough, { wrap: THREE.ClampToEdgeWrapping }),
  };
}

export function createGranitePlazaPBR() {
  const size = 512;
  const col = makeCanvas(size, size);
  const bump = makeCanvas(size, size);
  const rough = makeCanvas(size, size);
  const cCtx = col.getContext('2d');
  const bCtx = bump.getContext('2d');
  const rCtx = rough.getContext('2d');
  const rnd = seeded(404);

  cCtx.fillStyle = '#b4b0a7';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, size, size);

  const rows = 8, cols = 8;
  const rh = size / rows, cw = size / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw, y = r * rh;
      const base = 166 + Math.floor((rnd() - 0.5) * 24);
      const warm = Math.floor(rnd() * 8);
      cCtx.fillStyle = `rgb(${base + warm}, ${base + warm - 3}, ${base - 9})`;
      cCtx.fillRect(x + 1.5, y + 1.5, cw - 3, rh - 3);
      const rv = 185 + Math.floor((rnd() - 0.5) * 40);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x + 1.5, y + 1.5, cw - 3, rh - 3);
      cCtx.strokeStyle = 'rgba(92,88,82,0.5)';
      cCtx.lineWidth = 2;
      cCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
      bCtx.strokeStyle = '#383838';
      bCtx.lineWidth = 2;
      bCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
    }
  }
  // 미세 화강암 반점 + 은은한 웨더링
  for (let i = 0; i < 6000; i++) {
    const dark = rnd() > 0.48;
    cCtx.fillStyle = dark ? 'rgba(60,58,54,0.16)' : 'rgba(240,238,232,0.18)';
    cCtx.fillRect(rnd() * size, rnd() * size, 1.5, 1.5);
  }
  return {
    map: finalizeTex(col, { srgb: true }),
    bumpMap: finalizeTex(bump),
    roughnessMap: finalizeTex(rough),
  };
}

export function createExposedConcretePBR() {
  const size = 512;
  const col = makeCanvas(size, size);
  const bump = makeCanvas(size, size);
  const cCtx = col.getContext('2d');
  const bCtx = bump.getContext('2d');
  const rnd = seeded(505);

  cCtx.fillStyle = '#a3a6aa';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#8a8a8a';
  bCtx.fillRect(0, 0, size, size);

  const rows = 4, cols = 2;
  const rh = size / rows, cw = size / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw, y = r * rh;
      const tone = 152 + Math.floor((rnd() - 0.5) * 20);
      cCtx.fillStyle = `rgb(${tone},${tone + 2},${tone + 4})`;
      cCtx.fillRect(x + 1, y + 1, cw - 2, rh - 2);
      cCtx.strokeStyle = 'rgba(70,74,78,0.45)';
      cCtx.lineWidth = 2;
      cCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
      // 거푸집 핀홀 (콘 타이홀)
      const pts = [
        [x + 28, y + 26], [x + cw - 28, y + 26],
        [x + 28, y + rh - 26], [x + cw - 28, y + rh - 26],
        [x + cw / 2, y + 26], [x + cw / 2, y + rh - 26],
      ];
      for (const [hx, hy] of pts) {
        cCtx.fillStyle = 'rgba(55,58,64,0.65)';
        cCtx.beginPath(); cCtx.arc(hx, hy, 3.2, 0, Math.PI * 2); cCtx.fill();
        bCtx.fillStyle = '#252525';
        bCtx.beginPath(); bCtx.arc(hx, hy, 3.8, 0, Math.PI * 2); bCtx.fill();
      }
    }
  }
  for (let i = 0; i < 4500; i++) {
    cCtx.fillStyle = rnd() > 0.5 ? 'rgba(60,62,66,0.12)' : 'rgba(225,228,232,0.1)';
    cCtx.fillRect(rnd() * size, rnd() * size, 2, 2);
  }
  return {
    map: finalizeTex(col, { srgb: true }),
    bumpMap: finalizeTex(bump),
  };
}

export function createCurtainWallPBR() {
  const size = 512;
  const col = makeCanvas(size, size);
  const emi = makeCanvas(size, size);
  const rough = makeCanvas(size, size);
  const cCtx = col.getContext('2d');
  const eCtx = emi.getContext('2d');
  const rCtx = rough.getContext('2d');
  const rnd = seeded(606);

  cCtx.fillStyle = '#2c4257';
  cCtx.fillRect(0, 0, size, size);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#242424';
  rCtx.fillRect(0, 0, size, size);

  const rows = 8, cols = 4;
  const rh = size / rows, cw = size / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw, y = r * rh;
      const g = cCtx.createLinearGradient(x, y, x + cw, y + rh);
      const bShift = Math.floor(rnd() * 18);
      g.addColorStop(0, `rgb(${40 + bShift}, ${66 + bShift}, ${94 + bShift})`);
      g.addColorStop(0.55, `rgb(${54 + bShift}, ${88 + bShift}, ${118 + bShift})`);
      g.addColorStop(1, `rgb(${28 + bShift}, ${52 + bShift}, ${76 + bShift})`);
      cCtx.fillStyle = g;
      cCtx.fillRect(x + 3, y + 3, cw - 6, rh - 6);

      // 멀리언 프레임
      cCtx.strokeStyle = '#1b242e';
      cCtx.lineWidth = 4;
      cCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
      rCtx.strokeStyle = '#b0b0b0';
      rCtx.lineWidth = 4;
      rCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);

      // 야간 내부 따뜻한 조명 투과
      const litChance = rnd();
      if (litChance > 0.36) {
        const alpha = 0.25 + rnd() * 0.6;
        eCtx.fillStyle = litChance > 0.78
          ? `rgba(255, 224, 168, ${alpha.toFixed(2)})`
          : `rgba(170, 205, 235, ${(alpha * 0.65).toFixed(2)})`;
        eCtx.fillRect(x + 5, y + 5, cw - 10, rh - 10);
      }
    }
  }

  return {
    map: finalizeTex(col, { srgb: true }),
    emissiveMap: finalizeTex(emi, { srgb: true }),
    roughnessMap: finalizeTex(rough),
  };
}

export function createRoadPBR() {
  const size = 512;
  const col = makeCanvas(size, size);
  const rough = makeCanvas(size, size);
  const cCtx = col.getContext('2d');
  const rCtx = rough.getContext('2d');
  const rnd = seeded(707);

  cCtx.fillStyle = '#363a40';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 8000; i++) {
    const v = 42 + Math.floor(rnd() * 28);
    cCtx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    cCtx.fillRect(rnd() * size, rnd() * size, 2, 2);
  }
  // 차선 표시
  cCtx.fillStyle = '#d9a426';
  cCtx.fillRect(0, size * 0.49, size, 5);
  cCtx.fillRect(0, size * 0.515, size, 5);
  cCtx.fillStyle = '#e8edf2';
  for (let x = 20; x < size; x += 88) {
    cCtx.fillRect(x, size * 0.25, 42, 4);
    cCtx.fillRect(x, size * 0.75, 42, 4);
  }
  cCtx.fillRect(0, 12, size, 4);
  cCtx.fillRect(0, size - 16, size, 4);

  return {
    map: finalizeTex(col, { srgb: true }),
    roughnessMap: finalizeTex(rough),
  };
}

export function createParkingLotPBR() {
  const size = 512;
  const col = makeCanvas(size, size);
  const cCtx = col.getContext('2d');
  const rnd = seeded(808);
  cCtx.fillStyle = '#474c52';
  cCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 5500; i++) {
    const v = 60 + Math.floor(rnd() * 26);
    cCtx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    cCtx.fillRect(rnd() * size, rnd() * size, 2, 2);
  }
  // 주차 구획선
  cCtx.strokeStyle = 'rgba(236, 240, 244, 0.85)';
  cCtx.lineWidth = 4;
  for (let x = 0; x <= size; x += 64) {
    cCtx.beginPath();
    cCtx.moveTo(x, 40);
    cCtx.lineTo(x, 196);
    cCtx.stroke();
    cCtx.beginPath();
    cCtx.moveTo(x, 316);
    cCtx.lineTo(x, 472);
    cCtx.stroke();
  }
  cCtx.beginPath();
  cCtx.moveTo(0, 196); cCtx.lineTo(size, 196);
  cCtx.moveTo(0, 316); cCtx.lineTo(size, 316);
  cCtx.stroke();
  return { map: finalizeTex(col, { srgb: true }) };
}

export function createSignTexture(kind) {
  if (kind === 'doubleCone') {
    const c = makeCanvas(512, 160);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 160);
    ctx.fillStyle = '#f8fbff';
    ctx.shadowColor = 'rgba(255,255,255,0.45)';
    ctx.shadowBlur = 10;
    ctx.font = '800 54px "Pretendard", "Noto Sans KR", sans-serif';
    ctx.fillText('더블콘', 24, 68);
    ctx.font = '700 44px "Arial", sans-serif';
    ctx.fillText('DOUBLE CONE', 24, 128);
    return finalizeTex(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
  }
  if (kind === 'cinemaLogo') {
    const c = makeCanvas(768, 180);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 768, 180);
    ctx.fillStyle = '#f5f8fc';
    ctx.font = '900 72px "Pretendard", "Noto Sans KR", sans-serif';
    ctx.fillText('영화의전당', 32, 92);
    ctx.font = '600 28px "Arial", sans-serif';
    ctx.fillStyle = '#d5e2f2';
    ctx.fillText('BUSAN CINEMA CENTER', 36, 134);
    // 컬러풀 리본 웨이브 로고
    const colors = ['#e53935', '#f59e0b', '#22c55e', '#0ea5e9'];
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = colors[i];
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(455 + i * 24, 118);
      ctx.bezierCurveTo(490 + i * 22, 32, 540 + i * 22, 145, 595 + i * 24, 58);
      ctx.stroke();
    }
    return finalizeTex(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
  }
  if (kind === 'kofic') {
    const c = makeCanvas(512, 128);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 128);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 88px "Arial Black", sans-serif';
    ctx.fillText('kofic', 24, 88);
    ctx.font = '700 32px "Noto Sans KR", sans-serif';
    ctx.fillStyle = '#c8e4ff';
    ctx.fillText('영화진흥위원회', 250, 84);
    return finalizeTex(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
  }
  if (kind === 'poster1' || kind === 'poster2' || kind === 'poster3') {
    const c = makeCanvas(256, 384);
    const ctx = c.getContext('2d');
    const palettes = {
      poster1: ['#0f172a', '#e53935', '#f59e0b', 'BIFF OPENING', '2026 BUSAN'],
      poster2: ['#0c2d48', '#2e8bc0', '#38bdf8', 'CINEMA WAVE', 'OUTDOOR'],
      poster3: ['#1f1135', '#8b5cf6', '#f472b6', 'MIDNIGHT FILM', 'RETROSPECTIVE'],
    }[kind];
    const g = ctx.createLinearGradient(0, 0, 0, 384);
    g.addColorStop(0, palettes[0]);
    g.addColorStop(0.55, palettes[1]);
    g.addColorStop(1, '#080c14');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 384);
    ctx.fillStyle = palettes[2];
    ctx.beginPath();
    ctx.arc(128, 165, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(28, 28, 200, 328);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(palettes[3], 128, 300);
    ctx.font = '600 16px "Arial", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(palettes[4], 128, 328);
    return finalizeTex(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
  }
  // Vertical Outdoor LED Signage
  const c = makeCanvas(256, 512);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 256, 512);
  g.addColorStop(0, '#00e5ff');
  g.addColorStop(0.5, '#00b4d8');
  g.addColorStop(1, '#2563eb');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.beginPath(); ctx.arc(128, 185, 76, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BIFF', 128, 345);
  ctx.font = '700 22px "Noto Sans KR", sans-serif';
  ctx.fillText(kind === 'bannerLeft' ? '영화의전당' : '야외극장', 128, 390);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(32, 420, 192, 56);
  return finalizeTex(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}

export function createGrassPBR() {
  const size = 256;
  const col = makeCanvas(size, size);
  const ctx = col.getContext('2d');
  const rnd = seeded(909);
  ctx.fillStyle = '#4e6f3d';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 6500; i++) {
    const g = 92 + Math.floor(rnd() * 44);
    const r = Math.floor(g * 0.68 + rnd() * 14);
    const b = Math.floor(g * 0.44);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(rnd() * size, rnd() * size, 2, 3);
  }
  return { map: finalizeTex(col, { srgb: true, repeatX: 16, repeatY: 16 }) };
}

export function buildAllTextures() {
  return {
    basalt: createBasaltPBR(),
    aluminum: createBrushedAluminumPBR(),
    smallRoofBiff: createSmallRoofBiffPBR(),
    granite: createGranitePlazaPBR(),
    concrete: createExposedConcretePBR(),
    curtainWall: createCurtainWallPBR(),
    road: createRoadPBR(),
    parking: createParkingLotPBR(),
    grass: createGrassPBR(),
    signs: {
      doubleCone: createSignTexture('doubleCone'),
      cinemaLogo: createSignTexture('cinemaLogo'),
      kofic: createSignTexture('kofic'),
      poster1: createSignTexture('poster1'),
      poster2: createSignTexture('poster2'),
      poster3: createSignTexture('poster3'),
      bannerLeft: createSignTexture('bannerLeft'),
      bannerRight: createSignTexture('bannerRight'),
    },
  };
}
