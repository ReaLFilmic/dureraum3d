import * as THREE from 'three';
import { Timer } from 'three/addons/misc/Timer.js';
import { buildAllTextures } from './textures/procedural.js';
import { createSkySystem } from './utils/sky.js';
import { rebuildSpatialGrid, getIndoorFactor } from './player/collision.js';
import { createTerrain } from './world/terrain.js';
import { createSurroundings } from './world/surroundings.js';
import { createCinemaCenter } from './world/cinemaCenter.js';
import { createPlaza } from './world/plaza.js';
import { createOutdoorTheater } from './world/outdoorTheater.js';
import { createInteriors } from './world/interiors.js';
import { createLedRoofSystem } from './effects/ledRoof.js';
import { createLivingWorld } from './world/livingWorld.js';
import { createSoundscape } from './audio/soundscape.js';
import { createPostprocessing } from './effects/postprocessing.js';
import { createPlayerController } from './player/controller.js';
import { createHudAndTour } from './ui/hud.js';
import { STAMP_SPOTS, WORLD_CONFIG } from './data/tourSpots.js';

/**
 * 부산 영화의전당(Busan Cinema Center) Three.js 3D 오픈월드 메인 엔트리
 * Stage 1~5 통합 오케스트레이터
 */

const loaderEl = document.getElementById('loader');
const loaderBar = document.getElementById('loader-bar');
const loaderPct = document.getElementById('loader-pct');
const loaderStatus = document.getElementById('loader-status');

function setProgress(pct, msg) {
  loaderBar.style.width = `${pct}%`;
  loaderPct.textContent = `${pct}%`;
  loaderStatus.textContent = msg;
}
const nextFrame = () => new Promise((res) => requestAnimationFrame(res));

