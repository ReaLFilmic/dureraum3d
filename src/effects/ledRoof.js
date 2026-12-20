import * as THREE from 'three';

/**
 * 빅루프 & 스몰루프 천장 시스템 + 야외극장 동적 스크린
 * - 기본 테마(0): '건축 원본(OFF)' — 레퍼런스 3D 모델과 동일한 매트 다크 그래파이트 복합 패널 소핏
 *   + 야외극장 깨끗한 매트 화이트 프로젝션 스크린
 * - L 키 전환 시 5종 LED 미디어아트 테마 순환:
 *   1: 해바라기 미디어아트
 *   2: BIFF 페스티벌 블루
 *   3: 바이올렛 스페이스프레임
 *   4: 부산 밤하늘·별빛
 *   5: 시네마 카운트다운
 */

export const LED_THEMES = [
  { id: 'off',       name: '건축 원본', full: '건축 원본 패널 (그래파이트)', bounce: '#d4dbe3', smallTint: '#484c52' },
  { id: 'sunflower', name: '해바라기', full: '해바라기 미디어아트', bounce: '#ff9d2e', smallTint: '#60a5fa' },
  { id: 'blue',      name: 'BIFF 블루', full: 'BIFF 페스티벌 블루', bounce: '#3b82f6', smallTint: '#38bdf8' },
  { id: 'violet',    name: '바이올렛', full: '바이올렛 스페이스프레임', bounce: '#b04cff', smallTint: '#c084fc' },
  { id: 'nightsky',  name: '별빛 밤하늘', full: '부산 밤하늘·별빛', bounce: '#38bdf8', smallTint: '#6366f1' },
  { id: 'countdown', name: '카운트다운', full: '시네마 카운트다운', bounce: '#f43f5e', smallTint: '#fbbf24' },
];

