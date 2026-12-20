import * as THREE from 'three';

/**
 * 커스텀 GLSL Sky Dome (Rayleigh / Mie 대기 산란 근사 + 태양 디스크 + 야간 별빛)
 * 3가지 시간대 전환: setTimeOfDay('day' | 'dusk' | 'night')
 * DirectionalLight shadow.camera는 플레이어 추적 + 텍셀 스내핑으로 그림자 떨림 방지
 */

const PRESETS = {
  day: {
    sunDir: new THREE.Vector3(0.56, 0.58, 0.59).normalize(),
    zenith: new THREE.Color('#286ec2'),
    horizon: new THREE.Color('#c2dff7'),
    ground: new THREE.Color('#7d90a6'),
    sunColor: new THREE.Color('#fff5e0'),
    sunIntensity: 2.95,
    hemiSky: new THREE.Color('#bfe0ff'),
    hemiGround: new THREE.Color('#5a5d62'),
    hemiIntensity: 1.05,
    fogColor: new THREE.Color('#c8dff2'),
    fogDensity: 0.00072,
    exposure: 0.98,
    starAlpha: 0.0,
    mieStrength: 0.45,
    envIntensity: 0.85,
  },
  dusk: {
    sunDir: new THREE.Vector3(-0.78, 0.14, -0.60).normalize(),
    zenith: new THREE.Color('#202658'),
    horizon: new THREE.Color('#f07d47'),
    ground: new THREE.Color('#2a1f36'),
    sunColor: new THREE.Color('#ff9d57'),
    sunIntensity: 2.1,
    hemiSky: new THREE.Color('#7f6ca8'),
    hemiGround: new THREE.Color('#3b2c32'),
    hemiIntensity: 0.88,
    fogColor: new THREE.Color('#8e5a63'),
    fogDensity: 0.00125,
    exposure: 0.96,
    starAlpha: 0.25,
    mieStrength: 0.95,
    envIntensity: 0.62,
  },
  night: {
    sunDir: new THREE.Vector3(-0.35, 0.62, -0.70).normalize(),
    zenith: new THREE.Color('#040916'),
    horizon: new THREE.Color('#10203b'),
    ground: new THREE.Color('#070b14'),
    sunColor: new THREE.Color('#8eb4ff'),
    sunIntensity: 0.55,
    hemiSky: new THREE.Color('#233a61'),
    hemiGround: new THREE.Color('#111622'),
    hemiIntensity: 0.58,
    fogColor: new THREE.Color('#0b1526'),
    fogDensity: 0.00145,
    exposure: 1.02,
    starAlpha: 1.0,
    mieStrength: 0.18,
    envIntensity: 0.35,
  },
};

