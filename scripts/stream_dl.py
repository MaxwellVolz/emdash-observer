#!/usr/bin/env python3
"""Download a URL to stdout, resuming with HTTP Range whenever the connection drops.

The dump server cuts long transfers now and then, and a zstd stream cannot be
re-entered midway, so the byte stream handed to the decompressor has to be
seamless across reconnects.
"""
import sys
import time
import urllib.request

url = sys.argv[1]
out = sys.stdout.buffer
offset = 0
total = None
fails = 0
first_fail = None
while total is None or offset < total:
    try:
        req = urllib.request.Request(url, headers={"Range": f"bytes={offset}-", "User-Agent": "curl/8"})
        with urllib.request.urlopen(req, timeout=60) as r:
            cr = r.headers.get("Content-Range", "")
            if r.status == 206 and cr.startswith(f"bytes {offset}-"):
                total = int(cr.rsplit("/", 1)[1])
            elif r.status == 200 and offset == 0:
                total = int(r.headers["Content-Length"])  # server answers bytes=0- with a plain 200
            else:
                raise IOError(f"range not honoured: {r.status} {cr!r}")
            while True:
                chunk = r.read(1 << 20)
                if not chunk:
                    break
                try:
                    out.write(chunk)
                except BrokenPipeError:
                    sys.exit(0)  # the counter has what it needs
                offset += len(chunk)
                fails = 0
                first_fail = None
    except (BrokenPipeError, KeyboardInterrupt):
        sys.exit(0)
    except Exception as e:  # dropped connection, timeout, 5xx
        fails += 1
        print(f"dl: {type(e).__name__}: {e} at byte {offset:,} (retry {fails})", file=sys.stderr, flush=True)
        if first_fail is None:
            first_fail = time.time()
        if time.time() - first_fail > 48 * 3600:  # two days without a single byte
            sys.exit(1)
        time.sleep(min(30, 2 * fails))
try:
    out.flush()
except BrokenPipeError:
    pass