async function bootstrap() {
  setProgress(8, 'WebGL2 시네마틱 렌더러 초기화 중...');
  await nextFrame();

  const canvas = document.getElementById('scene-canvas');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.25, 1900);

  setProgress(22, '절차적 PBR 텍스처 합성 중 (현무암·알루미늄·BIFF 지붕)...');
  await nextFrame();
  const textures = buildAllTextures();

  setProgress(38, '하늘 대기 산란 셰이더 & 지형·수영강 생성 중...');
  await nextFrame();
  const sky = createSkySystem(scene, renderer);
  const terrain = createTerrain(scene, textures);
  const surroundings = createSurroundings(scene, textures);

  setProgress(56, '빅루프(162.5m)·더블콘·스몰루프·시네마운틴 건축 중...');
  await nextFrame();
  const cinemaCenter = createCinemaCenter(scene, textures);
  const plaza = createPlaza(scene);
  const outdoorTheater = createOutdoorTheater(scene, textures);

  setProgress(74, '실내 공간(더블콘·시네마운틴·비프힐) & 스페이스프레임 배치 중...');
  await nextFrame();
  const interiors = createInteriors(scene, textures);
  const ledRoof = createLedRoofSystem(scene, cinemaCenter, outdoorTheater);
  const livingWorld = createLivingWorld(scene, surroundings.humanBridgeCurve);

  // 모든 정적 충돌체 등록 완료 후 2D Spatial Hash Grid 빌드
  rebuildSpatialGrid();

  setProgress(88, '사운드스케이프 · 포스트프로세싱 · HUD 연결 중...');
  await nextFrame();
  const soundscape = createSoundscape();
  const post = createPostprocessing(renderer, scene, camera);

  // 시간대 연동 통합 함수
  function applyTimeOfDay(mode) {
    sky.setTimeOfDay(mode);
    const preset = sky.presets[mode];
    terrain.syncWithSky(sky, mode, preset);
    surroundings.setTimeOfDay(mode);
    cinemaCenter.setTimeOfDay(mode);
    plaza.setTimeOfDay(mode);
    outdoorTheater.setTimeOfDay(mode);
    ledRoof.setTimeOfDay(mode);
    livingWorld.setTimeOfDay(mode);
    hud.setTimeUI(mode);
  }

  let currentInteractAction = null;

  const controller = createPlayerController(camera, canvas, {
    isModalOpen: () => hud.isModalOpen(),
    onFirstGesture: () => soundscape.unlock(),
    onLockChange: (locked) => {
      if (!controller.isMobile()) {
        hud.setLockOverlay(!locked && !hud.isModalOpen() && !controller.isPhotoMode());
      }
      if (locked) soundscape.unlock();
    },
    onFovChange: (mm) => hud.setFovText(mm),
  });

  const hud = createHudAndTour(scene, {
    onTimeChange: (mode) => {
      applyTimeOfDay(mode);
      hud.showToast(`시간대: ${mode === 'day' ? '부산 낮' : mode === 'dusk' ? '매직아워(노을)' : '야간 모드'}`);
    },
    onLedCycle: () => {
      const theme = ledRoof.nextTheme();
      hud.setLedUI(theme.name);
      hud.showToast(`LED 천장: ${theme.full}`);
    },
    onTogglePhoto: () => {
      const active = controller.setPhotoMode(!controller.isPhotoMode());
      hud.setPhotoUI(active);
      hud.showToast(active ? '포토 모드 ON (마우스 휠 줌, Space/C 고도 이동)' : '포토 모드 종료');
      if (!active && !controller.isMobile() && !controller.isLocked()) {
        hud.setLockOverlay(true);
      } else {
        hud.setLockOverlay(false);
      }
    },
    onToggleMute: () => {
      soundscape.unlock();
      const m = soundscape.toggleMute();
      hud.setAudioUI(m);
      hud.showToast(m ? '사운드 음소거' : '사운드 켜짐');
    },
    onQualityCycle: () => {
      const q = post.cycleQuality();
      hud.setQualityUI(q);
      hud.showToast(`그래픽 품질: ${q}`);
    },
    onTeleport: (spot) => {
      controller.teleport(spot.pos, spot.yaw);
      hud.showToast(`이동 완료: ${spot.name}`);
      if (!controller.isMobile()) controller.safeLock();
    },
    onModalOpen: () => controller.safeUnlock(),
    onStartClick: () => {
      soundscape.unlock();
      hud.setLockOverlay(false);
      controller.safeLock();
    },
    onCapture: () => {
      post.render(timer.getElapsed());
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `busan-cinema-center-${Date.now()}.png`;
      a.click();
      hud.showToast('스크린샷이 저장되었습니다.');
    },
    onInteract: () => {
      if (currentInteractAction) currentInteractAction();
    },
  });

  // 초기 상태 동기화
  hud.setQualityUI(post.getQuality());
  hud.setLedUI(ledRoof.getTheme().name);
  applyTimeOfDay('day');

  // 캔버스 클릭 시 포인터 락 재진입 + 사운드 해제
  canvas.addEventListener('click', () => {
    soundscape.unlock();
    if (!controller.isMobile() && !hud.isModalOpen() && !controller.isLocked()) {
      controller.safeLock();
    }
  });

  // 단축키 핸들러 (1/2/3 시간대, L LED, P 포토모드, M 음소거, H UI토글, Tab 빠른이동, E 상호작용)
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Digit1') { applyTimeOfDay('day'); hud.showToast('시간대: 부산 낮'); }
    else if (e.code === 'Digit2') { applyTimeOfDay('dusk'); hud.showToast('시간대: 매직아워(노을)'); }
    else if (e.code === 'Digit3') { applyTimeOfDay('night'); hud.showToast('시간대: 야간 모드'); }
    else if (e.code === 'KeyL') {
      const th = ledRoof.nextTheme();
      hud.setLedUI(th.name);
      hud.showToast(`LED 천장: ${th.full}`);
    } else if (e.code === 'KeyP') {
      const active = controller.setPhotoMode(!controller.isPhotoMode());
      hud.setPhotoUI(active);
      hud.showToast(active ? '포토 모드 ON (휠 줌 / Space·C 상승·하강)' : '포토 모드 종료');
      if (active) hud.setLockOverlay(false);
    } else if (e.code === 'KeyM') {
      soundscape.unlock();
      const m = soundscape.toggleMute();
      hud.setAudioUI(m);
      hud.showToast(m ? '사운드 음소거' : '사운드 켜짐');
    } else if (e.code === 'KeyH') {
      hud.toggleHud();
    } else if (e.code === 'Tab') {
      e.preventDefault();
      hud.toggleTeleportModal();
    } else if (e.code === 'KeyE') {
      if (hud.isModalOpen()) {
        hud.closeModals();
      } else if (currentInteractAction) {
        currentInteractAction();
      }
    }
  });

  // 창 크기 조정
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    post.onResize(window.innerWidth, window.innerHeight);
  });

  // 로딩 완료 처리
  setProgress(100, '부산 영화의전당 준비 완료!');
  await nextFrame();
  loaderEl.classList.add('fade-out');
  if (!controller.isMobile()) hud.setLockOverlay(true);
  else hud.setLockOverlay(false);

  // =========================================================================
  // 메인 루프 (THREE.Clock 대신 Timer 사용)
  // =========================================================================
  const timer = new Timer();
  timer.connect(document);

  const playerHead = new THREE.Vector3();

  function evaluateInteraction() {
    const p = controller.feetPos;
    // 1) 스탬프 투어 마커 확인 (반경 4.5m)
    for (const spot of STAMP_SPOTS) {
      const d = Math.hypot(p.x - spot.pos[0], (p.y + 1.0) - spot.pos[1], p.z - spot.pos[2]);
      if (d < 4.5) {
        currentInteractAction = () => {
          const res = hud.markStamp(spot);
          if (res.isNew && res.total === STAMP_SPOTS.length) {
            ledRoof.triggerCelebration();
            hud.showToast('🎉 스탬프 6/6 완주! 야외극장 & 빅루프 축하 라이트쇼 시작!', 5000);
          }
        };
        hud.setInteractPrompt(`${spot.title} 해설 & 스탬프`);
        return;
      }
    }
    // 2) 더블콘 1F ↔ 3F 엘리베이터 이동
    if (p.distanceTo(interiors.elev1F) < 3.6) {
      currentInteractAction = () => {
        controller.teleport([interiors.elev3F.x, interiors.elev3F.y, interiors.elev3F.z], 0.0);
        hud.showToast('엘리베이터 이동: 3F 스파이럴 브리지');
      };
      hud.setInteractPrompt('더블콘 엘리베이터 → 3F 브리지');
      return;
    }
    if (p.distanceTo(interiors.elev3F) < 3.6) {
      currentInteractAction = () => {
        controller.teleport([interiors.elev1F.x, interiors.elev1F.y, interiors.elev1F.z + 1.5], 0.0);
        hud.showToast('엘리베이터 이동: 1F 홍보관 & 카페');
      };
      hud.setInteractPrompt('더블콘 엘리베이터 → 1F 홍보관');
      return;
    }
    // 3) 야외극장 영사 콘솔
    if (p.distanceTo(outdoorTheater.consolePos) < 4.5) {
      currentInteractAction = () => {
        const msg = ledRoof.toggleScreening();
        hud.showToast(msg);
      };
      hud.setInteractPrompt('야외극장 상영 전환 / 재생·정지');
      return;
    }
    currentInteractAction = null;
    hud.setInteractPrompt(null);
  }

  function animate(timestamp) {
    requestAnimationFrame(animate);
    timer.update(timestamp);
    const dt = Math.min(timer.getDelta(), 0.05);
    const elapsed = timer.getElapsed();

    controller.update(dt);
    playerHead.copy(camera.position);

    const indoor = getIndoorFactor(controller.feetPos.x, controller.feetPos.y, controller.feetPos.z);
    sky.update(elapsed, dt, controller.feetPos, indoor);
    terrain.update(elapsed);
    plaza.update(elapsed);
    interiors.update(dt, controller.feetPos);
    ledRoof.update(elapsed, dt);
    livingWorld.update(elapsed, dt, controller.feetPos);
    soundscape.update(
      dt,
      controller.feetPos,
      indoor,
      controller.getHorizontalSpeed(),
      controller.getSurface(),
      controller.isOnGround()
    );

    // 시야 거리 컬링 (야외극장 멀리 떨어지면 좌석 InstancedMesh 숨김)
    const distTheater = Math.hypot(
      controller.feetPos.x - WORLD_CONFIG.outdoorTheater.screenX,
      controller.feetPos.z - 14
    );
    outdoorTheater.seatInst.visible = distTheater < 195;

    if (!controller.isPhotoMode()) evaluateInteraction();
    else hud.setInteractPrompt(null);

    hud.update(elapsed, camera, controller.feetPos);
    post.render(elapsed);
  }

  requestAnimationFrame(animate);
}

bootstrap().catch((err) => {
  console.error('[Busan Cinema Center] 초기화 오류:', err);
  loaderStatus.textContent = '초기화 오류: ' + (err?.message || err);
});
