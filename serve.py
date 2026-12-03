#!/usr/bin/env python3
"""Run the project locally:  python3 -B serve.py [port]  →  http://127.0.0.1:4200/"""
import functools, http.server, os, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 4200
Handler = http.server.SimpleHTTPRequestHandler
Handler.extensions_map.update({".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".js": "text/javascript", ".ttf": "font/ttf"})
with http.server.ThreadingHTTPServer(("127.0.0.1", PORT), functools.partial(Handler, directory=ROOT)) as httpd:
    print(f"http://127.0.0.1:{PORT}/", flush=True)
    httpd.serve_forever()
