---
name: company-ai-os
description: Paperclip(오픈소스 AI 직원 관리 프로그램)과 Claude Code로 우리 회사만의 "AI OS"를 만든다 — AI CEO 아래 총괄·팀원 AI 직원을 두고, 대표가 지시 한 줄을 내리면 직원끼리 일을 넘기고 대표는 결재만 하는 구조. 회사 업무 문서(비즈니스 설명·업무 흐름·직원 역할·온보딩 자료·결재 규칙)를 받아 조직도와 직원별 지시 파일을 만들고, Paperclip에 직원을 등록하고, 오늘·결재함·업무 대화·업무 보드·직원·조직도·CEO의 두뇌·Claude Code 대화창이 있는 대시보드를 띄운다. "우리 회사 AI OS 만들어줘", "AI 직원 조직 만들어줘", "Paperclip으로 회사 만들기", "AI 직원 대시보드", "이 깃허브 스킬로 회사 세팅" 같은 요청에 사용한다.
---

# 회사 AI OS 만들기

AI 읽어주는 변리사가 자기 사무소에 만든 「BILD AI OS」의 구조를 누구나 자기 회사로 만들 수 있게 정리한 스킬이다.
**업무 규칙은 이 스킬에 들어 있지 않다.** 규칙·워크플로우·직원 역할은 반드시 사용자의 회사 문서와 답변에서 만든다.

## 만드는 것

```
대표(사람) ── 결재만 한다
 └ CEO (AI) ── 대표의 기준으로 검토하고, 대표가 볼 것만 결재로 올린다
    ├ 총괄 (AI) ── 팀 결과물 1차 검토
    │   └ 팀원 (AI) ── 실제 실무
    └ ...
```

