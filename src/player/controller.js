import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { getSurfaceInfo, resolveCollisions } from './collision.js';

/**
 * 1인칭 플레이어 이동 & 조작계 (데스크톱 + 모바일 터치 + 포토 모드 자유 비행)
 * - PointerLockControls 기반 시점 회전 (재진입 에러 안전 처리)
 * - WASD 수평 기저벡터 정밀 보정:
 *   forward = getWorldDirection (y=0 정규화), right = crossVectors(forward, UP)
 *   W=전진, S=후진, A=좌이동, D=우이동 항상 정확히 일치
 * - Shift 달리기 (2배속), Space 점프 (중력 및 경사로·다리 높이 추적)
 * - 포토 모드(P): 자유 비행 카메라, 마우스 휠 FOV 줌 (24mm ~ 85mm 환산)
 * - 모바일 터치 (터치 기기 또는 화면 폭 900px 이하): 좌하단 가상 조이스틱, 우측 터치 드래그 회전, 점프 버튼
 */

const EYE_HEIGHT = 1.72;
const GRAVITY = 22.0;
const JUMP_VEL = 8.4;
const WALK_SPEED = 7.4;

export function createPlayerController(camera, domElement, callbacks = {}) {
  const controls = new PointerLockControls(camera, domElement);
  camera.rotation.order = 'YXZ';

  // 시작 위치: 두레라움 광장 (사진 5 구도: BIFF 조형물 + 해바라기 천장 + 더블콘 한눈에!)
  const feetPos = new THREE.Vector3(-58, 0.0, 26);
  camera.position.set(feetPos.x, feetPos.y + EYE_HEIGHT, feetPos.z);
  camera.rotation.set(0.08, -1.04, 0, 'YXZ');

  let velY = 0;
  let onGround = true;
  let currentSurface = 'stone';
  let horizontalSpeed = 0;
  let photoMode = false;
  let savedFeetPos = new THREE.Vector3();
  let savedRot = new THREE.Euler(0, 0, 0, 'YXZ');
  let baseFov = 58; // ~32-35mm 환산

  const keys = Object.create(null);
  const mobileInput = { moveX: 0, moveY: 0 };

  const _forward = new THREE.Vector3();
  const _right = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _move = new THREE.Vector3();
  const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

  // 키보드 이벤트
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Space' && !photoMode && onGround && !callbacks.isModalOpen?.()) {
      velY = JUMP_VEL;
      onGround = false;
    }
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });
  window.addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
    mobileInput.moveX = 0;
    mobileInput.moveY = 0;
  });

  // 포인터 락 상태 알림 (재진입 에러 방지)
  controls.addEventListener('lock', () => callbacks.onLockChange?.(true));
  controls.addEventListener('unlock', () => callbacks.onLockChange?.(false));
  document.addEventListener('pointerlockerror', () => {
    // 일부 브라우저 빠른 재잠금 시 발생하는 무해한 에러 억제
    callbacks.onLockChange?.(false);
  });

  function safeLock() {
    if (isMobileDevice()) return;
    try {
      const p = controls.lock();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {
      // ignore
    }
  }
  function safeUnlock() {
    try {
      if (controls.isLocked) controls.unlock();
    } catch {
      // ignore
    }
  }

  // 마우스 휠: 포토 모드 시 24mm ~ 85mm 초점거리 환산 FOV 줌
  function fovToMm(fovDeg) {
    // 36mm full-frame horizontal sensor approx (24mm vertical -> 24 / (2 * tan(fov/2)))
    return Math.round(12 / Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5)));
  }
  window.addEventListener('wheel', (e) => {
    if (!photoMode) return;
    e.preventDefault();
    const nextFov = THREE.MathUtils.clamp(camera.fov + e.deltaY * 0.025, 16.0, 56.0);
    camera.fov = nextFov;
    camera.updateProjectionMatrix();
    callbacks.onFovChange?.(fovToMm(nextFov));
  }, { passive: false });

  // 모바일 터치 UI 연결
  const isMobileDevice = () =>
    'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 900;

  const mobileWrap = document.getElementById('mobile-controls');
  const joyZone = document.getElementById('joystick-zone');
  const joyKnob = document.getElementById('joystick-knob');
  const jumpBtn = document.getElementById('mobile-jump-btn');

  function updateMobileVisibility() {
    if (!mobileWrap) return;
    mobileWrap.classList.toggle('hidden', !isMobileDevice());
  }
  updateMobileVisibility();
  window.addEventListener('resize', updateMobileVisibility);

  // 좌하단 가상 조이스틱
  let joyId = null;
  let joyCenter = { x: 0, y: 0 };
  if (joyZone && joyKnob) {
    joyZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      callbacks.onFirstGesture?.();
      const t = e.changedTouches[0];
      joyId = t.identifier;
      const rect = joyZone.getBoundingClientRect();
      joyCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }, { passive: false });

    joyZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier !== joyId) continue;
        const maxR = 40;
        let dx = t.clientX - joyCenter.x;
        let dy = t.clientY - joyCenter.y;
        const len = Math.hypot(dx, dy);
        if (len > maxR) {
          dx = (dx / len) * maxR;
          dy = (dy / len) * maxR;
        }
        joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
        mobileInput.moveX = dx / maxR;
        mobileInput.moveY = -dy / maxR; // 위로 밀면 전진(+1)
      }
    }, { passive: false });

    const resetJoy = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyId) {
          joyId = null;
          joyKnob.style.transform = 'translate(0px, 0px)';
          mobileInput.moveX = 0;
          mobileInput.moveY = 0;
        }
      }
    };
    joyZone.addEventListener('touchend', resetJoy);
    joyZone.addEventListener('touchcancel', resetJoy);
  }

  // 우측 영역 터치 드래그 시점 회전
  let lookId = null;
  let lastLook = { x: 0, y: 0 };
  domElement.addEventListener('touchstart', (e) => {
    callbacks.onFirstGesture?.();
    for (const t of e.changedTouches) {
      if (t.clientX > window.innerWidth * 0.36 && lookId === null) {
        lookId = t.identifier;
        lastLook = { x: t.clientX, y: t.clientY };
      }
    }
  }, { passive: true });
  domElement.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier !== lookId) continue;
      const dx = t.clientX - lastLook.x;
      const dy = t.clientY - lastLook.y;
      lastLook = { x: t.clientX, y: t.clientY };
      _euler.setFromQuaternion(camera.quaternion, 'YXZ');
      _euler.y -= dx * 0.0048;
      _euler.x = THREE.MathUtils.clamp(_euler.x - dy * 0.0045, -Math.PI * 0.46, Math.PI * 0.46);
      camera.quaternion.setFromEuler(_euler);
    }
  }, { passive: true });
  const endLook = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === lookId) lookId = null;
    }
  };
  domElement.addEventListener('touchend', endLook);
  domElement.addEventListener('touchcancel', endLook);

  if (jumpBtn) {
    jumpBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      callbacks.onFirstGesture?.();
      if (!photoMode && onGround) {
        velY = JUMP_VEL;
        onGround = false;
      }
    }, { passive: false });
  }

  function teleport(pos, yaw = 0) {
    feetPos.set(pos[0], pos[1], pos[2]);
    velY = 0;
    onGround = true;
    camera.position.set(feetPos.x, feetPos.y + EYE_HEIGHT, feetPos.z);
    _euler.set(0.03, yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(_euler);
  }

  function setPhotoMode(enabled) {
    if (photoMode === enabled) return photoMode;
    photoMode = enabled;
    if (enabled) {
      savedFeetPos.copy(feetPos);
      savedRot.setFromQuaternion(camera.quaternion, 'YXZ');
      baseFov = camera.fov;
      callbacks.onFovChange?.(fovToMm(camera.fov));
    } else {
      feetPos.copy(savedFeetPos);
      camera.position.set(feetPos.x, feetPos.y + EYE_HEIGHT, feetPos.z);
      camera.quaternion.setFromEuler(savedRot);
      camera.fov = baseFov;
      camera.updateProjectionMatrix();
      velY = 0;
    }
    return photoMode;
  }

  function update(dt) {
    if (callbacks.isModalOpen?.()) {
      horizontalSpeed = 0;
      return;
    }

    const fwdInput =
      ((keys.KeyW || keys.ArrowUp) ? 1 : 0) -
      ((keys.KeyS || keys.ArrowDown) ? 1 : 0) +
      mobileInput.moveY;
    const rightInput =
      ((keys.KeyD || keys.ArrowRight) ? 1 : 0) -
      ((keys.KeyA || keys.ArrowLeft) ? 1 : 0) +
      mobileInput.moveX;
    const sprint = (keys.ShiftLeft || keys.ShiftRight) ? 2.0 : 1.0;

    if (photoMode) {
      // 자유 비행 카메라
      camera.getWorldDirection(_forward).normalize();
      _right.crossVectors(_forward, _up).normalize();
      const upDown = ((keys.Space || keys.KeyQ) ? 1 : 0) - ((keys.ControlLeft || keys.KeyC) ? 1 : 0);
      _move.set(0, 0, 0);
      _move.addScaledVector(_forward, fwdInput);
      _move.addScaledVector(_right, rightInput);
      _move.addScaledVector(_up, upDown);
      if (_move.lengthSq() > 1) _move.normalize();
      const flySpeed = 16.0 * sprint;
      camera.position.addScaledVector(_move, flySpeed * dt);
      camera.position.y = Math.max(0.6, Math.min(220, camera.position.y));
      horizontalSpeed = 0;
      return;
    }

    // 1인칭 수평 기저벡터 (항상 W=전진, S=후진, A=좌, D=우 정확히 보정)
    camera.getWorldDirection(_forward);
    _forward.y = 0;
    if (_forward.lengthSq() < 1e-6) _forward.set(0, 0, -1);
    _forward.normalize();
    _right.crossVectors(_forward, _up).normalize();

    _move.set(0, 0, 0);
    _move.addScaledVector(_forward, fwdInput);
    _move.addScaledVector(_right, rightInput);
    if (_move.lengthSq() > 1) _move.normalize();

    const moveSpeed = WALK_SPEED * sprint;
    const nextX = feetPos.x + _move.x * moveSpeed * dt;
    const nextZ = feetPos.z + _move.z * moveSpeed * dt;
    const resolved = resolveCollisions(nextX, nextZ, feetPos.y);
    horizontalSpeed = Math.hypot(resolved.x - feetPos.x, resolved.z - feetPos.z) / Math.max(dt, 1e-4);
    feetPos.x = resolved.x;
    feetPos.z = resolved.z;

    // 중력 + 다층 바닥(경사로·다리·야외극장 계단·스파이럴 브리지) 추적
    const prevY = feetPos.y;
    const surface = getSurfaceInfo(feetPos.x, feetPos.z, prevY);
    currentSurface = surface.material;

    if (!onGround) {
      velY -= GRAVITY * dt;
      feetPos.y += velY * dt;
    }

    if (feetPos.y <= surface.height + (onGround ? 0.45 : 0.05) && velY <= 0) {
      feetPos.y = surface.height;
      velY = 0;
      onGround = true;
    } else if (feetPos.y > surface.height + 0.48) {
      onGround = false;
    }

    camera.position.set(feetPos.x, feetPos.y + EYE_HEIGHT, feetPos.z);
  }

  return {
    controls,
    feetPos,
    update,
    teleport,
    safeLock,
    safeUnlock,
    setPhotoMode,
    isPhotoMode: () => photoMode,
    isLocked: () => controls.isLocked,
    isMobile: isMobileDevice,
    getSurface: () => currentSurface,
    isOnGround: () => onGround,
    getHorizontalSpeed: () => horizontalSpeed,
    getFovMm: () => fovToMm(camera.fov),
  };
}
