# 누구를 위한 서비스인가 — 대상과 위치 다시 보기

> 상태: **정함 (D-47).** 5절 추천 방향대로 대상을 "GitHub에 md로 정리한 공부 노트"로 넓혔고, 6절 목록의 문서를 고쳤다.
> 사용자의 고민을 출발점으로, 지금까지의 대화·문서·조사에 AI의 추론을 더해 정리했다. AI가 더한 생각은 **[AI의 생각]**으로 표시했다.

## 1. 사용자의 고민

- 개발자의 TIL은 **쓰는 것 자체**에 의미가 크다. 다시 읽기는 덤에 가깝다.
- 다시 읽는 경우는 부트캠프 같은 교육과정의 기록이다. 하지만 교육과정에서 복습하는 자료는 md 파일보다 책, 강의 자료, 웹페이지가 많다.
- 그렇다면 md로 내용을 정리하는 사람이 주 사용 대상인데, 이들은 어떤 부류일까.
- AI가 퍼지면서 md 문서가 예전보다 많아졌고, 그걸 활용하는 사람도 있다. 서비스를 만들어 보려는 사람이면 GitHub도 쓴다.
- 그럼 "GitHub 마크다운 메모 기록기"로 위치를 잡아야 할까. 그렇게까지 넓히면 편집기와는 무엇이 다를까.

## 2. 지금까지 정리된 것

- **정체성 (D-25):** 내 TIL을 이어 읽고, 읽으며 남긴 메모로 다시 키우는 기록 공간.
- **코어 세 가지:** ① 읽기 편한 화면 ② 기기 사이 이어 읽기 ③ 메모로 다시 키우기. 차별점은 ③이다 (project-plan 0절, `outdocs/project-plan.md`).
- **이름 복기록 (D-46):** 다시 읽으며 정리된 생각을 메모하고, 그 메모를 합쳐 원본을 고친다.
- **대상:** D-44로 누구나 쓰는 서비스가 됐다. grill-me Q2에서 "TIL 쓰는 취준생·주니어"로 좁히자고 제안했는데, 이 검토 끝에 오히려 넓혔다 (D-47).
- **이미 걸려 있던 약점:** "TIL을 다시 읽고 싶어 한다"는 가정을 확인한 적이 없다 (grill-me 기록(`outdocs/grill-me-1.md`, 커밋하지 않음) Q1·Q2·Q8, 반대 의견 2번). 사용자가 보충하기로 했다.
- **전에 조사한 것:** 이북 뷰어(교보, 밀리의서재)에서 읽는 위치·책갈피·메모 기능을 가져왔다 (`outdocs/research-reader.md`). 블로그·TIL 이름을 조사해 보니 국내 TIL 저장소는 `TIL`이라는 같은 이름이 많고, 대부분 쓰는 기록이며 다시 읽는 흔적은 잘 보이지 않았다.

## 3. md를 다시 읽는 사람은 누구인가 [AI의 생각]

| 부류 | 다시 읽는 이유 | 맞는 정도 |
|---|---|---|
| ① 공부 노트를 md로 정리해 GitHub에 올리는 사람 (기술 면접 준비 노트, CS 정리, 자격증·강의 정리) | 면접이나 시험 전에 **반복해서** 읽는다. 이동 중 휴대폰으로도 본다. | 가장 잘 맞는다. 다시 읽기, 이어 읽기, 메모가 모두 필요하다. |
| ② TIL 쓰는 사람 | 가끔 찾아본다. 꾸준히 다시 읽지는 않는다. | 약하다. ①의 일부로 넣으면 된다. |
| ③ AI 시대에 md 문서를 읽고 검토하는 사람 (AI가 쓴 기획서, 설계 문서, 조사 보고서) | 읽고 의견을 달아 원본에 반영한다. | 흥미롭지만 확장 후보다. |

