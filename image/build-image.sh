#!/bin/bash
# 层3: 合并包 — kernel.bin + rootfs.sqfs -> onu-mainimg-40m.bin
# 布局铁律（v26 真机验证 + 2026-11-27 5df1e20b 真机挂机复盘）：
#   必须紧凑布局！rootfs 只按 4K 对齐，FIT 尾(0x144)跟在 rootfs 后面。
#   绝不把 rootfs pad 满 SLOT——那会把 FIT 字符串表推到 0x2e00000(KernelA+RootfsA
#   边界)之外，U-Boot 按 header 槽长读入镜像时读不到 strings ->
#   "Could not find configuration node" -> bootm 失败。
set -e
IMG=$(cd "$(dirname "$0")" && pwd)
python3 - "$IMG/kernel.bin" "$IMG/rootfs.sqfs" "$IMG/onu-mainimg-40m.bin" "$IMG/base-mainimg.bin" <<'PY'
import sys, struct, hashlib
kp,sp,op=sys.argv[1:4]
K=open(kp,'rb').read(); S=open(sp,'rb').read()
HEAD_END=0x600000; SQFS_OFF=0x600000; SLOT=0x2800000
WINDOW=SQFS_OFF+SLOT  # 0x2e00000: U-Boot 读入窗口上界(KernelA+RootfsA)
assert len(K)==HEAD_END
assert S[:4]==b'hsqs'
bu=struct.unpack('<Q',S[40:48])[0]
assert bu<=SLOT, 'over by %#x'%(bu-SLOT)
# rootfs 4K 对齐（不 pad 满 SLOT）
saligned=(len(S)+0xfff)&~0xfff
pad=saligned-len(S)
# FIT 尾: 从 base 取原 0x144 字节 = config tokens(0xd8) + strings(0x6c)
B=open(sys.argv[4],'rb').read()
tail=B[0x20d3000:0x20d3144]
assert len(tail)==0x144
out=bytearray(K)+bytearray(S)+b'\xff'*pad+bytearray(tail)
out=bytes(out)
TOTAL=len(out)
STRINGS=TOTAL-0x6c                # strings 区 108B，位于 tail 最后 108B
OFF_STR=STRINGS-0x2100            # off_dt_strings（相对 FDT base 0x2100）
SZ_STRUCT=STRINGS-(0x2100+0x38)   # size_dt_struct（struct 从 base+0x38 起）
# 根因修复（2026-11-27 真机复盘）：V33 struct 区里 rootfs 的 FDT_PROP data len
# 仍是 0x1AD3000（V33 rootfs 大小），libfdt 按它跳过 payload 后在 0x20D3000
# 找下一个 token（v33 = tail 的 config tokens；40MB 版那里是 squashfs 数据）->
# "Could not find configuration node"。必须改成实际 rootfs 长度 saligned，
# 使 next token 落在 0x600000+saligned = tail 起点修正
ROOTFS_LEN_OFF=0x5ffff8            # FDT_PROP(len) @0x5ffff4+4，data @0x600000
assert struct.unpack('>I',out[0x5ffff4:0x5ffff8])[0]==3, 'FDT_PROP token missing'
assert struct.unpack('>I',out[ROOTFS_LEN_OFF:ROOTFS_LEN_OFF+4])[0]==0x1ad3000, 'unexpected rootfs len'
def be(o): return struct.unpack('>I',out[o:o+4])[0]
def le(o): return struct.unpack('<I',out[o:o+4])[0]
# 修 FIT 层字段（按实际布局）
out=bytearray(out)
out[0x2008:0x200c]=struct.pack('<I',TOTAL-0x100)
out[0x2104:0x2108]=struct.pack('>I',TOTAL-0x2100)
out[0x210c:0x2110]=struct.pack('>I',OFF_STR)
out[0x2124:0x2128]=struct.pack('>I',SZ_STRUCT)
out[ROOTFS_LEN_OFF:ROOTFS_LEN_OFF+4]=struct.pack('>I',saligned)
out=bytes(out)
checks=[
 ('size<window(0x2e00000)', TOTAL<WINDOW),
 ('slot@2054==0x2800000', le(0x2054)==SLOT),
 ('HDR2@2008==tot-0x100', le(0x2008)==TOTAL-0x100),
 ('FITtot@2104==tot-0x2100', be(0x2104)==TOTAL-0x2100),
 ('off_dt_strings@210c', be(0x210c)==OFF_STR),
 ('size_dt_struct@2124', be(0x2124)==SZ_STRUCT),
 ('rootfs_data_len@5ffff8==saligned', be(0x5ffff8)==saligned),
 ('next_token@600000+saligned==tail', 0x600000+saligned==TOTAL-0x144),
 ('strings@%#x==timestamp'%STRINGS, out[STRINGS:STRINGS+9]==b'timestamp'),
 ('FDTlen@21a0==0x3d09', be(0x21a0)==0x3d09),
 ('hsqs@600000', out[0x600000:0x600004]==b'hsqs'),
 ('kernel@5f20 intact', out[0x5f20:0x5f60]==B[0x5f20:0x5f60]),
 ('tail intact', out[TOTAL-0x144:]==tail),
]
print('  layout: sqfs=%#x aligned=%#x pad=%#x TOTAL=%#x STRINGS=%#x'%(len(S),saligned,pad,TOTAL,STRINGS))
for n,ok in checks: print(('  PASS ' if ok else '  FAIL ')+n)
assert all(x[1] for x in checks)
open(op,'wb').write(out)
print('  sqfs bytes_used=%#x  md5=%s'%(bu,hashlib.md5(out).hexdigest()))
print('IMAGE_LAYER_OK')
PY
