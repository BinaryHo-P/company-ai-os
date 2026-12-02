#!/usr/bin/env python3
"""company.json 의 조직을 Paperclip 에 등록한다 (회사 → CEO → 총괄 → 팀원 순서).

  python3 bin/setup-company.py            # 무엇을 할지만 보여 준다
  python3 bin/setup-company.py --apply    # 등록 + 직원별 API 키 발급 (.secrets/paperclip-keys.json)

준비: Paperclip 이 켜져 있고(기본 http://127.0.0.1:3100), Paperclip 화면에서 회사와 CEO 직원을 하나 만들어 둔다.
모든 직원은 「Claude Code 직접 실행」(claude_local · CLI · legacy runner)으로 맞춘다 — 이 회사 폴더에서 일하고,
대시보드의 Claude Code 대화창이 실행 기록을 읽을 수 있게 하기 위해서다. 새 Paperclip 의 기본 실행 방식(Paperclip Runner)으로
만들어진 CEO 도 이 방식으로 바꾼다.

- 이미 있는 직원(이름이 같은 직원)은 건너뛴다. 여러 번 실행해도 된다.
- 직원 지시 파일은 agents/<id>/AGENTS.md 를 쓴다(이 스킬이 먼저 만든다). 없으면 기본 틀을 만든다.
- 키는 .secrets/paperclip-keys.json 에만 저장하고 화면에 출력하지 않는다.
"""
import argparse, glob, json, os, re, shutil, subprocess, sys, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def _paperclip_url():
    """PAPERCLIP_URL 환경변수 → ~/.paperclip 설정의 포트 → 기본 3100 순서로 찾는다."""
    if os.environ.get("PAPERCLIP_URL"):
        return os.environ["PAPERCLIP_URL"].rstrip("/")
    try:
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


