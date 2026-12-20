# 부산 영화의전당 (Busan Cinema Center) Three.js 3D 오픈월드

GitHub Pages 정적 호스팅에 그대로 대응하는 **순수 HTML / CSS / JavaScript ES Modules** 기반 1:1 실측 스케일(`1 unit = 1m`) 3D 오픈월드 프로젝트입니다. 외부 이미지·모델 파일 의존성 없이 모든 PBR 텍스처, 건축물, LED 미디어아트 셰이더, Web Audio 사운드스케이프를 절차적으로 생성합니다.

---

## 주요 반영 건축물 및 사진 레퍼런스 디테일

| 구역 / 요소 | 주요 구현 특징 |
| --- | --- |
| **빅루프 (Big Roof)** | `162.5m × 60.8m`, 더블콘 기준 **85m** 캔틸레버 돌출, 상단 중앙 원형 오목 채광 개구부, 날카로운 은빛 알루미늄 사선 쐐기 엣지, 측면 슬릿 창/루버, 스파이럴 브리지 현수 텐션 케이블, **23,910조 컨셉** 도트 매트릭스 LED 천장 셰이더 |
| **더블콘 (DOUBLE CONE)** | 빅루프 단일 지지 코어, 경사 유리/콘크리트 기단 & 화이트 입체 간판, 비대칭 은빛 링, **대각선 격자 강재 트러스 드럼**, 1F 카페·홍보관(축소모형) & 엘리베이터(`E`: 1F ↔ 3F 스파이럴 브리지) |
| **스몰루프 (Small Roof)** | `110m × 65.8m` 경사 골판형 금속 지붕 + 초대형 **`BIFF`** 태양광/타일 레터링, 빅루프 경계 글레이징 채광 스파인, 하부 **삼각/다이아몬드 스페이스프레임 트러스** + 반투명 백라이트 패널 |
| **시네마운틴 (9층)** | 후면 거대 현무암 캔틸레버 상부 박스, 사다리꼴 경사 유리 커튼월, 돌출 **백색 조형 계단/발코니 박스**, 실내 로비(노출 콘크리트·에스컬레이터·티켓 박스·포스터 라이트박스·하늘연극장/중극장/소극장 입구) |
| **비프힐 (4층)** | 사선형 현무암·경사 유리 파사드, **`영화의전당`** 로고 & 컬러 리본 엠블럼, 실내 영화전문자료실·시네마테크·인디플러스(32석) 서가/열람실 |
| **야외극장 (루프씨어터)** | 다크 현무암 모노리스 월 + 정중앙 **`24m × 13m` (1.85:1)** 동적 상영 스크린, 좌우 세로형 LED 미디어 사이니지 2기, 약 4,000석 규모 밀도의 경사 다크 그레이 객석(`InstancedMesh`) 및 보행 가능 계단 통로, 영사 부스 & 볼류메트릭 라이트 콘 |
| **두레라움 광장 & 주변** | 컬러풀 3D 입체 `BIFF` 조형물(레드·옐로우·그린·블루), 무지개 발광 큐브, 디자인 벤치·가로등·소나무 화분, 전면 대형 지상주차장(승용차·투어버스), `kofic` 중층 빌딩, 다이아그리드 초고층 유리 타워, **APEC 나루공원** & 강변 유리 파빌리온 카페, **250m 수영강 휴먼브리지**, 배산·황령산 FBM 능선 |

---

## 조작법

### 데스크톱
- **마우스 클릭**: 시점 잠금 (`ESC` 해제)
- **`WASD` / 방향키**: 이동 (카메라 수평 기저벡터 기준 정확한 전·후·좌·우)
- **`Shift`**: 달리기 (2배속)
- **`Space`**: 점프 (포토 모드에서는 상승, `C`/`Ctrl` 하강)
- **`1` / `2` / `3`**: 시간대 전환 (낮 / 매직아워 노을 / 야간)
- **`L`**: LED 천장 미디어아트 테마 순환 (해바라기 → BIFF 블루 → 바이올렛 → 부산 밤하늘·별빛 → 시네마 카운트다운)
- **`E`**: 상호작용 (6개 명소 스탬프·해설 카드, 더블콘 엘리베이터 1F↔3F, 야외극장 상영 전환)
- **`P`**: 포토 모드 (자유 비행, 마우스 휠 FOV `24mm~85mm` 줌, `2.35:1`/`1.85:1` 레터박스, PNG 캡처)
- **`M`**: 절차적 Web Audio 사운드 음소거 토글
- **`Tab`** 또는 **미니맵 클릭**: 빠른 이동(텔레포트) 메뉴
- **`H`**: 전체 HUD 숨김/표시 토글

