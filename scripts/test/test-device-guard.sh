#!/bin/bash
# test-device-guard.sh — 在主机上用 mock uci 测试 onu-device-guard 行为（不依赖目标架构二进制）
set -euo pipefail
FW=$(cd "$(dirname "$0")/../.." && pwd)
GUARD="${1:-$FW/packages/onu-init/files/usr/sbin/onu-device-guard}"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

mkdir -p "$TMP/bin" "$TMP/base" "$TMP/run"
cp "$GUARD" "$TMP/onu-device-guard"
chmod 755 "$TMP/onu-device-guard"

cat > "$TMP/bin/uci" <<'PYEOF'
#!/usr/bin/env python3
import os, sys, shlex, re

args = sys.argv[1:]
q = False; cdir = None
i = 0; out_args = []
while i < len(args):
    if args[i] == "-q": i += 1; continue
    if args[i] == "-c": cdir = args[i+1]; i += 2; continue
    out_args.append(args[i]); i += 1

root = os.environ["MOCK_UCI_DIR"]
target_file = os.path.join(cdir, "network") if cdir else os.path.join(root, "network")

def parse(path):
    secs = {}; order = []; cur = None
    if not os.path.exists(path): return secs, order
    for ln in open(path):
        s = ln.strip()
        if not s or s.startswith("#"): continue
        toks = shlex.split(s)
        if toks[0] == "config":
            stype = toks[1]
            name = toks[2] if len(toks) > 2 else f"cfg{len(order):04x}"
            cur = name; secs[cur] = {"type": stype, "opts": {}}; order.append(cur)
        elif toks[0] in ("option", "list") and cur:
            k, v = toks[1], (toks[2] if len(toks) > 2 else "")
            if toks[0] == "list": secs[cur]["opts"].setdefault(k, []).append(v)
            else: secs[cur]["opts"][k] = v
    return secs, order

def save(secs, order, path):
    lines = []
    for s in order:
        lines.append(f"config {secs[s]['type']} '{s}'")
        for k, v in secs[s]["opts"].items():
            if isinstance(v, list):
                for item in v: lines.append(f"\tlist {k} '{item}'")
            else:
                lines.append(f"\toption {k} '{v}'")
        lines.append("")
    with open(path, "w") as f: f.write("\n".join(lines))

secs, order = parse(target_file)
cmd = out_args[0] if out_args else ""
if cmd == "show":
    filt = out_args[1] if len(out_args) > 1 else ""
    if filt == "network": filt = ""
    elif filt.startswith("network."): filt = filt.split(".", 1)[1]
    for s in order:
        if filt and s != filt and not filt.startswith(s + "."): continue
        print(f"network.{s}={secs[s]['type']}")
        for k, v in secs[s]["opts"].items():
            if isinstance(v, list):
                for item in v: print(f"network.{s}.{k}='{item}'")
            else:
                print(f"network.{s}.{k}='{v}'")
elif cmd == "export":
    for s in order:
        print(f"config {secs[s]['type']} '{s}'")
        for k, v in secs[s]["opts"].items():
            vals = v if isinstance(v, list) else [v]
            kind = "list" if isinstance(v, list) else "option"
            for item in vals: print(f"\t{kind} {k} '{item}'")
        print()
elif cmd == "delete":
    s = out_args[1].split(".")[1]
    if s in secs: del secs[s]; order.remove(s)
    save(secs, order, target_file)
elif cmd == "set":
    kv = out_args[1]
    lhs, val = kv.split("=", 1)
    val = val.strip("'\"")
    parts = lhs.split(".")
    if len(parts) == 2:
        s = parts[1]
        if s not in order: order.append(s)
        secs[s] = {"type": val, "opts": {}}
    else:
        _, s, k = parts
        if s not in secs: secs[s] = {"type": "interface", "opts": {}}; order.append(s)
        secs[s]["opts"][k] = val
    save(secs, order, target_file)
elif cmd == "add_list":
    kv = out_args[1]
    lhs, val = kv.split("=", 1)
    val = val.strip("'\"")
    _, s, k = lhs.split(".", 2)
    secs[s]["opts"].setdefault(k, []).append(val)
    save(secs, order, target_file)
elif cmd == "batch":
    data = sys.stdin.read()
    for ln in data.splitlines():
        if not ln.strip(): continue
        op, kv = ln.split(" ", 1)
        lhs, val = kv.split("=", 1)
        val = val.strip("'\"")
        parts = lhs.split(".")
        if len(parts) == 2:
            s = parts[1]
            if s not in order: order.append(s)
            secs[s] = {"type": val, "opts": {}}
            continue
        _, s, k = parts
        if s not in secs: secs[s] = {"type": "interface", "opts": {}}; order.append(s)
        if op == "set": secs[s]["opts"][k] = val
        elif op == "add_list": secs[s]["opts"].setdefault(k, []).append(val)
    save(secs, order, target_file)
elif cmd == "commit":
    pass
PYEOF
chmod 755 "$TMP/bin/uci"

# Case A: baseline empty (current factory)
cat > "$TMP/base/baseline.uci" <<'EOF'
# empty baseline
EOF
cat > "$TMP/run/network" <<'EOF'
config interface 'lan'
	option device 'br0'
	option proto 'static'

config interface 'wan2'
	option device 'eth2.100'
	option proto 'dhcp'

config device 'br_evil'
	option name 'br-evil'
	list ports 'eth2'

config device
	option name 'br-anon'
	option type 'bridge'
EOF

MOCK_UCI_DIR="$TMP/run" ONU_DEVICE_BASELINE="$TMP/base/baseline.uci" UCI_BIN="$TMP/bin/uci" /bin/sh "$TMP/onu-device-guard"
python3 - "$TMP/run/network" <<'PYEOF'
import sys
t = open(sys.argv[1]).read()
assert "config device" not in t, f"config device survived:\n{t}"
assert "config interface 'wan2'" in t and "option device 'eth2.100'" in t, "interface binding was wrongly touched!"
assert "option device 'br0'" in t, "lan device binding was touched!"
print("  case A (empty baseline): PASS — non-whitelisted device deleted, interface bindings kept")
PYEOF

# Case B: baseline has 1 device, tampered and extra
cat > "$TMP/base/baseline.uci" <<'EOF'
config device 'br0'
	option type 'bridge'
	list ports 'eth0'
EOF
cat > "$TMP/run/network" <<'EOF'
config device 'br0'
	option type 'bridge'
	list ports 'eth1'
	option mtu '9000'

config interface 'wan'
	option device 'br0'
	option proto 'pppoe'

config device 'br_extra'
	option name 'br-extra'
EOF
MOCK_UCI_DIR="$TMP/run" ONU_DEVICE_BASELINE="$TMP/base/baseline.uci" UCI_BIN="$TMP/bin/uci" /bin/sh "$TMP/onu-device-guard"
python3 - "$TMP/run/network" <<'PYEOF'
import sys
t = open(sys.argv[1]).read()
assert "br_extra" not in t, f"extra device survived:\n{t}"
assert "option mtu '9000'" not in t and "list ports 'eth1'" not in t, f"tampered br0 not reset:\n{t}"
assert "list ports 'eth0'" in t, f"br0 ports not restored:\n{t}"
assert "config interface 'wan'" in t and "option device 'br0'" in t, "wan interface touched!"
print("  case B (whitelist restore): PASS — tampered whitelisted device restored, extra removed, interface kept")
PYEOF

echo "TEST_DEVICE_GUARD_OK"
