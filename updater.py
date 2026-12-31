"""Local-only Orca+ builder for a signed Orca installation on macOS."""

import ctypes
import datetime
import fcntl
import hashlib
import json
import os
import plistlib
import re
import shutil
import signal
import subprocess as sp
import sys
import tempfile
import time
import traceback
from pathlib import Path

ROOT = Path(__file__).resolve().parent
KIT = ROOT / "kit"
APP = Path.home() / "Applications/Orca+.app"
STOCK = Path("/Applications/Orca.app")
PENDING = ROOT / "candidate.app"
BACKUP = ROOT / "previous.app"
STATE = ROOT / "status.json"
TX = ROOT / "transaction.json"
TICKET = ROOT / "candidate.json"
RECEIPT = ROOT / "installed.json"
LABEL = "com.visionhub.orca-widths-updater"
REQ = 'anchor apple generic and identifier "com.stablyai.orca" and certificate leaf[subject.OU] = "6CX3WHS9HZ"'
SUFFIX = "-local.zoom.35"


def need(ok, detail):
    if not ok:
        raise ValueError(detail)


def read(path):
    return json.loads(path.read_bytes()) if path.exists() else {}


def save(path, data):
    temp = path.with_suffix(".writing")
    with temp.open("w") as file:
        json.dump(data, file, ensure_ascii=False, indent=2)
        file.flush()
        os.fsync(file.fileno())
    temp.replace(path)


def now():
    return datetime.datetime.now().astimezone().isoformat(timespec="seconds")


def report(state, **detail):
    entry = dict(at=now(), state=state, **detail)
    save(STATE, entry)
    print(json.dumps(entry, ensure_ascii=False), flush=True)


def notify(text):
    try:
        sp.run(
            [
                "/usr/bin/osascript",
                "-e",
                "display notification "
                + json.dumps(text, ensure_ascii=False)
                + ' with title "Orca+"',
            ],
            timeout=10,
        )
    except Exception:
        pass


def info(app):
    need(not app.is_symlink(), "unexpected app symlink")
    return plistlib.loads((app / "Contents/Info.plist").read_bytes())


def manifest(app):
    return read(app / "Contents/Resources/orca-local-build.json")


def numbers(version):
    need(
        re.fullmatch(r"[0-9]{1,6}\.[0-9]{1,6}\.[0-9]{1,6}", version),
        "unsupported stable version",
    )
    return tuple(map(int, version.split(".")))


def identified(app):
    i = info(app)
    need(i["CFBundleIdentifier"] == "com.visionhub.orca-widths", "foreign target")
    v = i["CFBundleShortVersionString"]
    need(re.fullmatch(r"[0-9.]+-local\.zoom\.\d+", v), "unknown local version")
    numbers(v.partition("-")[0])
    return v


def signature(app, official=False):
    args = ["/usr/bin/codesign", "--verify", "--strict"]
    args += ["-R=" + REQ] if official else ["--deep"]
    sp.run(args + [app], check=True, timeout=120)


def fixed_signature(app):
    # With a certificate in place, a build that fell back to an ad hoc signature must not be installed.
    leaf = ROOT / "signing/leaf"
    if not leaf.exists():
        return
    req = f'=identifier "com.visionhub.orca-widths" and certificate leaf = H"{leaf.read_text().strip()}"'
    for part in [app, app / "Contents/Helpers/Orca Agents.app"]:
        sp.run(
            ["/usr/bin/codesign", "--verify", "--strict", "-R" + req, part],
            check=True,
            timeout=120,
        )


def stock(check=False):
    i = info(STOCK)
    need(i["CFBundleIdentifier"] == "com.stablyai.orca", "wrong official app")
    v = i["CFBundleShortVersionString"]
    numbers(v)
    if check:
        signature(STOCK, True)
    m = manifest(STOCK)
    need(
        m["version"] == v
        and m["architecture"] == "arm64"
        and re.fullmatch("[a-f0-9]{40}", m["commit"]),
        "invalid official metadata",
    )
    return {"version": v, "commit": m["commit"]}


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def window_has(out, marker):
    # Window code ships unpacked, beside app.asar rather than inside it.
    return any(
        marker in f.read_bytes()
        for f in (out / "renderer/assets").glob("*.js")
    )