### 모바일 / 태블릿 (또는 폭 900px 이하)
- **좌하단 가상 조이스틱**: 이동
- **우측 화면 터치 드래그**: 시점 회전
- **`JUMP` / `E` 버튼**: 점프 및 상호작용

---

## 스탬프 투어 (6개 명소)
1. **BIFF 입체 조형물** (두레라움 광장)
2. **더블콘 홍보관 & 카페** (더블콘 1F 실내)
3. **스파이럴 브리지 전망대** (공중 브리지)
4. **야외극장 (루프씨어터)**
5. **하늘연극장 포이어** (시네마운틴 로비)
6. **수영강 휴먼브리지 중앙**

6개 스탬프를 모두 모으면 야외극장 대형 스크린과 빅루프 천장에서 특별 **축하 라이트쇼**가 재생됩니다.

---

## 폴더 구조

```text
busan-cinema-center-3d/
├── index.html
├── styles.css
├── README.md
└── src/
    ├── main.js                   # 메인 오케스트레이터 (Timer 루프, 인터랙션, 컬링)
    ├── data/
    │   └── tourSpots.js          # 1:1 좌표 상수, 텔레포트, 6개 스탬프, 구역 판별
    ├── textures/
    │   └── procedural.js         # <canvas> 기반 절차적 PBR 텍스처 & 간판 생성기
    ├── utils/
    │   └── sky.js                # GLSL 대기 산란 Sky Dome, 시간대, 텍셀 스내핑 그림자
    ├── player/
    │   ├── collision.js          # 2D Spatial Hash Grid 충돌 & 다층 바닥 높이 보간
    │   └── controller.js         # PointerLock, WASD 보정, 포토모드, 모바일 조이스틱
    ├── world/
    │   ├── terrain.js            # 지형, 도로, 주차장, 수영강 GLSL 수면, APEC 나루공원
    │   ├── surroundings.js       # 250m 휴먼브리지, 파빌리온 카페, kofic, 다이아그리드 타워, 산맥
    │   ├── cinemaCenter.js       # 더블콘·빅루프·스몰루프·시네마운틴·비프힐·스파이럴 브리지
    │   ├── plaza.js              # 3D BIFF 조형물, 발광 큐브, 벤치, 가로등, 주차 차량/버스
    │   ├── outdoorTheater.js     # 24×13m 스크린, LED 사이니지, 경사 객석, 영사 부스
    │   ├── interiors.js          # 자동 유리문, 더블콘/시네마운틴/비프힐 실내 공간
    │   └── livingWorld.js        # NPC 32명, 수영강 보트, 도로 차량, 갈매기 무리
    ├── effects/
    │   ├── ledRoof.js            # LED 도트 매트릭스 GLSL 셰이더 5종 & 동적 스크린
    │   └── postprocessing.js     # EffectComposer + UnrealBloom + CinemaGradeShader
    ├── audio/
    │   └── soundscape.js         # Web Audio 위치 기반 믹싱, 실내 LPF, 재질별 발소리
    └── ui/
        └── hud.js                # 미니맵, 배지, 포토모드 바, 모달, 3D 스탬프 마커
```

---

## 로컬 실행 및 GitHub Pages 배포 가이드

ES Modules(`importmap`)을 사용하므로 `file://` 직접 열기 대신 로컬 HTTP 서버가 필요합니다.

### 로컬 테스트
```bash
# Python 3
cd busan-cinema-center-3d
python -m http.server 8000
# 브라우저에서 http://localhost:8000 접속
```
또는 VS Code **Live Server** 확장으로 `index.html` 실행.

### GitHub Pages 배포
1. GitHub에 새 저장소(예: `busan-cinema-center-3d`)를 생성합니다.
2. 이 프로젝트 폴더의 모든 파일(`index.html`, `styles.css`, `README.md`, `src/`)을 저장소 루트에 업로드(push)합니다.
3. 저장소 **Settings → Pages → Build and deployment**에서 Source를 `Deploy from a branch`, Branch를 `main` / `/ (root)`로 선택하고 저장합니다.
4. 약 1~2분 후 `https://<아이디>.github.io/<저장소명>/`에서 바로 실행됩니다.

---

## 기술 스택
- `three@0.187.0` (`importmap` CDN 로드, `Timer`, `PointerLockControls`, `EffectComposer`, `UnrealBloomPass`, `ShaderPass`, `OutputPass`, `PCFShadowMap`, `ACESFilmicToneMapping`)
- Pure HTML5 / CSS3 / JavaScript ES Modules (빌드 도구 불필요)
