# 강의 자료 — Paperclip + Claude Code로 우리 회사 AI OS 만들기

유튜브 「AI 읽어주는 변리사」 영상의 강의 자료입니다. 순서대로 따라 하면 대표는 지시 한 줄만 하고, AI 직원들이 서로 일을 넘겨 끝낸 뒤 대표는 결재만 하는 구조를 만들 수 있습니다.

## 목차
1. 무엇을 만드나
2. 준비물
3. Paperclip 설치하기
4. 이 스킬로 내 회사 AI OS 만들기
5. 대시보드 쓰는 법
6. 운영 팁
7. 자주 묻는 문제

---

## 1. 무엇을 만드나

```
대표(사람) ── 결재만 한다
 └ CEO (AI) ── 대표의 사고방식대로 검토하고, 대표가 볼 것만 결재로 올린다
    ├ 총괄 (AI) ── 팀 결과물 1차 검토
    │   └ 팀원 (AI) ── 실제 실무
    └ ...
```

| 구성 | 무엇인가 | 비용 |
|---|---|---|
| Paperclip | AI 직원에게 일을 배정하고, 누가 무엇을 했는지 기록하고, 결재를 모으는 오픈소스 프로그램 (MIT) | 무료 |
| Claude Code | 실제로 일하는 쪽. 업무가 배정되면 그 직원의 역할 파일과 규칙을 읽고 일한다 | Claude 유료 요금제 |
| 이 스킬 | 회사 문서로 조직도·직원 지시 파일을 만들고, Paperclip에 등록하고, 대표용 대시보드를 띄운다 | 무료 (MIT) |

대시보드 화면: **오늘**(CEO의 한 줄 브리핑·결재 대기 수) · **결재함** · **업무 대화**(직원끼리 주고받은 기록, 문제가 처음 생긴 곳 표시) · **업무 보드**(대기·진행·검토·막힘) · **직원** · **조직도** · **CEO의 두뇌**(규칙·결정 기록) · **Claude Code 대화창**(맡긴 일을 직원이 처리하는 모습을 실시간으로)

> 이 스킬에는 업무 규칙이 들어 있지 않습니다. 여러분 회사의 문서로 직원을 만듭니다. 그래서 **회사 문서를 미리 준비**하는 것이 가장 중요합니다(4-3).

---

## 2. 준비물

| 준비물 | 확인 방법 (터미널) | 없으면 |
|---|---|---|
| Node.js 24.11 이상 | `node -v` | nodejs.org 에서 LTS 설치 |
| Python 3 | `python3 --version` | macOS는 기본 설치, Windows는 python.org |
| Claude Code (로그인, **최신 버전**) | `claude --version` | claude.com/claude-code. 오래됐으면 `claude update` |
| 회사용 빈 폴더 | — | 예: 문서 폴더 안에 `my-company-os` |

Windows 사용자는 WSL(우분투) 터미널에서 진행하는 것을 권합니다.

> **Claude Code 버전 주의**: Paperclip 은 AI 직원을 **터미널에서 `claude` 를 쳤을 때 실행되는 Claude Code** 로 돌립니다. 데스크톱 앱이 최신이어도 터미널의 claude 가 오래됐을 수 있습니다. 최신 모델은 새 버전이 있어야 돌아가므로 시작 전에 `claude update` 를 한 번 해 두세요.

---

## 3. Paperclip 설치하기

