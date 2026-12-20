import * as THREE from 'three';
import { TELEPORT_SPOTS, STAMP_SPOTS, WORLD_CONFIG, detectZone } from '../data/tourSpots.js';

/**
 * 인터랙티브 HUD, 미니맵, 빠른 이동, 포토 모드, 스탬프 투어 3D 마커 & 해설 카드
 * - H 키로 전체 HUD 숨김/표시 토글
 * - 좌상단 현재 구역명 자동 감지 배지 & 스탬프 카운터 (0/6)
 * - 우상단 컴팩트 컨트롤 (1/2/3 시간대, L LED 테마, P 포토모드, M 음소거, Tab 이동, 화질)
 * - 우하단 2D Canvas 미니맵 (클릭 시 빠른 이동 오픈)
 * - 6개 명소 발광 필름 릴 3D 마커 관리
 */

export function createHudAndTour(scene, handlers) {
  const hudEl = document.getElementById('hud');
  const zoneEl = document.getElementById('zone-name');
  const stampCountEl = document.getElementById('stamp-count');
  const btnLed = document.getElementById('btn-led');
  const btnPhoto = document.getElementById('btn-photo');
  const btnAudio = document.getElementById('btn-audio');
  const btnTeleport = document.getElementById('btn-teleport');
  const btnQuality = document.getElementById('btn-quality');
  const timeBtns = Array.from(document.querySelectorAll('[data-time]'));
  const photoBar = document.getElementById('photo-bar');
  const pmFov = document.getElementById('pm-fov');
  const lbTop = document.getElementById('letterbox-top');
  const lbBot = document.getElementById('letterbox-bottom');
  const crosshair = document.getElementById('crosshair');
  const lockOverlay = document.getElementById('lock-overlay');
  const tpModal = document.getElementById('teleport-modal');
  const tpGrid = document.getElementById('tp-grid');
  const stampModal = document.getElementById('stamp-modal');
  const interactPrompt = document.getElementById('interact-prompt');
  const interactText = document.getElementById('interact-text');
  const mobileActionBtn = document.getElementById('mobile-action-btn');
  const toastEl = document.getElementById('toast');
  const minimapCanvas = document.getElementById('minimap');
  const mCtx = minimapCanvas.getContext('2d');

  let hudVisible = true;
  let toastTimer = null;
  let letterboxRatio = '235';
  const collectedStamps = new Set();

  // 텔레포트 버튼 목록 생성
  for (const spot of TELEPORT_SPOTS) {
    const b = document.createElement('button');
    b.className = 'tp-item';
    b.innerHTML = `<strong>${spot.name}</strong><span>${spot.sub}</span>`;
    b.addEventListener('click', () => {
      handlers.onTeleport?.(spot);
      closeModals();
    });
    tpGrid.appendChild(b);
  }

  // 시간대 버튼 바인딩
  timeBtns.forEach((btn) => {
    btn.addEventListener('click', () => handlers.onTimeChange?.(btn.dataset.time));
  });
  btnLed.addEventListener('click', () => handlers.onLedCycle?.());
  btnPhoto.addEventListener('click', () => handlers.onTogglePhoto?.());
  btnAudio.addEventListener('click', () => handlers.onToggleMute?.());
  btnTeleport.addEventListener('click', () => toggleTeleportModal());
  btnQuality.addEventListener('click', () => handlers.onQualityCycle?.());
  document.getElementById('minimap-wrap').addEventListener('click', () => toggleTeleportModal());
  document.getElementById('stamp-pill').addEventListener('click', () => toggleTeleportModal());
  document.getElementById('tp-close').addEventListener('click', closeModals);
  document.getElementById('stamp-close').addEventListener('click', closeModals);
  document.getElementById('stamp-ok').addEventListener('click', closeModals);
  document.getElementById('btn-start-play').addEventListener('click', () => handlers.onStartClick?.());

  // 포토 모드 레터박스 & 캡처
  const pmNone = document.getElementById('pm-ratio-none');
  const pm235 = document.getElementById('pm-ratio-235');
  const pm185 = document.getElementById('pm-ratio-185');
  function applyLetterbox(mode) {
    letterboxRatio = mode;
    [pmNone, pm235, pm185].forEach((b) => b.classList.remove('active'));
    if (mode === 'none') {
      pmNone.classList.add('active');
      lbTop.classList.add('hidden');
      lbBot.classList.add('hidden');
      lbTop.style.height = '0px';
      lbBot.style.height = '0px';
      return;
    }
    const targetAspect = mode === '235' ? 2.35 : 1.85;
    (mode === '235' ? pm235 : pm185).classList.add('active');
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const desiredH = vw / targetAspect;
    const bar = Math.max(0, (vh - desiredH) * 0.5);
    lbTop.classList.remove('hidden');
    lbBot.classList.remove('hidden');
    lbTop.style.height = `${bar}px`;
    lbBot.style.height = `${bar}px`;
  }
  pmNone.addEventListener('click', () => applyLetterbox('none'));
  pm235.addEventListener('click', () => applyLetterbox('235'));
  pm185.addEventListener('click', () => applyLetterbox('185'));
  document.getElementById('pm-exit').addEventListener('click', () => handlers.onTogglePhoto?.());
  document.getElementById('pm-capture').addEventListener('click', () => handlers.onCapture?.());
  mobileActionBtn.addEventListener('click', () => handlers.onInteract?.());

  // =========================================================================
  // 3D 발광 필름 릴 스탬프 투어 마커 (6개 명소)
  // =========================================================================
  const stampMarkers = [];
  const markerGeo = new THREE.TorusGeometry(0.68, 0.14, 10, 20);
  const spokeGeo = new THREE.BoxGeometry(1.25, 0.12, 0.12);
  for (const spot of STAMP_SPOTS) {
    const mg = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#f59e0b',
      emissiveIntensity: 1.45,
      metalness: 0.7,
      roughness: 0.2,
    });
    const ring = new THREE.Mesh(markerGeo, mat);
    const s1 = new THREE.Mesh(spokeGeo, mat);
    const s2 = new THREE.Mesh(spokeGeo, mat);
    s2.rotation.z = Math.PI / 2;
    const glowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.45, 16),
      new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    mg.add(ring, s1, s2, glowDisc);
    mg.position.set(spot.pos[0], spot.pos[1] + 0.3, spot.pos[2]);
    scene.add(mg);
    stampMarkers.push({ spot, group: mg, mat, baseY: spot.pos[1] + 0.3 });
  }

  function showToast(msg, ms = 2600) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), ms);
  }

  function isModalOpen() {
    return !tpModal.classList.contains('hidden') || !stampModal.classList.contains('hidden');
  }
  function closeModals() {
    tpModal.classList.add('hidden');
    stampModal.classList.add('hidden');
  }
  function toggleTeleportModal() {
    const open = tpModal.classList.contains('hidden');
    closeModals();
    if (open) {
      tpModal.classList.remove('hidden');
      handlers.onModalOpen?.();
    }
  }
  function openStampCard(spot, isNew, count) {
    closeModals();
    document.getElementById('stamp-modal-title').textContent = spot.title;
    document.getElementById('stamp-modal-sub').textContent =
      (isNew ? '★ NEW STAMP 획득! ' : '획득 완료 • ') + `${spot.zone} (${count}/6)`;
    document.getElementById('stamp-modal-desc').textContent = spot.desc;
    document.getElementById('stamp-modal-meta').textContent = spot.meta;
    stampModal.classList.remove('hidden');
    handlers.onModalOpen?.();
  }

  function markStamp(spot) {
    const isNew = !collectedStamps.has(spot.id);
    collectedStamps.add(spot.id);
    stampCountEl.textContent = `${collectedStamps.size} / ${STAMP_SPOTS.length}`;
    const entry = stampMarkers.find((m) => m.spot.id === spot.id);
    if (entry) {
      entry.mat.color.set('#38bdf8');
      entry.mat.emissive.set('#0ea5e9');
      entry.mat.emissiveIntensity = 0.6;
    }
    openStampCard(spot, isNew, collectedStamps.size);
    return { isNew, total: collectedStamps.size };
  }

  function setTimeUI(mode) {
    timeBtns.forEach((b) => b.classList.toggle('active', b.dataset.time === mode));
  }
  function setLedUI(name) { btnLed.textContent = `L LED: ${name}`; }
  function setAudioUI(muted) { btnAudio.textContent = muted ? 'M 🔇' : 'M 🔊'; }
  function setQualityUI(q) { btnQuality.textContent = `화질: ${q}`; }
  function setPhotoUI(active) {
    btnPhoto.classList.toggle('active', active);
    photoBar.classList.toggle('hidden', !active);
    if (active) {
      applyLetterbox(letterboxRatio);
      crosshair.classList.add('hidden');
    } else {
      lbTop.classList.add('hidden');
      lbBot.classList.add('hidden');
    }
  }
  function setFovText(mm) { pmFov.textContent = `${mm}mm`; }
  function setLockOverlay(show) {
    lockOverlay.classList.toggle('hidden', !show);
    crosshair.classList.toggle('hidden', show);
  }
  function toggleHud() {
    hudVisible = !hudVisible;
    hudEl.classList.toggle('hidden', !hudVisible);
  }
  function setInteractPrompt(text) {
    if (!text) {
      interactPrompt.classList.add('hidden');
      mobileActionBtn.classList.add('hidden');
    } else {
      interactText.textContent = text;
      interactPrompt.classList.remove('hidden');
      mobileActionBtn.classList.remove('hidden');
    }
  }

  // 2D 미니맵 렌더링 (매 프레임 가볍게)
  function drawMinimap(playerPos, yaw) {
    const w = minimapCanvas.width;
    const h = minimapCanvas.height;
    mCtx.clearRect(0, 0, w, h);
    mCtx.fillStyle = '#0f172a';
    mCtx.fillRect(0, 0, w, h);

    // 월드 범위 x: -190..160, z: -260..140 -> 캔버스 좌표 변환
    const mapX = (wx) => ((wx + 190) / 350) * w;
    const mapY = (wz) => ((wz + 260) / 400) * h;

    // 수영강
    mCtx.fillStyle = '#1d4ed8';
    mCtx.fillRect(0, mapY(-242), w, mapY(-118) - mapY(-242));

    // APEC 나루공원
    mCtx.fillStyle = '#365314';
    mCtx.fillRect(0, mapY(-118), w, mapY(-82) - mapY(-118));

    // 전면 도로 & 주차장
    mCtx.fillStyle = '#334155';
    mCtx.fillRect(0, mapY(63), w, mapY(85) - mapY(63));
    mCtx.fillStyle = '#1e293b';
    mCtx.fillRect(mapX(-110), mapY(85), mapX(130) - mapX(-110), mapY(134) - mapY(85));

    // 휴먼브리지
    mCtx.strokeStyle = '#e2e8f0';
    mCtx.lineWidth = 3;
    mCtx.beginPath();
    mCtx.moveTo(mapX(-96), mapY(-66));
    mCtx.quadraticCurveTo(mapX(-82), mapY(-187), mapX(-116), mapY(-260));
    mCtx.stroke();

    // 영화의전당 건물 윤곽 (빅루프 / 스몰루프 / 시네마운틴 / 비프힐)
    const br = WORLD_CONFIG.bigRoof;
    mCtx.fillStyle = 'rgba(203, 213, 225, 0.72)';
    mCtx.fillRect(mapX(br.minX), mapY(br.minZ), mapX(br.maxX) - mapX(br.minX), mapY(br.maxZ) - mapY(br.minZ));
    const sr = WORLD_CONFIG.smallRoof;
    mCtx.fillStyle = 'rgba(148, 163, 184, 0.65)';
    mCtx.fillRect(mapX(sr.minX), mapY(sr.minZ), mapX(sr.maxX) - mapX(sr.minX), mapY(sr.maxZ) - mapY(sr.minZ));

    // 더블콘 원형 포인트
    mCtx.fillStyle = '#f59e0b';
    mCtx.beginPath();
    mCtx.arc(mapX(WORLD_CONFIG.doubleCone.x), mapY(WORLD_CONFIG.doubleCone.z), 4.5, 0, Math.PI * 2);
    mCtx.fill();

    // 스탬프 투어 6개 명소 점
    for (const s of STAMP_SPOTS) {
      const done = collectedStamps.has(s.id);
      mCtx.fillStyle = done ? '#38bdf8' : '#facc15';
      mCtx.beginPath();
      mCtx.arc(mapX(s.pos[0]), mapY(s.pos[2]), done ? 2.8 : 3.6, 0, Math.PI * 2);
      mCtx.fill();
    }

    // 플레이어 화살표
    const px = mapX(playerPos.x);
    const py = mapY(playerPos.z);
    mCtx.save();
    mCtx.translate(px, py);
    mCtx.rotate(-yaw);
    mCtx.fillStyle = '#ef4444';
    mCtx.beginPath();
    mCtx.moveTo(0, -6.5);
    mCtx.lineTo(4.6, 5);
    mCtx.lineTo(0, 2.5);
    mCtx.lineTo(-4.6, 5);
    mCtx.closePath();
    mCtx.fill();
    mCtx.restore();
  }

  let lastMapUpdate = 0;
  function update(elapsed, camera, playerPos) {
    zoneEl.textContent = detectZone(playerPos.x, playerPos.y, playerPos.z);

    // 필름 릴 스탬프 마커 회전 애니메이션
    for (let i = 0; i < stampMarkers.length; i++) {
      const m = stampMarkers[i];
      m.group.rotation.y = elapsed * 1.4 + i;
      m.group.position.y = m.baseY + Math.sin(elapsed * 2.2 + i) * 0.22;
    }

    // 미니맵 ~20fps 갱신
    if (hudVisible && elapsed - lastMapUpdate > 0.05) {
      lastMapUpdate = elapsed;
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      const heading = Math.atan2(dir.x, dir.z) + Math.PI;
      drawMinimap(playerPos, heading);
    }
  }

  return {
    stampMarkers,
    showToast,
    isModalOpen,
    closeModals,
    toggleTeleportModal,
    markStamp,
    hasStamp: (id) => collectedStamps.has(id),
    setTimeUI,
    setLedUI,
    setAudioUI,
    setQualityUI,
    setPhotoUI,
    setFovText,
    setLockOverlay,
    toggleHud,
    setInteractPrompt,
    update,
  };
}
