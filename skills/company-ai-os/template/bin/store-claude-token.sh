#!/usr/bin/env bash
# Claude Code 무인 실행 토큰(`claude setup-token` 결과)을 Paperclip 비밀 저장소에 넣고, 모든 직원에게 연결한다.
# Paperclip 은 직원을 실행·점검할 때 내 컴퓨터의 Claude 로그인을 쓰지 않으므로 이 토큰이 꼭 필요하다.
# 토큰은 화면에 보이지 않고, 형식만 확인한 뒤 저장한다. 대화창이나 다른 사람에게 붙여 넣지 않는다.
#   bash bin/store-claude-token.sh
cd "$(dirname "$0")/.." || exit 1
if [ ! -f .secrets/paperclip-keys.json ]; then
  echo "먼저 python3 bin/setup-company.py --apply 로 직원을 등록하세요."; exit 1
fi
read -rs -p "Claude 토큰 붙여넣기 (화면에 안 보임): " T
echo
if [ -z "$T" ]; then echo "토큰이 비어 있습니다. 다시 실행하세요."; exit 1; fi
T="$T" python3 - <<'PY'
import json, os, re, urllib.request, urllib.error
K = json.load(open(".secrets/paperclip-keys.json"))
API, CID = K["apiBase"], K["companyId"]
tok = re.sub(r"\s+", "", os.environ["T"])
if not tok.startswith("sk-ant-oat") or len(tok) < 80:
    print(f"형식이 맞지 않습니다 (sk-ant-oat 로 시작해야 함, 지금 길이 {len(tok)}자). 저장하지 않았습니다."); raise SystemExit(1)
def call(m, p, b=None):
    r = urllib.request.Request(API + p, method=m, data=json.dumps(b).encode() if b is not None else None, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(r, timeout=30) as x:
        return json.loads(x.read() or b"null")
try:
    cur = call("GET", f"/companies/{CID}/secrets"); cur = cur.get("items", cur) if isinstance(cur, dict) else cur
    old = next((s for s in cur if (s.get("key") or "").lower() == "claude_code_oauth_token"), None)
    if old:
        call("POST", f"/secrets/{old['id']}/rotate", {"value": tok}); sid = old["id"]; print("토큰 저장됨 (새 판으로 교체)")
    else:
        sid = call("POST", f"/companies/{CID}/secrets", {"name": "Claude Code 무인 실행 토큰", "key": "CLAUDE_CODE_OAUTH_TOKEN", "value": tok})["id"]; print("토큰 저장됨")
    ref = {"type": "secret_ref", "secretId": sid, "version": "latest"}
    ags = call("GET", f"/companies/{CID}/agents"); ags = ags.get("items", ags) if isinstance(ags, dict) else ags
    n = 0
    for a in ags:
        if a.get("adapterType") != "claude_local":
            continue
        cfg = call("GET", f"/agents/{a['id']}").get("adapterConfig") or {}
        env = dict(cfg.get("env") or {})
        if (env.get("CLAUDE_CODE_OAUTH_TOKEN") or {}).get("secretId") == sid:
            continue
        env["CLAUDE_CODE_OAUTH_TOKEN"] = ref
        call("PATCH", f"/agents/{a['id']}", {"adapterType": "claude_local", "adapterConfig": dict(cfg, env=env), "runner": "legacy"})
        n += 1
    print(f"직원 {n}명에게 토큰 연결. 이제 python3 bin/setup-company.py --apply 로 실행 점검을 다시 하세요.")
except urllib.error.HTTPError as e:
    print("저장 실패", e.code, e.read()[:200].decode(errors="ignore")); raise SystemExit(1)
PY
S=$?
unset T
exit $S
