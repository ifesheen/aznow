#!/usr/bin/env python3
"""Serve the Chenar project locally:  python3 -B chenar/serve.py [port]"""
import functools, http.server, os, socketserver, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
os.chdir(ROOT)
PORT = next((int(a) for a in sys.argv[1:] if a.isdigit()), 4200)

class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml",
                      ".js": "text/javascript", ".ttf": "font/ttf"}
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()
    def log_message(self, *a):
        pass
    def do_POST(self):
        # Dev-only helper: lets the logo lab save outlined SVG data. Off unless --allow-export.
        if "--allow-export" not in sys.argv or not self.path.startswith("/__export/"):
            self.send_error(405); return
        name = os.path.basename(self.path[len("/__export/"):])
        if not name or not name.replace("-", "").replace("_", "").replace(".", "").isalnum():
            self.send_error(400); return
        out = os.path.join(ROOT, "brand", "_export"); os.makedirs(out, exist_ok=True)
        data = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        with open(os.path.join(out, name), "wb") as f:
            f.write(data)
        self.send_response(204); self.end_headers()

socketserver.ThreadingTCPServer.allow_reuse_address = True
socketserver.ThreadingTCPServer.daemon_threads = True
with socketserver.ThreadingTCPServer(("127.0.0.1", PORT), functools.partial(Handler, directory=ROOT)) as httpd:
    print(f"Chenar → http://127.0.0.1:{PORT}/", flush=True)
    httpd.serve_forever()
