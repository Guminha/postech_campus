# POSTECH Open World

포스텍 캠퍼스를 탐험하며 12개의 명소 스탬프를 모으는 비공식 3D 팬 게임입니다.  
OpenStreetMap 지도 데이터와 참고 사진을 기반으로 한 저폴리곤 모델이며, 실측하지 않은 지형과 건물은 추정하여 표현했습니다.

## 실행하기

- 압축을 푼 뒤 `index.html`을 브라우저에서 열면 실행됩니다.
- 별도 패키지 설치나 빌드 과정은 없습니다. Three.js도 프로젝트에 포함되어 있습니다.
- 로컬 서버가 필요하면 프로젝트 폴더에서 `python3 -m http.server 8000`을 실행한 뒤 `http://localhost:8000`을 열면 됩니다.

### 조작 방법

| 조작 | 기능 |
| --- | --- |
| WASD / 방향키 | 이동 |
| Shift | 달리기 |
| Space | 점프 |
| E | 상호작용 |
| Q | SWING 전동 킥보드 탑승 / 하차 |
| M | 전체 지도 |
| T / 미니맵 아래 시계 | 캠퍼스 시간 변경 |
| 마우스 드래그 / 휠 | 시점 변경 / 거리 조절 |

터치 화면에서는 조이스틱과 화면 버튼을 사용할 수 있습니다.

스윙은 실외에서 Q키로 탑승하거나 하차할 수 있습니다. 건물에 들어가거나 계단에 진입하면 자동 하차합니다. 실물의 흰색·검정색 디자인을 참고한 간략화된 비공식 3D 모델이며 주행 속도는 게임용입니다.

새로 접속하면 오전 10시에 시작하며, 게임 내 1시간은 실제 플레이 약 5분입니다. 스탬프는 저장되지만 시간은 다음 접속에 초기화됩니다. 겨울 모드에서는 실외에 가볍게 눈이 내립니다.

## 협업용 구조

```
postech_campus/
├── index.html                # UI 및 스크립트 로드 순서 (통합 담당)
├── css/style.css             # UI 담당
├── data/                     # 좌표·지형 원본 (통합 담당)
├── js/
│   ├── core/                 # 엔진·충돌·이동·지도·게임 상태
│   └── zones/
│       ├── stairs/           # 78계단·해동타워
│       ├── engineering/      # 공학관·학생회관·무은재기념관·중앙광장·본관
│       ├── residence/        # 기숙사·RC
│       ├── library/          # 학술정보관
│       ├── changeup/         # 체인지업그라운드
│       ├── jigok/            # 지곡회관·지곡연못
│       └── tongjip/          # 통집
├── vendor/                   # Three.js r159 및 라이선스
├── scripts/check.mjs         # 경로·구문·전역 이름 검사
├── tests/smoke.cjs           # 브라우저 회귀 테스트
├── docs/                     # 제작 및 협업 규격
├── .github/                  # PR 양식·이슈 양식·자동 검사
└── AGENTS.md                 # 팀원·AI 작업 규칙
```

협업 시작 전 [GitHub 작업 가이드](docs/COLLABORATION.md)와
[건물 제작 규격](docs/ZONE_API.md)을 먼저 읽으세요. 건물 담당자는 원칙적으로 자신의
`js/zones/<구역>/` 폴더만 수정합니다.

기존 브라우저 호환성을 위해 일반 JavaScript 스크립트 방식을 유지했습니다.
각 구역의 `index.js`는 공통 `CampusZones` 등록 API를 호출합니다.
파일 이름·로드 순서를 바꿀 때는 통합 담당자의 검토가 필요합니다.

### 테스트

```bash
node scripts/check.mjs
# 선택: 실제 브라우저 자동 테스트 (Node.js 필요)
npm install --no-save --package-lock=false playwright@1.62.1
npx playwright install chromium
node tests/smoke.cjs
```

게임 실행 자체에는 Node.js나 npm 패키지가 필요하지 않습니다.
GitHub Actions는 main에 대한 PR 및 main 변경 시 자동 검사를 실행합니다.

## GitHub Pages 배포

1. 저장소 루트에 압축을 푼 **폴더 안의 파일 및 하위 폴더**를 올립니다. `index.html`이 저장소 루트에 있어야 합니다.
2. GitHub의 Settings → Pages에서 Deploy from a branch를 선택합니다.
3. 브랜치는 `main`, 폴더는 `/ (root)`를 선택합니다.
4. 배포 후 GitHub Pages가 안내하는 URL에서 게임을 실행합니다.

## 데이터 및 라이선스

- 지도: © [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright), ODbL 1.0. `data/campus-data.js`의 `source: "osm"` 건물, 도로 등의 추출 지리정보는 해당 라이선스를 따릅니다. `source: "reference"` 건물은 제공된 지도에서 근사한 별도 윤곽선입니다.
- 엔진: [Three.js r159](https://github.com/mrdoob/three.js/tree/r159), MIT License. 라이선스 전문은 `vendor/LICENSE.txt`에 있습니다.
- 이 게임은 POSTECH의 공식 웹사이트나 공식 캠퍼스 안내 서비스가 아닙니다.
- 별도의 게임 코드 배포 라이선스는 소유자가 결정할 사항으로, 임의로 부여하지 않았습니다.
