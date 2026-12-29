#!/bin/bash
# Shared NAND geometry: 2 KiB pages, 128 KiB PEBs, 124 KiB LEBs.
set -euo pipefail
sdk=$(cd "$(dirname "$0")/../.." && pwd)
art="$sdk/out/artifacts"
mkdir -p "$art"
work=$(mktemp -d "$art/.ubi.XXXXXX")
trap 'rm -rf "$work"' EXIT
cd "$work"
cp "$sdk/vendor/blobs/data-compact.ubi" data.img
cp data.img "$art/data-ubi-three-volumes.ubi"
limit=$((1216 * 128 * 1024))
have=$(stat -c%s data.img)
if [ "$have" -gt "$limit" ]; then
    echo "data image ${have}B exceeds partition ${limit}B" >&2
    exit 1
fi
head -c $((limit - have)) /dev/zero | tr '\000' '\377' >> data.img
mv data.img "$art/data-ubi-three-volumes.img"