- ③의 근거: **이 프로젝트에서 사용자가 하는 일이 바로 ③이다.** docs의 md 문서를 읽고 문장 옆에 의견을 붙이면(정책서에 단 메모처럼) 그것이 원본에 반영된다. 복기록의 "읽고 → 메모 → 합쳐서 고치기"와 같은 흐름이다. 다만 이 일은 GitHub PR 댓글, Notion, Google Docs 같은 협업 도구와 부딪혀 처음부터 노리기는 어렵다.
- ①의 근거: 기술 면접·CS·자격증·강의 내용을 md로 정리한 저장소가 실제로 많다. 아래 [3-1](#3-1-조사-md로-정리한-저장소-사례)에 정리했다.

### 3-1. 조사: md로 정리한 저장소 사례

조사일 2026-12-18. GitHub 검색(`gh search repos`)으로 이름·설명에 검색어가 들어간 저장소를 찾고, 스타 순으로 봤다. 주요 저장소는 전체 파일 중 `.md` 파일 수도 셌다.

**검색어별 저장소 수** (이름·설명 기준이라 md가 아닌 저장소도 섞여 있다)

| 검색어 | 저장소 수 |
|---|---|
| TIL (이름에 포함) | 115,935 |
| study notes | 47,478 |
| certification notes | 3,639 |
| 공부 정리 | 754 |
| 강의 정리 | 742 |
| 자격증 | 461 |
| CS 정리 | 357 |
| 정보처리기사 | 281 |
| 면접 준비 | 129 |

**A. 많은 사람이 읽는 공개 정리 모음** (스타가 많음)

| 저장소 | 스타 | 내용 | md 파일 / 전체 |
|---|---|---|---|
| [jbee37142/Interview_Question_for_Beginner](https://github.com/jbee37142/Interview_Question_for_Beginner) | 21,864 | 신입 기술 면접 가이드 | 26 / 31 |
| [gyoogle/tech-interview-for-developer](https://github.com/gyoogle/tech-interview-for-developer) | 17,719 | 신입 개발자 전공 지식·기술 면접 백과사전 | 196 / 239 |
| [WooVictory/Ready-For-Tech-Interview](https://github.com/WooVictory/Ready-For-Tech-Interview) | 4,977 | 신입 개발자 지식 공부 공간 | 97 / 98 |
| [WeareSoft/tech-interview](https://github.com/WeareSoft/tech-interview) | 4,901 | 기술 면접 정리 | 13 / 73 |
| [brave-people/brave-tech-interview](https://github.com/brave-people/brave-tech-interview) | 4,468 | 현직자가 해설하는 기술 면접 | 33 / 52 |
| [4z7l/tech_interview.zip](https://github.com/4z7l/tech_interview.zip) | 2,239 | 취준하며 모은 면접 질문 모음 | 23 / 68 |
| [devSquad-study/2023-CS-Study](https://github.com/devSquad-study/2023-CS-Study) | 1,388 | 신입 면접 대비 CS 스터디 | 132 / 1,345 |
| [Seogeurim/CS-study](https://github.com/Seogeurim/CS-study) | 1,383 | 컴퓨터공학 지식 정리 | 34 / 103 |
| [yonghwankim-dev/OperatingSystem_Study](https://github.com/yonghwankim-dev/OperatingSystem_Study) | 336 | 운영체제 강의 정리 | - |
| [kasukur/AWS_CCP_Notes](https://github.com/kasukur/AWS_CCP_Notes) | 207 | AWS 자격증 노트 | - |
| [saaguero/ckad-notes](https://github.com/saaguero/ckad-notes) | 100 | 쿠버네티스 CKAD 시험 노트 | - |
| [PARKINHYO/Engineer-Information-Processing](https://github.com/PARKINHYO/Engineer-Information-Processing) | 51 | 정보처리기사 핵심 개념 정리 | - |

**B. 혼자 쓰는 개인 정리 노트** (스타가 거의 없지만 수가 많음)

| 저장소 | 내용 |
|---|---|
| [wonjongah/IT_Interview_certificate](https://github.com/wonjongah/IT_Interview_certificate) | 정보처리기사·SQLD 자격증과 면접 예상 질문 공부 |
| [jungyeons/info-security-engineer-notes](https://github.com/jungyeons/info-security-engineer-notes) | 정보보안기사 핵심 정리 |
| [lksa4e/CKA_cert](https://github.com/lksa4e/CKA_cert) | 쿠버네티스 자격증 정리 노트 |
| [BMPDevOps/Linux-master-level-1](https://github.com/BMPDevOps/Linux-master-level-1) | 리눅스마스터 1급 정리 |
| [saranghein/AWS-Certified-Solutions-Architect-Associate](https://github.com/saranghein/AWS-Certified-Solutions-Architect-Associate) | AWS SAA 자격증 정리 |
| [junijaei/deep-dive-study](https://github.com/junijaei/deep-dive-study) | 모던 자바스크립트 Deep Dive 책 스터디 정리 |
| [SeungJo-02/study-notes](https://github.com/SeungJo-02/study-notes) | 일반 공부 정리 노트 (CS·강의·개념) |
| [ParkSangSun1/2022_Android_Interview](https://github.com/ParkSangSun1/2022_Android_Interview) | "내가 보려고 만든" 안드로이드 면접 대비 자료 |

**조사로 알게 된 것 [AI의 생각]**

- **md로 공부 내용을 정리하는 저장소는 TIL 말고도 많다.** 면접, CS, 강의, 책, 자격증까지 넓다. 이 저장소들은 시험이나 면접 전에 **다시 읽으려고** 만든 것이라, "다시 읽기"라는 가정이 TIL보다 잘 맞는다.
- **자격증 쪽은 개발 관련 자격증(정보처리기사, 정보보안기사, SQLD, AWS, 쿠버네티스)이 대부분이다.** 공인중개사·공무원 같은 비개발 시험은 GitHub에서 거의 찾지 못했다. GitHub를 쓰는 사람이 개발자 쪽이라 자연스럽다. 빅데이터분석기사처럼 md보다 코드가 많은 저장소도 있다.
- **A와 B는 쓰는 방식이 다르다.** A는 남이 만든 모음을 많은 사람이 읽고, B는 자기가 쓴 것을 자기가 다시 읽는다. 복기록은 **로그인한 사용자 본인의 저장소만** 읽으므로 B에 바로 맞는다.
- **A를 읽는 사람은 포크(fork, 남의 저장소를 내 계정으로 복사)해야 쓸 수 있다.** 포크하면 내 저장소가 되어 읽기와 메모가 된다. 그런데 공개 저장소를 포크하면 포크도 공개라, 메모 브랜치도 다른 사람에게 보인다. 정책 4-10의 공개 저장소 경고가 이 경우에 특히 중요하다. (→ D-67에서 메모를 사용자 계정의 비공개 메모 저장소로 옮겨 이 문제는 없어짐) A 사용자를 노릴지는 따로 정할 문제다.
### 3-2. 조사: 다른 분야 (수험생, AI 공부, 업무 문서)

조사일 2026-12-18. 방법은 3-1과 같다. 저장소 수는 이름·설명 기준이다.

| 분야 | 검색어 (저장소 수) | 눈에 띄는 저장소 | 맞는 정도 [AI의 생각] |
|---|---|---|---|
| 비개발 수험생 (수능, 공무원, 변호사시험, 국가고시) | 수능 정리 (2), 공무원 시험 (7), 변호사시험 (8), 국가고시 (10) | md 정리 노트는 거의 없고, 문제 풀이 웹앱을 만든 저장소가 대부분 | **약하다.** 이 사람들은 GitHub에 공부 내용을 올리지 않는다. GitHub 로그인이 필수인 복기록과 맞지 않는다. |
| AI·머신러닝 공부 | machine learning notes (9,986), LLM study notes (833), 논문 정리 (76), 딥러닝 공부 (190) | [roboticcam/machine-learning-notes](https://github.com/roboticcam/machine-learning-notes) (10,394), [dair-ai/ML-Course-Notes](https://github.com/dair-ai/ML-Course-Notes) (6,706), [bohr109/cs329z-learning-notes](https://github.com/bohr109/cs329z-learning-notes) (690), [pod3275/Paper-Review](https://github.com/pod3275/Paper-Review) (논문 리뷰 정리) | **잘 맞는다.** 3-1의 공부 노트와 같은 모양(강의·책·논문을 md로 정리하고 다시 읽음)이다. 국내는 개인 저장소가 대부분이라 B에 가깝다. |
| AI 에이전트용 문서 | AGENTS.md (9,220), CLAUDE.md (11,289) | [agentsmd/agents.md](https://github.com/agentsmd/agents.md) (26,084, AGENTS.md 형식), [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) (CLAUDE.md 하나) | **애매하다.** md가 크게 늘어난 근거는 되지만, 사람이 다시 읽으려고 쓰는 문서라기보다 AI에게 주는 지시문이다. |
| AI로 만드는 개인 지식 저장소 (LLM 위키, 세컨드 브레인) | second brain (14,264), obsidian vault (18,178), personal wiki markdown (349), 개인 위키 (53) | [AgriciDaniel/claude-obsidian](https://github.com/AgriciDaniel/claude-obsidian) (17,191), [SamurAIGPT/llm-wiki-agent](https://github.com/SamurAIGPT/llm-wiki-agent) (3,798), [kepano/kepano-obsidian](https://github.com/kepano/kepano-obsidian) (7,198), [yw8837/yearstudy_wiki](https://github.com/yw8837/yearstudy_wiki) (AI 교육과정 개인 학습 위키) | **흥미롭다. 다만 Obsidian과 정면으로 겹친다.** AI가 md 문서를 쌓고 사람이 그걸 읽는 흐름이 실제로 크게 늘고 있다. 대부분 Obsidian 위에서 돌아간다. |
| 업무 문서 (결정 기록, 문서를 코드처럼 관리) | ADR architecture decision records (572), docs as code (2,518), 회의록 (440), 업무 노트 (10) | [architecture-decision-record/architecture-decision-record](https://github.com/architecture-decision-record/architecture-decision-record) (17,662), [npryce/adr-tools](https://github.com/npryce/adr-tools) (5,808) | **확장 후보다.** 이 프로젝트의 `decisions.md`가 바로 ADR(결정 기록)이다. 다만 업무 문서는 팀이 같이 보므로 "본인만 보는 메모"와 맞지 않는 부분이 있다. |

**3-2에서 알게 된 것 [AI의 생각]**

- **"수험생"으로 넓히는 것은 GitHub 기반이라는 점과 맞지 않는다.** 비개발 시험 준비생은 GitHub에 md로 정리하지 않는다. 대상을 넓힐 때 GitHub를 쓰는 사람이라는 한계는 그대로다.
- **AI 공부는 공부 노트 대상에 자연스럽게 들어간다.** 개발 공부, CS, 자격증, AI 공부를 묶어 "GitHub에 md로 정리한 공부 노트"라고 하면 된다.
- **AI 시대에 md가 늘어난 것은 맞다.** 하지만 늘어난 쪽은 AI 지시문과, Obsidian 위의 AI 지식 저장소다. 앞쪽은 다시 읽는 문서가 아니고, 뒤쪽은 Obsidian과 겹친다. 그래서 처음 대상보다 확장 후보로 두는 것이 맞다.
- **"AI가 쓴 md를 사람이 읽고 의견을 달아 고친다"는 흐름은 여전히 가장 새롭다.** 이 프로젝트에서 사용자가 실제로 하는 일이기도 하다(3절 ③). 이번 검색 범위에서는 이 흐름에 딱 맞는 도구가 보이지 않았지만, 이것을 따로 찾아본 것은 아니다.

- **한계:** 스타와 저장소 수는 "만든 사람이 많다"는 근거이지 "다시 읽는다"는 근거는 아니다. 실제로 다시 읽는지는 grill-me Q1·Q2의 질문(주변 3~5명에게 묻기)으로 확인해야 한다.

## 4. 편집기와 무엇이 다른가 [AI의 생각]

"GitHub 마크다운 메모 기록기"까지 넓히면 이 질문에 답하기 어렵다. 대상을 "다시 읽는 공부 노트"로 두면 답이 분명하다.

| | 편집기 (Obsidian, Typora, VS Code, GitHub 웹 편집) | 복기록 |
|---|---|---|
| 목적 | 쓰기. 원본을 바로 고친다 | 다시 읽기. 원본은 메모를 거쳐 승인할 때만 고친다 |
| 떠오른 생각 | 바로 원본에 섞어 쓴다 | 메모로 따로 모았다가, 정리할 때 합쳐서 고친다 |
| 읽는 상태 | 없다 (어디까지 읽었는지 모른다) | 읽은 기록, 이어 읽기, 책갈피 |
| 시작 | 설치하고 Git을 설정해야 한다 | GitHub 로그인만 하면 된다 |

편집기는 "쓰는 곳", 복기록은 "다시 읽고 생각을 쌓는 곳"이다. 비슷한 도구를 찾으면 편집기보다 Kindle의 하이라이트·메모나 Readwise 같은 "읽기 + 주석" 도구에 가깝다. 이 차이는 "메모를 따로 쌓았다가, 수정 내용을 확인하고 승인할 때만 원본에 합친다"(D-26, D-41, D-49)에서 나온다. 그래서 대상을 넓혀도 원본을 바로 편집하는 기능은 넣지 않는다.

## 5. 추천 방향 [AI의 생각]

1. **대상을 TIL에서 "GitHub에 md로 정리한 공부 노트"로 넓힌다.** TIL은 그중 하나로 남긴다.
2. **"GitHub 마크다운 메모 기록기"로는 넓히지 않는다.** 대상이 넓을수록 편집기와 차이가 흐려지고, Obsidian과 정면으로 비교된다.
3. **AI 문서 검토(③)는 같은 방식으로 읽을 수 있다.** 문서가 코드 저장소 안에 있을 때의 대응(폴더 고르기, 메모 브랜치, 권한)은 사용자 피드백을 보고 정한다. 문서 검토에 필요한 블록 메모와 본문 수정은 3단계에 만든다 (D-49).
4. **바뀌지 않는 것이 많다.** 저장소 하나, 폴더 = 분류, 첫 줄 = 제목, 메모 브랜치는 그대로다(→ 메모를 두는 곳은 D-67에서 메모 전용 비공개 저장소로 바뀜). 바뀌는 것은 기획서와 project-plan의 문장, 대상 설명이다. 이름 복기록은 공부 노트를 다시 읽는다는 뜻에 오히려 더 잘 맞는다.
5. **포트폴리오로서는 대상을 완벽히 정하는 것보다 끝까지 완성하는 것이 더 중요하다 (D-07).** 크게 틀기보다 한 단계만 넓히고, 4단계 뒤 다른 사용자 피드백으로 다시 다듬는다.

## 6. 정하면 고칠 곳

- `decisions.md`: D-47 추가 (대상과 위치). D-25 줄에 "→ D-47" 표시.
- `01-planning.md`: 한 줄 소개, 대상(3번), 공부 흐름 그림.
- `project-plan.md`, grill-me 기록 Q2: 대상 문장.
- `CLAUDE.md` 맨 위 소개와 디자인 스킬의 정체성 문장.
- 공부 노트 md 저장소 사례 조사는 3-1에 정리했다. A(공개 정리 모음을 포크해 읽는 사람)를 대상에 넣을지는 따로 정한다.
