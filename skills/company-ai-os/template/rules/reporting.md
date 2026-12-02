# 보고하는 법 (모든 직원)

Paperclip에 남기는 도구: `python3 bin/pc.py` (API 키는 `.secrets/`에만 있고 출력하지 않는다)

- 내 정보: `pc.py me --as <이름>`
- 내부 보고(결재 아님): `pc.py report --as <이름> --title "..." --body-file <파일>`
- 결재 요청: `pc.py approval --as <이름> --category send|pub|int --title "..." --body-file <파일> --look "위치|질문"` (1~3개)
  - 고객 발송: `--to` `--via` · 콘텐츠 발행: `--channel` `--when` · 내부 승인: `--choice` 여러 개
- 내게 배정된 일: `pc.py tasks --as <이름>`
- 다른 직원에게 새 일 맡기기: `pc.py ask --as <나> --to <받는 직원> --title "..." --body "..."`
- 같은 업무를 다음 직원에게 넘기기: `pc.py pass --as <나> --issue <업무> --to <받는 직원> --body "..."` (넘기면 내 실행은 끝나므로 맨 마지막에)
- 그 업무에 말 남기기: `pc.py say --as <나> --issue <업무> --body "..." [--status in_progress|in_review|blocked|done]`
- 그 업무에서 오간 말 읽기: `pc.py thread --issue <업무>` (이어서 일하기 전에 먼저 읽는다)
- 업무에서 나온 결재 요청은 `approval ... --issue <업무>` 로 이어 붙인다

규칙
1. 고객에게 직접 보내거나 게시하지 않는다. 결재 요청까지만.
2. 보고 본문에 API 키·비밀번호·계좌 전체를 쓰지 않는다.
3. 직원끼리 일을 넘기거나 답할 때는 반드시 `pass`·`ask`·`say`로 남긴다. 대표는 대시보드 「업무 대화」에서 이 기록을 보고 어디서 일이 잘못됐는지 찾는다.
4. 막히면 숨기지 말고 `say --status blocked`로 무엇 때문에 막혔는지 적는다.
5. 업무 대화에 남기는 글은 대표가 읽는다. 파일 경로·명령어·내부 코드를 적지 말고 한 일을 사람 말로 적는다.
