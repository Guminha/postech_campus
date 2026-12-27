# 구역 제작 규격 (team1)

## 좌표, 높이, 건물 ID

- Three.js의 x는 동쪽(+), z는 남쪽(+), y는 높이(+). 세계 좌표 1단위는 약 1m.
- 78계단 하단 y=0 기준. 지도 풋프린트는 data/campus-data.js, 지형은 data/terrain-data.js.
- B(id)는 건물 객체, center(id)는 [x,z] 중심, pts는 [x,z] 배열. 기존 ID를 유지한다.
- 화면 지면과 이동 판정의 변화는 terrain/walkHeight 등록 규격으로 구현한다. 절대 높이는 임의로 변경하지 말고 지역 경계에서 원래 지형에 부드럽게 연결한다.
- 지형은 자료 기반 근사이며, 모든 실제 치수와 내부 구조가 실측된 것은 아니다.

## 파일과 로드 순서

`js/zones/<구역>/exterior.js` / `interior.js`는 구역 구현, `index.js`는 등록과 동작 연결.
engineering, stairs, tongjip은 기존 모델의 밀접한 연결을 보존하기 위해 각각 index.js에 유지했다.
`index.html`은 data → 공통 엔진/registry → 구역 정의/등록 → 지형·건물·소품 생성 → 지도 → 캐릭터·실내 → 게임 상태·입력·이동·루프 순서로 읽는다.
ES modules로 전환하지 않았다. 기존 로컬 file:// 실행을 유지하기 위해 classic script를 사용한다. 따라서 이름은 여전히 공유된다. 구역 전용 함수 이름에 접두사를 붙이거나 함수 안에 선언한다.

## 공통 API

| 함수 | 역할 |
|---|---|
| land(x,z) | 지형 높이(지역 조정 포함) |
| height(x,z) | 실외 보행 높이(계단/광장 등 포함) |
| box(x,y,z,w,h,d,color,parent?) | 박스 메시. y는 중심 높이 |
| mesh(geometry,material,x,y,z,parent?) | Three.js 메시 |
| quad(p,q,r,s,material) | 면, 좌표는 [x,y,z] |
| beam(a,b,r,color) | 두 점을 연결하는 원기둥 |
| solid(x,z,w,d,y0,y1) | 축 정렬 충돌 영역 |
| polySolid(pts,y0,y1) | 다각형 충돌 영역 |
| sign(text,x,y,z,scale,parent?) | 안내판 |
| spot(x,y,z,r,label,fn) | E키 상호작용 위치 |
| room(id,name,slot,w,d,floorC,wallC,opts) | 간단한 실내 생성. room 중심 x=1000+slot*100 |
| registerRoom(R) | 커스텀 실내 등록. ID/좌표 중복 검사 |
| warp(x,y,z,heading,after) | 이동/전환(실내 상태는 after 콜백에서 변경) |
| talk(who,line,options), toast(text), collect(id) | 대화, 알림, 기존 스탬프 획득 |

메시를 표시했다고 충돌이 자동으로 생성되지는 않는다. 외벽과 난간에는 필요한 충돌 영역을 함께 등록한다. 출입구를 사용할 수 있는 거리/높이에서 실제로 테스트한다.

## 구역 등록 훅

구역 코드에서는 함수와 등록만 정의하고, 메시/DOM/게임 상태를 읽는 것은 콜백 실행으로 늦춘다.

```js
CampusZones.register('example', {
  order: 100,
  exterior(b) {
    if (b.id !== 'example-osm-id') return false;
    // 기존 건물 윤곽 b.pts를 활용하여 메시와 충돌 영역 생성
    return true;
  },
  interior() { /* room(...) 또는 registerRoom(...) */ },
  area(p) {
    return null; // 구역에 해당하면 {priority: 숫자, label: '구역명'}
  },
});
```

