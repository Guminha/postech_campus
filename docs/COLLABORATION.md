# 여러 명이 작업하는 방법

## 0. 협업 구조 최초 적용 (총괄 담당자 1회)

이 배포본은 이전 지곡회관 업데이트까지의 로컬 작업본 전체를 기반으로 한다. 기존 웹 저장소의 최신 커밋과 차이가 없는지 먼저 확인한다. 그 이후에 팀원이 수정한 코드가 있다면 무구별 덮어쓰기 대신 해당 변경을 보존하며 이관한다.

1. GitHub Desktop을 설치/로그인하고 File → Clone Repository에서 기존 저장소 `guminha/postech_campus`를 복제한다.
2. Current Branch에서 main을 선택하고 Fetch origin, 필요하면 Pull origin.
3. New Branch → `refactor/team-structure` (main 기준).
4. 기존 저장소의 js 폴더를 백업한 뒤 제거하고 새 배포본의 js 폴더를 복사한다. 단순히 합치면 폐기된 scene.js, game.js 등이 남는다.
5. 압축 안의 나머지 파일들을 저장소 루트에 복사한다. index.html이 루트에 있도록 한다. 기존 .git 폴더는 절대로 바꾸거나 지우지 않는다. macOS에서는 Cmd+Shift+.로 숨김 파일(.github, .nojekyll, .gitignore)을 표시한다.
6. Desktop Changes 탭에서 변경 및 삭제 목록을 검토한다. index.html을 브라우저에서 실행하고 node scripts/check.mjs로 검사한다.
7. Commit to refactor/team-structure → Publish branch → Preview Pull Request. Base: main, Compare: refactor/team-structure를 확인한 뒤 PR 생성. 테스트 통과 후 병합한다.
8. 이후 모든 팀원이 최신 main을 받아 시작한다. 기존 배포 URL은 바꿀 필요 없다.

## 1. 팀원 초대 (저장소 소유자)

GitHub 저장소 Settings → Collaborators → Add people → 팀원 GitHub 아이디 입력 → 초대. 팀원이 초대를 수락해야 저장소에 쓰기 권한이 생긴다.
개인 저장소의 Collaborator는 기본적으로 저장소 전체에 쓰기 권한을 갖는다(폴더별 개별 권한은 아님).

권장: Settings → Branches에서 main에 branch protection을 설정한다.
- Require a pull request before merging
- 리뷰 승인 1개(작성자 본인 제외)
- Require status checks to pass (자동 검사 이름 `verify`가 한 번 실행된 뒤 선택)
- 가능하면 관리자 우회도 제한하고 강제 push 및 삭제를 금지
- 공개 저장소는 GitHub Free에서도 보호 브랜치 사용 가능; 비공개 저장소는 요금제에 따라 제한될 수 있다.
- 실제 팀 인원이 1명뿐인 초기 구조 적용 PR은 자기 PR을 승인할 수 없으므로, 초기 병합 후 승인 규칙을 켜거나 다른 리뷰어를 먼저 초대한다.

## 2. 담당 영역 (예시)

| 담당 | 소유 경로 | 경계 협의 대상 |
|---|---|---|
| 총괄/지형 | js/core/, data/, index.html, tests/ | 모든 구역 |
| 78계단 | js/zones/stairs/ | 기숙사·학생회관·지형 |
| 공학관 | js/zones/engineering/ | 계단·본관·중앙광장 |
| 기숙사 | js/zones/residence/ | 계단·지곡회관 |
| 학술정보관 | js/zones/library/ | 체그 연결 보행교 |
| 체그 | js/zones/changeup/ | 도서관·지형 |
| 지곡회관 | js/zones/jigok/ | 기숙사·연못·지형 |
| 통집 | js/zones/tongjip/ | 인근 도로 |
| 게임/UI | js/core/input.js, state.js, movement.js, runtime.js, css/ | 통합 담당 |

