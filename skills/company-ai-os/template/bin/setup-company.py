#!/usr/bin/env python3
"""company.json 의 조직을 Paperclip 에 등록한다 (회사 → CEO → 총괄 → 팀원 순서).

  python3 bin/setup-company.py            # 무엇을 할지만 보여 준다
  python3 bin/setup-company.py --apply    # 등록 + 직원별 API 키 발급 (.secrets/paperclip-keys.json)

준비: Paperclip 이 켜져 있고(기본 http://127.0.0.1:3100), Paperclip 첫 설정에서 Claude Code 로 일하는 직원(보통 CEO)이
한 명 이상 만들어져 있어야 한다. 그 직원의 실행 설정(Claude Code 경로·모델 등)을 그대로 본떠 나머지 직원을 만든다.

- 이미 있는 직원(이름이 같은 직원)은 건너뛴다. 여러 번 실행해도 된다.
- 직원 지시 파일은 agents/<id>/AGENTS.md 를 쓴다(이 스킬이 먼저 만든다). 없으면 기본 틀을 만든다.
- 키는 .secrets/paperclip-keys.json 에만 저장하고 화면에 출력하지 않는다.
"""
import argparse, json, os, sys, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def _paperclip_url():
    """PAPERCLIP_URL 환경변수 → ~/.paperclip 설정의 포트 → 기본 3100 순서로 찾는다."""
    if os.environ.get("PAPERCLIP_URL"):
        return os.environ["PAPERCLIP_URL"].rstrip("/")
    try:
        import glob
        for f in glob.glob(os.path.expanduser("~/.paperclip/instances/*/config.json")):
            port = (json.load(open(f)).get("server") or {}).get("port")
            if port:
                return f"http://127.0.0.1:{port}"
    except Exception:
        pass
    return "http://127.0.0.1:3100"


API = _paperclip_url() + "/api"
KEYS_PATH = os.path.join(ROOT, ".secrets", "paperclip-keys.json")
ROLE_BY_TITLE = {"최고경영자": "ceo", "CEO": "ceo", "기술총괄": "cto", "CTO": "cto", "마케팅총괄": "cmo", "CMO": "cmo", "재무총괄": "cfo", "CFO": "cfo"}


