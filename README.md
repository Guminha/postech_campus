[README.md](https://github.com/user-attachments/files/36862062/README.md)
# POSTECH Open World

포스텍 캠퍼스를 탐험하며 12개의 명소 스탬프를 모으는 비공식 3D 팬 게임입니다.  
OpenStreetMap 지도 데이터와 참고 사진을 기반으로 한 저폴리곤 모델이며, 실측하지 않은 지형과 건물은 추정하여 표현했습니다.

## AI 활용

본 프로젝트는 Claude(Anthropic)와 ChatGPT(OpenAI)를 활용하여 개발되었습니다. AI는 코드 작성, 3D 모델링 구현, 오류 수정 및 코드 구조 개선 과정에 활용되었습니다.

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
| Q | 자전거 |
| M | 전체 지도 |
| 마우스 드래그 / 휠 | 시점 변경 / 거리 조절 |

터치 화면에서는 조이스틱과 화면 버튼을 사용할 수 있습니다.

## 프로젝트 구조

```text
postech-campus-project/
├── index.html              # 게임 화면과 UI 요소
├── css/
│   └── style.css           # UI 스타일과 반응형 레이아웃
├── data/
│   └── campus-data.js      # 건물·도로·연못 등 지도 좌표
├── js/
│   ├── campus.js           # 좌표 계산, 명소, 스탬프, NPC 대화, 퀴즈
│   ├── scene.js            # 3D 지형·건물·계단·타워 모델
│   ├── map.js              # 전체 지도·미니맵·길 안내
│   └── game.js             # 이동, 실내, 게임 진행, 저장 등
├── vendor/
│   ├── three.min.js        # Three.js 라이브러리 (r159)
│   └── LICENSE.txt         # Three.js MIT 라이선스
├── .gitignore
└── .nojekyll
```

스크립트는 HTML에 선언된 순서대로 실행되는 일반 JavaScript 파일입니다. 파일을 옮기거나 추가할 때 경로와 로드 순서를 유지하세요. 지도 데이터도 일반 JS 객체로 포함해 로컬 파일로 바로 실행할 수 있습니다.

## GitHub Pages 배포

1. 저장소 루트에 압축을 푼 **폴더 안의 파일 및 하위 폴더**를 올립니다. `index.html`이 저장소 루트에 있어야 합니다.
2. GitHub의 Settings → Pages에서 Deploy from a branch를 선택합니다.
3. 브랜치는 `main`, 폴더는 `/ (root)`를 선택합니다.
4. 배포 후 GitHub Pages가 안내하는 URL에서 게임을 실행합니다.

## 데이터 및 라이선스

- 지도: © [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright), ODbL 1.0. `data/campus-data.js`의 `source: "osm"` 건물, 도로 등의 추출 지리정보는 해당 라이선스를 따릅니다. `source: "reference"` 건물은 제공된 지도에서 근사한 별도 윤곽선입니다.
- 지형 데이터: [국토지리정보원 국토정보플랫폼](https://map.ngii.go.kr/)에서 제공하는 2025년 수치지도(1:5,000)의 등고선 및 표고점 데이터를 활용하였습니다. 이를 기반으로 캠퍼스의 3D 지형을 구현하였으며, 일부 지형은 게임 플레이에 적합하도록 보정하였습니다.
- 엔진: [Three.js r159](https://github.com/mrdoob/three.js/tree/r159), MIT License. 라이선스 전문은 `vendor/LICENSE.txt`에 있습니다.
- 이 게임은 POSTECH의 공식 웹사이트나 공식 캠퍼스 안내 서비스가 아닙니다.
- 별도의 게임 코드 배포 라이선스는 소유자가 결정할 사항으로, 임의로 부여하지 않았습니다.
