#!/bin/sh
# [v10 V6-6] tproxy/socket 8 ko 加载器（kmodloader 不能传参，故脚本化）
# vendor 内核(=5585F SDK, md5 19d52e2f)实况：
#   - 有 __udp4_lib_lookup/__udp6_lib_lookup/udp_table（kallsyms standalone）
#   - 无 udp4_lib_lookup/udp6_lib_lookup、无 NF_TPROXY/NF_SOCKET 函数体
# nf_tproxy_shim 导出 udp4/6_lib_l00kup -> nf_socket_ipv4/6、nf_tproxy_ipv4/6
# 提供 nf_sk_lookup_slow_* / nf_tproxy_* -> nft_socket/xt_socket/nft_tproxy/xt_TPROXY
KS=/proc/kallsyms
sym() { awk -v s="$1" '$3==s{print "0x"$1; exit}' $KS; }
D=/lib/modules/6.6.23
SHIM=$D/nf_tproxy_shim.ko
[ -f "$SHIM" ] || { logger -t xg040-nft "shim ko missing, skip"; exit 0; }
if ! grep -q nf_tproxy_shim /proc/modules 2>/dev/null; then
    miss=0
    for s in __udp4_lib_lookup __udp6_lib_lookup udp_table; do
        a=$(sym $s)
        [ -n "$a" ] && [ "$a" != "0x0000000000000000" ] && [ "$a" != "0x0" ] \
            || { logger -t xg040-nft "kallsyms miss $s"; miss=1; }
    done
    [ "$miss" = 0 ] || { logger -t xg040-nft "kptr_restrict? abort"; exit 0; }
    insmod "$SHIM" \
        udp4_lookup=$(sym __udp4_lib_lookup) \
        udp6_lookup=$(sym __udp6_lib_lookup) \
        udp_table=$(sym udp_table) \
        || { logger -t xg040-nft "shim insmod failed"; exit 0; }
fi
for m in nf_socket_ipv4 nf_socket_ipv6 nf_tproxy_ipv4 nf_tproxy_ipv6 \
         nft_socket xt_socket nft_tproxy xt_TPROXY; do
    [ -f "$D/$m.ko" ] || { logger -t xg040-nft "ko missing $m"; continue; }
    insmod "$D/$m.ko" 2>/dev/null \
        || logger -t xg040-nft "WARN insmod $m failed"
done
logger -t xg040-nft "nft-extra done: $(awk '$1~/^(nf_tproxy_shim|nf_socket_ipv4|nf_socket_ipv6|nf_tproxy_ipv4|nf_tproxy_ipv6|nft_socket|xt_socket|nft_tproxy|xt_TPROXY)$/' /proc/modules | wc -l)/9"