def verify(app, ticket=None):
    v = identified(app)
    signature(app)
    m = manifest(app)
    need(m["version"] == v and m["architecture"] == "arm64", "invalid local manifest")
    res = app / "Contents/Resources"
    need(not (res / "app-update.yml").exists(), "unexpected updater")
    a = res / "app.asar"
    b = a.read_bytes()
    need(
        b.count(b"terminal:zoom-all") >= 2
        and b"terminal:zoom-visible" not in b
        and b"tab.equalizeGroupWidths" in b,
        "missing feature",
    )
    fp = hashlib.sha256(b).hexdigest()
    if v.endswith(SUFFIX):
        fixed_signature(app)
        need(b"terminal:equalize-groups" in b, "missing native group shortcut")
        need(b.count(b"ui:openTerminalInNewWindow") >= 2, "missing Dock window")
        out = res / "app.asar.unpacked/out"
        need(window_has(out, b"orca-plus-finished-pane-glow"), "missing finished glow")
        need(window_has(out, b".xterm-decoration, .xterm-cursor-pointer, .orca-plus-question-layer"), "missing blank click")
        need(b.count(b"terminal:shared-zoom") >= 2 and window_has(out, b"getSharedTerminalZoom"), "missing new pane zoom")
        need(window_has(out, b"data-orca-expand-leaf"), "missing group expansion")
        need(window_has(out, b"orca-plus-question-pinned"), "missing question text")
    if ticket:
        need(
            v == ticket["target"]["version"] + SUFFIX
            and m["commit"] == ticket["source"]
            and fp == ticket["asar"],
            "candidate mismatch",
        )
    return fp


def compatible(app):
    m = manifest(app)
    for old in [manifest(STOCK), manifest(APP)]:
        need(
            old["stateSchemaVersion"] in m["readableStateSchemaVersions"],
            "incompatible session schema",
        )
        need(
            old["daemonProtocolVersion"] in m["attachableDaemonProtocolVersions"],
            "incompatible terminal daemon",
        )


def active():
    try:
        processes = sp.check_output(
            ["/bin/ps", "-axww", "-o", "comm="], text=True, timeout=10
        )
    except sp.TimeoutExpired:
        # A busy Mac answers late. Without an answer the app counts as running: nothing is swapped, the build is kept.
        return True
    # The terminal host and relay outlive the window by design; only the app itself blocks a swap.
    return any(
        x.strip() == str(APP) + "/Contents/MacOS/Orca+" for x in processes.splitlines()
    )


def swap(a, b):
    rename = ctypes.CDLL(None, use_errno=True).renamex_np
    if rename(os.fsencode(a), os.fsencode(b), 2):
        err = ctypes.get_errno()
        raise OSError(err, os.strerror(err))


def tests(work):
    data = {}
    for name in ["overlap", "multi-window", "chords", "cycle", "finished", "question", "dock", "expand", "blank", "newpane"]:
        log = (work / (name + ".log")).read_text(errors="replace")
        lines = [x[10:] for x in log.splitlines() if x.startswith("TEST_PASS ")]
        need("TEST_FAIL" not in log and len(lines) == 1, "missing fixture result")
        data[name] = json.loads(lines[0])
    for a, b, n in zip(
        data["overlap"], data["multi-window"], [15, 16, 15, 14, 13, 14], strict=True
    ):
        need(
            a["mounted"] == 12
            and a["front"] == 6
            and a["behind"] == [n] * 6
            and a["focusUnchanged"]
            and b["actual"] == [[n], [n]],
            "zoom result mismatch",
        )
    c = data["chords"]
    need(c["ime"] and c["input"] and c["unchanged"] and c["negative"] == 6
         and len(set(c["different"])) == 2 and c["unified"] == [c["base"]+1]*5
         and max(c["after"]) - min(c["after"]) <= 2, "group/IME check failed")
    y = data["cycle"]
    need(y["panes"] == 4 and y["forward"] == 4 and y["backward"] == 4 and y["wrap"]
         and y["ime"] and y["negative"] == 5 and y["groupFollows"], "pane cycle check failed")
    g = data["finished"]
    need(g["panes"] == 4 and g["glow"] == 2 and all(g[k] for k in (
        "stays", "passThrough", "click", "dwell", "typing", "newWork", "tabs",
        "background", "atOnce", "clickKeeps", "scheduled", "blueReturns", "restored", "sameLook", "cross", "workers", "escape")), "finished glow check failed")
    q = data["question"]
    need(q["panes"] == 2 and all(q[k] for k in (
        "enlarged", "whole", "colours", "mouse", "follows", "longScrolls", "ownPin",
        "selection", "words", "antigravity", "otherPrograms", "button", "zoom", "keys", "sizeKept")), "question text check failed")
    k = data["dock"]
    need(k["windows"] == 4 and all(k[x] for x in (
        "keepsFront", "runs", "returning", "elsewhere", "minimized", "noWorkspace", "fromNew", "closing")), "Dock window check failed")
    e = data["expand"]
    need(len(e["before"]) == len(e["after"]) == 5
         and abs(e["before"][2]*2-e["after"][2]) <= 4
         and all(e[key] is True for key in (
           "restore","switching","focus","edges","drag","equalize","unrelated")), "group expansion check failed")
    b = data["blank"]
    need(b["immediate"] == 23 and len(b["starts"]) == 6 and all(
        isinstance(ms, (float, int)) and ms >= 0 for ms in b["starts"]
    ), "delayed blank click")
    expected = [b["before"][i]*scale for i in [2, 0, 4] for scale in [2, 3]]
    need(len(b["measured"]) == 6 and all(
        abs(actual-target) <= 5 for actual,target in zip(b["measured"],expected,strict=True)
    ) and all(b[key] is True for key in (
        "word", "line", "wide", "space", "edges", "restore", "switching"
    )), "blank terminal click check failed")
    n = data["newpane"]
    need(n["agents"] == 3 and n["small"] == n["base"] - 2 and all(
        n[k] is True for k in ("covering", "split", "window", "majority", "reset")
    ), "new pane zoom check failed")
    return data


