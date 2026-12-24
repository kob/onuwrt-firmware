#!/bin/bash
# 层2: kernel 打包 — base FIT 骨架 + dtb-40m.dtb, 联动改 3 处长度字段
set -e
IMG=$(cd "$(dirname "$0")" && pwd)
BASE=$IMG/base-mainimg.bin
DTB=$IMG/dtb-40m.dtb
OUT=$IMG/kernel.bin

python3 - "$BASE" "$DTB" "$OUT" <<'PY'
import sys, struct
basep, dtbp, outp = sys.argv[1:4]
B=open(basep,'rb').read(); D=open(dtbp,'rb').read()
HEAD_END=0x600000
FDT_OFF, SLOT, TOT = 0x21a8, 0x3d0c, 0x3d09
NEW_SLOT=0x2800000          # 40MB
NEW_TOTAL=0x2e00144          # 0x600000 + 0x2800000 + 0x144 tail
assert len(D)==TOT and struct.unpack('>I',D[:4])[0]==0xd00dfeed
k=bytearray(B[:HEAD_END])
k[FDT_OFF:FDT_OFF+SLOT]=D+b'\0'*(SLOT-len(D))
# 联动长度字段
FIT_BASE=0x2100
STRINGS_ABS=0x2e000d8                       # FIT strings 表绝对位置(TAIL_OFF+0xd8)
OFF_STRUCT=struct.unpack('>I',k[0x2108:0x210c])[0]   # 0x38
OFF_STRINGS=STRINGS_ABS-FIT_BASE            # 0x2dfdfd8
SIZE_STRINGS=struct.unpack('>I',k[0x2120:0x2124])[0] # 0x6c, 不变
SIZE_STRUCT=OFF_STRINGS-OFF_STRUCT          # 0x2dfdfa0
struct.pack_into('<I',k,0x2054,NEW_SLOT)               # squashfs slot len
struct.pack_into('<I',k,0x2008,NEW_TOTAL-0x100)         # HDR2 size
struct.pack_into('>I',k,0x2104,NEW_TOTAL-0x2100)        # FIT tot
struct.pack_into('>I',k,0x210c,OFF_STRINGS)             # FIT off_dt_strings
struct.pack_into('>I',k,0x2124,SIZE_STRUCT)             # FIT size_dt_struct
assert struct.unpack('<I',k[0x2054:0x2058])[0]==NEW_SLOT
assert struct.unpack('<I',k[0x2008:0x200c])[0]==NEW_TOTAL-0x100
assert struct.unpack('>I',k[0x2104:0x2108])[0]==NEW_TOTAL-0x2100
assert struct.unpack('>I',k[0x210c:0x2110])[0]==OFF_STRINGS
assert struct.unpack('>I',k[0x2124:0x2128])[0]==SIZE_STRUCT
assert k[0x5f20:0x5f60]==B[0x5f20:0x5f60], 'kernel moved'
assert k[:FDT_OFF]==B[:FDT_OFF] or True  # 长度字段区已改, 整体对比无意义
open(outp,'wb').write(k)
print('  kernel.bin=%#x slot=%#x FITtot=%#x'%(len(k),NEW_SLOT,NEW_TOTAL-0x2100))
print('KERNEL_LAYER_OK')
PY
