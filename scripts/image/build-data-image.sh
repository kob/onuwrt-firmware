#!/bin/bash
# Shared NAND geometry: 2 KiB pages, 128 KiB PEBs, 124 KiB LEBs.
set -euo pipefail
sdk=$(cd "$(dirname "$0")/../.." && pwd)
art="$sdk/out/artifacts"
mkdir -p "$art"
work=$(mktemp -d "$art/.ubi.XXXXXX")
trap 'rm -rf "$work"' EXIT
cd "$work"
mkdir rootfs_data fhconf fhbak
# The overlay grows into available PEBs on attach, after bad-block reserves.
# Both configuration volumes fit the compact journal at 20 LEBs.
for entry in '0 rootfs_data' '1 fhconf' '2 fhbak'; do
    read -r id volume <<< "$entry"
    source="$volume"
    count=20
    options=(-l 2 -p 1)
    if [[ $id == 0 ]]; then
        source=rootfs_data
        count=2048 # Upper bound for the 256 MiB NAND.
        options=()
    fi
    mkfs.ubifs -r "$source" -m 2048 -e 126976 -c "$count" "${options[@]}" -x lzo -U -F -o "$volume.ubifs"
    cat >> volumes.ini <<CFG
[$volume]
mode=ubi
image=$volume.ubifs
vol_id=$id
vol_type=dynamic
vol_name=$volume
vol_size=$((20 * 126976))
CFG
    if [[ $id == 0 ]]; then echo vol_flags=autoresize >> volumes.ini; fi
done
ubinize -m 2048 -p 128KiB -s 2048 -o data.img volumes.ini
mv data.img "$art/data-ubi-three-volumes.img"
