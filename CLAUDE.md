# study-viewer

GitHub 비공개 저장소의 내 TIL을 이어 읽고, 읽으며 남긴 메모로 다시 키우는 공부 뷰어(D-25). 개발자 재취업 포트폴리오용.

## 진행 상황

| 단계 | 상태 | 문서 |
|---|---|---|
| 1. 기획 | ✅ 완료 (2026-11-16, 보완 2026-12-01) | [docs/01-planning.md](docs/01-planning.md), [docs/01-planning-review.md](docs/01-planning-review.md), [docs/research-til.md](docs/research-til.md) |
| 2. 디자인 | ✅ 1단계용 완료 (2026-11-17). 2~3단계 화면은 추가 시안 필요 (`02-design.md` 11번) | [docs/02-design.md](docs/02-design.md), [docs/design/mockup.html](docs/design/mockup.html) |
| 공통 | - | [docs/decisions.md](docs/decisions.md) (모든 단계의 결정 기록) |
| 3. 개발 | ⏳ 다음 | `docs/03-development.md` (예정). 시작할 때 기술 스택·DB·URL 구조부터 정함 (`02-design.md` 10번) |
| 4. 배포 | - | `docs/04-deploy.md` (예정). 개발 1단계부터 배포하며 채움 (D-28) |

## 작업 방식

- 단계마다 새 세션에서 시작한다. 시작하면 먼저 위 표의 문서를 읽는다.
- 각 단계의 결과와 결정 이유는 `docs/` 아래 md 파일에 남긴다 (포트폴리오 자료로도 씀).
- 새 결정은 [docs/decisions.md](docs/decisions.md) 맨 아래에 번호(`D-xx`)·날짜·단계·이유와 함께 추가한다. 쓰는 규칙은 그 파일 맨 위 참고. 결정 때문에 다른 문서가 바뀌면 그 문서도 함께 고친다.
- 기능은 개발 0~6단계 순서로 만들고 단계마다 배포한다 (D-28). 공부용 1→2단계가 먼저, MVP는 4단계까지. 순서는 `docs/01-planning.md` 4번, 기능은 7번 참고.
- 화면(컴포넌트·페이지·CSS)을 만들거나 고칠 때는 `study-viewer-design` 스킬(`.claude/skills/study-viewer-design/SKILL.md`)을 먼저 따른다. 디자인 결정이 바뀌면 `docs/02-design.md`와 이 스킬을 함께 고친다.

## 핵심 결정 요약

- 원본 글: GitHub 비공개 저장소 (내 TIL 저장소 + 데모 계정용 저장소), GitHub API로 읽기
- 분류 = 폴더, 제목 = 첫 줄 `# 제목`, 날짜 = 커밋 기록
- 공개 여부: 사이트에서 글별 스위치 (DB 저장, 기본 비공개)
- 변경 반영: GitHub 웹훅 (서명 검증) + 시간 기반 캐시 갱신
- 화면: 본문 + 숨겼다 꺼내는 플로팅 글 목록 메뉴 (넓은 화면에선 고정 가능)
- 리더 기능: 읽은 기록, 이어 읽기, 원본 링크·수정 기록, 글자 크기 조절 (D-11~D-13). 글 안의 목차는 5단계 (D-22)
- 이어 읽기 위치: 기기 저장 + DB 동기화 (D-27)
- 메모: DB에 먼저 저장, 버튼을 누르면 GitHub의 메모 폴더로 전송. 원본 글은 안 고침, 메모는 주인만 봄 (D-26)
- 글을 보여주는 부분은 "문서 엔진"으로 분리 (D-24)