def call(method, path, body=None, timeout=30):
    req = urllib.request.Request(API + path, method=method, headers={"Content-Type": "application/json"},
                                 data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read()
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        msg = e.read()[:400].decode(errors='ignore')
        if "Finish agent setup" in msg:
            sys.exit("Paperclip 첫 설정이 끝나지 않은 직원이 있습니다. Paperclip 화면에서 첫 설정 마법사를 마지막 단계까지 마쳐 주세요\n"
                     "(3단계 Connect a model 에서 Claude 로그인 → 인증 코드 붙여넣기 → Connect). 그다음 이 명령을 다시 실행하세요.")
        sys.exit(f"Paperclip 오류 {e.code} ({method} {path}): {msg}")
    except urllib.error.URLError:
        sys.exit(f"Paperclip 에 연결할 수 없습니다({API}). 먼저 `npx paperclipai run` 으로 켜 주세요.")


def claude_version(cmd):
    """`claude --version` 의 버전을 (2, 1, 325) 같은 튜플로. 실행이 안 되면 None."""
    try:
        out = subprocess.run([cmd, "--version"], capture_output=True, text=True, timeout=20).stdout
        m = re.search(r"(\d+)\.(\d+)\.(\d+)", out)
        return tuple(int(x) for x in m.groups()) if m else None
    except Exception:
        return None


def find_claude(prefer=None):
    """설치된 Claude Code 중 가장 새 버전을 찾는다(안내용). 최신 모델은 새 Claude Code 가 있어야 돈다
    (예: claude-opus-5-5 는 2.1.280 이상). 터미널용·데스크톱 앱 내장본을 모두 살핀다."""
    names = ["claude.exe", "claude.cmd", "claude"] if os.name == "nt" else ["claude"]
    cands = [prefer] if prefer else []
    for d in os.environ.get("PATH", "").split(os.pathsep):
        cands += [os.path.join(d, n) for n in names]
    home = os.path.expanduser("~")
    cands += [os.path.join(home, p) for p in (".local/bin/claude", ".claude/local/claude", ".npm-global/bin/claude")]
    cands += glob.glob(os.path.join(home, "Library/Application Support/Claude/claude-code/*/*/claude.app/Contents/MacOS/claude"))
    best, seen = (None, None), set()
    for c in cands:
        if not c or not os.path.isfile(c) or not os.access(c, os.X_OK):
            continue
        real = os.path.realpath(c)
        if real in seen:
            continue
        seen.add(real)
        v = claude_version(c)
        if v and (best[1] is None or v > best[1]):
            best = (c, v)
    return best


def verify_agent(cid, agent):
    """Paperclip 의 실행 점검(Configuration → Test)을 돌린다. 통과하면 멈춰 있던 자동 점검을 다시 시작시킨다.
    새 직원은 이 점검을 통과해야 업무를 받는다(통과 전에는 업무가 '대기'에 머문다)."""
    r = call("POST", f"/companies/{cid}/adapters/claude_local/test-environment",
             {"adapterConfig": agent.get("adapterConfig") or {}, "agentId": agent["id"], "runner": "legacy"}, timeout=240)
    checks = (r or {}).get("checks", [])
    # Paperclip 과 같은 기준: Claude Code 가 실제로 짧은 질문에 답해야(hello probe) 통과다.
    hello = any(c.get("level") == "info" and re.search(r"hello_probe_(passed|succeeded)$", c.get("code", "")) for c in checks)
    if (r or {}).get("status") == "fail" or not hello:
        return False, [c for c in checks if c.get("level") in ("error", "warn")]
    cur = call("GET", f"/agents/{agent['id']}")
    if cur.get("lifecycleState") not in (None, "ready") or cur.get("status") == "paused":
        call("POST", f"/agents/{agent['id']}/lifecycle/retry", {})
    return True, []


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

    # 2) 실행 설정: 이미 Claude Code 직접 실행(CLI)으로 일하는 직원이 있으면 본뜨고, 없으면 기본값으로 만든다
    agents = items(call("GET", f"/companies/{cid}/agents"))
    full = {x["id"]: call("GET", f"/agents/{x['id']}") for x in agents}
    cli = next((full[x["id"]] for x in agents if x.get("adapterType") == "claude_local"
                and (full[x["id"]].get("adapterConfig") or {}).get("engine") == "cli"), None)
    tpl = next((x for x in agents if x.get("role") == "ceo"), None) or (agents[0] if agents else None)
    if cli:
        base = {k: v for k, v in (cli.get("adapterConfig") or {}).items() if not k.startswith("instructions")}
    else:
        model = ((full[tpl["id"]].get("adapterConfig") or {}).get("model") if tpl else None)
        base = {"engine": "cli", "timeoutSec": 1800, "graceSec": 20, "maxTurnsPerRun": 40, "dangerouslySkipPermissions": True}
        if model:
            base["model"] = model
    # Paperclip 은 자기를 켠 터미널의 PATH 에 있는 `claude` 로 실행 점검을 하고, 설정의 실행 파일이 그것과 같아야 통과시킨다.
    # 그래서 실행 파일은 항상 "claude"(PATH 기준)로 둔다. 다른 곳에 더 새 버전이 있으면 알려 준다.
    path_claude = shutil.which("claude")
    if not path_claude:
        sys.exit("터미널에서 `claude` 명령을 찾지 못했습니다. claude.com/claude-code 에서 Claude Code 를 설치하고 로그인한 뒤 다시 실행해 주세요.")
    ver = claude_version(path_claude)
    cmd = "claude"
    base["command"] = cmd
    base["cwd"] = ROOT
    # Claude 로그인 토큰: bin/store-claude-token.sh 로 저장해 두었으면 모든 직원에게 연결한다(값은 Paperclip 안에만 있다).
    secs = items(call("GET", f"/companies/{cid}/secrets"))
    tok = next((x for x in secs if (x.get("key") or "").lower() == "claude_code_oauth_token"), None)
    token_ref = {"type": "secret_ref", "secretId": tok["id"], "version": "latest"} if tok else None
    if token_ref:
        base["env"] = dict(base.get("env") or {}, CLAUDE_CODE_OAUTH_TOKEN=token_ref)
    # Paperclip 첫 설정 3단계(Connect a model)에서 Claude 구독으로 로그인했다면 그 연결을 모든 직원이 함께 쓴다.
    conn = next(((full[x["id"]].get("runtimeConfig") or {}).get("aiConnection") for x in agents
                 if (full[x["id"]].get("runtimeConfig") or {}).get("aiConnection")), None)
    ver_s = ".".join(map(str, ver)) if ver else "버전 확인 안 됨"
    newest, nver = find_claude()
    if ver and nver and nver > ver:
        print(f"참고: 터미널의 claude 는 {ver_s} 인데, 더 새 Claude Code {'.'.join(map(str, nver))} 이 다른 곳에 있습니다({newest}).\n"
              "      최신 모델이 '버전이 낮다'며 점검에 실패하면 `claude update` 로 터미널의 claude 를 올리세요.")
    if not tpl:
        print("Paperclip 에 직원이 아직 없습니다. company.json 의 CEO 를 새로 만듭니다.")

    by_name = {x["name"].lower(): x for x in agents}
    # CEO: company.json 의 ceo 이름으로 된 직원이 없으면 본뜬 직원을 CEO 로 쓴다
    if tpl and ceo not in by_name and tpl.get("role") == "ceo":
        by_name[ceo] = tpl

    def head_of(team):
        return next((d["head"] for d in C.get("divisions", []) if team in d["teams"]), ceo)

    order = [ceo] + [s["id"] for s in staff if s["id"] != ceo and s.get("team", "exec") == "exec"] \
        + [s["id"] for s in staff if s.get("team", "exec") != "exec"]
    todo = [i for i in order if i not in by_name]
    keys = json.load(open(KEYS_PATH)) if os.path.exists(KEYS_PATH) else {"apiBase": API, "companyId": cid, "agents": {}}
    keys.update(apiBase=API, companyId=cid)
    need_key = [i for i in order if i not in keys["agents"]]
    print(f"회사: {comp.get('name')} · 실행 방식: Claude Code {ver_s} 직접 실행({path_claude}) · 새로 등록할 직원 {len(todo)}명: " + (", ".join(f"{by_id[i]['name']}({i})" for i in todo) or "없음")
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
                    "adapterType": "claude_local", "adapterConfig": cfg, "runner": "legacy",
                    "runtimeConfig": {"heartbeat": {"enabled": False, "wakeOnDemand": True, "maxConcurrentRuns": 1},
                                      **({"aiConnection": conn} if conn else {})},
                    "metadata": {"aiosId": i}}
            if boss_id:
                body["reportsTo"] = boss_id
            by_name[i] = call("POST", f"/companies/{cid}/agents", body)
            print(f"등록 {s['name']} ({i.capitalize()})" + (f" → 보고 {by_id[boss]['name']}" if boss else ""))
        cur = full.get(by_name[i]["id"]) or call("GET", f"/agents/{by_name[i]['id']}")
        cc = cur.get("adapterConfig") or {}
        if cur.get("adapterType") != "claude_local" or cc.get("engine") != "cli" or cc.get("instructionsFilePath") != f \
                or cc.get("command") != cmd \
                or (token_ref and ((cc.get("env") or {}).get("CLAUDE_CODE_OAUTH_TOKEN") or {}).get("secretId") != token_ref["secretId"]):
            # 첫 설정에서 만든 직원(보통 CEO)을 Claude Code 직접 실행으로 바꾸고 이 회사의 지시 파일을 연결한다
            cfg = dict(base, instructionsFilePath=f, instructionsRootPath=d, instructionsEntryFile="AGENTS.md", instructionsBundleMode="external")
            call("PATCH", f"/agents/{cur['id']}", {"adapterType": "claude_local", "adapterConfig": cfg, "runner": "legacy", "title": s["title"]})
            print(f"실행 방식·지시 파일 맞춤: {cur['name']} ← agents/{i}/AGENTS.md")
        rc = cur.get("runtimeConfig") or {}
        if conn and not rc.get("aiConnection"):
            call("PATCH", f"/agents/{cur['id']}", {"runtimeConfig": dict(rc, aiConnection=conn)})
            print(f"Claude 구독 연결 공유: {cur['name']}")
        if i not in keys["agents"]:
            k = call("POST", f"/agents/{by_name[i]['id']}/keys", {"name": "aios-pc"})
            tok = k.get("token") or k.get("key") or k.get("apiKey")
            if not tok:
                sys.exit(f"{s['name']} 키 발급 응답에서 키를 찾지 못했습니다 (필드: {list(k)}).")
            keys["agents"][i] = {"agentId": by_name[i]["id"], "apiKey": tok}
            save_keys(keys)
    save_keys(keys)

    # 실행 점검: 직원마다 Paperclip 의 실행 시험을 돌린다. 통과해야 업무를 받는다.
    print("실행 점검 중(직원마다 몇 초~1분)...")
    failed = []
    for i in order:
        ok, bad = verify_agent(cid, call("GET", f"/agents/{by_name[i]['id']}"))
        print(f"  {by_id[i]['name']}: " + ("통과" if ok else "실패"))
        if not ok:
            failed.append((by_id[i]["name"], bad))
    if failed:
        print("\n실행 점검을 통과하지 못한 직원이 있습니다. 아래를 고친 뒤 이 명령을 다시 실행하세요.")
        for name, bad in failed:
            for c in bad:
                print(f"- {name}: {c.get('message')} {c.get('detail') or ''}".rstrip())
                if c.get("hint"):
                    print(f"  해결: {c['hint']}")
        codes = {c.get("code") for _, bad in failed for c in bad}
        if any("auth" in (x or "") for x in codes):
            print("  → Paperclip 은 직원을 실행할 때 내 컴퓨터의 Claude 로그인을 쓰지 않습니다. 무인 실행 토큰이 필요합니다.\n"
                  "    1) 터미널에서 `claude setup-token` → 브라우저에서 승인 → sk-ant-oat 로 시작하는 토큰이 나옵니다.\n"
                  "    2) `bash bin/store-claude-token.sh` 를 실행해 그 토큰을 직접 붙여 넣습니다(화면에 안 보임, 누구에게도 보여 주지 않기).\n"
                  "    3) 이 명령(python3 bin/setup-company.py --apply)을 다시 실행합니다.")
        if codes & {"claude_cli_version_incompatible", "claude_cli_version_probe_mismatch"}:
            print("  → Paperclip 은 자기를 켠 터미널의 `claude` 로 점검합니다. 그 claude 가 오래됐거나 설정과 다릅니다.\n"
                  "    터미널에서 `claude update` 로 올린 뒤 Paperclip 을 껐다 켜고(`npx paperclipai run`) 이 명령을 다시 실행하세요.")
        sys.exit(1)
    print("완료. 대시보드: python3 bin/dashboard.py → http://127.0.0.1:3220")


if __name__ == "__main__":
    main()