export function createLedRoofSystem(scene, cinemaCenter, outdoorTheater) {
  // 1) 빅루프 LED 동적 캔버스
  const ledCanvas = document.createElement('canvas');
  ledCanvas.width = 512; ledCanvas.height = 256;
  const ctx = ledCanvas.getContext('2d');
  const ledTex = new THREE.CanvasTexture(ledCanvas);
  ledTex.colorSpace = THREE.SRGBColorSpace;
  ledTex.minFilter = THREE.LinearFilter;
  ledTex.magFilter = THREE.LinearFilter;

  const bigUniforms = {
    uTex: { value: ledTex },
    uTime: { value: 0 },
    uBrightness: { value: 1.05 },
    uGrid: { value: new THREE.Vector2(190, 82) },
  };
  const bigShaderMat = new THREE.ShaderMaterial({
    uniforms: bigUniforms,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTex;
      uniform float uTime;
      uniform float uBrightness;
      uniform vec2 uGrid;
      varying vec2 vUv;
      void main() {
        vec2 cellUv = fract(vUv * uGrid);
        vec2 sampleUv = (floor(vUv * uGrid) + 0.5) / uGrid;
        vec3 col = texture2D(uTex, sampleUv).rgb;

        float d = length(cellUv - 0.5);
        float dotMask = smoothstep(0.49, 0.16, d);
        float housing = 0.24 + 0.76 * dotMask;

        vec2 dlUv = fract(vUv * vec2(12.0, 5.0));
        float dl = smoothstep(0.085, 0.015, length(dlUv - 0.5));
        vec3 downlight = vec3(1.0, 0.88, 0.62) * dl * 0.88;

        vec3 outCol = col * housing * uBrightness + downlight;
        gl_FragColor = vec4(outCol, 1.0);
      }
    `,
  });

  // 기본 건축 원본 소핏 머티리얼 (cinemaCenter의 다크 그래파이트 패널 재질 재사용!)
  const archSoffitMat = cinemaCenter.fasciaMat.clone();
  if (archSoffitMat.map) {
    const m = archSoffitMat.map.clone();
    m.needsUpdate = true;
    m.repeat.set(14, 6);
    archSoffitMat.map = m;
  }

  // 2) 스몰루프 반투명 폴리카보네이트 백라이트 셰이더
  const smallUniforms = {
    uColor: { value: new THREE.Color('#c084fc') },
    uTime: { value: 0 },
    uBrightness: { value: 0.95 },
  };
  const smallShaderMat = new THREE.ShaderMaterial({
    uniforms: smallUniforms,
    side: THREE.DoubleSide,
    transparent: true,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uBrightness;
      varying vec2 vUv;
      void main() {
        float wave = 0.82 + 0.18 * sin(vUv.y * 10.0 + uTime * 0.9) * cos(vUv.x * 8.0 - uTime * 0.5);
        float glowDots = 0.75 + 0.25 * smoothstep(0.4, 0.1, length(fract(vUv * vec2(28.0, 44.0)) - 0.5));
        vec3 col = mix(vec3(0.92, 0.9, 1.0), uColor, 0.62) * wave * glowDots * uBrightness;
        gl_FragColor = vec4(col, 0.92);
      }
    `,
  });
  const archSmallSoffitMat = cinemaCenter.fasciaMat.clone();
  if (archSmallSoffitMat.map) {
    const m2 = archSmallSoffitMat.map.clone();
    m2.needsUpdate = true;
    m2.repeat.set(8, 12);
    archSmallSoffitMat.map = m2;
  }

  // 3) 광장·더블콘 바운스 라이트
  const bounceLight1 = new THREE.PointLight('#ffffff', 0, 88, 1.3);
  bounceLight1.position.set(-48, 16, 4);
  const bounceLight2 = new THREE.PointLight('#d4dbe3', 0, 78, 1.3);
  bounceLight2.position.set(-8, 15, -6);
  const bounceTargetColor = new THREE.Color(LED_THEMES[0].bounce);
  const _tmpCol1 = new THREE.Color();
  const _tmpCol2 = new THREE.Color();
  scene.add(bounceLight1, bounceLight2);

  // 4) 야외극장 24m × 13m 동적 상영 캔버스 (1.85:1)
  const scrCanvas = document.createElement('canvas');
  scrCanvas.width = 512; scrCanvas.height = 278;
  const sCtx = scrCanvas.getContext('2d');
  const scrTex = new THREE.CanvasTexture(scrCanvas);
  scrTex.colorSpace = THREE.SRGBColorSpace;
  outdoorTheater.outdoorScreenMesh.material = new THREE.MeshBasicMaterial({ map: scrTex });

  let themeIndex = 0; // 기본값: 건축 원본 패널(OFF)
  let dayMode = 'day';
  let screeningPlaying = false; // 주간 기본: 레퍼런스와 동일한 깨끗한 매트 화이트 스크린!
  let reelIndex = 0;
  let celebrationTimer = 0;
  let lastLedDraw = -1;
  let lastScrDraw = -1;

  function drawSunflower(c, w, h, t) {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#0a6cff');
    g.addColorStop(0.5, '#0b93ff');
    g.addColorStop(1, '#0357c9');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);

    const flowers = [
      [110, 72, 68, 0.2], [275, 168, 76, -0.15],
      [425, 92, 62, 0.3], [70, 212, 54, -0.25], [390, 218, 48, 0.1],
    ];
    for (const [fx, fy, fr, spd] of flowers) {
      c.save();
      c.translate(fx, fy);
      c.rotate(t * spd);
      const petals = 20;
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2;
        c.save();
        c.rotate(a);
        const pg = c.createLinearGradient(fr * 0.35, 0, fr * 1.15, 0);
        pg.addColorStop(0, '#ea580c');
        pg.addColorStop(0.65, '#facc15');
        pg.addColorStop(1, '#fef08a');
        c.fillStyle = pg;
        c.beginPath();
        c.ellipse(fr * 0.72, 0, fr * 0.45, fr * 0.13, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
      const cg = c.createRadialGradient(0, 0, 4, 0, 0, fr * 0.42);
      cg.addColorStop(0, '#2a180a');
      cg.addColorStop(1, '#613812');
      c.fillStyle = cg;
      c.beginPath(); c.arc(0, 0, fr * 0.42, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  }

  function drawLedCanvas(t) {
    const id = celebrationTimer > 0 ? 'celebration' : LED_THEMES[themeIndex].id;
    if (id === 'off') return;

    if (id === 'celebration') {
      const grad = ctx.createLinearGradient(0, 0, 512, 256);
      const h0 = (t * 90) % 360;
      grad.addColorStop(0, `hsl(${h0}, 95%, 55%)`);
      grad.addColorStop(0.5, `hsl(${(h0 + 120) % 360}, 95%, 55%)`);
      grad.addColorStop(1, `hsl(${(h0 + 240) % 360}, 95%, 55%)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = '#fff';
      ctx.font = '900 56px "Arial Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('STAMP 6/6 COMPLETE!', 256, 138);
      ledTex.needsUpdate = true;
      return;
    }

    if (id === 'sunflower') {
      drawSunflower(ctx, 512, 256, t);
    } else if (id === 'blue') {
      const g = ctx.createLinearGradient(0, 0, 512, 256);
      g.addColorStop(0, '#0f3068');
      g.addColorStop(0.5, '#1d68c4');
      g.addColorStop(1, '#0d47a1');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 12; i++) {
        const px = ((i * 80 + t * 28) % 620) - 55;
        const py = 128 + Math.sin(t * 0.8 + i) * 75;
        const rg = ctx.createRadialGradient(px, py, 2, px, py, 72);
        rg.addColorStop(0, 'rgba(125, 211, 252, 0.55)');
        rg.addColorStop(1, 'rgba(59, 130, 246, 0.0)');
        ctx.fillStyle = rg;
        ctx.fillRect(px - 72, py - 72, 144, 144);
      }
    } else if (id === 'violet') {
      const g = ctx.createLinearGradient(0, 0, 512, 256);
      g.addColorStop(0, '#2e1065');
      g.addColorStop(0.5, '#7e22ce');
      g.addColorStop(1, '#be185d');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 8; i++) {
        const px = 256 + Math.cos(t * 0.5 + i * 0.8) * 190;
        const py = 128 + Math.sin(t * 0.7 + i * 1.1) * 80;
        const rg = ctx.createRadialGradient(px, py, 6, px, py, 90);
        rg.addColorStop(0, 'rgba(244, 114, 182, 0.52)');
        rg.addColorStop(1, 'rgba(168, 85, 247, 0.0)');
        ctx.fillStyle = rg;
        ctx.fillRect(px - 90, py - 90, 180, 180);
      }
    } else if (id === 'nightsky') {
      ctx.fillStyle = '#061126';
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 3;
      for (let row = 0; row < 5; row++) {
        ctx.beginPath();
        for (let x = 0; x <= 512; x += 16) {
          const y = 140 + row * 22 + Math.sin(x * 0.025 + t * 1.6 + row) * 10;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      for (let i = 0; i < 65; i++) {
        const sx = (i * 97 + t * 6) % 512;
        const sy = (i * 53) % 210;
        const r = 1.2 + (i % 3) * 0.8;
        ctx.fillStyle = i % 5 === 0 ? '#bae6fd' : '#ffffff';
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
      }
      const mx = (t * 140) % 680 - 80;
      const my = 40 + ((Math.floor(t / 4.8) * 31) % 80);
      const sg = ctx.createLinearGradient(mx - 65, my - 18, mx, my);
      sg.addColorStop(0, 'rgba(255,255,255,0)');
      sg.addColorStop(1, 'rgba(224,242,254,0.95)');
      ctx.strokeStyle = sg;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(mx - 65, my - 18); ctx.lineTo(mx, my); ctx.stroke();
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 512, 256);
      const scroll = (t * 75) % 64;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 20, 512, 26);
      ctx.fillRect(0, 210, 512, 26);
      ctx.fillStyle = '#e2e8f0';
      for (let x = -64; x < 580; x += 64) {
        ctx.fillRect(x + scroll, 25, 32, 16);
        ctx.fillRect(x + scroll, 215, 32, 16);
      }
      const num = 5 - (Math.floor(t) % 5);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(256, 128, 62, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '900 84px "Arial Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(num), 256, 130);
      ctx.font = '800 32px "Arial Black", sans-serif';
      ctx.fillStyle = '#ef4444';
      ctx.fillText('BIFF', 104, 130);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('2026', 408, 130);
    }
    ledTex.needsUpdate = true;
  }

  function drawScreenCanvas(t) {
    if (celebrationTimer > 0) {
      const h = (t * 100) % 360;
      const g = sCtx.createLinearGradient(0, 0, 512, 278);
      g.addColorStop(0, `hsl(${h}, 90%, 40%)`);
      g.addColorStop(1, `hsl(${(h + 150) % 360}, 90%, 35%)`);
      sCtx.fillStyle = g;
      sCtx.fillRect(0, 0, 512, 278);
      sCtx.fillStyle = '#fff';
      sCtx.textAlign = 'center';
      sCtx.font = '900 38px "Arial Black", sans-serif';
      sCtx.fillText('GRAND LIGHTSHOW', 256, 118);
      sCtx.font = '700 22px "Noto Sans KR", sans-serif';
      sCtx.fillText('영화의전당 스탬프 6/6 투어 완주 축하합니다!', 256, 166);
      scrTex.needsUpdate = true;
      return;
    }

    if (!screeningPlaying) {
      // 레퍼런스 야외극장 사진과 동일한 깨끗한 무광 화이트/라이트 그레이 스크린!
      const g = sCtx.createLinearGradient(0, 0, 0, 278);
      g.addColorStop(0, '#f4f5f6');
      g.addColorStop(1, '#e6e8ea');
      sCtx.fillStyle = g;
      sCtx.fillRect(0, 0, 512, 278);
      // 미세한 장력 프레임 라인
      sCtx.strokeStyle = 'rgba(180,185,190,0.45)';
      sCtx.lineWidth = 4;
      sCtx.strokeRect(4, 4, 504, 270);
      scrTex.needsUpdate = true;
      return;
    }

    const r = reelIndex % 3;
    if (r === 0) {
      const g = sCtx.createLinearGradient(0, 0, 512, 278);
      g.addColorStop(0, '#0a192f');
      g.addColorStop(0.5, '#1d4e89');
      g.addColorStop(1, '#e07a5f');
      sCtx.fillStyle = g;
      sCtx.fillRect(0, 0, 512, 278);
      for (let i = 0; i < 6; i++) {
        sCtx.strokeStyle = `rgba(255, 224, 150, ${0.18 + i * 0.08})`;
        sCtx.lineWidth = 4;
        sCtx.beginPath();
        for (let x = 0; x <= 512; x += 12) {
          const y = 139 + Math.sin(x * 0.015 + t * (0.9 + i * 0.1) + i) * (40 + i * 11);
          if (x === 0) sCtx.moveTo(x, y); else sCtx.lineTo(x, y);
        }
        sCtx.stroke();
      }
      sCtx.fillStyle = 'rgba(255,255,255,0.92)';
      sCtx.textAlign = 'center';
      sCtx.font = '900 32px "Arial Black", sans-serif';
      sCtx.fillText('BUSAN CINEMA CENTER', 256, 128);
      sCtx.font = '600 18px "Noto Sans KR", sans-serif';
      sCtx.fillText('OPEN-AIR SCREENING • 24m × 13m', 256, 162);
    } else if (r === 1) {
      const cols = ['#cbd5e1', '#facc15', '#22d3ee', '#22c55e', '#d946ef', '#ef4444', '#2563eb'];
      const bw = 512 / cols.length;
      cols.forEach((c, i) => {
        sCtx.fillStyle = c;
        sCtx.fillRect(i * bw, 0, bw + 1, 210);
      });
      sCtx.fillStyle = '#0f172a';
      sCtx.fillRect(0, 210, 512, 68);
      sCtx.fillStyle = '#f8fafc';
      sCtx.textAlign = 'center';
      sCtx.font = '800 22px "Arial", sans-serif';
      sCtx.fillText('BIFF FESTIVAL TEST REEL  •  ' + (t.toFixed(1)) + 's', 256, 250);
    } else {
      sCtx.fillStyle = '#071321';
      sCtx.fillRect(0, 0, 512, 278);
      const rg = sCtx.createRadialGradient(256, 120, 8, 256, 120, 145);
      rg.addColorStop(0, '#fef08a');
      rg.addColorStop(0.25, '#f97316');
      rg.addColorStop(1, 'rgba(7,19,33,0)');
      sCtx.fillStyle = rg;
      sCtx.fillRect(0, 0, 512, 278);
      sCtx.fillStyle = 'rgba(0,0,0,0.45)';
      sCtx.fillRect(0, 185, 512, 93);
      sCtx.fillStyle = '#f8fafc';
      sCtx.textAlign = 'center';
      sCtx.font = 'italic 700 28px Georgia, serif';
      sCtx.fillText('Waves of Suyeong', 256, 232);
    }
    scrTex.needsUpdate = true;
  }

  function applyTheme(idx) {
    themeIndex = ((idx % LED_THEMES.length) + LED_THEMES.length) % LED_THEMES.length;
    const theme = LED_THEMES[themeIndex];
    const isOff = theme.id === 'off' && celebrationTimer <= 0;
    cinemaCenter.bigRoofLedMesh.material = isOff ? archSoffitMat : bigShaderMat;
    cinemaCenter.smallRoofLedMesh.material = isOff ? archSmallSoffitMat : smallShaderMat;
    bounceTargetColor.set(theme.bounce);
    smallUniforms.uColor.value.set(theme.smallTint);
    if (!isOff) drawLedCanvas(0);
    return theme;
  }

  function setTimeOfDay(mode) {
    dayMode = mode;
    bigUniforms.uBrightness.value = mode === 'night' ? 1.48 : mode === 'dusk' ? 1.25 : 0.92;
    smallUniforms.uBrightness.value = mode === 'night' ? 1.28 : mode === 'dusk' ? 1.05 : 0.65;
  }

  function triggerCelebration() {
    celebrationTimer = 14.0;
    cinemaCenter.bigRoofLedMesh.material = bigShaderMat;
    cinemaCenter.smallRoofLedMesh.material = smallShaderMat;
  }

  function toggleScreening() {
    if (!screeningPlaying) {
      screeningPlaying = true;
      reelIndex = (reelIndex + 1) % 3;
      return '상영 시작 (릴 #' + (reelIndex + 1) + ')';
    }
    screeningPlaying = false;
    return '야외극장 대기 화면 (매트 화이트)';
  }

  applyTheme(0);
  drawScreenCanvas(0);

  function update(elapsed, dt) {
    bigUniforms.uTime.value = elapsed;
    smallUniforms.uTime.value = elapsed;
    if (celebrationTimer > 0) celebrationTimer = Math.max(0, celebrationTimer - dt);

    const isOff = LED_THEMES[themeIndex].id === 'off' && celebrationTimer <= 0;
    if (!isOff && elapsed - lastLedDraw >= 0.04) {
      lastLedDraw = elapsed;
      drawLedCanvas(elapsed);
    }
    if (elapsed - lastScrDraw >= 0.05) {
      lastScrDraw = elapsed;
      drawScreenCanvas(elapsed);
    }

    const bPower = isOff ? 0 : (dayMode === 'night' ? 46 : dayMode === 'dusk' ? 34 : 14);
    if (celebrationTimer > 0) {
      _tmpCol1.setHSL((elapsed * 0.4) % 1, 0.9, 0.6);
      bounceLight1.color.lerp(_tmpCol1, Math.min(1, dt * 3.5));
    } else {
      bounceLight1.color.lerp(bounceTargetColor, Math.min(1, dt * 3.5));
    }
    _tmpCol2.set(LED_THEMES[themeIndex].smallTint);
    bounceLight2.color.lerp(_tmpCol2, Math.min(1, dt * 3.5));
    bounceLight1.intensity = bPower;
    bounceLight2.intensity = bPower * 0.85;
  }

  return {
    getTheme: () => LED_THEMES[themeIndex],
    nextTheme: () => applyTheme(themeIndex + 1),
    setThemeIndex: (i) => applyTheme(i),
    setTimeOfDay,
    triggerCelebration,
    toggleScreening,
    update,
  };
}
