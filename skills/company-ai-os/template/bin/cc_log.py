"""Claude Code 실행 기록을 사람이 읽는 말로 바꾼다 — 대시보드의 「Claude Code 대화창」이 쓴다.

Paperclip 은 직원을 깨울 때마다 Claude Code 를 창 없이 실행하고, 그때 나온 출력을 실행 기록으로 남긴다.
기록에는 명령어·파일 경로·도구 이름이 그대로 들어 있어 화면에 그대로 띄우면 읽을 수 없다(경로에는 계정 주소도 섞인다).
여기서는 「무엇을 했는지」만 한 줄로 줄인다. 명령어와 경로는 내보내지 않는다.
"""
import json, re, threading, urllib.error, urllib.parse, urllib.request

PAGE = 256000          # Paperclip 이 한 번에 주는 최대 크기
MAX_PAGES = 40         # 한 번 물을 때 읽는 쪽수 상한 (약 10MB)
KEEP = 24              # 기억해 두는 실행 수

HANGUL = re.compile(r"[가-힣]")
PC = {
    "thread": "업무 대화 읽기", "say": "업무 대화에 보고 남기기", "approval": "대표님께 결재 올리기",
    "pass": "다음 직원에게 넘기기", "ask": "다른 직원에게 일 맡기기", "report": "보고서 올리기",
    "tasks": "맡은 일 확인", "me": "내 정보 확인",
}
PC_ACT = ("approval", "pass", "ask", "report", "say")   # 한 명령에 여럿이면 앞의 것이 이긴다
HIDE = {"ToolSearch", "SubagentHandback", "TaskOutput", "TaskStop"}


def _short(s, n=90):
    s = re.sub(r"\s+", " ", str(s or "")).strip()
    return s if len(s) <= n else s[: n - 1] + "…"


def _base(path):
    p = str(path or "")
    if re.search(r"/(tmp|tool-results|scratchpad)/", p):     # 임시 파일 이름은 뜻이 없다
        return ""
    return re.split(r"[\\/]", p.rstrip("/"))[-1]


def _why(raw):
    """실패한 까닭 — 한국어로 적힌 부분만 남긴다. 종료 코드·오류 원문(JSON)은 읽을 수 없으니 뺀다."""
    s = re.sub(r"Exit code \d+", "", str(raw or "")).split("{")[0]
    s = re.sub(r"\s+", " ", s).strip(" :-—·")
    return _short(s, 120) if HANGUL.search(s) else ""


def _korean(s):
    """한국어로 쓴 문장인가 (영어 문장에 한글 낱말이 섞인 것은 아니다)."""
    letters = re.findall(r"[A-Za-z가-힣]", s)
    return bool(letters) and len(HANGUL.findall(s)) / len(letters) > 0.5


def label(name, inp):
    """도구 호출 한 번 → (한 일, 덧붙일 말). 숨길 것은 None."""
    inp = inp if isinstance(inp, dict) else {}
    if name in HIDE:
        return None
    if name == "Bash":
        cmd, desc = str(inp.get("command") or ""), _short(inp.get("description"))
        subs = re.findall(r"pc\.py\s+([a-z]+)\s+--(?!help)", cmd)     # 실제로 부른 것만 (도움말·검색어에 섞인 이름은 뺀다)
        act = next((a for a in PC_ACT if a in subs), None)
        if act:
            return PC[act], ""
        if desc and _korean(desc):
            return desc, ""
        if subs and subs[0] in PC:
            return PC[subs[0]], ""
        return "명령 실행", desc
    if name == "Read":
        return "문서 읽기", _base(inp.get("file_path"))
    if name == "Write":
        return "문서 쓰기", _base(inp.get("file_path"))
    if name in ("Edit", "MultiEdit", "NotebookEdit"):
        return "문서 고치기", _base(inp.get("file_path") or inp.get("notebook_path"))
    if name in ("Grep", "Glob"):
        return "파일 찾기", ""
    if name == "WebSearch":
        return "웹 검색", _short(inp.get("query"))
    if name == "WebFetch":
        return "웹 페이지 읽기", urllib.parse.urlparse(str(inp.get("url") or "")).netloc
    if name in ("Agent", "Task"):
        return "보조 작업 맡기기", _short(inp.get("description"))
    if name == "Skill":
        return "스킬 사용", _short(inp.get("skill"))
    if name == "TodoWrite":
        return "할 일 정리", ""
    if name.startswith("mcp__"):
        return "연결된 도구 사용", ""
    return "도구 사용", ""


