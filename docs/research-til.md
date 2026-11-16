# TIL 저장소 조사

> 조사일: 2026-11-16
> 목적: 개발자들이 TIL(Today I Learned)을 어떤 구조로 저장하는지 보고, 뷰어 서비스의 분류·제목·날짜 규칙을 정한다.
> 방법: GitHub 검색 API로 이름이 `til`인 저장소를 별(⭐) 순으로 조회하고, 상위 저장소의 폴더 구조와 README, 글 파일을 직접 확인했다.

## 1. 조사한 저장소

### 해외

| 저장소 | ⭐ | 특징 |
|---|---|---|
| [jbranchaud/til](https://github.com/jbranchaud/til) | 14,162 | TIL 문화의 대표 저장소. 글 1,900개 이상. README에 분류 목록과 전체 글 링크 |
| [thoughtbot/til](https://github.com/thoughtbot/til) | 3,923 | 회사 팀이 함께 쓰는 TIL |
| [simonw/til](https://github.com/simonw/til) | 1,468 | 저장소를 웹사이트로 변환 ([til.simonwillison.net](https://til.simonwillison.net)). 날짜는 Git 커밋 기록에서 추출. **우리 서비스와 가장 비슷함** |

### 한국

| 저장소 | ⭐ | 특징 |
|---|---|---|
| [cheese10yun/TIL](https://github.com/cheese10yun/TIL) | 1,023 | 분류 안에 하위 분류 (예: `Spring/jpa/`). README가 위키형 목차 |
| [milooy/TIL](https://github.com/milooy/TIL) | 609 | VuePress로 사이드 메뉴가 있는 사이트를 만들어 공개 |
| [namjunemy/TIL](https://github.com/namjunemy/TIL) | 483 | 기술별 폴더로 깔끔하게 구분 |
| [ahastudio/til](https://github.com/ahastudio/til) | 194 | 분류가 매우 많고 현재도 활발히 갱신 |

## 2. 공통 규칙

```
til/
├── README.md          # 전체 목차 (분류별 글 링크)
├── git/               # 분류 = 폴더 (기술 이름)
│   ├── reflog.md      # 글 하나 = 파일 하나
│   └── ...
└── docker/
```

- **분류**: 최상위 폴더 이름 (일부는 하위 폴더로 2단계 분류)
- **파일 이름**: 영어 소문자 + 하이픈 (`accessing-a-lost-commit.md`)
- **제목**: 파일 첫 줄의 `# 제목`
- **날짜**: 글에 따로 적지 않음. Git 커밋 기록이 곧 작성·수정 기록
- **형식**: 거의 모두 마크다운(`.md`)

## 3. 우리 서비스에 적용한 것

| 규칙 | 적용 |
|---|---|
| 분류 = 폴더 | 글 목록 메뉴를 폴더별로 묶음 |
| 제목 = 첫 줄 `# 제목` | 없으면 파일 이름으로 대신 |
| 날짜 = 커밋 기록 | 작성일·수정일을 GitHub API로 조회 |
| 웹사이트화 (simonw, milooy) | 사이드 메뉴 + 본문 구조를 참고하되, 비공개 저장소 + 글별 공개 스위치를 추가 |

## 4. 차별점

기존 TIL 사이트는 저장소 전체가 **공개**인 경우가 대부분이다. 이 서비스는 원본을 **비공개**로 두고, 글마다 공개 여부를 고를 수 있다.