### 3-1. 첫 설정 (처음 한 번)
터미널에 입력합니다.
```bash
npx paperclipai onboard --yes
```
- `--yes` 는 "내 컴퓨터에서만 쓰는 기본 설정"으로 바로 진행한다는 뜻입니다. 설정이 끝나면 Paperclip 이 바로 켜집니다.
- 데이터베이스(PostgreSQL)도 Paperclip 안에 들어 있어서 따로 설치하지 않습니다.
- 마지막에 나온 **UI 주소(기본 http://127.0.0.1:3100)** 를 브라우저로 엽니다. 내 컴퓨터에서만 열리는 주소입니다.

![터미널에서 npx paperclipai onboard --yes 를 실행한 화면. 마지막 줄의 UI 주소 http://127.0.0.1:3100 을 엽니다](img/03-0-onboard-terminal.png)

### 3-2. 다음부터 켤 때
```bash
npx paperclipai run
```
- 이 터미널 창은 **닫지 않습니다.** 닫으면 AI 직원이 일을 못 합니다.

### 3-3. 회사와 CEO 만들기 (Paperclip 첫 설정 화면, 4단계)
브라우저로 주소를 열면 첫 설정 화면이 나옵니다. **마지막 단계까지 끝내야** 이 스킬이 직원을 등록할 수 있습니다(중간에 멈추면 등록 도구가 "첫 설정이 끝나지 않은 직원이 있습니다"라고 안내합니다).

**① 회사 이름** — 회사 이름을 쓰고 Continue.

![Paperclip 첫 설정 1단계: Name 칸에 회사 이름 입력](img/03-1-company-name.png)

**② 첫 직원 = CEO** — CEO 의 영어 이름을 씁니다(예: Henry). 이 직원이 AI CEO 가 되고, 스킬이 나머지 직원을 이 CEO 아래에 붙입니다.

![Paperclip 첫 설정 2단계: Agent name 칸에 Henry 입력](img/03-2-first-agent.png)

**③ 모델 연결** — **Claude (Subscription)** 를 고르고 **Sign in to Claude** 를 눌러 내 Claude 계정으로 로그인합니다. 로그인 후 나오는 **인증 코드**를 복사해 칸에 붙여 넣고 **Submit code** → **Connect**. (로그인과 코드 붙여넣기는 직접 하세요. Claude 대화창에 코드를 주지 않습니다.)

![Paperclip 첫 설정 3단계: Claude Subscription 선택 후 Sign in to Claude, 인증 코드 붙여넣기 칸](img/03-3-connect-model.png)

**④ 확인** — 내용을 보고 마칩니다.

### 3-4. 둘러보기
- **Issues**: 업무 목록. 직원에게 배정되면 그 직원이 깨어납니다.
- **Org / Agents**: 조직도와 직원 목록.
- **Approvals**: 결재 요청.
- **Runs**: 직원이 실제로 Claude Code로 일한 기록.

이 기본 화면으로도 쓸 수 있지만, 대표가 매일 보기 편하도록 이 스킬이 한국어 대시보드를 따로 얹어 줍니다(5장).

---

## 4. 이 스킬로 내 회사 AI OS 만들기

### 4-1. 회사용 폴더를 Claude Code로 열기
새 빈 폴더를 만들고 그 폴더에서 Claude Code를 엽니다(터미널이면 그 폴더에서 `claude`, 데스크톱 앱이면 폴더 선택). 이 폴더가 **회사 두뇌**가 됩니다. 직원들은 이 폴더의 규칙과 역할 파일을 읽고 일합니다.

### 4-2. 스킬 불러오기 (셋 중 하나)

**방법 A — 깃허브 링크로 바로 (가장 쉬움)**
Claude Code에 이렇게 말합니다.
```
https://github.com/BinaryHo-P/company-ai-os 의 company-ai-os 스킬로 우리 회사 AI OS를 만들어줘
```

![회사 폴더를 만들고 claude 를 실행한 뒤, Claude Code 입력창에 깃허브 링크 문장을 입력하는 화면](img/04-1-claude-prompt.png)

**방법 B — 플러그인으로 설치**
Claude Code 입력창에 차례로 입력합니다.
```
/plugin marketplace add BinaryHo-P/company-ai-os
```
```
/plugin install company-ai-os@company-ai-os
```
그다음 "우리 회사 AI OS 만들어줘"라고 말합니다.

**방법 C — 저장소를 받아서**
```bash
git clone https://github.com/BinaryHo-P/company-ai-os.git
```
```bash
mkdir -p ~/my-company-os/.claude/skills && cp -R company-ai-os/skills/company-ai-os ~/my-company-os/.claude/skills/
```
받은 폴더 안의 `skills/company-ai-os` 를 내 회사 폴더의 `.claude/skills/` 아래에 복사하는 명령입니다. 그다음 "우리 회사 AI OS 만들어줘"라고 말합니다. 스킬 본문은 [skills/company-ai-os/SKILL.md](../skills/company-ai-os/SKILL.md) 에서 볼 수 있습니다.

### 4-3. 회사 문서 준비 (가장 중요)
스킬이 아래 자료를 묻습니다. 파일, 폴더, 노션 링크, 붙여 넣은 글 모두 됩니다. 없는 것은 질문에 말로 답하면 됩니다.

- [ ] 회사 소개 · 무엇을 누구에게 파는지
- [ ] 업무 흐름: 고객 문의부터 끝날 때까지 단계, 단계마다 누가 무엇을 넘기는지
- [ ] 직원·팀 구성, 또는 AI 직원에게 맡기고 싶은 일
- [ ] **신입 직원 온보딩 자료 · 업무 매뉴얼 · 서식 · 단가표** (이게 있으면 AI 직원이 가장 잘 만들어집니다)
- [ ] 결재 규칙: 대표가 꼭 봐야 하는 것 / CEO(AI)가 대신 승인해도 되는 것
- [ ] 절대 하면 안 되는 일, 틀리면 치명적인 값(날짜·금액)과 그 값의 정본 위치
- [ ] 직원이 읽어야 할 자료 위치(폴더·노션)

> 고객 실명·계약서 원본은 지시 파일에 옮겨 적지 않습니다. 필요한 자료는 위치만 적게 합니다.

### 4-4. 스킬이 진행하는 순서
1. **준비 확인** — Node·Python·Claude Code·Paperclip 켜짐 확인
2. **틀 복사** — 공통 지시(`CLAUDE.md`), 규칙 빈 틀(`rules/`), 보고 도구, 등록 도구, 대시보드
3. **문서 받기 · 질문**
4. **조직도 제안 → 확인** — 표로 보여 줍니다. 처음에는 실제로 일할 직원 3~6명으로 작게 시작하길 권합니다.
5. **회사 두뇌 파일 쓰기** — `company.json`(조직도), `agents/<id>/AGENTS.md`(직원별 지시), `rules/approval.md`(결재 규칙)
6. **Paperclip 등록** — `python3 bin/setup-company.py` 로 할 일을 보여 준 뒤 `--apply` 로 등록합니다. 직원별 키는 `.secrets/` 에만 저장됩니다. 등록이 끝나면 직원마다 **실행 점검**(Claude Code 가 실제로 답하는지)을 하고 「통과/실패」를 보여 줍니다. 통과한 직원만 업무를 받습니다.

   ![setup-company.py 미리보기와 --apply 실행 화면: 직원 4명 등록, 보고 대상 연결, 실행 점검 시작](img/04-2-setup.png)

7. **실행 점검이 "login is required" 로 실패하면 — Claude 무인 실행 토큰 넣기** — Paperclip 은 직원을 실행할 때 내 컴퓨터의 Claude 로그인을 쓰지 않습니다. 점검 결과에 아래처럼 나오면 다음을 **직접** 합니다.

   ![실행 점검 실패 화면: login is required, 무인 실행 토큰이 필요하다는 안내와 해결 순서](img/04-3-check.png)

   ```bash
   claude setup-token
   ```
   브라우저에서 승인하면 `sk-ant-oat` 로 시작하는 토큰이 나옵니다. 이어서
   ```bash
   bash bin/store-claude-token.sh
   ```
   를 실행하고 토큰을 붙여 넣습니다(화면에 안 보입니다). 토큰은 Paperclip 안에만 저장되고 모든 직원에게 연결됩니다. **토큰은 Claude 대화창이나 다른 사람에게 절대 붙여 넣지 마세요.** 그다음
   ```bash
   python3 bin/setup-company.py --apply
   ```
   를 다시 실행해 모든 직원이 「통과」인지 확인합니다.

   ![claude setup-token, bash bin/store-claude-token.sh, setup-company.py --apply 순서로 입력하는 화면](img/04-4-token.png)

8. **대시보드 띄우기 · 첫 업무 시험**
   ```bash
   python3 bin/dashboard.py
   ```
   브라우저에서 **http://127.0.0.1:3220** 을 엽니다. 이 터미널도 켜 둡니다.

---

## 5. 대시보드 쓰는 법

| 화면 | 할 일 |
|---|---|
| 오늘 | CEO의 한 줄 브리핑: 결재 몇 건, 막힌 일, 진행·검토 수. 여기서 시작합니다 |
| 결재함 | 내부 승인 / 고객 발송 / 콘텐츠 발행. 승인 · 수정 지시 · 반려 |
| 업무 대화 | 직원끼리 주고받은 기록을 말풍선으로. 「문제가 처음 생긴 곳」 버튼, 「다시 보기」 |
| 업무 보드 | 대기 · 진행 중 · 검토 중 · 막힘 · 완료. **내가 병목인지**(검토 중이 쌓였는지) 확인 |
| 직원 | 직원별 상태와 맡은 일. 직원을 눌러 **일 맡기기** |
| 조직도 | 대표 → CEO → 총괄 → 팀원 |
| CEO의 두뇌 | 규칙 파일과 대표 결정 기록 |
| Claude Code 대화창 | 일을 맡기면 바로 떠서 직원이 하는 일이 한 줄씩 올라옵니다. 입력칸에 말하면 직원이 다시 깨어나 답합니다 |

**오늘** — 매일 여기서 시작합니다. CEO 브리핑, 결재 대기·진행·검토·막힘 수, 최근 보고, 팀별 현황.

![대시보드 오늘 화면: CEO 브리핑과 결재 대기·진행 중·검토 중·막힘 카드, 팀별 현황](img/05-1-today.png)

**직원** — 직원별 상태와 맡은 일, 자율 단계(L0~L4).

![대시보드 직원 화면: 경영진·마케팅팀·운영팀별 직원 카드](img/05-2-staff.png)

**일 맡기기 (첫 시험)** — 직원 카드를 누르면 오른쪽에 상세가 열립니다. 아래 칸에 맡길 일을 쓰고 **맡기기**. 처음에는 이 문장을 추천합니다.
```
자기소개와 내가 할 수 있는 일 3가지를 업무 대화에 남기고 완료로 닫아줘
```
Claude Code 대화창이 뜨고 1분 안에 끝나면 연결이 된 것입니다. CEO 에게 시킬 일은 화면 위쪽 「○○에게 지시하기」 칸에 씁니다.

![직원 상세 창: 맡길 일 칸에 첫 시험 문장을 입력하고 맡기기 버튼](img/05-3-assign.png)

**조직도** — 대표 → CEO → 총괄 → 팀원. `company.json` 그대로 그려집니다.

![대시보드 조직도: 김대표 → 헨리(CEO) → 올리비아·오웬(총괄) → 벤·티나(팀원)](img/05-4-org.png)

**CEO의 두뇌** — CEO 가 따르는 규칙 파일(`rules/`), 대표 결정 기록(`decisions/log.md`), 자율 단계.

![대시보드 CEO의 두뇌: 규칙 파일 목록, 대표 결정 기록, 자율 단계 표](img/05-5-brain.png)

> 화면 예시는 시험용 가상 회사 「예시 디자인 스튜디오」입니다. 여러분 회사 문서로 만들면 이름·팀·규칙이 그 회사 것으로 바뀝니다.

---

## 6. 운영 팁

- **작게 시작하세요.** CEO + 총괄 1~2명 + 팀원 2~3명. 잘 돌아가면 한 명씩 늘립니다(`company.json` 에 추가 → 지시 파일 작성 → `setup-company.py --apply`).
- **자율 단계**: 처음에는 모두 L2(초안까지, 대표 승인 후 나감). 수정 지시 없이 잘 되면 L3(규칙 안에서 CEO가 승인)로 올립니다.
- **결정 기록**: 결재하면서 정한 기준은 `decisions/log.md` 에 날짜와 함께 남깁니다. CEO와 직원이 다음 판단의 근거로 읽습니다.
- **내가 병목이 되지 않게**: 어디까지 AI에게 위임할지 정하고, AI가 리뷰하고 알아서 결재하도록 하고, 정말 필요한 것만 나에게 오게 합니다.
- **사람 직원과 함께**: 새 직원이 오면 이 폴더의 규칙과 역할 파일부터 읽게 하세요. 그대로 신입 교육 자료가 됩니다.

---

## 7. 자주 묻는 문제

| 증상 | 해결 |
|---|---|
| 대시보드에 "Paperclip에 연결할 수 없습니다" | Paperclip 창(`npx paperclipai run`)이 꺼졌습니다. 다시 켜세요. 포트를 바꿨다면 `PAPERCLIP_URL=http://127.0.0.1:<포트> python3 bin/dashboard.py` |
| 일을 맡겨도 직원이 안 움직임 (실행이 '대기'에 머묾) | 직원이 실행 점검을 통과하지 못해 멈춘 상태입니다. `python3 bin/setup-company.py --apply` 를 다시 실행하면 실패 이유와 해결법이 나옵니다. 같은 문장으로 다시 맡기면 새 업무가 생기지 않으니 문장을 조금 바꾸세요 |
| 점검 실패: "login is required" | 4-4의 7단계: `claude setup-token` → `bash bin/store-claude-token.sh` 로 토큰 저장(직접 붙여 넣고 아무에게도 보여 주지 마세요) → 등록 명령 다시 실행 |
| 점검 실패: "requires Claude Code 2.1.xxx or newer" 또는 "runtime PATH selects a different Claude executable" | 터미널의 claude 가 오래됐습니다. `claude update` → Paperclip 창을 껐다 켜기(`npx paperclipai run`) → 등록 명령 다시 실행 |
| Claude Code 업데이트 뒤 직원이 멈춤 | 등록 명령(`setup-company.py --apply`)을 다시 실행하면 점검 후 재개됩니다 |
| 직원이 엉뚱한 일을 함 | 업무 대화의 「문제가 처음 생긴 곳」을 보고, 그 직원의 `agents/<id>/AGENTS.md` 나 `rules/` 를 고칩니다. 지시 파일이 곧 업무 매뉴얼입니다 |
| 비용이 걱정됨 | Paperclip은 무료입니다. Claude 사용량은 직원이 일한 만큼 듭니다. 처음에는 작은 일부터 맡겨 보세요 |

## 링크
- Paperclip: https://github.com/paperclipai/paperclip
- 이 스킬: https://github.com/BinaryHo-P/company-ai-os
- Claude Code: https://claude.com/claude-code