def _text(content):
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return " ".join(x.get("text", "") for x in content if isinstance(x, dict) and x.get("type") == "text")
    return ""


class Run:
    """실행 하나의 기록을 이어 읽는다. 다시 물으면 읽던 곳부터 읽는다."""

    def __init__(self):
        self.off, self.outer, self.inner = 0, "", ""
        self.events, self.steps, self.lock = [], {}, threading.Lock()

    def feed(self, content):
        self.outer += content
        *lines, self.outer = self.outer.split("\n")
        for l in lines:
            if not l.strip():
                continue
            try:
                o = json.loads(l)
            except ValueError:
                continue
            self.inner += str(o.get("chunk") or "")
            *inner, self.inner = self.inner.split("\n")
            for il in inner:
                il = il.strip()
                if il.startswith("{"):
                    try:
                        self.line(json.loads(il), o.get("ts"))
                    except ValueError:
                        pass

    def line(self, m, ts):
        t = m.get("type")
        if m.get("parent_tool_use_id"):        # 보조 작업 안에서 생긴 일은 한 줄(보조 작업 맡기기)로 충분하다
            return
        if t == "system" and m.get("subtype") == "init":
            self.events.append({"k": "start", "t": ts, "model": str(m.get("model") or "")})
        elif t == "assistant":
            for x in (m.get("message") or {}).get("content") or []:
                k = x.get("type")
                if k == "text" and (x.get("text") or "").strip():
                    self.events.append({"k": "say", "t": ts, "text": x["text"].strip()})
                elif k == "thinking" and (x.get("thinking") or "").strip():
                    self.events.append({"k": "think", "t": ts, "text": _short(x["thinking"], 320)})
                elif k == "tool_use":
                    lb = label(str(x.get("name") or ""), x.get("input"))
                    if lb:
                        self.steps[x.get("id")] = len(self.events)
                        self.events.append({"k": "step", "t": ts, "label": lb[0], "detail": lb[1], "st": "run"})
        elif t == "user":
            c = (m.get("message") or {}).get("content")
            for x in c if isinstance(c, list) else []:
                if x.get("type") == "tool_result" and x.get("tool_use_id") in self.steps:
                    e = self.events[self.steps[x["tool_use_id"]]]
                    raw = _text(x.get("content")) if x.get("is_error") else ""
                    note = _short(raw, 200)
                    # 일을 넘기면 Paperclip 이 이 실행을 끝낸다 — 그때 나는 종료 신호는 실패가 아니다
                    handed = e["label"] == PC["pass"] and re.search(r"Exit code 1(37|43)", note)
                    e["st"] = "err" if note and not handed else "ok"
                    if e["st"] == "err":
                        e["note"] = _why(raw)
        elif t == "result":
            said = [e for e in self.events if e["k"] == "say"]
            res = str(m.get("result") or "").strip()
            if res and not (said and said[-1]["text"] == res):
                self.events.append({"k": "say", "t": ts, "text": res})
            self.events.append({"k": "end", "t": ts, "ok": m.get("subtype") == "success" and not m.get("is_error"),
                                "ms": m.get("duration_ms"), "turns": m.get("num_turns")})


_runs, _guard = {}, threading.Lock()


def read(paperclip, run_id):
    """실행 기록을 지금까지 나온 데까지 읽어 사건 목록으로 돌려준다."""
    with _guard:
        r = _runs.get(run_id)
        if r is None:
            while len(_runs) >= KEEP:
                _runs.pop(next(iter(_runs)))
            r = _runs[run_id] = Run()
    with r.lock:
        for _ in range(MAX_PAGES):
            url = f"{paperclip}/api/heartbeat-runs/{run_id}/log?offset={r.off}&limitBytes={PAGE}"
            try:
                with urllib.request.urlopen(url, timeout=15) as f:
                    j = json.loads(f.read())
            except urllib.error.HTTPError as e:
                if e.code == 404:              # 아직 기록이 없다 (막 깨운 참)
                    break
                raise
            c = j.get("content") or ""
            if not c:
                break
            r.feed(c)
            nxt = j.get("nextOffset")
            r.off = nxt if isinstance(nxt, int) and nxt > r.off else r.off + len(c.encode("utf-8"))
        return {"events": [dict(e) for e in r.events]}