한 사람이 여러 구역을 맡아도 된다. 외관/실내 분리 파일을 별도 담당할 수 있으나 층고, 출입구와 좌표는 먼저 합의한다. 새 구역 담당자는 Issues에서 할당을 받고 기존 구역 등록 패턴을 따른다.

## 3. 팀원 혼자 작업하는 순서 — GitHub Desktop 권장

1. File → Clone Repository (처음 한 번만). 다음부터 기존 로컬 폴더를 사용한다.
2. Current Branch: main → Fetch origin → Pull origin(필요한 경우).
3. Current Branch → New Branch. 작업 단위 이름 예: `jigok/roof`, `engineering/plaza`, `residence/rc-lobby`. 최신 main 기준으로 만든다.
4. VS Code로 열고 담당 폴더만 고친다. 파일 저장 후 브라우저 새로고침. 캐시가 남으면 강력 새로고침.
5. Changes에서 담당 외 변경 파일이 없는지 확인하고 Commit to <branch>를 누른다.
6. 최초에는 Publish branch, 이후 Push origin.
7. Preview Pull Request → base: main → Create Pull Request. 변경 사항, 참고 자료, 캡처, 테스트를 적는다.
8. 리뷰 및 CI 검사를 거쳐 총괄 담당자가 병합한다. 다음 작업은 main을 다시 pull한 뒤 새 브랜치로 시작한다.

명령어를 선호하는 경우:
```bash
git clone https://github.com/guminha/postech_campus.git
cd postech_campus
git switch main
git pull --ff-only
git switch -c jigok/roof
# js/zones/jigok/ 파일 수정
node scripts/check.mjs
git add js/zones/jigok/
git commit -m "Improve Jigok roof"
git push -u origin jigok/roof
```
GitHub 웹에서 Compare & pull request를 선택하여 PR을 만든다.

## 4. 다른 사람이 먼저 병합했을 때

작업 브랜치에서 변경을 commit한 뒤 최신 main을 반영한다:
```bash
git fetch origin
git merge origin/main
```
충돌이 나면 VS Code에서 양쪽 변경을 읽어 해결한다. 공통 좌표·지형의 충돌은 총괄과 합의한다. 검사 후 commit/push한다. 강제 푸시하거나 파일 전체를 이전 버전으로 덮어쓰지 않는다.
GitHub Desktop에서는 Fetch origin 후 Branch 메뉴의 Update from default branch 또는 Merge into current branch에서 최신 main을 반영할 수 있다.

## 5. 배포 및 리뷰

Settings → Pages → Deploy from a branch → main → / (root).
main에 병합된 변경만 기존 URL `https://guminha.github.io/postech_campus/`에 배포되도록 한다. Pages 설정을 변경할 필요가 없다면 유지한다.
Actions 탭에서 Campus checks/verify 검사 결과, Pages 배포 결과를 확인한다.
PR에는 담당 파일 이외 변경을 분리하고, 가능한 한 작은 수정 하나를 담는다. 저장소에 이미 등록된 OSM/Three.js 라이선스는 삭제하지 않는다. 참고 사진을 저장소에 공개하기 전에 사용 권한을 확인한다.
이 초기 배포본에 가상의 GitHub 사용자명으로 CODEOWNERS를 만들지 않았다. 팀 GitHub 아이디 확정 후 소유자가 .github/CODEOWNERS를 추가할 수 있다. CODEOWNERS는 리뷰 대상을 지정하는 기능이지 폴더별 쓰기 권한이 아니다.

## 공식 GitHub 문서
- https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration/inviting-collaborators-to-a-personal-repository
- https://docs.github.com/en/desktop/adding-and-cloning-repositories/cloning-and-forking-repositories-from-github-desktop
- https://docs.github.com/en/desktop/making-changes-in-a-branch/managing-branches-in-github-desktop
- https://docs.github.com/en/desktop/working-with-your-remote-repository-on-github-or-github-enterprise/creating-an-issue-or-pull-request-from-github-desktop
- https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