- 프로젝트 폴더(= 회사 두뇌): `CLAUDE.md`(모든 직원 공통 지시), `rules/`(결재·보고 규칙 + 회사 규칙), `agents/<id>/AGENTS.md`(직원별 지시), `company.json`(조직도·명부), `decisions/log.md`(대표 결정 기록)
- Paperclip: 직원 등록, 업무 배정, 실행 기록, 결재. 업무를 배정하면 그 직원의 Claude Code가 이 폴더에서 깨어나 일한다.
- 대시보드(`bin/dashboard.py`, http://127.0.0.1:3220): Paperclip 위에 얹은 대표용 화면.

## 진행 순서

진행 상황을 사용자에게 짧게 알리면서 아래 순서대로 한다. 각 단계에서 막히면 추측으로 넘어가지 말고 원인을 확인한다.

### 0. 준비 확인
1. `node -v` 가 24.11 이상인지 확인한다(Paperclip 요구 사항). 낮으면 nodejs.org 에서 LTS 설치를 안내한다.
2. `python3 --version`(3.9 이상), Claude Code 로그인 상태를 확인한다.
3. `claude --version` 으로 터미널의 Claude Code 버전을 본다. Paperclip 은 **터미널 PATH 의 `claude`** 로 직원을 실행·점검하고, 최신 모델은 새 Claude Code 를 요구한다(예: claude-opus-5-5 는 2.1.280 이상). 오래됐으면 `claude update` 를 먼저 하게 한다. 데스크톱 앱에만 새 버전이 있고 터미널 claude 가 오래된 경우가 흔하다.
4. 작업 폴더: 사용자가 새 빈 폴더를 열었는지 확인한다(예: `~/my-company-os`). 이 깃허브 저장소 자체 폴더라면 회사용 새 폴더를 만들자고 제안한다.

### 1. Paperclip 설치·실행
1. 사용자 터미널에서 `npx paperclipai onboard --yes` 를 실행하게 한다(첫 설정, 내 컴퓨터에서만 열림). 끝나면 `npx paperclipai run` 으로 켠다. 이 창은 닫지 않는다.
2. 터미널에 나온 주소(기본 http://127.0.0.1:3100)를 브라우저로 연다.
3. Paperclip 첫 설정 화면(4단계)을 **마지막까지** 마치게 한다: ① 회사 이름 ② 첫 직원 = CEO(영어 이름, 예: Henry) ③ Connect a model 에서 Claude (Subscription) → Sign in to Claude → 인증 코드 붙여넣기 → Connect ④ 확인. 로그인·코드는 사용자가 직접 한다. 중간에 멈추면 CEO 가 '설정 미완료'로 남아 키 발급이 409 로 실패한다. 강의 자료 3-3 에 화면이 있다.
4. 확인: `curl -s <주소>/api/companies` 가 회사 목록을 돌려주면 된다.

### 2. 틀 복사
이 스킬의 `template/` 내용을 작업 폴더로 복사한다(`company.example.json` 은 형식 참고용으로만 두고, `gitignore.template` 은 `.gitignore` 로 이름을 바꾼다).
이미 같은 이름 파일이 있으면 덮어쓰지 말고 사용자에게 묻는다.

### 3. 회사 문서 받기 (가장 중요)
[references/interview.md](references/interview.md)의 목록대로 사용자의 자료를 받는다. 파일·폴더·노션 링크·붙여 넣은 글 모두 된다.
- 받을 것: 회사 소개·비즈니스, 업무 흐름(워크플로우), 직원·팀 구성(또는 만들고 싶은 AI 직원), 신입 온보딩 자료·업무 매뉴얼, 결재 규칙(대표가 꼭 볼 것, 맡겨도 되는 것), 절대 하면 안 되는 일, 쓰는 도구·자료 위치.
- 자료가 없거나 빠진 항목은 질문으로 채운다(한 번에 2~4개씩). 사용자가 모른다고 하면 그 칸은 "확인 필요"로 남긴다.
- **지어내지 않는다.** 일반적인 회사 규칙·업종 관행을 임의로 넣지 않는다. 문서에 없는 규칙이 필요해 보이면 제안만 하고 사용자가 정하게 한다.
- 고객 실명·계약 금액 같은 민감 정보는 직원 지시 파일에 옮겨 적지 않는다. 필요한 자료는 위치(폴더 경로)만 적는다.

### 4. 조직도 설계 → 사용자 확인
1. 문서에서 업무 덩어리를 뽑아 팀과 직원을 제안한다: CEO 1명 + 총괄 1~4명 + 팀원.
2. **처음에는 작게 시작하라고 권한다**(실제로 일할 직원 3~6명). 나머지는 명부에만 두고 나중에 등록해도 된다.
3. 표로 보여 주고 확인받는다: id(영어 소문자, Paperclip 직원 이름), 이름, 직급, 팀, 하는 일, 보고 대상, 결과물을 넘길 다음 직원.
4. 확인받기 전에는 파일을 쓰지 않는다.

### 5. 회사 두뇌 파일 쓰기
- `company.json`: [references/company-json.md](references/company-json.md) 형식. 확정된 조직도 그대로.
- `agents/<id>/AGENTS.md`: 직원마다. 형식은 `template/agents/_example/AGENTS.md`. 하는 일·일하는 순서·넘기는 대상·쓰는 자료 위치·하면 안 되는 일을 **사용자 문서에서** 옮긴다. 각 줄의 근거 문서를 알 수 있게 쓴다.
- `rules/approval.md`: `{{ }}` 칸을 사용자 답으로 채운다. 칸을 남기지 않는다.
- `CLAUDE.md`: `{{회사명}}`, `{{대표 호칭}}`, `{{회사 고유 규칙 파일 목록}}` 을 채운다.
- 회사 고유 규칙(예: 견적 기준, 문체, 고객 응대)은 `rules/<주제>.md` 로 따로 만들고 CLAUDE.md 와 해당 직원 AGENTS.md 에 연결한다.
- 다 쓰면 무엇을 어디에 썼는지 사용자에게 목록으로 보여 주고 고칠 곳을 묻는다.

### 6. Paperclip에 등록
1. `python3 bin/setup-company.py` 로 할 일을 먼저 보여 준다(등록할 직원·키를 발급할 직원).
2. 사용자가 확인하면 `python3 bin/setup-company.py --apply`. 직원별 API 키는 `.secrets/paperclip-keys.json` 에만 저장된다. 키 값을 화면이나 대화에 출력하지 않는다.
   - 모든 직원은 Claude Code 직접 실행(claude_local · CLI · legacy runner, 실행 파일 `claude`)으로 맞춰진다. 새 Paperclip 의 기본값(Paperclip Runner)으로 만든 CEO 도 바뀐다.
   - 등록 뒤 직원마다 **Paperclip 실행 점검**(Claude Code 가 실제로 짧은 질문에 답하는지)을 돌린다. 새 직원은 이 점검을 통과해야 업무를 받는다. 통과 전에는 업무가 '대기'에 머문다.
3. **Claude 무인 실행 토큰 (필수)**: Paperclip 은 직원을 실행할 때 내 컴퓨터의 Claude 로그인을 쓰지 않는다. 점검이 "login is required" 로 실패하면:
   1. 사용자 터미널에서 `claude setup-token` → 브라우저 승인 → `sk-ant-oat` 로 시작하는 토큰.
   2. `bash bin/store-claude-token.sh` 로 사용자가 직접 붙여 넣는다. Paperclip 비밀 저장소에 저장되고 모든 직원에게 연결된다. **토큰을 대화에 받지 않는다.**
   3. `python3 bin/setup-company.py --apply` 를 다시 실행해 모든 직원이 「통과」인지 본다.
4. 점검이 "requires Claude Code 2.1.xxx or newer" 나 "runtime PATH selects a different Claude executable" 로 실패하면: `claude update` → Paperclip 을 껐다 켜기(`npx paperclipai run`) → 다시 실행.
5. Paperclip 화면에서 직원이 조직도대로 보이는지 확인한다.

### 7. 대시보드 띄우고 첫 업무 시험
1. `python3 bin/dashboard.py` → http://127.0.0.1:3220 을 연다. 별도 터미널에서 계속 켜 둔다.
2. 「직원」에서 팀원 한 명을 열고 작은 일을 맡긴다(예: "자기소개와 내가 할 수 있는 일 3가지를 업무 대화에 남겨줘"). 「Claude Code 대화창」이 바로 떠서 직원이 하는 일이 한 줄씩 보이면 성공이다.
3. 다음으로 실제 업무 하나를 CEO에게 지시하고(위쪽 지시칸), 직원끼리 넘기는 기록이 「업무 대화」에 남는지, 결재가 「결재함」에 올라오는지 본다.
4. 이상하면 「업무 대화」의 「문제가 처음 생긴 곳」과 Claude Code 대화창을 보고 해당 직원의 AGENTS.md 나 규칙을 고친다.

### 8. 운영하며 다듬기
- 대표가 결재하며 정한 것은 `decisions/log.md` 에 날짜와 함께 적는다(직원이 다음 판단 근거로 읽는다).
- 처음에는 모든 직원 L1~L2(초안까지). 수정 지시 없이 잘 되면 company.json 의 `level` 을 한 단계씩 올리고 `rules/approval.md` 의 위임 범위를 넓힌다.
- 새 직원은 company.json 에 추가 → AGENTS.md 작성 → `setup-company.py --apply`.

## 지킬 것
- 회사 규칙·워크플로우를 지어내지 않는다. 문서와 사용자 답에서만 쓴다.
- API 키·토큰·비밀번호를 파일(.secrets 제외)·대화·로그에 남기지 않는다.
- AI 직원은 고객 발송·공개 게시·결제를 하지 않는다. 결재 요청까지만(규칙 기본값). 사용자가 바꾸려 하면 위험을 설명하고 결재 단계를 남기자고 권한다.
- 이 폴더를 깃허브에 올릴 때는 `.secrets/` 와 고객 자료가 빠졌는지 먼저 확인한다(`.gitignore` 포함).

## 문제 해결
- 대시보드에 "Paperclip에 연결할 수 없습니다": Paperclip 창이 꺼졌거나 포트가 다르다. `npx paperclipai run` 으로 켜고, 포트가 기본(3100)과 다르면 `PAPERCLIP_URL=http://127.0.0.1:<포트> python3 bin/dashboard.py`.
- 업무를 맡겨도 직원이 안 깨어나고 실행이 '대기(queued)'에 머문다: 직원이 실행 점검을 통과하지 못해 일시정지(점검 중)된 상태다. `python3 bin/setup-company.py --apply` 를 다시 실행해 실패 이유를 보고 6단계대로 고친다(대부분 토큰 미등록 또는 오래된 터미널 claude). 같은 문장으로 다시 맡기면 새 업무가 생기지 않으니 문장을 바꾼다.
- Claude Code 를 업데이트한 뒤 직원이 멈췄다: `setup-company.py --apply` 를 다시 실행하면 점검을 다시 하고 재개한다.
- 직원이 '검토 중'·'막힘'으로 상태를 못 바꾼다: Paperclip은 상태에 따라 담당·검토자를 요구한다. 오류 문구를 그대로 업무 대화에 남기게 하고, 규칙에서 "완료로 닫는다" 등 마무리를 정해 준다.
- Paperclip API가 바뀌어 등록 스크립트가 실패하면, Paperclip 화면에서 직접 직원을 만들고 `setup-company.py` 를 다시 실행하면 이미 있는 직원은 건너뛰고 키만 발급한다.
