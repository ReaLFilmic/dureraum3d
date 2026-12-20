import * as THREE from 'three';

/**
 * 레퍼런스 3D 건축 모듈 기준 절차적 PBR 텍스처 & 간판 생성기 (100% Canvas 기반)
 * - 현무암(Basalt) 정밀 장방형 애슐러 석재 블록 (1:2 러닝본드, 깊은 줄눈, 웨더링)
 * - roofFascia: 빅루프·스몰루프·스파이럴 브리지·더블콘 칼라용 매트/새틴 다크 그래파이트 복합 패널
 * - roofTop: 빅루프 상단 웨더링 라이트 그레이 콘크리트/티타늄 패널 (원형 채광구 주변)
 * - smallRoofBiff: 스몰루프 상단 골판/패널 금속 지붕 + 다크 슬레이트 모듈 "BIFF" 레터링
 * - darkTilePlaza: 야외극장 및 더블콘 하부 짙은 회흑색 사각 바닥 타일
 * - granite: 두레라움 외부 광장 웜 라이트 그레이 화강석 사각 포장재
 * - concrete: 더블콘 날개벽·계단·사선 기둥용 노출 콘크리트
 * - curtainWall: 짙은 반사 유리 + 정밀 알루미늄 멀리언 그리드 (야간 emissive 포함)
 * - signs: 더블콘, 영화의전당라이브러리(THE LIBRARY), 영화의전당 컬러 리본, 비프힐, 시네마운틴,
 *          BUSAN International Film Festival, GRAMMA, 안내사인, CAUTION 주의판, BIFF 포토월,
 *          포스터 보드, 수직 블루 LED 배너, kofic 등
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

function finalizeTex(canvas, { repeatX = 1, repeatY = 1, srgb = false, wrap = THREE.RepeatWrapping, maxAniso = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 1) 현무암 애슐러 석재 클래딩 (시네마운틴, 비프힐, 야외극장 스크린 월)
 *    레퍼런스 기준: 차분한 웜 차콜-미디엄 그레이, 날카로운 1:2 러닝본드 줄눈, 세밀한 다공질 노이즈
 */
export function createBasaltPBR() {
  const size = 1024;
  const col = makeCanvas(size, size);
  const bump = makeCanvas(size, size);
  const rough = makeCanvas(size, size);
  const cCtx = col.getContext('2d');
  const bCtx = bump.getContext('2d');
  const rCtx = rough.getContext('2d');
  const rnd = seeded(101);

  // 어두운 줄눈 베이스
  cCtx.fillStyle = '#2b2d30';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#262626';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#ececec';
  rCtx.fillRect(0, 0, size, size);

  const rows = 16;
  const cols = 8;
  const rh = size / rows;
  const cw = size / cols;
  const gap = 3;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset;
      const y = r * rh;
      // 웜 차콜~미디엄 그레이 자연스러운 석재 톤 편차
      const base = 78 + Math.floor(rnd() * 30);
      const warm = Math.floor((rnd() - 0.35) * 6);
      cCtx.fillStyle = `rgb(${base + warm}, ${base + warm - 1}, ${base + 2})`;
      cCtx.fillRect(x + gap, y + gap, cw - gap * 2, rh - gap * 2);

      // 상단 미세 하이라이트 & 하단 미세 음영으로 베벨 입체감
      cCtx.fillStyle = 'rgba(215, 218, 222, 0.08)';
      cCtx.fillRect(x + gap, y + gap, cw - gap * 2, 2);
      cCtx.fillStyle = 'rgba(18, 20, 22, 0.16)';
      cCtx.fillRect(x + gap, y + rh - gap - 2, cw - gap * 2, 2);

      const bv = 136 + Math.floor((rnd() - 0.5) * 38);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + gap, y + gap, cw - gap * 2, rh - gap * 2);

      const rv = 200 + Math.floor(rnd() * 38);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x + gap, y + gap, cw - gap * 2, rh - gap * 2);
    }
  }

  // 세밀한 현무암 기공 및 입자 노이즈
  for (let i = 0; i < 18000; i++) {
    const px = rnd() * size;
    const py = rnd() * size;
    const s = 1 + rnd() * 2.1;
    const dark = rnd() > 0.42;
    cCtx.fillStyle = dark ? 'rgba(18, 20, 22, 0.25)' : 'rgba(175, 178, 182, 0.12)';
    cCtx.fillRect(px, py, s, s);
    bCtx.fillStyle = dark ? 'rgba(42, 42, 42, 0.32)' : 'rgba(205, 205, 205, 0.18)';
    bCtx.fillRect(px, py, s, s);
  }

  // 은은한 세로 빗물 웨더링 스트릭
  for (let i = 0; i < 70; i++) {
    const px = rnd() * size;
    const w = 6 + rnd() * 18;
    const grad = cCtx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, 'rgba(24, 26, 28, 0.12)');
    grad.addColorStop(0.4, 'rgba(24, 26, 28, 0.02)');
    grad.addColorStop(1, 'rgba(24, 26, 28, 0.09)');
    cCtx.fillStyle = grad;
    cCtx.fillRect(px, 0, w, size);
  }

  return {
    map: finalizeTex(col, { srgb: true }),
    bumpMap: finalizeTex(bump),
    roughnessMap: finalizeTex(rough),
  };
}