def build(target):
    need(shutil.disk_usage(ROOT).free > 15 * 1024**3, "under 15 GiB free")
    report("building", target=target)
    base = ROOT / "work"
    base.mkdir(exist_ok=True)
    for old in base.glob("job-*"):
        if old.is_dir() and not old.is_symlink():
            shutil.rmtree(old)
    with tempfile.TemporaryDirectory(dir=base, prefix="job-") as temp:
        w = Path(temp)
        kit = w / "tools"
        shutil.copytree(KIT, kit)
        sums = read(ROOT / "kit.json")
        need(sums and sums == {f.name: digest(f) for f in kit.iterdir()}, "kit changed")
        log = ROOT / "build.log"
        if log.exists():
            log.replace(ROOT / "previous-build.log")
        env = {
            k: os.environ[k]
            for k in ("HOME", "PATH", "USER", "TMPDIR", "SHELL", "LANG")
            if k in os.environ
        }
        with log.open("wb") as out:
            p = sp.Popen(
                ["/bin/bash", kit / "build.sh", target["version"], kit],
                cwd=w,
                env=env,
                stdout=out,
                stderr=sp.STDOUT,
                start_new_session=True,
            )
            try:
                result = p.wait(timeout=3600)
            except BaseException:
                if p.poll() is None:
                    os.killpg(p.pid, signal.SIGTERM)
                    try:
                        p.wait(10)
                    except sp.TimeoutExpired:
                        os.killpg(p.pid, signal.SIGKILL)
                        p.wait()
                raise
        for name in ["overlap.log", "multi-window.log", "chords.log", "cycle.log", "finished.log", "question.log", "dock.log", "expand.log", "blank.log", "newpane.log"]:
            if (w / name).exists():
                shutil.copyfile(w / name, ROOT / name)
        need(result == 0, "build/test failed, see build.log")
        proof = tests(w)
        src = (w / "source.sha").read_text().strip()
        app = w / "dist/mac-arm64/Orca+.app"
        need(
            manifest(app)["commit"] == src
            and identified(app) == target["version"] + SUFFIX,
            "wrong build",
        )
        compatible(app)
        t = dict(
            target=target,
            source=src,
            asar=verify(app),
            built=now(),
            tests=proof,
            kit=digest(ROOT / "kit.json"),
        )
        need(stock(True) == target, "upstream changed during build")
        TICKET.unlink(missing_ok=True)
        if PENDING.exists():
            shutil.rmtree(PENDING)
        app.rename(PENDING)
        save(TICKET, t)
        return t


