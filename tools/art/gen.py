"""Batch image generation for Voidcaster against the local sd-server.

usage: python gen.py <queue.json> [--only id,id] [--force]
queue.json: [{"id","out","w","h","prompt","seed"?}], processed in order.
Existing outputs are skipped, so the batch can be stopped and resumed.
"""
import base64, json, os, sys, time, urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
URL = "http://127.0.0.1:7899/sdapi/v1/txt2img"

def generate(job):
    body = json.dumps({
        "prompt": job["prompt"], "negative_prompt": "", "width": job["w"], "height": job["h"],
        "steps": job.get("steps", 8), "cfg_scale": 1.0, "seed": job.get("seed", 7), "batch_size": 1,
    }).encode()
    req = urllib.request.Request(URL, body, {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=900) as r:
        return base64.b64decode(json.load(r)["images"][0])

def main():
    queue = json.load(open(sys.argv[1], encoding="utf-8"))
    only = None
    if "--only" in sys.argv:
        only = set(sys.argv[sys.argv.index("--only") + 1].split(","))
    force = "--force" in sys.argv
    for i, job in enumerate(queue):
        if only and job["id"] not in only:
            continue
        out = os.path.join(ROOT, "out", job["out"])
        if os.path.exists(out) and not force:
            continue
        os.makedirs(os.path.dirname(out), exist_ok=True)
        t = time.time()
        try:
            data = generate(job)
        except Exception as e:  # keep going: a single failure must not stop the batch
            print(f"FAIL {job['id']}: {e}", flush=True)
            time.sleep(3)
            continue
        with open(out + ".tmp", "wb") as f:
            f.write(data)
        os.replace(out + ".tmp", out)
        print(f"{i+1}/{len(queue)} {job['id']} {job['w']}x{job['h']} {time.time()-t:.0f}s", flush=True)

main()