/**
 * 2) 지붕 엣지 파시아 & 하부 소핏 & 더블콘 칼라용 매트-새틴 다크 그래파이트 복합 패널
 *    레퍼런스 기준: 번쩍이는 크롬이 아니라 차분하고 묵직한 건축용 다크 징크/알루미늄 카세트 패널
 */
export function createRoofFasciaPBR() {
  const size = 512;
  const col = makeCanvas(size, size);
  const bump = makeCanvas(size, size);
  const rough = makeCanvas(size, size);
  const metal = makeCanvas(size, size);
  const cCtx = col.getContext('2d');
  const bCtx = bump.getContext('2d');
  const rCtx = rough.getContext('2d');
  const mCtx = metal.getContext('2d');
  const rnd = seeded(211);

  cCtx.fillStyle = '#33363a';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#303030';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#9c9c9c';
  rCtx.fillRect(0, 0, size, size);
  mCtx.fillStyle = '#606060';
  mCtx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 4;
  const rh = size / rows;
  const cw = size / cols;
  const seam = 2.5;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const y = r * rh;
      const v = 64 + Math.floor((rnd() - 0.5) * 18);
      cCtx.fillStyle = `rgb(${v + 1}, ${v + 2}, ${v + 4})`;
      cCtx.fillRect(x + seam, y + seam, cw - seam * 2, rh - seam * 2);

      // 패널 상하 옅은 수직 그라데이션 (미세한 금속 결 & 오염)
      const g = cCtx.createLinearGradient(x, y, x, y + rh);
      g.addColorStop(0, 'rgba(255,255,255,0.04)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.0)');
      g.addColorStop(1, 'rgba(0,0,0,0.09)');
      cCtx.fillStyle = g;
      cCtx.fillRect(x + seam, y + seam, cw - seam * 2, rh - seam * 2);

      bCtx.fillStyle = `rgb(${132 + Math.floor((rnd() - 0.5) * 14)},132,132)`;
      bCtx.fillRect(x + seam, y + seam, cw - seam * 2, rh - seam * 2);

      const rv = 136 + Math.floor(rnd() * 32); // 매트~새틴 (0.53~0.66)
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x + seam, y + seam, cw - seam * 2, rh - seam * 2);

      const mv = 74 + Math.floor(rnd() * 28); // 은은한 메탈릭 (0.29~0.40)
      mCtx.fillStyle = `rgb(${mv},${mv},${mv})`;
      mCtx.fillRect(x + seam, y + seam, cw - seam * 2, rh - seam * 2);
    }
  }

  // 미세 브러싱 입자
  for (let i = 0; i < 2400; i++) {
    cCtx.fillStyle = rnd() > 0.5 ? 'rgba(210,215,220,0.04)' : 'rgba(15,17,20,0.07)';
    cCtx.fillRect(rnd() * size, rnd() * size, 12 + rnd() * 24, 1);
  }

  return {
    map: finalizeTex(col, { srgb: true }),
    bumpMap: finalizeTex(bump),
    roughnessMap: finalizeTex(rough),
    metalnessMap: finalizeTex(metal),
  };
}

/**
 * 3) 빅루프 상판용 웨더링 라이트 그레이 티타늄/콘크리트 패널 텍스처
 */