| 훅 | 실행 규칙 |
|---|---|
| order | 낮은 값 먼저, 기존 우선순위는 함부로 변경하지 않는다 |
| exterior(b) | 공통 기초 생성 전, 해당 건물 처리 후 true. 다른 건물은 false |
| foundedExterior(b,base,top) | 기본 기초가 생성된 후 외관 생성, 처리 여부 boolean |
| terrain(x,z,y,visual) | 이전 지형 높이 y를 받아 변환한 높이 반환. 영향 없는 위치는 받은 y 그대로 |
| walkHeight(x,z) | 특수 보행 높이 숫자. 해당하지 않으면 null |
| terrainCut(x,z,y) | 시각적 지면 절삭값 또는 null |
| staircase / slowWalk / stepAllowance | 일반적 계단 판정, 서행 여부, 높은 디딤판 이동 허용 |
| movementAxes(x,z) | 회전된 건물 축의 [[ux,uz],[vx,vz]] 또는 null |
| groundBeforeBuildings / groundAfterBuildings(g) | 지면 텍스처 그리기 |
| mapBeforeBuildings / mapAfterBuildings / mapAfterZoneDetails(g) | 지도 그리기 레이어 |
| mapLabels() | [[이름,[x,z]], ...] |
| beforeBuildings / afterBuildings | 건물 렌더링 전/후 추가 모델 |
| excludeTrees(x,z), excludeDormTrees(x,z) | 자동 생성 나무 제외 구역 |
| water(a) | 지역 전용 연못 등 생성, 처리 여부 boolean |
| lamps(), actors() | 지역 전용 가로등 및 상호작용 |
| interiorOrder, interior() | 실내 생성 순서와 함수 |
| frame(t) | 시간 기반 애니메이션/실내 표시 여부 |
| area(p) | HUD 구역명 및 우선순위(작은 값 우선), null이면 해당 없음 |
| rooms | room ID별 enter/exit/solids/ground/stairHeight/mini/guide/place 등 실내 어댑터, 다층은 multiLevel:true |

현재 기숙사 및 지곡 간단형 실내는 room 헬퍼의 공유 충돌 목록 사용.
도서관과 체그는 별도 다층 충돌 리스트를 rooms 어댑터로 등록한다.
필요시 기존 구역의 등록 코드를 예시로 참고한다. 신규 구역 추가 시에는 통합 담당자가 index.html 스크립트 목록과 좌표를 검토한다.

## 실내 공간 예약표

| 구역 | slot 또는 범위 | 안내 |
|---|---|---|
| RC | 0, 5–11 | x=1000, 1500–2100 |
| 지곡회관 | 1, 12 | x=1100 (2층), 2200 (1층) |
| 통집 | 3 | x=1300 |
| 학생회관 | 4 | x=1400 |
| 학술정보관 | slot 2 대역 | x=1200, 폭 105m |
| 체그 | x=2400 대역 | 커스텀 다층 모델, 중심 2426 / 폭 116m |
| 신규 실내 | 통합 담당자가 할당 | 예시 slot 20부터(크기·범위를 확인 후 배정) |

RC 로비와 지곡회관 1층이 이전 버전에서 같은 x=1600을 사용했다. 이번 구조 변경에서는 지곡회관 1층만 x=2200으로 이동하여 겹침을 해소했다. 겹치는 실내를 생성하면 초기화 시 오류로 확인된다. 실제 외부 지도 좌표 및 출입구는 변경하지 않았다.

## 기존 기능 유지
- 저장 키 및 12개 스탬프 ID, 기존 도면과 경로, 지형 원본, 외형을 유지한다.
- 지곡회관 실내 좌표 충돌 수정 외에는 모델 개조가 이번 목적이 아니다.
- 도서관↔체그 보행교, 78계단↔승강기, 공학관↔학생회관처럼 구역 경계를 넘는 경우 공동 검토.
- 사진, 실내 도면의 부족으로 추정한 모델은 해당 자료가 생길 때 수정할 수 있다.
