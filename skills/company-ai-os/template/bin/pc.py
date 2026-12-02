#!/usr/bin/env python3
"""회사 AI OS — AI 직원이 Paperclip에 보고·결재 요청·업무 넘기기를 남기는 도구.

Paperclip이 직원을 실행할 때 직원이 쓴다. API 키는 .secrets/paperclip-keys.json 에만 있고 출력하지 않는다.

  python3 bin/pc.py me --as owen
  python3 bin/pc.py report --as owen --title "주간 보고 (12.01)" --body-file /tmp/brief.md
  python3 bin/pc.py approval --as tina --category send --title "A사 견적서 발송" --body-file draft.md \
      --look "견적서 2쪽|할인율을 넣을지" --to "A사 담당자" --via "메일 · PDF 첨부" --due 2026-12-20
  python3 bin/pc.py tasks --as tina          # 나에게 배정된 일
  python3 bin/pc.py ask --as owen --to tina --title "A사 견적서 초안" --body "..."   # 다른 직원에게 일 넘기기 → 업무 번호
  python3 bin/pc.py say --as tina --issue ABC-5 --body "초안 올렸습니다" [--status in_progress|in_review|blocked|done]
  python3 bin/pc.py pass --as tina --issue ABC-7 --to owen --body "초안 끝, 검토 부탁드립니다"   # 같은 업무를 다음 직원에게 넘기기
  python3 bin/pc.py thread --issue ABC-5     # 그 업무에서 오간 말 전부 (이어서 일하기 전에 읽는다)
  python3 bin/pc.py approvals                # 결재 대기 목록 (대표 화면용)
"""
import argparse, json, os, sys, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEYS = json.load(open(os.path.join(ROOT, ".secrets", "paperclip-keys.json")))
API, CID = KEYS["apiBase"], KEYS["companyId"]
CATS = {"send": "고객 발송", "pub": "콘텐츠 발행", "int": "내부 승인"}
STATUS = {"todo": "대기", "in_progress": "진행 중", "in_review": "검토 중", "blocked": "막힘", "done": "완료"}
# Paperclip 은 직원이 남기는 댓글·상태 변경마다 heartbeat run 을 요구한다(감사 기록).
# Paperclip 이 직원을 실행하면 그 run 의 키(PAPERCLIP_API_KEY)와 번호(PAPERCLIP_RUN_ID)를 환경변수로 준다 → 그때는 그 키만 쓴다.
# run 밖(데스크톱 대화 등)에서는 저장된 직원 키를 쓰고, `say` 는 403 으로 거부된다 — 대표 권한으로 우회하지 않는다.
RUN_KEY, RUN_ID = os.environ.get("PAPERCLIP_API_KEY"), os.environ.get("PAPERCLIP_RUN_ID")
_checked = set()


