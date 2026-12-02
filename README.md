# Company AI OS — Paperclip + Claude Code로 만드는 우리 회사 AI 직원 조직

대표는 지시 한 줄만 하고, AI 직원들이 서로 일을 넘겨 끝낸 뒤 대표는 **결재만** 하는 구조를 만드는 Claude Code 스킬입니다.
유튜브 「AI 읽어주는 변리사」 채널에서 소개한 1인 특허사무소의 AI OS를 누구나 자기 회사로 만들 수 있게 정리했습니다.

```
대표(사람) ── 결재만
 └ CEO (AI) ── 대표의 기준으로 검토하고, 볼 것만 결재로 올림
    ├ 총괄 (AI) ── 팀 결과물 1차 검토
    │   └ 팀원 (AI) ── 실무
```

- **뼈대**: [Paperclip](https://github.com/paperclipai/paperclip) (오픈소스, MIT) — 직원 등록·업무 배정·실행 기록·결재
- **일하는 쪽**: Claude Code — 업무가 배정되면 그 직원이 깨어나 회사 폴더에서 일함
- **이 스킬이 더하는 것**: 회사 문서로 조직도·직원 지시 파일 만들기, Paperclip 일괄 등록, 대표용 대시보드
  (오늘 · 결재함 · 업무 대화 · 업무 보드 · 직원 · 조직도 · CEO의 두뇌 · Claude Code 대화창)

> 업무 규칙은 들어 있지 않습니다. 스킬을 돌리면 **여러분 회사의 문서(비즈니스 설명, 업무 흐름, 직원 역할, 신입 온보딩 자료, 결재 규칙)** 를 달라고 묻고, 그 내용으로 AI 직원을 만듭니다.

## 빠른 시작

준비물: Node.js 24.11 이상, Python 3, [Claude Code](https://claude.com/claude-code) (유료 요금제 필요)

1. Paperclip 설치·실행
   ```bash
   npx paperclipai onboard --yes
   ```
   ```bash
   npx paperclipai run
   ```
   브라우저에서 터미널에 나온 주소(기본 http://127.0.0.1:3100)를 열고, 첫 설정 4단계(회사 이름 → CEO 이름 → Claude 로그인 → 확인)를 **끝까지** 마칩니다. 화면은 [강의 자료 3-3](docs/lecture.md#3-3-회사와-ceo-만들기-paperclip-첫-설정-화면-4단계) 에 있습니다.

2. 회사용 새 폴더를 만들어 Claude Code로 열고, 이렇게 말합니다.
   ```
   https://github.com/BinaryHo-P/company-ai-os 의 company-ai-os 스킬로 우리 회사 AI OS를 만들어줘
   ```

3. 스킬이 묻는 대로 회사 문서를 주고, 제안하는 조직도를 확인하면 → 직원 파일 작성 → Paperclip 등록 → 실행 점검 → 대시보드(http://127.0.0.1:3220)까지 진행됩니다.

4. 처음 한 번은 **Claude 무인 실행 토큰**을 직접 넣어야 직원이 일합니다(Paperclip 은 내 컴퓨터의 Claude 로그인을 쓰지 않습니다): `claude setup-token` → `bash bin/store-claude-token.sh`. 토큰은 대화창에 붙여 넣지 마세요.

> 터미널의 `claude` 가 최신인지 먼저 확인하세요(`claude update`). Paperclip 은 터미널의 claude 로 직원을 돌립니다.

자세한 설치·사용법은 **[강의 자료](docs/lecture.md)** 를 보세요.

## 다른 설치 방법

- 플러그인으로 설치 (Claude Code 안에서)
  ```
  /plugin marketplace add BinaryHo-P/company-ai-os
  ```
  ```
  /plugin install company-ai-os@company-ai-os
  ```
- 저장소를 받아서 스킬 폴더를 내 회사 폴더의 `.claude/skills/` 아래에 복사하기
  ```bash
  git clone https://github.com/BinaryHo-P/company-ai-os.git
  ```
  ```bash
  mkdir -p ~/my-company-os/.claude/skills && cp -R company-ai-os/skills/company-ai-os ~/my-company-os/.claude/skills/
  ```

## 들어 있는 것

**스킬 본문: [skills/company-ai-os/SKILL.md](skills/company-ai-os/SKILL.md)**

| 위치 | 내용 |
|---|---|
| `skills/company-ai-os/SKILL.md` | 진행 순서 (준비 → Paperclip → 문서 받기 → 조직도 확인 → 파일 쓰기 → 등록 → 대시보드) |
| `skills/company-ai-os/references/` | 회사 문서 질문 목록, company.json 형식 |
| `skills/company-ai-os/template/` | 회사 폴더에 복사되는 틀: 공통 지시, 결재·보고 규칙 빈 틀, 보고 도구, 등록 도구, 대시보드 |
| `docs/lecture.md` | 강의 자료 |

## 안전장치 (기본값)

- AI 직원은 고객에게 직접 보내거나 공개 게시하지 않습니다. 결재 요청까지만 합니다.
- 직원별 API 키는 `.secrets/` 에만 저장되고 화면·대화에 출력하지 않습니다.
- 모르는 것은 지어내지 않고 "확인 필요"로 남깁니다.

## 라이선스

MIT. Paperclip은 별도 프로젝트(MIT)이며, Claude Code는 Anthropic의 유료 제품입니다.
