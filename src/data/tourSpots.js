/**
 * 영화의전당 오픈월드 공통 좌표 상수, 스탬프 투어 명소, 빠른 이동, 구역 판별 로직
 * 좌표계: 1 unit = 1m
 * - 원점 (0, 0, 0): 두레라움 광장 중앙 (빅루프 하부 중심)
 * - +Z: 전면 도로(수영강변대로) 및 대형 지상주차장 방향
 * - -Z: 수영강 / APEC 나루공원 방향
 * - -X: 빅루프 캔틸레버(85m 돌출) / 더블콘 방향
 * - +X: 시네마운틴 / 스몰루프 / 비프힐 방향
 */

export const WORLD_CONFIG = {
  playableHalf: 250,          // 500m x 500m 플레이 가능 영역
  bigRoof: {
    minX: -112, maxX: 50.5,   // 길이 162.5m exact
    minZ: -38,  maxZ: 22.8,   // 너비 60.8m exact
    topY: 27.6,
    skylightX: -48,
    skylightZ: -7.6,
    skylightRadius: 15.5,
  },
  smallRoof: {
    minX: 12,   maxX: 77.8,   // 너비 65.8m exact
    minZ: -46,  maxZ: 64,     // 길이 110m exact
    rearY: 42.5,
    frontY: 19.5,
  },
  doubleCone: {
    x: -27,
    z: -7.6,                  // 빅루프 -X 끝단(-112)까지 정확히 85.0m 캔틸레버!
    baseR: 12.2,
    bridgeFloorY: 9.2,
  },
  cineMountain: {
    minX: 16, maxX: 84,
    minZ: -78, maxZ: -28,
    height: 43,
  },
  biffHill: {
    minX: 40, maxX: 98,
    minZ: 14, maxZ: 56,
    height: 17,
  },
  outdoorTheater: {
    screenX: 28,
    screenZ: -27.2,
    screenY: 11.2,
    screenW: 24,
    screenH: 13,
  },
  river: {
    northEdgeZ: -118,         // 영화의전당 측 강변 호안
    southEdgeZ: -242,         // 반대편 강변 호안
    waterY: -1.6,
  },
  humanBridge: {
    length: 250,
    startX: -96, startZ: -62,
    endX: -120,  endZ: -310,
  },
  roadZ: 74,                  // 전면 도로 중심 Z
  parkingZ: 108,              // 대형 지상주차장 중심 Z
};

export const TELEPORT_SPOTS = [
  { id: 'plaza', name: '두레라움 광장', sub: 'BIFF 조형물 & 해바라기 LED 정면', pos: [-56, 0.2, 26], yaw: -1.05 },
  { id: 'front', name: '전면 조감 포인트', sub: '주차장 쪽 정면 샷 (사진 1 구도)', pos: [6, 0.2, 118], yaw: 0.04 },
  { id: 'doublecone', name: '더블콘 앞', sub: 'DOUBLE CONE 출입구 & 트러스', pos: [-38, 0.2, 13], yaw: -2.42 },
  { id: 'theater', name: '야외극장 중앙', sub: '4,000석 루프씨어터 & 24m 스크린', pos: [24, 2.2, 12], yaw: -0.05 },
  { id: 'bridge', name: '스파이럴 브리지', sub: '빅루프·스몰루프 공중 곡선 데크', pos: [-27, 9.4, 16.5], yaw: -1.55 },
  { id: 'rear', name: '시네마운틴 후면', sub: '캔틸레버 & 백색 계단박스 (사진 4)', pos: [14, 0.2, -96], yaw: -3.02 },
  { id: 'cineLobby', name: '시네마운틴 로비', sub: '하늘연극장·중극장·소극장 포이어', pos: [48, 0.3, -38], yaw: 3.14 },
  { id: 'biffHill', name: '비프힐 자료실', sub: '영화전문자료실·시네마테크·인디플러스', pos: [66, 0.3, 44], yaw: 0.0 },
  { id: 'park', name: 'APEC 나루공원', sub: '강변 유리 파빌리온 카페 앞', pos: [-68, 0.4, -106], yaw: -2.35 },
  { id: 'humanBridge', name: '수영강 휴먼브리지', sub: '250m 보행 전용 다리 중앙', pos: [-92.0, 8.2, -187.0], yaw: 3.08 },
];