def call(method, path, body=None):
    req = urllib.request.Request(API + path, method=method, headers={"Content-Type": "application/json"},
                                 data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            raw = r.read()
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        sys.exit(f"Paperclip 오류 {e.code} ({method} {path}): {e.read()[:400].decode(errors='ignore')}")
    except urllib.error.URLError:
        sys.exit(f"Paperclip 에 연결할 수 없습니다({API}). 먼저 `npx paperclipai run` 으로 켜 주세요.")


def items(v):
    return v.get("items", v) if isinstance(v, dict) else (v or [])


def save_keys(keys):
    os.makedirs(os.path.dirname(KEYS_PATH), exist_ok=True)
    tmp = KEYS_PATH + ".tmp"
    json.dump(keys, open(tmp, "w"), ensure_ascii=False, indent=1)
    os.chmod(tmp, 0o600)
    os.replace(tmp, KEYS_PATH)


def default_agents_md(s, boss):
    return "\n".join([
        f"# {s['name']} · {s['title']} ({s['id'].capitalize()})", "", f"{s.get('role', '')}.", "",
        f"- 보고 대상: {boss}",
        "- 하는 일:" if s.get("duties") else "- 하는 일: (회사 업무 문서를 바탕으로 채운다)",
        *[f"  - {d}" for d in s.get("duties", [])],
        "- 반드시 지킬 것: `rules/approval.md` · `rules/reporting.md`", "",
        "## 일하는 순서",
        "1. 배정된 업무만 한다. 시작 전에 `python3 bin/pc.py thread --issue <업무>`로 오간 말을 모두 읽는다.",
        "2. 고객 발송·공개 게시·외부 제출은 하지 않는다. 결과물은 결재 요청(`pc.py approval`)까지만.",
        "3. 이 파일과 규칙에 없는 절차는 지어내지 않는다. 필요한 자료·권한이 없으면 `--status blocked`로 무엇이 필요한지 적는다.", "",
        "## 보고", f"`rules/reporting.md`를 따른다. 내 이름은 `--as {s['id']}`.", ""])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    a = ap.parse_args()
    C = json.load(open(os.path.join(ROOT, "company.json"), encoding="utf-8"))
    staff = C["staff"]; by_id = {s["id"]: s for s in staff}; ceo = C["ceo"]
    if ceo not in by_id:
        sys.exit(f"company.json 의 ceo({ceo})가 staff 에 없습니다.")

    # 1) 회사
    comps = items(call("GET", "/companies"))
    comp = next((c for c in comps if c.get("name") == C["name"]), None) or (comps[0] if len(comps) == 1 else None)
    if not comp:
        print(f"Paperclip 에 회사 「{C['name']}」를 만듭니다.")
        if not a.apply:
            return
        comp = call("POST", "/companies", {"name": C["name"]})
    cid = comp["id"]

    # 2) 본뜰 직원 (첫 설정에서 만든 Claude Code 직원)
    agents = items(call("GET", f"/companies/{cid}/agents"))
    tpl = next((x for x in agents if x.get("adapterType") == "claude_local" and x.get("role") == "ceo"), None) \
        or next((x for x in agents if x.get("adapterType") == "claude_local"), None)
    if not tpl:
        sys.exit("Claude Code 로 일하는 직원이 아직 없습니다. Paperclip 화면에서 CEO 직원을 하나 만들고"
                 " 어댑터를 Claude Code 로 고른 뒤 다시 실행하세요.")
    base = {k: v for k, v in (call("GET", f"/agents/{tpl['id']}").get("adapterConfig") or {}).items()
            if not k.startswith("instructions")}
    base["cwd"] = ROOT

    by_name = {x["name"].lower(): x for x in agents}
    # CEO: company.json 의 ceo 이름으로 된 직원이 없으면 본뜬 직원을 CEO 로 쓴다
    if ceo not in by_name and tpl.get("role") == "ceo":
        by_name[ceo] = tpl

    def head_of(team):
        return next((d["head"] for d in C.get("divisions", []) if team in d["teams"]), ceo)

    order = [ceo] + [s["id"] for s in staff if s["id"] != ceo and s.get("team", "exec") == "exec"] \
        + [s["id"] for s in staff if s.get("team", "exec") != "exec"]
    todo = [i for i in order if i not in by_name]
    keys = json.load(open(KEYS_PATH)) if os.path.exists(KEYS_PATH) else {"apiBase": API, "companyId": cid, "agents": {}}
    keys.update(apiBase=API, companyId=cid)
    need_key = [i for i in order if i not in keys["agents"]]
    print(f"회사: {comp.get('name')} · 새로 등록할 직원 {len(todo)}명: " + (", ".join(f"{by_id[i]['name']}({i})" for i in todo) or "없음")
          + f" · 키를 발급할 직원 {len(need_key)}명")
    if not a.apply:
        return

    for i in order:
        s = by_id[i]
        boss = None if i == ceo else (ceo if s.get("team", "exec") == "exec" else head_of(s["team"]))
        d = os.path.join(ROOT, "agents", i); f = os.path.join(d, "AGENTS.md")
        os.makedirs(d, exist_ok=True)
        if not os.path.exists(f):
            open(f, "w", encoding="utf-8").write(default_agents_md(s, by_id[boss]["name"] if boss else C["owner"]["n"]))
        if i not in by_name:
            boss_id = by_name[boss]["id"] if boss else None
            cfg = dict(base, instructionsFilePath=f, instructionsRootPath=d, instructionsEntryFile="AGENTS.md", instructionsBundleMode="external")
            body = {"name": i.capitalize(), "title": s["title"], "role": ROLE_BY_TITLE.get(s["title"], "general"),
                    "adapterType": "claude_local", "adapterConfig": cfg,
                    "runtimeConfig": {"heartbeat": {"enabled": False, "wakeOnDemand": True, "maxConcurrentRuns": 1}},
                    "metadata": {"aiosId": i}}
            if boss_id:
                body["reportsTo"] = boss_id
            by_name[i] = call("POST", f"/companies/{cid}/agents", body)
            print(f"등록 {s['name']} ({i.capitalize()})" + (f" → 보고 {by_id[boss]['name']}" if boss else ""))
        cur = by_name[i]
        if i == ceo and cur is tpl and (call("GET", f"/agents/{tpl['id']}").get("adapterConfig") or {}).get("instructionsFilePath") != f:
            # 첫 설정에서 만든 CEO 에게 이 회사의 CEO 지시 파일을 연결한다
            full = call("GET", f"/agents/{tpl['id']}").get("adapterConfig") or {}
            full.update(instructionsFilePath=f, instructionsRootPath=d, instructionsEntryFile="AGENTS.md", instructionsBundleMode="external", cwd=ROOT)
            call("PATCH", f"/agents/{tpl['id']}", {"adapterConfig": full, "title": s["title"]})
            print(f"CEO 지시 파일 연결: {tpl['name']} ← agents/{i}/AGENTS.md")
        if i not in keys["agents"]:
            k = call("POST", f"/agents/{by_name[i]['id']}/keys", {"name": "aios-pc"})
            tok = k.get("token") or k.get("key") or k.get("apiKey")
            if not tok:
                sys.exit(f"{s['name']} 키 발급 응답에서 키를 찾지 못했습니다 (필드: {list(k)}).")
            keys["agents"][i] = {"agentId": by_name[i]["id"], "apiKey": tok}
            save_keys(keys)
    save_keys(keys)
    print("완료. 대시보드: python3 bin/dashboard.py → http://127.0.0.1:3220")


if __name__ == "__main__":
    main()
