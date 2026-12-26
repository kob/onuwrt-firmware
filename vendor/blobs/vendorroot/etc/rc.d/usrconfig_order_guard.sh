#!/bin/sh
# [xg040-guard] usrconfig_conf section order guard
# cfgmgr applies usrconfig_conf sequentially; a child section must follow its
# parent section (e.g. WANConnectionDevice__3__ must precede
# WANConnectionDevice__3__WANPPPConnection__1__).
# A save from the stock 8080 web UI can emit a child before its parent; cfgmgr
# then creates only the parent (observed: WANConnectionDevice.3
# WANPPPConnection.1 missing, veip0.3779 absent, TR069 veip0.46 got no IP).
# Stable topological order: parent (strict key prefix) before child, otherwise
# original order is preserved. Only rewrites the file when order changes.
F=${1:-/fhconf/usrconfig_conf}
[ -f "$F" ] || exit 0
T=/tmp/usrconfig_order.tmp
awk '
function ispref(p, s) {
    return length(p) > 0 && length(p) < length(s) && substr(s, 1, length(p)) == p
}
{ L[NR] = $0 }
END {
    Q = sprintf("%c", 39)
    n = 0; b = ""; k = ""
    for (i = 1; i <= NR; i++) {
        line = L[i]
        sub(/\r$/, "", line)
        if (line ~ /^[ \t]*$/) {
            if (b != "") { n++; blk[n] = b; key[n] = k; b = ""; k = "" }
        } else {
            if (b == "" && line ~ /^config interface /) {
                q = index(line, Q)
                if (q > 0) {
                    rest = substr(line, q + 1)
                    q2 = index(rest, Q)
                    if (q2 > 0) k = substr(rest, 1, q2 - 1)
                }
            }
            b = b line "\n"
        }
    }
    if (b != "") { n++; blk[n] = b; key[n] = k }
    # stable topological order: repeatedly emit the earliest remaining block
    # that has no remaining strict-prefix ancestor
    cnt = 0
    for (step = 1; step <= n; step++) {
        pick = 0
        for (i = 1; i <= n && !pick; i++) {
            if (used[i]) continue
            ok = 1
            for (j = 1; j <= n; j++) {
                if (j != i && !used[j] && ispref(key[j], key[i])) { ok = 0; break }
            }
            if (ok) pick = i
        }
        if (!pick) { for (i = 1; i <= n; i++) if (!used[i]) { pick = i; break } }
        used[pick] = 1; out[++cnt] = pick
    }
    swapped = 0
    for (i = 1; i <= n; i++) if (out[i] != i) { swapped = 1; break }
    for (i = 1; i <= cnt; i++) printf "%s\n", blk[out[i]]
    if (swapped) exit 3
}' "$F" > "$T"
rc=$?
if [ "$rc" = "3" ] && [ -s "$T" ]; then
    cp -f "$T" "$F" && sync
    echo "[xg040-guard] usrconfig_conf reordered (parent before child)" > /dev/kmsg 2>/dev/null
fi
rm -f "$T"
exit 0