export function createRoofTopPBR() {
  const size = 1024;
  const col = makeCanvas(size, size);
  const bump = makeCanvas(size, size);
  const rough = makeCanvas(size, size);
  const cCtx = col.getContext('2d');
  const bCtx = bump.getContext('2d');
  const rCtx = rough.getContext('2d');
  const rnd = seeded(222);

  cCtx.fillStyle = '#707374';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#bebebe';
  rCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 8;
  const rh = size / rows;
  const cw = size / cols;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const y = r * rh;
      const v = 148 + Math.floor((rnd() - 0.5) * 28);
      const warm = Math.floor(rnd() * 6);
      cCtx.fillStyle = `rgb(${v + warm}, ${v + warm - 1}, ${v - 2})`;
      cCtx.fillRect(x + 2, y + 2, cw - 4, rh - 4);

      bCtx.fillStyle = `rgb(${132 + Math.floor((rnd() - 0.5) * 20)},132,132)`;
      bCtx.fillRect(x + 2, y + 2, cw - 4, rh - 4);

      const rv = 165 + Math.floor(rnd() * 52);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
    }
  }

  // 조감샷에서 보이는 자연스러운 빗물 얼룩 & 모틀링
  for (let i = 0; i < 480; i++) {
    const px = rnd() * size;
    const py = rnd() * size;
    const rad = 16 + rnd() * 62;
    const g = cCtx.createRadialGradient(px, py, 2, px, py, rad);
    const dark = rnd() > 0.35;
    g.addColorStop(0, dark ? 'rgba(62, 64, 66, 0.14)' : 'rgba(220, 218, 210, 0.11)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    cCtx.fillStyle = g;
    cCtx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
  }

  return {
    map: finalizeTex(col, { srgb: true }),
    bumpMap: finalizeTex(bump),
    roughnessMap: finalizeTex(rough),
  };
}