export function createSkySystem(scene, renderer) {
  const skyUniforms = {
    uSunDir: { value: PRESETS.day.sunDir.clone() },
    uZenith: { value: PRESETS.day.zenith.clone() },
    uHorizon: { value: PRESETS.day.horizon.clone() },
    uGround: { value: PRESETS.day.ground.clone() },
    uSunColor: { value: PRESETS.day.sunColor.clone() },
    uMieStrength: { value: PRESETS.day.mieStrength },
    uStarAlpha: { value: PRESETS.day.starAlpha },
    uTime: { value: 0 },
  };

  const skyGeo = new THREE.SphereGeometry(1450, 36, 20);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      uniform vec3 uSunColor;
      uniform float uMieStrength;
      uniform float uStarAlpha;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = d.y;

        // Rayleigh gradient
        vec3 col;
        if (h >= 0.0) {
          float t = pow(clamp(h, 0.0, 1.0), 0.52);
          col = mix(uHorizon, uZenith, t);
        } else {
          float t = pow(clamp(-h, 0.0, 1.0), 0.45);
          col = mix(uHorizon, uGround, t);
        }

        // Mie horizon & sun scatter halo
        float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
        float mie = pow(sunAmt, 6.0) * 0.35 + pow(sunAmt, 42.0) * 0.55;
        col += uSunColor * mie * uMieStrength * smoothstep(-0.15, 0.12, h);

        // Crisp sun/moon disc
        float disc = smoothstep(0.9991, 0.99965, sunAmt);
        col += uSunColor * disc * 2.2 * smoothstep(-0.04, 0.02, h);

        // Night stars
        if (uStarAlpha > 0.01 && h > 0.05) {
          vec3 grid = floor(d * 240.0);
          float s = hash(grid);
          if (s > 0.9968) {
            float twinkle = 0.65 + 0.35 * sin(uTime * 2.4 + s * 600.0);
            float fade = smoothstep(0.05, 0.35, h);
            col += vec3(0.88, 0.93, 1.0) * uStarAlpha * twinkle * fade * 0.85;
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.frustumCulled = false;
  scene.add(skyDome);

  // 조명 세팅
  const sunLight = new THREE.DirectionalLight('#fff5e0', PRESETS.day.sunIntensity);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  const SHADOW_SPAN = 115;
  sunLight.shadow.camera.left = -SHADOW_SPAN;
  sunLight.shadow.camera.right = SHADOW_SPAN;
  sunLight.shadow.camera.top = SHADOW_SPAN;
  sunLight.shadow.camera.bottom = -SHADOW_SPAN;
  sunLight.shadow.camera.near = 20;
  sunLight.shadow.camera.far = 480;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.06;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const hemiLight = new THREE.HemisphereLight('#bfe0ff', '#6a6c63', PRESETS.day.hemiIntensity);
  scene.add(hemiLight);

  scene.fog = new THREE.FogExp2(PRESETS.day.fogColor.getHex(), PRESETS.day.fogDensity);

  // 환경 반사맵(PMREM) 베이킹용 간이 씬
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  let envRT = null;

  function bakeEnvironment() {
    const envScene = new THREE.Scene();
    const eMesh = new THREE.Mesh(new THREE.SphereGeometry(20, 16, 10), skyMat.clone());
    eMesh.material.uniforms.uSunDir = { value: skyUniforms.uSunDir.value.clone() };
    eMesh.material.uniforms.uZenith = { value: skyUniforms.uZenith.value.clone() };
    eMesh.material.uniforms.uHorizon = { value: skyUniforms.uHorizon.value.clone() };
    eMesh.material.uniforms.uGround = { value: skyUniforms.uGround.value.clone() };
    eMesh.material.uniforms.uSunColor = { value: skyUniforms.uSunColor.value.clone() };
    eMesh.material.uniforms.uMieStrength = { value: skyUniforms.uMieStrength.value };
    eMesh.material.uniforms.uStarAlpha = { value: 0.0 };
    eMesh.material.uniforms.uTime = { value: 0 };
    envScene.add(eMesh);
    if (envRT) envRT.dispose();
    envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    eMesh.geometry.dispose();
    eMesh.material.dispose();
  }

  let currentMode = 'day';
  let indoorFactor = 0;
  let baseFogDensity = PRESETS.day.fogDensity;
  let baseExposure = PRESETS.day.exposure;
  let baseHemiIntensity = PRESETS.day.hemiIntensity;
  const listeners = [];

  function setTimeOfDay(mode) {
    const p = PRESETS[mode] || PRESETS.day;
    currentMode = mode;

    skyUniforms.uSunDir.value.copy(p.sunDir);
    skyUniforms.uZenith.value.copy(p.zenith);
    skyUniforms.uHorizon.value.copy(p.horizon);
    skyUniforms.uGround.value.copy(p.ground);
    skyUniforms.uSunColor.value.copy(p.sunColor);
    skyUniforms.uMieStrength.value = p.mieStrength;
    skyUniforms.uStarAlpha.value = p.starAlpha;

    sunLight.color.copy(p.sunColor);
    sunLight.intensity = p.sunIntensity;
    hemiLight.color.copy(p.hemiSky);
    hemiLight.groundColor.copy(p.hemiGround);
    baseHemiIntensity = p.hemiIntensity;
    hemiLight.intensity = baseHemiIntensity;

    scene.fog.color.copy(p.fogColor);
    baseFogDensity = p.fogDensity;
    baseExposure = p.exposure;
    renderer.toneMappingExposure = baseExposure;
    if ('environmentIntensity' in scene) {
      scene.environmentIntensity = p.envIntensity;
    }

    bakeEnvironment();
    for (const fn of listeners) fn(mode, p);
  }

  // 플레이어 추적 + 텍셀 스내핑 그림자 카메라 업데이트
  const _texelWorldSize = (SHADOW_SPAN * 2) / 2048;
  const _snapped = new THREE.Vector3();

  function update(elapsed, dt, playerPos, targetIndoorFactor) {
    skyUniforms.uTime.value = elapsed;

    // 텍셀 스내핑
    _snapped.set(
      Math.round(playerPos.x / _texelWorldSize) * _texelWorldSize,
      0,
      Math.round(playerPos.z / _texelWorldSize) * _texelWorldSize
    );
    sunLight.target.position.copy(_snapped);
    sunLight.position.copy(_snapped).addScaledVector(skyUniforms.uSunDir.value, 220);

    // 실내외 부드러운 노출/안개 보간
    indoorFactor += (targetIndoorFactor - indoorFactor) * Math.min(1, dt * 4.5);
    scene.fog.density = baseFogDensity * (1 - indoorFactor * 0.72);
    hemiLight.intensity = baseHemiIntensity * (1 - indoorFactor * 0.25) + indoorFactor * 0.42;
    renderer.toneMappingExposure = baseExposure + indoorFactor * 0.14;
  }

  setTimeOfDay('day');

  return {
    skyDome,
    sunLight,
    hemiLight,
    skyUniforms,
    setTimeOfDay,
    getTimeOfDay: () => currentMode,
    onChange: (fn) => listeners.push(fn),
    update,
    presets: PRESETS,
  };
}
