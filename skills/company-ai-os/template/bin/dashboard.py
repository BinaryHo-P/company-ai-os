#!/usr/bin/env python3
"""회사 AI OS 대시보드 — 내 컴퓨터에서만 뜨는 웹 화면.

  python3 bin/dashboard.py        → http://127.0.0.1:3220

- dashboard/ 폴더의 화면 파일을 보여 준다.
- /api/* 는 Paperclip(기본 http://127.0.0.1:3100, 설정한 포트를 자동으로 찾음)으로 그대로 넘긴다. 대표님(board) 권한이라 키가 필요 없다.
  쓰기는 결재 결정·대표님 지시·대표님 댓글만 허용한다.
- /local/brain 은 rules/ 의 규칙과 decisions/log.md 를 읽어 준다(읽기만).
- /local/company 는 company.json(조직·직원 명부)과 회사 id 를 돌려준다.
- /local/cc?run=<실행 id> 는 그 실행의 Claude Code 기록을 사람이 읽는 말로 바꿔 준다(읽기만, bin/cc_log.py).
- /local/photos 는 dashboard/img/ 에 대표님이 넣은 직원 사진 목록이다(있으면 일러스트 대신 쓴다).
127.0.0.1 에만 열리고 밖에서는 접속할 수 없다.
"""
import http.server, json, os, re, socketserver, sys, urllib.error, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cc_log

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(ROOT, "dashboard")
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


PAPERCLIP = _paperclip_url()
PORT = int(os.environ.get("AIOS_DASH_PORT", "3220"))

# 화면에서 보낼 수 있는 쓰기 요청 (그 외 POST/PATCH 는 막는다)
WRITE_OK = [
    re.compile(r"^/api/approvals/[0-9a-f-]{36}/(approve|reject|request-revision)$"),
    re.compile(r"^/api/companies/[0-9a-f-]{36}/issues$"),
    re.compile(r"^/api/issues/[0-9a-f-]{36}/comments$"),
]


def company():
    c = json.load(open(os.path.join(ROOT, "company.json"), encoding="utf-8")) if os.path.exists(os.path.join(ROOT, "company.json")) else {}
    kp = os.path.join(ROOT, ".secrets", "paperclip-keys.json")
    if os.path.exists(kp):
        c["companyId"] = json.load(open(kp)).get("companyId", "")
    return c


def brain():
    out = {"rules": [], "decisions": ""}
    rdir = os.path.join(ROOT, "rules")
    for f in sorted(os.listdir(rdir)):
        if f.endswith(".md"):
            text = open(os.path.join(rdir, f), encoding="utf-8").read()
            title = next((l.lstrip("# ").strip() for l in text.splitlines() if l.startswith("#")), f)
            out["rules"].append({"file": f, "title": title, "text": text[:4000]})
    log = os.path.join(ROOT, "decisions", "log.md")
    if os.path.exists(log):
        out["decisions"] = open(log, encoding="utf-8").read()[-6000:]
    return out


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=WEB, **k)

    def log_message(self, *a):
        pass

    def _json(self, code, obj):
        b = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(b)

    def _proxy(self, method):
        n = int(self.headers.get("Content-Length") or 0)
        data = self.rfile.read(n) if n else None
        req = urllib.request.Request(PAPERCLIP + self.path, method=method, data=data,
                                     headers={"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                body, code = r.read(), r.status
        except urllib.error.HTTPError as e:
            body, code = e.read(), e.code
        except urllib.error.URLError:
            return self._json(502, {"error": f"Paperclip에 연결할 수 없습니다 ({PAPERCLIP})"})
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.startswith("/api/"):
            return self._proxy("GET")
        if self.path == "/local/brain":
            return self._json(200, brain())
        m = re.match(r"^/local/cc\?run=([0-9a-f-]{36})$", self.path)
        if m:
            try:
                return self._json(200, cc_log.read(PAPERCLIP, m.group(1)))
            except (urllib.error.URLError, ValueError, OSError):
                return self._json(502, {"error": "실행 기록을 읽지 못했습니다"})
        if self.path == "/local/company":
            return self._json(200, company())
        if self.path == "/local/photos":
            d = os.path.join(WEB, "img")
            files = sorted(f for f in os.listdir(d) if re.search(r"\.(jpe?g|png|webp)$", f, re.I)) if os.path.isdir(d) else []
            return self._json(200, files)
        return super().do_GET()

    def end_headers(self):
        if not self.path.startswith("/api/"):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _write(self, method):
        if not any(p.match(self.path.split("?")[0]) for p in WRITE_OK):
            return self._json(403, {"error": "대시보드에서 허용하지 않은 요청입니다"})
        return self._proxy(method)

    def do_POST(self):
        self._write("POST")


class S(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


if __name__ == "__main__":
    try:
        srv = S(("127.0.0.1", PORT), H)
    except OSError:
        sys.exit(f"포트 {PORT} 이 이미 쓰이는 중입니다 — 대시보드가 이미 켜져 있을 수 있습니다: http://127.0.0.1:{PORT}")
    print(f"AI OS 대시보드: http://127.0.0.1:{PORT}", flush=True)
    srv.serve_forever()