def finish(tx):
    # Directory identity survives renamex_np, including interruption during a swap.
    t = tx["ticket"]
    if APP.stat().st_ino == tx["old"]:
        need(PENDING.stat().st_ino == tx["new"], "unexpected staged directory")
        TX.unlink()
        return False
    need(APP.stat().st_ino == tx["new"], "target replaced by another process")
    try:
        verify(APP, t)
    except BaseException:
        if active():
            raise RuntimeError("verification failed, rollback on exit")
        need(PENDING.stat().st_ino == tx["old"], "backup missing")
        swap(APP, PENDING)
        verify(APP)
        TX.unlink()
        TICKET.unlink(missing_ok=True)
        raise
    if PENDING.exists():
        need(PENDING.stat().st_ino == tx["old"], "backup changed")
        if BACKUP.exists():
            identified(BACKUP)
            shutil.rmtree(BACKUP)
        PENDING.rename(BACKUP)
    need(BACKUP.stat().st_ino == tx["old"], "missing previous version")
    save(RECEIPT, dict(t, installed=now(), inode=APP.stat().st_ino))
    TICKET.unlink(missing_ok=True)
    TX.unlink()
    report(
        "installed",
        target=t["target"],
        version=identified(APP),
        backup=identified(BACKUP),
    )
    notify("업데이트를 설치했습니다. 다음 실행부터 적용됩니다.")
    return True


def outdated(t):
    try:
        return stock() != t["target"] or digest(ROOT / "kit.json") != t["kit"]
    except Exception:
        # The official app may be in the middle of its own update; the next run looks again.
        return True


def install(t):
    need(stock(True) == t["target"], "official version changed")
    verify(APP)
    verify(PENDING, t)
    compatible(PENDING)
    need(
        numbers(identified(APP).split("-")[0]) <= numbers(t["target"]["version"]),
        "downgrade blocked",
    )
    if active():
        report("waiting_for_exit", target=t["target"])
        # Keep watching, so quitting and reopening soon after swaps at any time. A 5-minute watch
        # missed every second run: launchd skips a run that is due while this one is still going.
        for i in range(1, 10801):
            time.sleep(2)
            if not active():
                break
            if i % 30 == 0 and outdated(t):
                return
        else:
            return
    tx = dict(old=APP.stat().st_ino, new=PENDING.stat().st_ino, ticket=t)
    save(TX, tx)
    if active() or stock() != t["target"]:
        TX.unlink()
        report("deferred", target=t["target"])
        return
    swap(APP, PENDING)
    finish(tx)


def cleanlog():
    log = ROOT / "agent.log"
    if log.is_file() and log.stat().st_size > 2000000:
        with log.open("rb") as file:
            file.seek(-200000, 2)
            (ROOT / "previous-agent.log").write_bytes(file.read())
        log.write_bytes(b"")


def run():
    target = None
    last = read(STATE)
    try:
        if TX.exists() and finish(read(TX)):
            return
        target = stock()
        if last.get("target") == target and time.time() < last.get("retry_at", 0):
            return
        installed = read(RECEIPT)
        version = identified(APP)
        if (
            version == target["version"] + SUFFIX
            and installed.get("target") == target
            and installed.get("inode") == APP.stat().st_ino
            and installed.get("kit") == digest(ROOT / "kit.json")
        ):
            report("current", target=target, version=version)
            return
        need(
            numbers(version.split("-")[0]) <= numbers(target["version"]),
            "official app is older",
        )
        need(stock(True) == target, "unstable official build")
        t = read(TICKET)
        if not (
            t.get("target") == target
            and PENDING.exists()
            and t.get("kit") == digest(ROOT / "kit.json")
        ):
            t = build(target)
        try:
            install(t)
        except Exception:
            if not TX.exists():
                TICKET.unlink(missing_ok=True)
            raise
    except Exception as error:
        traceback.print_exc()
        tries = last.get("tries", 0) + 1 if last.get("target") == target else 1
        delay = min(21600, 300 * 2 ** min(tries - 1, 7))
        report(
            "failed",
            target=target,
            reason=str(error)[:300],
            tries=tries,
            retry_at=int(time.time()) + delay,
        )
        if tries == 1 or tries % 8 == 0:
            notify("업데이트를 완료하지 못했습니다. 자동으로 다시 시도합니다.")
        return 1


def main():
    os.umask(0o077)
    if sys.argv[1:] == ["status"]:
        print(json.dumps(read(STATE), ensure_ascii=False, indent=2))
        return
    need(len(sys.argv) == 1, "only status supported")
    with (ROOT / "lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return
        cleanlog()
        return run()


if __name__ == "__main__":
    sys.exit(main())
