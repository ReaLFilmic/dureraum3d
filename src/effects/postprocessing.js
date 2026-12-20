import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/**
 * 시네마틱 포스트프로세싱:
 * RenderPass -> UnrealBloomPass(0.88, 0.38, 0.45) -> CinemaGradeShader -> OutputPass
 * 품질 옵션: Low / Medium / High (모바일/저사양 자동 감지 지원)
 */

const CinemaGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignette: { value: 0.26 },
    uGrain: { value: 0.011 },
    uWarmth: { value: 0.02 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uWarmth;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = texel.rgb;

      // 미묘한 색온도 보정
      col.r += uWarmth * 0.5;
      col.b -= uWarmth * 0.45;

      // 약한 비네팅
      vec2 d = vUv - 0.5;
      float vig = 1.0 - smoothstep(0.32, 0.85, dot(d, d) * 2.1);
      col *= mix(1.0 - uVignette, 1.0, vig);

      // ~1% 미세 필름 그레인
      float g = (rand(vUv + fract(uTime * 0.13)) - 0.5) * uGrain * 2.0;
      col += g;

      gl_FragColor = vec4(max(col, 0.0), texel.a);
    }
  `,
};

export function createPostprocessing(renderer, scene, camera) {
  const size = new THREE.Vector2();
  renderer.getSize(size);

  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, size.x), Math.max(1, size.y)),
    0.38,  // strength
    0.45,  // radius
    0.88   // threshold
  );
  composer.addPass(bloomPass);

  const gradePass = new ShaderPass(CinemaGradeShader);
  composer.addPass(gradePass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  // 모바일/저사양 자동 감지
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth <= 900;
  let quality = isMobile ? 'Medium' : 'High';

  function setQuality(q) {
    quality = q;
    if (q === 'Low') {
      bloomPass.enabled = false;
      gradePass.enabled = false;
      renderer.setPixelRatio(1.0);
    } else if (q === 'Medium') {
      bloomPass.enabled = false;
      gradePass.enabled = true;
      gradePass.uniforms.uGrain.value = 0.008;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    } else {
      bloomPass.enabled = true;
      gradePass.enabled = true;
      gradePass.uniforms.uGrain.value = 0.011;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
    }
    onResize(window.innerWidth, window.innerHeight);
    return quality;
  }

  function cycleQuality() {
    const order = ['Low', 'Medium', 'High'];
    return setQuality(order[(order.indexOf(quality) + 1) % order.length]);
  }

  function onResize(w, h) {
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloomPass.resolution.set(Math.max(1, w), Math.max(1, h));
  }

  setQuality(quality);

  function render(elapsed) {
    gradePass.uniforms.uTime.value = elapsed;
    if (quality === 'Low') {
      renderer.render(scene, camera);
    } else {
      composer.render();
    }
  }

  return {
    composer,
    bloomPass,
    gradePass,
    setQuality,
    cycleQuality,
    getQuality: () => quality,
    onResize,
    render,
  };
}