def call(method, path, body=None, who=None):
    headers = {"Content-Type": "application/json"}
    if who:
        a = KEYS["agents"].get(who)
        if not a:
            sys.exit(f"모르는 직원: {who} (가능: {', '.join(KEYS['agents'])})")
        if RUN_KEY and RUN_ID:
            headers["Authorization"] = "Bearer " + RUN_KEY
            headers["X-Paperclip-Run-Id"] = RUN_ID
            if who not in _checked:  # run 의 주인과 --as 가 같은지 확인 (다른 직원 이름으로 쓰지 못하게)
                _checked.add(who)
                me = call("GET", "/agents/me", who=who)
                if me.get("id") != a["agentId"]:
                    sys.exit(f"이 실행은 {me.get('name')}의 실행입니다. --as {who} 로 쓸 수 없습니다.")
        else:
            headers["Authorization"] = "Bearer " + a["apiKey"]
    req = urllib.request.Request(API + path, method=method, headers=headers,
                                 data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            raw = r.read()
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        sys.exit(f"Paperclip 오류 {e.code}: {e.read()[:300].decode(errors='ignore')}")
    except urllib.error.URLError:
        sys.exit(f"Paperclip에 연결할 수 없습니다 ({API}). 컴퓨터에서 Paperclip이 켜져 있는지 확인하세요.")


def body_of(a):
    if a.body_file:
        return open(a.body_file, encoding="utf-8").read()
    return a.body or ""


def main():
    p = argparse.ArgumentParser(description="회사 AI OS · Paperclip 보고 도구")
    sub = p.add_subparsers(dest="cmd", required=True)
    for name in ("me", "report", "approval", "tasks", "ask", "say", "pass"):
        s = sub.add_parser(name)
        s.add_argument("--as", dest="who", required=True)
        if name in ("report", "approval", "ask"):
            s.add_argument("--title", required=True)
        if name in ("report", "approval", "ask", "say", "pass"):
            s.add_argument("--body")
            s.add_argument("--body-file")
        if name == "approval":
            s.add_argument("--category", choices=list(CATS), required=True)
            s.add_argument("--look", action="append", default=[], help="'문서 위치|대표이 판단할 질문' (1~3개)")
            s.add_argument("--to"); s.add_argument("--via")
            s.add_argument("--channel"); s.add_argument("--when")
            s.add_argument("--legal", help="꼭 지켜야 하는 기한 YYYY-MM-DD (근거가 있는 값만)")
            s.add_argument("--due", help="내부 마감 YYYY-MM-DD")
            s.add_argument("--choice", action="append", default=[])
            s.add_argument("--issue", help="이 결재가 나온 업무 번호 (업무 대화에 이어 붙는다)")
        if name == "ask":
            s.add_argument("--to", dest="to_agent", required=True, help="일을 받을 직원")
            s.add_argument("--parent", help="이 일이 나온 상위 업무 번호")
        if name == "say":
            s.add_argument("--issue", required=True)
            s.add_argument("--status", choices=list(STATUS))
        if name == "pass":
            s.add_argument("--issue", required=True)
            s.add_argument("--to", dest="to_agent", required=True, help="이 업무를 이어받을 직원")
    sub.add_parser("approvals")
    t = sub.add_parser("thread"); t.add_argument("--issue", required=True)
    a = p.parse_args()

    if a.cmd in ("ask", "say", "pass") and not (a.body or a.body_file):
        sys.exit("--body 또는 --body-file 로 할 말을 적어야 합니다.")
    if a.cmd == "me":
        me = call("GET", "/agents/me", who=a.who)
        print(json.dumps({k: me.get(k) for k in ("id", "name", "title", "role", "reportsTo")}, ensure_ascii=False))
    elif a.cmd == "report":
        me = call("GET", "/agents/me", who=a.who)
        r = call("POST", f"/companies/{CID}/issues", {
            "title": f"[보고] {a.title}", "description": body_of(a), "status": "done",
            "assigneeAgentId": me["id"], "priority": "low"}, who=a.who)
        print(json.dumps({"ok": True, "issue": r.get("identifier") or r.get("id")}, ensure_ascii=False))
    elif a.cmd == "approval":
        if not 1 <= len(a.look) <= 3:
            sys.exit("--look(대표이 보실 것)을 1~3개 적어야 합니다.")
        me = call("GET", "/agents/me", who=a.who)
        look = [dict(zip(("where", "question"), (x.split("|", 1) + [""])[:2])) for x in a.look]
        payload = {"aios": 1, "category": a.category, "categoryLabel": CATS[a.category], "title": a.title,
                   "body": body_of(a), "look": look, "to": a.to, "via": a.via, "channel": a.channel,
                   "when": a.when, "choices": a.choice,
                   "deadlines": {"legal": a.legal, "due": a.due, "legalSource": "보고서 근거" if a.legal else None},
                   "requestedBy": {"id": me["id"], "name": me.get("name"), "title": me.get("title")}}
        r = call("POST", f"/companies/{CID}/approvals",
                 {"type": "request_board_approval", "requestedByAgentId": me["id"], "payload": payload}, who=a.who)
        if a.issue:
            iss = call("GET", f"/issues/{a.issue}", who=a.who)
            call("POST", f"/issues/{iss['id']}/approvals", {"approvalId": r["id"]}, who=a.who)
        print(json.dumps({"ok": True, "approval": r.get("id"), "status": r.get("status")}, ensure_ascii=False))
    elif a.cmd == "ask":
        me = call("GET", "/agents/me", who=a.who)
        target = KEYS["agents"].get(a.to_agent)
        if not target:
            sys.exit(f"모르는 직원: {a.to_agent} (가능: {', '.join(KEYS['agents'])})")
        body = {"title": a.title, "description": body_of(a), "status": "todo", "priority": "medium",
                "assigneeAgentId": target["agentId"]}
        if a.parent:
            body["parentId"] = call("GET", f"/issues/{a.parent}", who=a.who)["id"]
        r = call("POST", f"/companies/{CID}/issues", body, who=a.who)
        print(json.dumps({"ok": True, "issue": r.get("identifier"), "to": a.to_agent}, ensure_ascii=False))
    elif a.cmd == "say":
        iss = call("GET", f"/issues/{a.issue}", who=a.who)
        call("POST", f"/issues/{iss['id']}/comments", {"body": body_of(a)}, who=a.who)
        if a.status:
            patch = {"status": a.status}
            if a.status == "blocked":  # Paperclip 은 막힘 상태에 "누가 무엇을 하면 풀리는지"를 요구한다 → 대표이 본문대로 풀어 준다
                patch["unblockDescriptor"] = {"owner": "board", "action": body_of(a)[:1900]}
            call("PATCH", f"/issues/{iss['id']}", patch, who=a.who)
        print(json.dumps({"ok": True, "issue": iss.get("identifier"), "status": a.status or iss.get("status")}, ensure_ascii=False))
    elif a.cmd == "pass":
        # 같은 업무를 다음 직원에게 넘긴다: 말 한 마디 + 담당 변경을 한 번에 남긴다.
        # Paperclip 은 담당이 바뀌면 받는 직원을 깨우고, 넘긴 직원의 이번 실행은 거기서 끝낸다 → 넘기기는 맨 마지막에 한다.
        target = KEYS["agents"].get(a.to_agent)
        if not target:
            sys.exit(f"모르는 직원: {a.to_agent} (가능: {', '.join(KEYS['agents'])})")
        if a.to_agent == a.who:
            sys.exit("자기 자신에게는 넘길 수 없습니다. 계속 일하려면 say 를 쓰세요.")
        iss = call("GET", f"/issues/{a.issue}", who=a.who)
        call("PATCH", f"/issues/{iss['id']}", {"assigneeAgentId": target["agentId"], "status": "todo",
                                               "comment": body_of(a)}, who=a.who)
        print(json.dumps({"ok": True, "issue": iss.get("identifier"), "to": a.to_agent,
                          "note": "넘겼습니다. 이 업무에서 내 차례는 끝났으니 더 진행하지 마세요."}, ensure_ascii=False))
    elif a.cmd == "thread":
        iss = call("GET", f"/issues/{a.issue}")
        names = {x["id"]: x["name"] for x in (lambda v: v.get("items", v) if isinstance(v, dict) else v)(call("GET", f"/companies/{CID}/agents"))}
        cs = call("GET", f"/issues/{iss['id']}/comments?order=asc") or []
        who = lambda c: names.get(c.get("authorAgentId"), "대표" if c.get("authorUserId") else "?")
        print(f"{iss['identifier']} {iss['title']} · 상태 {STATUS.get(iss['status'], iss['status'])} · 담당 {names.get(iss.get('assigneeAgentId'), '-')}")
        print(f"[{names.get(iss.get('createdByAgentId'), '대표')}] {iss.get('description') or ''}")
        for c in cs:
            print(f"[{who(c)}] {c.get('body', '')}")
    elif a.cmd == "tasks":
        me = call("GET", "/agents/me", who=a.who)
        rows = call("GET", f"/companies/{CID}/issues?assigneeAgentId={me['id']}&status=todo,in_progress", who=a.who) or []
        rows = rows.get("items", rows) if isinstance(rows, dict) else rows
        print(json.dumps([{k: i.get(k) for k in ("identifier", "title", "status", "priority")} for i in rows], ensure_ascii=False, indent=1))
    elif a.cmd == "approvals":
        rows = call("GET", f"/companies/{CID}/approvals?status=pending") or []
        rows = rows.get("items", rows) if isinstance(rows, dict) else rows
        print(json.dumps([{"id": x.get("id"), "status": x.get("status"), "title": (x.get("payload") or {}).get("title"),
                           "category": (x.get("payload") or {}).get("categoryLabel")} for x in rows], ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