export const STAMP_SPOTS = [
  {
    id: 'biff_sculpture',
    title: 'BIFF 입체 조형물',
    zone: '두레라움 광장',
    pos: [-40, 1.5, 19],
    meta: '설계 포인트 • 빅루프 하부 오픈 광장',
    desc: '두레라움 광장 한가운데 놓인 레드·옐로우·그린·블루 3D BIFF 조형물입니다. 머리 위로 펼쳐지는 162.5m 빅루프의 23,910조 LED 미디어아트와 어우러져 부산국제영화제(BIFF)를 상징하는 대표 포토존 역할을 합니다.'
  },
  {
    id: 'doublecone_hall',
    title: '더블콘 홍보관 & 카페',
    zone: '더블콘 1F 실내',
    pos: [-27, 1.4, -2.5],
    meta: '단일 지지 코어 • 기단 직경 약 24m',
    desc: '무게 수천 톤의 초대형 빅루프(162.5m × 60.8m)를 홀로 지탱하는 유일한 기둥입니다. 경사진 유리 기단 안쪽에는 홍보관과 카페가 있으며, 상부 대각선 강재 격자 트러스 드럼과 엘리베이터로 스파이럴 브리지 층까지 이어집니다.'
  },
  {
    id: 'spiral_bridge',
    title: '스파이럴 브리지 전망대',
    zone: '스파이럴 브리지',
    pos: [-48.0, 10.2, -4.0],
    meta: '공중 보행 덱 • 텐션 케이블 현수 구조',
    desc: '더블콘을 우아하게 휘감아 시네마운틴과 비프힐을 연결하는 공중 곡선 브리지입니다. 빅루프 하부에서 내려온 가는 강철 텐션 행어 로드에 매달려 있으며, 두레라움 광장과 수영강 방향을 한눈에 조망할 수 있습니다.'
  },
  {
    id: 'outdoor_theater',
    title: '야외극장 (루프씨어터)',
    zone: '야외극장',
    pos: [28, 1.8, -10],
    meta: '약 4,000석 규모 • 24m × 13m 대형 스크린',
    desc: '부산국제영화제 개·폐막식이 열리는 영화의전당 심장부입니다. 거대한 검은 현무암 월 중앙에 1.85:1 비율의 대형 야외 스크린과 좌우 LED 미디어 사이니지가 자리하며, 하늘 위 스페이스프레임과 LED 천장이 야간 상영 분위기를 완성합니다.'
  },
  {
    id: 'haneulyeon_foyer',
    title: '하늘연극장 포이어',
    zone: '시네마운틴 로비',
    pos: [48, 1.5, -52],
    meta: '지상 9층 • 하늘연극장(841석) · 중극장(413석) · 소극장(212석)',
    desc: '시네마운틴은 노출 콘크리트와 경사 유리 커튼월 위에 거대한 현무암 캔틸레버 박스를 얹은 해체주의 건축의 백미입니다. 내부에는 다목적 공연장 하늘연극장과 전용 상영관들이 수직 동선과 에스컬레이터로 연결되어 있습니다.'
  },
  {
    id: 'human_bridge',
    title: '수영강 휴먼브리지 중앙',
    zone: '수영강 휴먼브리지',
    pos: [-92.0, 9.3, -187.0],
    meta: '총 연장 약 250m • 수영강 횡단 보행 전용교',
    desc: '영화의전당과 APEC 나루공원에서 수영강을 건너 반대편 수변으로 이어지는 250m 곡선형 보행 전용 다리입니다. 다리 중앙에서는 강물에 비친 빅루프와 센텀시티의 스카이라인, 배산·황령산 능선을 파노라마로 감상할 수 있습니다.'
  },
];

export function detectZone(x, y, z) {
  // 실내 판정 우선
  const dcDist = Math.hypot(x - WORLD_CONFIG.doubleCone.x, z - WORLD_CONFIG.doubleCone.z);
  if (dcDist < 10.6 && y < 6.5) return '더블콘 1F 실내';
  if (x > 17 && x < 83 && z < -29 && z > -77 && y < 22) return '시네마운틴 로비';
  if (x > 41 && x < 97 && z > 15 && z < 55 && y < 14) return '비프힐 자료실';

  // 상부 브리지 / 다리
  if (y > 6.8 && z > -46 && z < 34 && x > -56 && x < 54) return '스파이럴 브리지';
  if (z < -104 && z > -265 && x > -120 && x < -84 && y > 2.2) return '수영강 휴먼브리지';

  // 외부 주요 구역
  if (x > 8 && x < 44 && z > -28 && z < 26) return '야외극장';
  if (z < -86 && z > -140) return 'APEC 나루공원';
  if (z <= -140) return '수영강변';
  if (z > 62) return z > 88 ? '전면 대형주차장' : '수영강변대로';
  if (dcDist < 20 && y < 10) return '더블콘 광장';
  if (x >= 16 && z <= -28) return '시네마운틴 외곽';
  if (x >= 38 && z >= 12) return '비프힐 전면';
  return '두레라움 광장';
}
