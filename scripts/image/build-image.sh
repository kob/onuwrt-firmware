#!/bin/bash
# 层3: 合并包 — kernel (6MB FIT) + rootfs (74.5MiB slot, 零填充) -> onu-mainimg-74m5-<mode>.bin
# 用法: build-image.sh [xgpon|xepon]
# 现成的 kernel 按 PON 模式关联:
#   xgpon -> vendor/blobs/kernel-xgpon-onu_type62-pool146.img
#   xepon -> vendor/blobs/kernel-xepon-onu_type32-pool146.bin
# 布局: kernel 占 0x600000, rootfs 占 0x4a80000 槽位 (4K 对齐后零填充), 合计 0x5080000 (84,410,368 B)
set -e
SDK=$(cd "$(dirname "$0")/../.." && pwd)
ART="$SDK/out/artifacts"
mkdir -p "$ART"
MODE=${1:-xgpon}
case "$MODE" in
    xgpon) K="$SDK/vendor/blobs/kernel-xgpon-onu_type62-pool146.img" ;;
    xepon) K="$SDK/vendor/blobs/kernel-xepon-onu_type32-pool146.bin" ;;
    *)     echo "ERROR: unknown mode '$MODE' (use xgpon|xepon)"; exit 2 ;;
esac
R="$ART/rootfs-ponfix-$MODE.sqfs"
O="$ART/onu-mainimg-74m5-$MODE.bin"
[ -f "$K" ] || { echo "ERROR: kernel missing: $K"; exit 1; }
[ -f "$R" ] || { echo "ERROR: rootfs missing: $R (run image target first)"; exit 1; }
python3 - "$K" "$R" "$O" "$MODE" <<'PY'
import sys, struct, hashlib
kp, rp, op, mode = sys.argv[1:5]
K = open(kp, 'rb').read()
R = open(rp, 'rb').read()
K_SIZE = 0x600000
SLOT = 0x4a80000
TOTAL = K_SIZE + SLOT  # 0x5080000
assert len(K) == K_SIZE, 'kernel size %#x != %#x' % (len(K), K_SIZE)
assert K[0x2000:0x2004] == b'HDR2', 'kernel HDR2 missing'
assert K[0x2100:0x2104] == b'\xd0\x0d\xfe\xed', 'kernel FIT magic missing'
assert R[:4] == b'hsqs', 'rootfs squashfs magic missing'
sal = (len(R) + 0xfff) & ~0xfff
assert sal <= SLOT, 'rootfs %#x exceeds slot %#x' % (sal, SLOT)
out = K + R + b'\x00' * (SLOT - len(R))
assert len(out) == TOTAL, 'mainimg size %#x != %#x' % (len(out), TOTAL)
open(op, 'wb').write(out)
print('  %s: kernel=%s rootfs=%s mainimg=%s size=%d (%#x) md5=%s'
      % (mode, kp.split('/')[-1], rp.split('/')[-1], op.split('/')[-1], len(out), len(out), hashlib.md5(out).hexdigest()))
print('IMAGE_LAYER_OK')
PY
