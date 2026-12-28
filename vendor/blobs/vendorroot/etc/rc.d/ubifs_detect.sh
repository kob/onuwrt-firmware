#!/bin/sh
# Report read-only transitions from the mount table visible in this namespace.
readonly_mounts() {
    awk '$3 == "ubifs" && $4 ~ /(^|,)ro(,|$)/ &&
        ($2 == "/overlay" || $2 == "/opt/upt/apps" ||
         $2 ~ /^\/(vendorroot\/)?fh(conf|bak)$/) {print $1, $2}' "$1"
}
previous=
while :; do
    current=$(readonly_mounts /proc/mounts)
    if [ "$current" != "$previous" ]; then
        logger -t onu-ubi "read-only mounts: ${current:-none}"
        previous=$current
    fi
    sleep 1800
done