/**
 * 4) 난간/알루미늄 트림용 새틴 실버-그레이 금속
 */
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

  cCtx.fillStyle = '#aeb4ba';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#8e8e8e';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#7c7c7c';
  rCtx.fillRect(0, 0, size, size);
  mCtx.fillStyle = '#a8a8a8';
  mCtx.fillRect(0, 0, size, size);

  const rows = 4, cols = 4;
  const rh = size / rows, cw = size / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw, y = r * rh;
      const v = 166 + Math.floor((rnd() - 0.5) * 18);
      cCtx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 5})`;
      cCtx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
      for (let i = 0; i < 36; i++) {
        cCtx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(65,70,75,0.08)';
        cCtx.fillRect(x + 2, y + 3 + rnd() * (rh - 6), cw - 4, 1);
      }
      cCtx.strokeStyle = 'rgba(48,52,58,0.48)';
      cCtx.lineWidth = 2;
      cCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
      bCtx.strokeStyle = '#383838';
      bCtx.lineWidth = 2;
      bCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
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
 * 5) 스몰루프 상단 경사 패널/골판 금속 지붕 + 초대형 다크 모듈 "BIFF" 레터링 (조감 레퍼런스 일치)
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

  // 웨더링 라이트 그레이 금속 베이스
  cCtx.fillStyle = '#a4a6a4';
  cCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#828282';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#9a9a9a';
  rCtx.fillRect(0, 0, w, h);

  // 세로 스탠딩 심(Standing Seam) 금속 골
  for (let x = 0; x < w; x += 8) {
    const shade = (x / 8) % 2 === 0 ? 10 : -11;
    cCtx.fillStyle = `rgb(${158 + shade}, ${160 + shade}, ${158 + shade})`;
    cCtx.fillRect(x, 0, 4, h);
    bCtx.fillStyle = shade > 0 ? '#a8a8a8' : '#5a5a5a';
    bCtx.fillRect(x, 0, 4, h);
  }
  // 가로 이음매 그리드
  for (let y = 0; y < h; y += 64) {
    cCtx.fillStyle = 'rgba(48, 50, 54, 0.38)';
    cCtx.fillRect(0, y, w, 2.5);
    bCtx.fillStyle = '#2d2d2d';
    bCtx.fillRect(0, y, w, 2.5);
  }
  // 굵은 세로 구획선
  for (let x = 0; x < w; x += 128) {
    cCtx.fillStyle = 'rgba(48, 50, 54, 0.34)';
    cCtx.fillRect(x, 0, 2.5, h);
  }
  // 자연스러운 빗물 얼룩/웨더링
  for (let i = 0; i < 520; i++) {
    cCtx.fillStyle = `rgba(54, 56, 58, ${(rnd() * 0.1).toFixed(3)})`;
    cCtx.fillRect(rnd() * w, rnd() * h, 18 + rnd() * 44, 40 + rnd() * 140);
  }

  // 상단(시네마운틴 상부)에 짙은 차콜 타일/태양광 모듈로 새긴 초대형 "BIFF" 레터링
  const maskCanvas = makeCanvas(w, h);
  const mCtx = maskCanvas.getContext('2d');
  mCtx.fillStyle = '#000';
  mCtx.fillRect(0, 0, w, h);
  mCtx.fillStyle = '#fff';
  mCtx.font = '900 285px "Arial Black", Impact, sans-serif';
  mCtx.textAlign = 'center';
  mCtx.textBaseline = 'middle';
  mCtx.save();
  mCtx.translate(w / 2, 238);
  mCtx.scale(1.16, 0.80);
  mCtx.fillText('BIFF', 0, 0);
  mCtx.restore();

  const img = mCtx.getImageData(0, 0, w, h).data;
  const tileW = 10, tileH = 10;
  for (let y = 70; y < 410; y += tileH) {
    for (let x = 30; x < w - 30; x += tileW) {
      const idx = ((y + 4) * w + (x + 4)) * 4;
      if (img[idx] > 128) {
        const tv = 34 + Math.floor(rnd() * 16);
        cCtx.fillStyle = `rgb(${tv}, ${tv + 3}, ${tv + 7})`;
        cCtx.fillRect(x, y, tileW - 1.5, tileH - 1.5);
        rCtx.fillStyle = '#4a4a4a';
        rCtx.fillRect(x, y, tileW - 1.5, tileH - 1.5);
        bCtx.fillStyle = '#cfcfcf';
        bCtx.fillRect(x, y, tileW - 1.5, tileH - 1.5);
      }
    }
  }

  // 측면 안전난간/드레인 어두운 띠
  cCtx.fillStyle = 'rgba(42,45,48,0.45)';
  cCtx.fillRect(0, 0, 22, h);
  cCtx.fillRect(w - 22, 0, 22, h);

  return {
    map: finalizeTex(col, { srgb: true, wrap: THREE.ClampToEdgeWrapping }),
    bumpMap: finalizeTex(bump, { wrap: THREE.ClampToEdgeWrapping }),
    roughnessMap: finalizeTex(rough, { wrap: THREE.ClampToEdgeWrapping }),
  };
}

/**
 * 6) 야외극장 & 더블콘 하부 짙은 회흑색 사각 타일 포장재 (레퍼런스 야외극장/더블콘 바닥)
 */
export function createDarkTilePlazaPBR() {
  const size = 1024;
  const col = makeCanvas(size, size);
  const bump = makeCanvas(size, size);
  const rough = makeCanvas(size, size);
  const cCtx = col.getContext('2d');
  const bCtx = bump.getContext('2d');
  const rCtx = rough.getContext('2d');
  const rnd = seeded(408);

  cCtx.fillStyle = '#2d2f32';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#282828';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#e0e0e0';
  rCtx.fillRect(0, 0, size, size);

  const n = 16;
  const step = size / n;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const x = c * step, y = r * step;
      const v = 82 + Math.floor((rnd() - 0.5) * 20);
      const w = Math.floor((rnd() - 0.5) * 4);
      cCtx.fillStyle = `rgb(${v + w}, ${v + w}, ${v + 2})`;
      cCtx.fillRect(x + 2, y + 2, step - 4, step - 4);
      const rv = 178 + Math.floor((rnd() - 0.5) * 44);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x + 2, y + 2, step - 4, step - 4);
      const bv = 132 + Math.floor((rnd() - 0.5) * 24);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }
  for (let i = 0; i < 14000; i++) {
    const dark = rnd() > 0.45;
    cCtx.fillStyle = dark ? 'rgba(20,22,25,0.2)' : 'rgba(195,198,200,0.12)';
    cCtx.fillRect(rnd() * size, rnd() * size, 1.8, 1.8);
  }
  return {
    map: finalizeTex(col, { srgb: true }),
    bumpMap: finalizeTex(bump),
    roughnessMap: finalizeTex(rough),
  };
}

/**
 * 7) 외부 두레라움 광장 라이트 웜 그레이 화강석 사각 포장 타일 (조감/정면 레퍼런스)
 */
export function createGranitePlazaPBR() {
  const size = 1024;
  const col = makeCanvas(size, size);
  const bump = makeCanvas(size, size);
  const rough = makeCanvas(size, size);
  const cCtx = col.getContext('2d');
  const bCtx = bump.getContext('2d');
  const rCtx = rough.getContext('2d');
  const rnd = seeded(404);

  cCtx.fillStyle = '#75746e';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d4d4d4';
  rCtx.fillRect(0, 0, size, size);

  const n = 16;
  const step = size / n;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const x = c * step, y = r * step;
      const base = 158 + Math.floor((rnd() - 0.5) * 22);
      const warm = Math.floor(rnd() * 6);
      cCtx.fillStyle = `rgb(${base + warm}, ${base + warm - 2}, ${base - 6})`;
      cCtx.fillRect(x + 2, y + 2, step - 4, step - 4);
      const rv = 190 + Math.floor((rnd() - 0.5) * 34);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x + 2, y + 2, step - 4, step - 4);
      const bv = 132 + Math.floor((rnd() - 0.5) * 18);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }
  for (let i = 0; i < 12000; i++) {
    const dark = rnd() > 0.48;
    cCtx.fillStyle = dark ? 'rgba(65,64,60,0.14)' : 'rgba(240,238,232,0.16)';
    cCtx.fillRect(rnd() * size, rnd() * size, 1.8, 1.8);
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

  cCtx.fillStyle = '#aba9a4';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, size, size);

  const rows = 4, cols = 2;
  const rh = size / rows, cw = size / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw, y = r * rh;
      const tone = 166 + Math.floor((rnd() - 0.5) * 18);
      cCtx.fillStyle = `rgb(${tone + 1},${tone + 1},${tone - 1})`;
      cCtx.fillRect(x + 1, y + 1, cw - 2, rh - 2);
      cCtx.strokeStyle = 'rgba(72,72,70,0.42)';
      cCtx.lineWidth = 2;
      cCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
      const pts = [
        [x + 28, y + 26], [x + cw - 28, y + 26],
        [x + 28, y + rh - 26], [x + cw - 28, y + rh - 26],
      ];
      for (const [hx, hy] of pts) {
        cCtx.fillStyle = 'rgba(60,60,62,0.58)';
        cCtx.beginPath(); cCtx.arc(hx, hy, 2.8, 0, Math.PI * 2); cCtx.fill();
        bCtx.fillStyle = '#262626';
        bCtx.beginPath(); bCtx.arc(hx, hy, 3.2, 0, Math.PI * 2); bCtx.fill();
      }
    }
  }
  for (let i = 0; i < 4500; i++) {
    cCtx.fillStyle = rnd() > 0.5 ? 'rgba(60,60,62,0.1)' : 'rgba(232,230,225,0.1)';
    cCtx.fillRect(rnd() * size, rnd() * size, 2, 2);
  }
  return {
    map: finalizeTex(col, { srgb: true }),
    bumpMap: finalizeTex(bump),
  };
}

/**
 * 8) 반사 유리 커튼월 + 정밀 알루미늄 멀리언 프레임 (레퍼런스 유리 모듈 키트)
 */
export function createCurtainWallPBR() {
  const size = 512;
  const col = makeCanvas(size, size);
  const emi = makeCanvas(size, size);
  const rough = makeCanvas(size, size);
  const cCtx = col.getContext('2d');
  const eCtx = emi.getContext('2d');
  const rCtx = rough.getContext('2d');
  const rnd = seeded(606);

  cCtx.fillStyle = '#1f2832';
  cCtx.fillRect(0, 0, size, size);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#1d1d1d';
  rCtx.fillRect(0, 0, size, size);

  const rows = 8, cols = 6;
  const rh = size / rows, cw = size / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw, y = r * rh;
      const g = cCtx.createLinearGradient(x, y, x + cw, y + rh);
      const shift = Math.floor(rnd() * 14);
      g.addColorStop(0, `rgb(${28 + shift}, ${40 + shift}, ${52 + shift})`);
      g.addColorStop(0.5, `rgb(${44 + shift}, ${62 + shift}, ${78 + shift})`);
      g.addColorStop(1, `rgb(${20 + shift}, ${30 + shift}, ${42 + shift})`);
      cCtx.fillStyle = g;
      cCtx.fillRect(x + 2.5, y + 2.5, cw - 5, rh - 5);

      // 대각선 약한 하늘 반사 하이라이트
      if (rnd() > 0.45) {
        cCtx.fillStyle = 'rgba(180, 210, 232, 0.08)';
        cCtx.beginPath();
        cCtx.moveTo(x + 3, y + rh * 0.65);
        cCtx.lineTo(x + cw * 0.6, y + 3);
        cCtx.lineTo(x + cw - 3, y + 3);
        cCtx.lineTo(x + cw - 3, y + rh * 0.35);
        cCtx.lineTo(x + cw * 0.35, y + rh - 3);
        cCtx.lineTo(x + 3, y + rh - 3);
        cCtx.closePath();
        cCtx.fill();
      }

      // 얇은 알루미늄 멀리언 프레임
      cCtx.strokeStyle = '#3a4048';
      cCtx.lineWidth = r % 2 === 0 ? 4.5 : 3;
      cCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
      rCtx.strokeStyle = '#a8a8a8';
      rCtx.lineWidth = 4;
      rCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);

      // 야간 내부 따뜻한/차가운 조명
      const litChance = rnd();
      if (litChance > 0.44) {
        const alpha = 0.22 + rnd() * 0.56;
        eCtx.fillStyle = litChance > 0.78
          ? `rgba(255, 224, 168, ${alpha.toFixed(2)})`
          : `rgba(170, 205, 232, ${(alpha * 0.58).toFixed(2)})`;
        eCtx.fillRect(x + 4, y + 4, cw - 8, rh - 8);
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

  cCtx.fillStyle = '#36383b';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#cccccc';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 8000; i++) {
    const v = 42 + Math.floor(rnd() * 24);
    cCtx.fillStyle = `rgb(${v},${v + 1},${v + 2})`;
    cCtx.fillRect(rnd() * size, rnd() * size, 2, 2);
  }
  cCtx.fillStyle = '#d4a026';
  cCtx.fillRect(0, size * 0.49, size, 5);
  cCtx.fillRect(0, size * 0.515, size, 5);
  cCtx.fillStyle = '#e5e9ed';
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
  cCtx.fillStyle = '#43464a';
  cCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 5500; i++) {
    const v = 56 + Math.floor(rnd() * 24);
    cCtx.fillStyle = `rgb(${v},${v + 1},${v + 2})`;
    cCtx.fillRect(rnd() * size, rnd() * size, 2, 2);
  }
  cCtx.strokeStyle = 'rgba(232, 236, 240, 0.8)';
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

/**
 * 9) 건축 간판·사인지 모음 (레퍼런스 사이니지 키트·소품 키트 반영!)
 */
export function createSignTexture(kind) {
  const FONT_KR = '"Pretendard", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  if (kind === 'doubleCone') {
    const c = makeCanvas(512, 160);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 160);
    ctx.fillStyle = '#f8fafc';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 4;
    ctx.font = `800 58px ${FONT_KR}`;
    ctx.fillText('더블콘', 24, 70);
    ctx.font = '700 42px "Arial", sans-serif';
    ctx.fillText('DOUBLE CONE', 24, 128);
    return finalizeTex(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
  }
  if (kind === 'theLibrary') {
    const c = makeCanvas(768, 160);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 768, 160);
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 4;
    ctx.font = `800 54px ${FONT_KR}`;
    ctx.fillText('영화의전당라이브러리', 384, 72);
    ctx.font = '700 42px "Arial", sans-serif';
    ctx.fillText('THE LIBRARY', 384, 126);
    return finalizeTex(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
  }
  if (kind === 'biffHillSign') {
    const c = makeCanvas(512, 140);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 140);
    ctx.fillStyle = '#f4f6f8';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 4;
    ctx.font = `800 62px ${FONT_KR}`;
    ctx.fillText('비프힐', 20, 92);
    ctx.font = '700 40px "Arial", sans-serif';
    ctx.fillText('BIFFHILL', 238, 90);
    return finalizeTex(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
  }
  if (kind === 'cinemountainSign') {
    const c = makeCanvas(640, 140);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 640, 140);
    ctx.fillStyle = '#f4f6f8';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 4;
    ctx.font = `800 56px ${FONT_KR}`;
    ctx.fillText('시네마운틴', 20, 92);
    ctx.font = '700 38px "Arial", sans-serif';
    ctx.fillText('Cinemountain', 312, 90);
    return finalizeTex(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
  }
  if (kind === 'biffFestivalSign') {
    const c = makeCanvas(640, 180);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 640, 180);
    ctx.fillStyle = '#f4f6f8';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = 4;
    ctx.font = '800 84px "Arial Black", sans-serif';
    ctx.fillText('BUSAN', 320, 92);
    ctx.font = '600 34px "Arial", sans-serif';
    ctx.fillText('International Film Festival', 320, 144);
    return finalizeTex(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
  }
  if (kind === 'grammaSign') {
    const c = makeCanvas(512, 128);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 128);
    ctx.fillStyle = '#f4f6f8';
    ctx.textAlign = 'center';
    ctx.font = '800 68px "Arial", sans-serif';
    ctx.fillText('GRAMMA', 256, 72);
    ctx.font = '500 18px "Arial", sans-serif';
    ctx.fillStyle = '#dce2e8';
    ctx.fillText('CAFE & DINING • FOOD & BEVERAGE', 256, 108);
    return finalizeTex(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
  }
  if (kind === 'directionSign') {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#e5e7ea';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 250, 250);
    ctx.fillStyle = '#1f2937';
    ctx.font = `800 32px ${FONT_KR}`;
    ctx.fillText('↑ 하늘연극장', 22, 92);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(24, 122, 208, 4);
    ctx.fillStyle = '#1f2937';
    ctx.fillText('→ 영 화 관', 22, 186);
    return finalizeTex(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
  }
  if (kind === 'cautionSign') {
    const c = makeCanvas(512, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f3f5f8';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#1a56b0';
    ctx.fillRect(14, 14, 484, 72);
    ctx.fillStyle = '#e63946';
    ctx.fillRect(14, 96, 16, 146);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 44px "Arial Black", sans-serif';
    ctx.fillText('CAUTION', 256, 65);
    ctx.fillStyle = '#dc2626';
    ctx.font = `900 34px ${FONT_KR}`;
    ctx.fillText('스크린 훼손주의', 260, 148);
    ctx.fillStyle = '#1f2937';
    ctx.font = `600 18px ${FONT_KR}`;
    ctx.fillText('안전과 시설 보호를 위해 스크린에', 260, 192);
    ctx.fillText('기대거나 손을 대지 마십시오.', 260, 222);
    return finalizeTex(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
  }
  if (kind === 'biffPhotoWall') {
    const c = makeCanvas(768, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#d4d6d9';
    ctx.fillRect(0, 0, 768, 256);
    // 천공 패널 패턴
    ctx.fillStyle = 'rgba(40,44,50,0.22)';
    for (let y = 10; y < 256; y += 10) {
      for (let x = 10; x < 768; x += 10) {
        ctx.fillRect(x, y, 3, 3);
      }
    }
    ctx.fillStyle = '#1b1d22';
    ctx.font = '900 66px "Arial Black", sans-serif';
    ctx.fillText('BIFF', 46, 108);
    ctx.fillStyle = '#e53935';
    ctx.fillText('2022', 236, 108);
    ctx.fillStyle = '#2b2e33';
    ctx.font = '800 36px "Arial", sans-serif';
    ctx.fillText('27th', 48, 178);
    ctx.fillText('BUSAN International Film Festival', 148, 178);
    ctx.fillStyle = '#4b5563';
    ctx.fillRect(46, 204, 676, 8);
    return finalizeTex(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
  }
  if (kind === 'posterBoard') {
    const c = makeCanvas(768, 192);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1b1e23';
    ctx.fillRect(0, 0, 768, 192);
    const colors = [
      ['#0f172a', '#dc2626', 'OPENING'],
      ['#1e3a5f', '#38bdf8', 'GALA'],
      ['#2e1065', '#c084fc', 'ICON'],
      ['#14532d', '#84cc16', 'NEW'],
      ['#3b0764', '#f59e0b', 'SPECIAL'],
    ];
    colors.forEach(([c1, c2, lbl], i) => {
      const px = 14 + i * 150;
      const g = ctx.createLinearGradient(px, 12, px, 180);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.fillRect(px, 12, 138, 168);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.arc(px + 69, 78, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 18px "Arial", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, px + 69, 152);
    });
    return finalizeTex(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
  }
  if (kind === 'verticalBlueBanner') {
    const c = makeCanvas(192, 512);
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 192, 512);
    g.addColorStop(0, '#0ea5e9');
    g.addColorStop(0.5, '#0284c7');
    g.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 192, 512);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(16, 20, 160, 472);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 42px "Arial Black", sans-serif';
    ctx.fillText('BIFF', 96, 120);
    ctx.font = `700 22px ${FONT_KR}`;
    ctx.fillText('영화의전당', 96, 168);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(96, 290, 44, 0, Math.PI * 2); ctx.fill();
    ctx.font = '700 18px "Arial", sans-serif';
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText('BUSAN CINEMA', 96, 405);
    ctx.fillText('CENTER', 96, 432);
    return finalizeTex(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
  }
  if (kind === 'cinemaLogo') {
    const c = makeCanvas(768, 180);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 768, 180);
    ctx.fillStyle = '#f5f8fc';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 4;
    ctx.font = `900 72px ${FONT_KR}`;
    ctx.fillText('영화의전당', 28, 92);
    ctx.font = '600 26px "Arial", sans-serif';
    ctx.fillStyle = '#dce6f2';
    ctx.fillText('BUSAN CINEMA CENTER', 32, 136);
    const colors = ['#e53935', '#f59e0b', '#22c55e', '#0ea5e9'];
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = colors[i];
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(465 + i * 24, 120);
      ctx.bezierCurveTo(498 + i * 22, 34, 548 + i * 22, 146, 602 + i * 24, 58);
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
    ctx.font = `700 32px ${FONT_KR}`;
    ctx.fillStyle = '#c8e4ff';
    ctx.fillText('영화진흥위원회', 250, 84);
    return finalizeTex(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
  }
  if (kind === 'poster1' || kind === 'poster2' || kind === 'poster3') {
    const c = makeCanvas(256, 384);
    const ctx = c.getContext('2d');
    const palettes = {
      poster1: ['#0f172a', '#e53935', '#f59e0b', 'BIFF OPENING', 'BUSAN'],
      poster2: ['#0c2d48', '#2e8bc0', '#38bdf8', 'CINEMA WAVE', 'OUTDOOR'],
      poster3: ['#1f1135', '#8b5cf6', '#f472b6', 'MIDNIGHT FILM', 'ARCHIVE'],
    }[kind];
    const g = ctx.createLinearGradient(0, 0, 0, 384);
    g.addColorStop(0, palettes[0]);
    g.addColorStop(0.55, palettes[1]);
    g.addColorStop(1, '#080c14');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 384);
    ctx.fillStyle = palettes[2];
    ctx.beginPath(); ctx.arc(128, 165, 68, 0, Math.PI * 2); ctx.fill();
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
  // Vertical Outdoor LED Signage (for active screening / night mode)
  const c = makeCanvas(256, 512);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 256, 512);
  g.addColorStop(0, '#0ea5e9');
  g.addColorStop(0.5, '#0284c7');
  g.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(128, 185, 72, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BIFF', 128, 345);
  ctx.font = `700 22px ${FONT_KR}`;
  ctx.fillText(kind === 'bannerLeft' ? '영화의전당' : '야외극장', 128, 390);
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
    roofFascia: createRoofFasciaPBR(),
    roofTop: createRoofTopPBR(),
    aluminum: createBrushedAluminumPBR(),
    smallRoofBiff: createSmallRoofBiffPBR(),
    darkTilePlaza: createDarkTilePlazaPBR(),
    granite: createGranitePlazaPBR(),
    concrete: createExposedConcretePBR(),
    curtainWall: createCurtainWallPBR(),
    road: createRoadPBR(),
    parking: createParkingLotPBR(),
    grass: createGrassPBR(),
    signs: {
      doubleCone: createSignTexture('doubleCone'),
      theLibrary: createSignTexture('theLibrary'),
      biffHillSign: createSignTexture('biffHillSign'),
      cinemountainSign: createSignTexture('cinemountainSign'),
      biffFestivalSign: createSignTexture('biffFestivalSign'),
      grammaSign: createSignTexture('grammaSign'),
      directionSign: createSignTexture('directionSign'),
      cautionSign: createSignTexture('cautionSign'),
      biffPhotoWall: createSignTexture('biffPhotoWall'),
      posterBoard: createSignTexture('posterBoard'),
      verticalBlueBanner: createSignTexture('verticalBlueBanner'),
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
