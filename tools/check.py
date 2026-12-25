#!/usr/bin/env python3
"""저장소를 올리기 전에 하는 검사. 1분 안에 끝난다."""

import ast
import hashlib
import json
import re
import shutil
import subprocess as sp
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PRIVATE = {
    "개인 폴더 경로": rb"/Users/(?!Example Person/|<)[A-Za-z0-9._-]+",
    "이메일": rb"[A-Za-z0-9._%+-]+@(?!example\.)[A-Za-z0-9-]+\.(?:com|net|org|co|kr|io|dev)\b",
    "접근 토큰": rb"\b(?:gh[pousr]_|github_pat_|sk-|xox[bap]-|AKIA)[A-Za-z0-9_-]{12,}",
    "비밀 열쇠": rb"-----BEGIN [A-Z ]*PRIVATE KEY",
}
problems = []


def run(*args, **more):
    done = sp.run(args, cwd=ROOT, capture_output=True, text=True, **more)
    if done.returncode:
        problems.append(f"{' '.join(args)}: {(done.stderr or done.stdout).strip()[:300]}")


files = [ROOT / f for f in sp.check_output(["git", "ls-files", "-co", "--exclude-standard"], cwd=ROOT, text=True).splitlines()]
files = [f for f in files if f.is_file()]
for f in files:
    data = f.read_bytes()
    for name, pattern in PRIVATE.items():
        if hit := re.search(pattern, data):
            problems.append(f"{f.relative_to(ROOT)}: {name} {hit[0].decode(errors='replace')}")
    if f.suffix == ".py":
        try:
            ast.parse(data)
        except SyntaxError as error:
            problems.append(f"{f.relative_to(ROOT)}: {error}")
    elif f.suffix == ".sh":
        run("bash", "-n", str(f))
    elif f.suffix == ".cjs" and shutil.which("node"):
        run("node", "--check", str(f))
    elif f.suffix == ".patch":
        run("git", "apply", "--numstat", str(f))
sums = ROOT / "kit.json"
if sums.exists():
    real = {f.name: hashlib.sha256(f.read_bytes()).hexdigest() for f in (ROOT / "kit").iterdir() if f.name != ".DS_Store"}
    if json.loads(sums.read_text()) != real:
        problems.append("kit.json: 빌드 파일의 해시가 다릅니다")
    version = re.search(r'SUFFIX = "(.+)"', (ROOT / "updater.py").read_text())[1]
    if f'"$v{version}"' not in (ROOT / "kit/build.sh").read_text():
        problems.append(f"updater.py와 kit/build.sh의 판본이 다릅니다: {version}")
print("\n".join(problems) or f"통과: 파일 {len(files)}개")
sys.exit(bool(problems))
