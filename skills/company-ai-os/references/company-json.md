# company.json 형식

대시보드와 `bin/setup-company.py` 가 읽는다. 예시: `template/company.example.json`.

```json
{
  "name": "회사 이름",
  "owner": { "n": "대표 이름 또는 호칭", "title": "대표" },
  "ceo": "henry",
  "teams": [ { "id": "mkt", "name": "마케팅팀", "color": "#c2410c" } ],
  "divisions": [ { "head": "olivia", "teams": ["mkt"] } ],
  "staff": [
    { "id": "henry", "name": "헨리", "title": "최고경영자", "team": "exec", "role": "한 줄 설명", "level": 3,
      "duties": ["하는 일"], "skills": ["쓰는 스킬"], "connections": ["읽는 자료·도구"], "sources": ["근거 문서"] }
  ]
}
```

- `id`: 영어 소문자. Paperclip 직원 이름이 이것의 첫 글자 대문자 형태(Henry)가 된다. 바꾸지 않는다.
- `team`: `exec` 는 경영진(CEO·총괄). 팀원은 `teams` 의 id.
- `divisions`: 총괄(head)이 맡는 팀. 팀원의 보고 대상이 된다. 경영진은 CEO에게 보고한다.
- `level`: 자율 단계 0~4. 처음에는 2(초안까지).
- `title` 이 최고경영자/CEO, 마케팅총괄/CMO, 재무총괄/CFO, 기술총괄/CTO 면 Paperclip 역할도 그에 맞게 등록된다.
- `look`(선택): 아바타 모양. 없으면 id로 자동. `dashboard/img/<id>.png` 를 넣으면 사진을 쓴다.
